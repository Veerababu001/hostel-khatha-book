package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import net.sourceforge.tess4j.ITesseract;
import net.sourceforge.tess4j.Tesseract;
import net.sourceforge.tess4j.TesseractException;
import net.sourceforge.tess4j.util.LoadLibs;
import org.apache.poi.ss.usermodel.DataFormatter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.ss.usermodel.Workbook;
import org.apache.poi.ss.usermodel.WorkbookFactory;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import javax.imageio.ImageIO;
import javax.imageio.ImageReader;
import javax.imageio.stream.ImageInputStream;
import java.awt.image.BufferedImage;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;

@Service
public class HostelStructureImportService {
    private static final long MAX_FILE_BYTES = 5L * 1024 * 1024;
    private static final long MAX_IMAGE_PIXELS = 16_000_000L;
    private static final int MAX_ROOMS = 500;

    public Responses.HostelStructureImportPreview preview(MultipartFile file) {
        if (file == null || file.isEmpty()) throw invalid("Choose a photo or spreadsheet first.");
        if (file.getSize() > MAX_FILE_BYTES) throw invalid("Choose a file smaller than 5 MB.");
        String extension = extension(file.getOriginalFilename());
        boolean photo = List.of("png", "jpg", "jpeg").contains(extension);
        List<List<String>> rows = switch (extension) {
            case "csv" -> csvRows(file);
            case "xlsx" -> workbookRows(file);
            case "png", "jpg", "jpeg" -> ocrRows(file);
            default -> throw invalid("Choose an .xlsx, .csv, .png, .jpg, or .jpeg file.");
        };
        if (rows.isEmpty()) throw invalid("No room rows were found. Use the downloadable template or a clear photo of it.");

        Map<String, String> details = new HashMap<>();
        int headerIndex = findHeader(rows);
        Map<String, Integer> columns = columns(rows.get(headerIndex));
        require(columns, "floorNumber", "Floor Number");
        require(columns, "floorName", "Floor Name");
        require(columns, "roomNumber", "Room Number");
        require(columns, "roomType", "Room Type");
        require(columns, "beds", "Beds");
        if (photo) readPhotoDetails(rows, details);

        List<Responses.HostelStructureRoomPreview> rooms = new ArrayList<>();
        for (int i = headerIndex + 1; i < rows.size(); i++) {
            List<String> row = rows.get(i);
            String roomNumber = value(row, columns.get("roomNumber"));
            if (roomNumber.isBlank()) continue;
            Integer floorNumber = integer(value(row, columns.get("floorNumber")));
            String floorName = value(row, columns.get("floorName"));
            String roomType = normalizeRoomType(value(row, columns.get("roomType")));
            BigDecimal roomExpense = decimal(value(row, columns.get("roomExpense")), BigDecimal.ZERO);
            List<String> beds = splitBeds(value(row, columns.get("beds")));
            if (floorNumber == null || floorNumber < 0 || floorName.isBlank() || beds.isEmpty()) continue;
            rooms.add(new Responses.HostelStructureRoomPreview(floorNumber, floorName, roomNumber, roomType,
                    roomExpense, beds));
        }
        if (rooms.isEmpty()) throw invalid("No valid rooms were found. Check the floor, room, type, and bed columns.");
        if (rooms.size() > MAX_ROOMS) throw invalid("Import up to 500 rooms at a time.");

        for (int i = 0; i < headerIndex; i++) readLabeledDetail(rows.get(i), details);
        int firstDataRow = headerIndex + 1;
        while (firstDataRow < rows.size() && value(rows.get(firstDataRow), columns.get("roomNumber")).isBlank()) firstDataRow++;
        String hostelName = first(details, "hostelName", columnValue(rows, firstDataRow, columns, "hostelName"));
        String location = first(details, "location", columnValue(rows, firstDataRow, columns, "location"));
        if (hostelName.isBlank() || location.isBlank()) {
            throw invalid("Add Hostel Name and Location columns to the sheet, or label them in the photo.");
        }
        String address = first(details, "addressLine", columnValue(rows, firstDataRow, columns, "addressLine"));
        String city = first(details, "city", columnValue(rows, firstDataRow, columns, "city"));
        BigDecimal food = decimal(first(details, "monthlyFoodExpense", columnValue(rows, firstDataRow, columns, "foodExpense")), BigDecimal.ZERO);
        List<String> warnings = photo
                ? List.of("Photo scanning may misread room details. Review the preview before creating this hostel.")
                : List.of("Review every room and bed before creating this hostel.");
        return new Responses.HostelStructureImportPreview(photo ? "PHOTO_OCR" : "SPREADSHEET", hostelName,
                location, blankToNull(address), blankToNull(city), food, rooms, warnings);
    }

