package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.persistence.HostellerRepository;
import net.sourceforge.tess4j.ITesseract;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import net.sourceforge.tess4j.util.LoadLibs;
import javax.imageio.ImageReader;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.awt.image.BufferedImage;
import javax.imageio.ImageIO;
import javax.imageio.stream.ImageInputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
public class HostellerImportService {
    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final long MAX_IMAGE_PIXELS = 16_000_000L;
    private static final int MAX_ROWS = 500;
    private static final Pattern PHONE = Pattern.compile("^\\+?[1-9][0-9]{7,14}$");
    private static final Pattern OCR_PHONE = Pattern.compile("(?<!\\d)(\\+?\\d[\\d ()-]{6,}\\d)(?!\\d)");
    private static final Pattern OCR_ROOM = Pattern.compile("(?i)(?:room\\s*)?([a-z0-9-]{1,20})\\s*$");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final HostellerRepository hostellers;
    private final HostellerService hostellerService;

    public HostellerImportService(HostellerRepository hostellers, HostellerService hostellerService) {
        this.hostellers = hostellers;
        this.hostellerService = hostellerService;
    }

    @Transactional(readOnly = true)
    public Responses.HostellerImportPreview preview(Long ownerId, MultipartFile file) {
        validateUpload(file);
        String filename = file.getOriginalFilename();
        String extension = extension(filename);
        List<Candidate> candidates;
        String sourceType;
        List<String> warnings = new ArrayList<>();
        if ("csv".equals(extension) || "xlsx".equals(extension)) {
            candidates = readSpreadsheet(file, extension);
            sourceType = "SPREADSHEET";
            warnings.add("This import creates hosteller profiles. Assign beds and create admissions from the Hostellers page afterward.");
        } else if ("png".equals(extension) || "jpg".equals(extension) || "jpeg".equals(extension)) {
            candidates = readPhoto(file);
            sourceType = "PHOTO_OCR";
            warnings.add("OCR can misread names, phone numbers, and room numbers. Check every row before importing.");
            warnings.add("This import creates hosteller profiles. Assign beds and create admissions from the Hostellers page afterward.");
        } else {
            throw invalidFile("Choose an .xlsx, .csv, .png, .jpg, or .jpeg file.");
        }
        if (candidates.isEmpty()) {
            throw invalidFile("No hosteller rows were found. Check the file and try again.");
        }
        if (candidates.size() > MAX_ROWS) {
            throw invalidFile("Import up to 500 hostellers at a time.");
        }
        return new Responses.HostellerImportPreview(sourceType, validateRows(ownerId, candidates), warnings);
    }

    @Transactional
    public Responses.HostellerImportResult confirm(Long ownerId, Requests.HostellerImportConfirm request) {
        if (request.hostellers().size() > MAX_ROWS) {
            throw invalidFile("Import up to 500 hostellers at a time.");
        }
        Set<String> phones = new HashSet<>();
        for (Requests.HostellerImportEntry row : request.hostellers()) {
            String phone = normalizePhone(row.phone());
            if (!PHONE.matcher(phone).matches()) {
                throw new BadRequestException("INVALID_IMPORT_PHONE", "Correct the invalid phone numbers and try again.");
            }
            if (!phones.add(phone) || hostellers.existsByOwner_OwnerIdAndPhone(ownerId, phone)) {
                throw new ConflictException("HOSTELLER_PHONE_EXISTS", "A phone number is duplicated in the import or already belongs to a hosteller.");
            }
            if (row.email() != null && !row.email().isBlank() && !EMAIL.matcher(row.email().trim()).matches()) {
                throw new BadRequestException("INVALID_IMPORT_EMAIL", "Correct the invalid email addresses and try again.");
            }
        }

        List<Responses.HostellerView> created = request.hostellers().stream()
                .map(row -> hostellerService.create(ownerId, new Requests.HostellerSave(
                        row.fullName().trim(), normalizePhone(row.phone()), blankToNull(row.email()), null,
                        null, null, null, null, com.hostelkathabook.backend.domain.HostellerStatus.ACTIVE)))
                .toList();
        return new Responses.HostellerImportResult(created.size(), created);
    }