    private static List<List<String>> csvRows(MultipartFile file) {
        try {
            String text = new String(file.getBytes(), StandardCharsets.UTF_8);
            if (!text.isEmpty() && text.charAt(0) == '\uFEFF') text = text.substring(1);
            return parseDelimited(text, ',');
        } catch (Exception exception) {
            throw invalid("The CSV file could not be read.");
        }
    }

    private static List<List<String>> workbookRows(MultipartFile file) {
        try (InputStream input = file.getInputStream(); Workbook workbook = WorkbookFactory.create(input)) {
            if (workbook.getNumberOfSheets() == 0) throw invalid("The spreadsheet has no worksheets.");
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter(Locale.ROOT);
            List<List<String>> rows = new ArrayList<>();
            for (int index = sheet.getFirstRowNum(); index <= sheet.getLastRowNum(); index++) {
                Row row = sheet.getRow(index);
                if (row == null) { rows.add(List.of()); continue; }
                List<String> values = new ArrayList<>();
                for (int column = 0; column < Math.max(0, row.getLastCellNum()); column++) {
                    values.add(formatter.formatCellValue(row.getCell(column)));
                }
                rows.add(values);
            }
            return rows;
        } catch (BadRequestException exception) {
            throw exception;
        } catch (Exception exception) {
            throw invalid("The spreadsheet could not be read. Use a valid .xlsx or .csv file.");
        }
    }

    private static List<List<String>> ocrRows(MultipartFile file) {
        try (InputStream raw = file.getInputStream(); ImageInputStream input = ImageIO.createImageInputStream(raw)) {
            if (input == null) throw invalid("The photo could not be opened. Use a clear PNG or JPEG.");
            Iterator<ImageReader> readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) throw invalid("The photo could not be opened. Use a clear PNG or JPEG.");
            ImageReader reader = readers.next();
            try {
                reader.setInput(input, true, true);
                int width = reader.getWidth(0), height = reader.getHeight(0);
                if (width <= 0 || height <= 0 || (long) width * height > MAX_IMAGE_PIXELS) {
                    throw invalid("Resize the photo to 16 megapixels or less, then try again.");
                }
                BufferedImage image = reader.read(0);
                ITesseract ocr = new Tesseract();
                ocr.setDatapath(LoadLibs.extractTessResources("tessdata").getAbsolutePath());
                ocr.setLanguage("eng");
                String text = ocr.doOCR(image);
                List<List<String>> rows = new ArrayList<>();
                for (String line : text.split("\\R")) {
                    String clean = line.trim();
                    if (clean.isBlank()) continue;
                    if (clean.contains("|") || clean.contains("\t")) rows.add(parseLine(clean));
                    else if (clean.split("\\s{2,}").length >= 5) rows.add(List.of(clean.split("\\s{2,}")));
                    else if (clean.matches("(?i)^(hostel name|location|address|city|monthly food expense)\\s*:.*")) {
                        rows.add(List.of(clean));
                    }
                }
                return rows;
            } finally { reader.dispose(); }
        } catch (BadRequestException exception) {
            throw exception;
        } catch (TesseractException exception) {
            throw invalid("Text could not be read from the photo. Try a brighter, sharper picture held flat.");
        } catch (Exception exception) {
            throw invalid("Photo scanning is unavailable. Check the OCR runtime and try again.");
        }
    }

    private static int findHeader(List<List<String>> rows) {
        for (int i = 0; i < rows.size(); i++) {
            Map<String, Integer> found = columns(rows.get(i));
            if (found.containsKey("roomNumber") && found.containsKey("floorNumber")) return i;
        }
        throw invalid("The file needs a header row with Floor Number, Floor Name, Room Number, Room Type, and Beds.");
    }

    private static Map<String, Integer> columns(List<String> row) {
        Map<String, Integer> result = new HashMap<>();
        for (int i = 0; i < row.size(); i++) {
            String name = normalize(row.get(i));
            if (name.contains("floor number") || name.equals("floor no")) result.putIfAbsent("floorNumber", i);
            if (name.equals("floor") || name.contains("floor name")) result.putIfAbsent("floorName", i);
            if (name.contains("room number") || name.equals("room no")) result.putIfAbsent("roomNumber", i);
            if (name.contains("room type") || name.equals("type")) result.putIfAbsent("roomType", i);
            if (name.contains("monthly room expense") || name.equals("room expense")) result.putIfAbsent("roomExpense", i);
            if (name.equals("beds") || name.contains("bed numbers")) result.putIfAbsent("beds", i);
            if (name.contains("hostel name")) result.putIfAbsent("hostelName", i);
            if (name.equals("location")) result.putIfAbsent("location", i);
            if (name.equals("address") || name.equals("address line")) result.putIfAbsent("addressLine", i);
            if (name.equals("city")) result.putIfAbsent("city", i);
            if (name.contains("monthly food expense")) result.putIfAbsent("foodExpense", i);
        }
        return result;
    }

    private static void require(Map<String, Integer> columns, String key, String label) {
        if (!columns.containsKey(key)) throw invalid("The file is missing the " + label + " column.");
    }

    private static void readPhotoDetails(List<List<String>> rows, Map<String, String> details) {
        for (List<String> row : rows) if (row.size() == 1) readLabeledDetail(row, details);
    }

    private static void readLabeledDetail(List<String> row, Map<String, String> details) {
        if (row.size() != 1) return;
        String[] pair = row.get(0).split(":", 2);
        if (pair.length != 2) return;
        String key = normalize(pair[0]);
        String target = key.equals("hostel name") ? "hostelName" : key.equals("location") ? "location"
                : key.equals("address") ? "addressLine" : key.equals("city") ? "city"
                : key.equals("monthly food expense") ? "monthlyFoodExpense" : "";
        if (!target.isEmpty()) details.putIfAbsent(target, pair[1].trim());
    }

    private static List<List<String>> parseDelimited(String text, char delimiter) {
        return parseDelimited(text, delimiter, true);
    }

    private static List<String> parseLine(String line) {
        char delimiter = line.contains("|") ? '|' : '\t';
        return parseDelimited(line, delimiter, false).stream().findFirst().orElse(List.of());
    }

    private static List<List<String>> parseDelimited(String text, char delimiter, boolean multiline) {
        List<List<String>> rows = new ArrayList<>();
        List<String> row = new ArrayList<>();
        StringBuilder value = new StringBuilder();
        boolean quoted = false;
        for (int i = 0; i < text.length(); i++) {
            char ch = text.charAt(i);
            if (ch == '"') {
                if (quoted && i + 1 < text.length() && text.charAt(i + 1) == '"') { value.append('"'); i++; }
                else quoted = !quoted;
            } else if (ch == delimiter && !quoted) { row.add(value.toString().trim()); value.setLength(0); }
            else if (multiline && (ch == '\n' || ch == '\r') && !quoted) {
                if (ch == '\r' && i + 1 < text.length() && text.charAt(i + 1) == '\n') i++;
                row.add(value.toString().trim()); value.setLength(0);
                if (row.stream().anyMatch(cell -> !cell.isBlank())) rows.add(row);
                row = new ArrayList<>();
            } else value.append(ch);
        }
        row.add(value.toString().trim());
        if (row.stream().anyMatch(cell -> !cell.isBlank())) rows.add(row);
        return rows;
    }

    private static List<String> splitBeds(String value) {
        List<String> beds = new ArrayList<>();
        for (String bed : value.split("[|;,\\s]+")) if (!bed.isBlank()) beds.add(bed.trim());
        return beds;
    }

    private static String normalizeRoomType(String value) {
        String type = value.toUpperCase(Locale.ROOT).replace(' ', '_').replace('-', '_');
        if (type.contains("DORM")) return "DORMITORY";
        if (type.contains("SINGLE")) return "SINGLE";
        if (type.contains("DOUBLE") || type.contains("SHARED")) return "DOUBLE";
        if (type.contains("FEMALE")) return "FEMALE";
        if (type.contains("MALE")) return "MALE";
        return List.of("MIXED", "OTHER").contains(type) ? type : "OTHER";
    }

    private static Integer integer(String value) {
        try { return Integer.valueOf(value.trim()); } catch (Exception ignored) { return null; }
    }

    private static BigDecimal decimal(String value, BigDecimal fallback) {
        try { return value == null || value.isBlank() ? fallback : new BigDecimal(value.trim().replace(",", "")); }
        catch (Exception ignored) { return fallback; }
    }

    private static String columnValue(List<List<String>> rows, int row, Map<String, Integer> columns, String key) {
        Integer index = columns.get(key);
        return index == null ? "" : value(rows.get(row), index);
    }

    private static String value(List<String> row, Integer index) {
        return index == null || index < 0 || index >= row.size() ? "" : row.get(index).trim();
    }

    private static String normalize(String value) {
        return Normalizer.normalize(value == null ? "" : value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "").toLowerCase(Locale.ROOT).replace('_', ' ').trim();
    }

    private static String first(Map<String, String> details, String key, String fallback) {
        return first(details.get(key), fallback);
    }
    private static String first(String a, String b) { return a == null || a.isBlank() ? (b == null ? "" : b.trim()) : a.trim(); }
    private static String blankToNull(String value) { return value == null || value.isBlank() ? null : value.trim(); }
    private static String extension(String filename) { int dot = filename == null ? -1 : filename.lastIndexOf('.'); return dot < 0 ? "" : filename.substring(dot + 1).toLowerCase(Locale.ROOT); }
    private static BadRequestException invalid(String message) { return new BadRequestException("INVALID_HOSTEL_IMPORT", message); }
}