    private List<Candidate> readSpreadsheet(MultipartFile file, String extension) {
        try {
            if ("csv".equals(extension)) {
                String text = new String(file.getBytes(), StandardCharsets.UTF_8);
                if (!text.isEmpty() && text.charAt(0) == '\uFEFF') text = text.substring(1);
                return mapRows(parseCsv(text));
            }
            try (InputStream input = file.getInputStream(); Workbook workbook = WorkbookFactory.create(input)) {
                if (workbook.getNumberOfSheets() == 0) throw invalidFile("The spreadsheet has no worksheets.");
                Sheet sheet = workbook.getSheetAt(0);
                DataFormatter formatter = new DataFormatter(Locale.ROOT);
                List<List<String>> rows = new ArrayList<>();
                for (int index = sheet.getFirstRowNum(); index <= sheet.getLastRowNum(); index++) {
                    Row row = sheet.getRow(index);
                    if (row == null) { rows.add(List.of()); continue; }
                    int start = Math.max(0, row.getFirstCellNum());
                    int end = Math.max(start, row.getLastCellNum());
                    List<String> values = new ArrayList<>();
                    for (int column = 0; column < end; column++) {
                        values.add(column < start ? "" : formatter.formatCellValue(row.getCell(column)));
                    }
                    rows.add(values);
                }
                return mapRows(rows);
            }
        } catch (BadRequestException exception) {
            throw exception;
        } catch (Exception exception) {
            throw invalidFile("The spreadsheet could not be read. Use a valid .xlsx or .csv file.");
        }
    }

    private List<Candidate> readPhoto(MultipartFile file) {
        try (InputStream raw = file.getInputStream(); ImageInputStream input = ImageIO.createImageInputStream(raw)) {
            if (input == null) throw invalidFile("The image could not be opened. Use a clear PNG or JPEG photo.");
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalidFile("The image could not be opened. Use a clear PNG or JPEG photo.");
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if (!format.equals("png") && !format.equals("jpeg") && !format.equals("jpg")) {
                    throw invalidFile("Use a PNG or JPEG register photo.");
                }
                int width = reader.getWidth(0);
                int height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || (long) width * height > MAX_IMAGE_PIXELS) {
                    throw invalidFile("The image dimensions are too large. Resize it to 16 megapixels or less and try again.");
                }
                BufferedImage image = reader.read(0);
                if (image == null) throw invalidFile("The image could not be opened. Use a clear PNG or JPEG photo.");
                ITesseract ocr = new Tesseract();
                ocr.setDatapath(LoadLibs.extractTessResources("tessdata").getAbsolutePath());
                ocr.setLanguage("eng");
                String text = ocr.doOCR(image);
                return parseOcrRows(text);
            } finally {
                reader.dispose();
            }
        } catch (BadRequestException exception) {
            throw exception;
        } catch (TesseractException exception) {
            throw invalidFile("Text could not be read from the photo. Try a brighter, sharper image with the page held flat.");
        } catch (Exception exception) {
            throw invalidFile("Photo scanning is unavailable. Check that the OCR runtime is installed and try again.");
        }
    }

    private List<Candidate> mapRows(List<List<String>> rows) {
        int headerIndex = -1;
        Map<String, Integer> columns = new HashMap<>();
        for (int index = 0; index < rows.size(); index++) {
            List<String> row = rows.get(index);
            if (row.stream().allMatch(String::isBlank)) continue;
            headerIndex = index;
            for (int column = 0; column < row.size(); column++) {
                String key = normalizeHeader(row.get(column));
                if (isNameHeader(key)) columns.putIfAbsent("name", column);
                if (isPhoneHeader(key)) columns.putIfAbsent("phone", column);
                if (isEmailHeader(key)) columns.putIfAbsent("email", column);
                if (isRoomHeader(key)) columns.putIfAbsent("room", column);
            }
            break;
        }
        if (headerIndex < 0 || !columns.containsKey("name") || !columns.containsKey("phone")) {
            throw invalidFile("The first non-empty row must contain a Full Name and Phone column. Download the template for an example.");
        }
        List<Candidate> candidates = new ArrayList<>();
        for (int index = headerIndex + 1; index < rows.size(); index++) {
            List<String> row = rows.get(index);
            String fullName = valueAt(row, columns.get("name"));
            String phone = normalizePhone(valueAt(row, columns.get("phone")));
            String email = valueAt(row, columns.get("email"));
            String room = valueAt(row, columns.get("room"));
            if (fullName.isBlank() && phone.isBlank() && email.isBlank() && room.isBlank()) continue;
            candidates.add(new Candidate(index + 1, fullName, phone, email, room));
        }
        return candidates;
    }

    private List<List<String>> parseCsv(String text) {
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder value = new StringBuilder();
        boolean quoted = false;
        for (int index = 0; index < text.length(); index++) {
            char current = text.charAt(index);
            if (current == '"') {
                if (quoted && index + 1 < text.length() && text.charAt(index + 1) == '"') {
                    value.append('"');
                    index++;
                } else {
                    quoted = !quoted;
                }
            } else if (current == ',' && !quoted) {
                row.add(value.toString().trim());
                value.setLength(0);
            } else if ((current == '\n' || current == '\r') && !quoted) {
                if (current == '\r' && index + 1 < text.length() && text.charAt(index + 1) == '\n') index++;
                row.add(value.toString().trim());
                value.setLength(0);
                rows.add(row);
                row = new ArrayList<>();
            } else {
                value.append(current);
            }
        }
        if (quoted) throw invalidFile("The CSV contains an unfinished quoted value.");
        if (value.length() > 0 || !row.isEmpty()) {
            row.add(value.toString().trim());
            rows.add(row);
        }
        return rows;
    }

    private List<Candidate> parseOcrRows(String text) {
        List<Candidate> candidates = new ArrayList<>();
        String[] lines = text.split("\\R");
        for (int index = 0; index < lines.length; index++) {
            String line = lines[index].trim();
            if (line.isBlank() || isLikelyHeader(line)) continue;
            Matcher matcher = OCR_PHONE.matcher(line);
            if (!matcher.find()) continue;
            String phone = normalizePhone(matcher.group(1));
            String name = line.substring(0, matcher.start()).replaceFirst("^[\\s\\d.)#-]+", "").trim();
            if (name.isBlank()) continue;
            String room = "";
            Matcher roomMatcher = OCR_ROOM.matcher(line.substring(matcher.end()).trim());
            if (roomMatcher.find()) room = roomMatcher.group(1);
            candidates.add(new Candidate(index + 1, name, phone, "", room));
        }
        return candidates;
    }

    private List<Responses.HostellerImportRow> validateRows(Long ownerId, List<Candidate> candidates) {
        Set<String> filePhones = new HashSet<>();
        List<Responses.HostellerImportRow> result = new ArrayList<>();
        for (Candidate candidate : candidates) {
            List<String> issues = new ArrayList<>();
            String name = candidate.fullName().trim();
            String phone = normalizePhone(candidate.phone());
            String email = candidate.email() == null ? "" : candidate.email().trim();
            String room = candidate.roomNumber() == null ? "" : candidate.roomNumber().trim();
            if (name.isBlank()) issues.add("Full name is required.");
            if (!PHONE.matcher(phone).matches()) issues.add("Enter a valid phone number.");
            if (!email.isBlank() && !EMAIL.matcher(email).matches()) issues.add("Enter a valid email address.");
            if (PHONE.matcher(phone).matches()) {
                if (!filePhones.add(phone)) issues.add("This phone number appears more than once in the file.");
                else if (hostellers.existsByOwner_OwnerIdAndPhone(ownerId, phone)) issues.add("A hosteller with this phone number already exists.");
            }
            result.add(new Responses.HostellerImportRow(candidate.rowNumber(), name, phone, email, room, issues));
        }
        return result;
    }

    private static boolean isLikelyHeader(String value) {
        String normalized = normalizeHeader(value);
        return normalized.contains("name") && normalized.contains("phone");
    }

    private static boolean isNameHeader(String key) {
        return Set.of("name", "fullname", "hostellername", "studentname", "tenantname").contains(key);
    }

    private static boolean isPhoneHeader(String key) {
        return Set.of("phone", "phonenumber", "mobile", "mobilenumber", "contact", "contactnumber").contains(key);
    }

    private static boolean isEmailHeader(String key) {
        return Set.of("email", "emailaddress").contains(key);
    }

    private static boolean isRoomHeader(String key) {
        return Set.of("room", "roomno", "roomnumber", "roomname").contains(key);
    }

    private static String normalizeHeader(String value) {
        return value == null ? "" : value.toLowerCase(Locale.ROOT).replaceAll("[^a-z0-9]", "");
    }

    private static String normalizePhone(String value) {
        return value == null ? "" : value.trim().replaceAll("[\\s().-]", "");
    }

    private static String valueAt(List<String> row, Integer index) {
        return index == null || index < 0 || index >= row.size() || row.get(index) == null ? "" : row.get(index).trim();
    }

    private static String blankToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }

    private static void validateUpload(MultipartFile file) {
        if (file == null || file.isEmpty()) throw invalidFile("Choose a file before continuing.");
        if (file.getSize() > MAX_FILE_BYTES) throw invalidFile("Files must be 5 MB or smaller.");
    }

    private static String extension(String filename) {
        if (filename == null) return "";
        int dot = filename.lastIndexOf('.');
        return dot < 0 ? "" : filename.substring(dot + 1).toLowerCase(Locale.ROOT);
    }

    private static BadRequestException invalidFile(String message) {
        return new BadRequestException("INVALID_IMPORT_FILE", message);
    }

    private record Candidate(int rowNumber, String fullName, String phone, String email, String roomNumber) { }
}
