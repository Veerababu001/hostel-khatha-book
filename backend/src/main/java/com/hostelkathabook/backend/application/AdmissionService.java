package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Admission;
import com.hostelkathabook.backend.domain.AdmissionStatus;
import com.hostelkathabook.backend.domain.Bed;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.Hosteller;
import com.hostelkathabook.backend.domain.HostellerStatus;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.domain.RoomStatus;
import com.hostelkathabook.backend.persistence.AdmissionRepository;
import com.hostelkathabook.backend.persistence.HostellerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class AdmissionService {
    private final AdmissionRepository admissions;
    private final HostellerRepository hostellers;
    private final HostelService hostelService;
    private final BedService bedService;

    public AdmissionService(AdmissionRepository admissions, HostellerRepository hostellers,
                           HostelService hostelService, BedService bedService) {
        this.admissions = admissions;
        this.hostellers = hostellers;
        this.hostelService = hostelService;
        this.bedService = bedService;
    }

    @Transactional(readOnly = true)
    public List<Responses.AdmissionView> list(Long ownerId, Long hostelId) {
        hostelService.requireOwnedHostel(ownerId, hostelId);
        return admissions.findAllOwnedByHostel(hostelId, ownerId).stream()
                .map(ResponseMapper::admission).toList();
    }

    @Transactional(readOnly = true)
    public Responses.AdmissionView get(Long ownerId, Long hostelId, Long admissionId) {
        return ResponseMapper.admission(requireOwnedAdmission(ownerId, hostelId, admissionId));
    }

    @Transactional
    public Responses.AdmissionView create(Long ownerId, Long hostelId, Requests.AdmissionCreate request) {
        var hostel = hostelService.requireOwnedHostel(ownerId, hostelId);
        if (hostel.getStatus() != HostelStatus.ACTIVE) {
            throw new ConflictException("HOSTEL_INACTIVE", "An inactive hostel cannot receive new admissions.");
        }
        Hosteller hosteller = hostellers.findByHostellerIdAndOwner_OwnerId(request.hostellerId(), ownerId)
                .orElseThrow(() -> new NotFoundException("Hosteller was not found."));
        Bed bed = bedService.requireOwnedBed(ownerId, hostelId, request.bedId());
        if (hosteller.getStatus() == HostellerStatus.INACTIVE) {
            throw new ConflictException("HOSTELLER_INACTIVE", "An inactive hosteller cannot be admitted.");
        }
        if (bed.getRoom().getStatus() != RoomStatus.ACTIVE) {
            throw new ConflictException("ROOM_INACTIVE", "A room that is inactive or under maintenance cannot receive admissions.");
        }
        if (bed.getStatus() != BedStatus.AVAILABLE) {
            throw new ConflictException("BED_NOT_AVAILABLE", "Only an available bed can receive a new admission.");
        }
        if (admissions.existsByHosteller_HostellerIdAndStatus(hosteller.getHostellerId(), AdmissionStatus.ACTIVE)) {
            throw new ConflictException("HOSTELLER_ALREADY_ADMITTED", "This hosteller already has an active admission.");
        }
        if (admissions.existsByBed_BedIdAndStatus(bed.getBedId(), AdmissionStatus.ACTIVE)) {
            throw new ConflictException("BED_ALREADY_ASSIGNED", "This bed already has an active admission.");
        }
        if (request.expectedVacatingDate() != null && request.expectedVacatingDate().isBefore(request.joiningDate())) {
            throw new BadRequestException("INVALID_ADMISSION_DATES", "Expected vacating date cannot precede joining date.");
        }
        if (request.nextDueDate() != null && request.nextDueDate().isBefore(request.joiningDate())) {
            throw new BadRequestException("INVALID_ADMISSION_DATES", "Next due date cannot precede joining date.");
        }
        Admission admission = new Admission(hosteller, bed, request.joiningDate(),
                request.expectedVacatingDate(), request.monthlyFee(), request.advanceAmount(),
                request.nextDueDate(), trimToNull(request.notes()));
        return ResponseMapper.admission(admissions.save(admission));
    }

    @Transactional
    public Responses.AdmissionView changeStatus(Long ownerId, Long hostelId, Long admissionId,
                                                Requests.AdmissionStatusChange request) {
        Admission admission = requireOwnedAdmission(ownerId, hostelId, admissionId);
        AdmissionStatus current = admission.getStatus();
        AdmissionStatus next = request.status();
        if (!allowedTransition(current, next)) {
            throw new ConflictException("INVALID_ADMISSION_TRANSITION",
                    "Admission status cannot change from " + current + " to " + next + ".");
        }
        LocalDate expectedDate = request.expectedVacatingDate() != null
                ? request.expectedVacatingDate() : admission.getExpectedVacatingDate();
        if (next == AdmissionStatus.VACATING && expectedDate == null) {
            throw new BadRequestException("EXPECTED_VACATING_DATE_REQUIRED",
                    "An expected vacating date is required when an admission starts vacating.");
        }
        if (expectedDate != null && expectedDate.isBefore(admission.getJoiningDate())) {
            throw new BadRequestException("INVALID_ADMISSION_DATES", "Expected vacating date cannot precede joining date.");
        }
        admission.setStatus(next);
        admission.setExpectedVacatingDate(expectedDate);
        if (next == AdmissionStatus.COMPLETED) {
            LocalDate actualDate = request.actualVacatingDate() == null ? LocalDate.now() : request.actualVacatingDate();
            if (actualDate.isBefore(admission.getJoiningDate())) {
                throw new BadRequestException("INVALID_ADMISSION_DATES", "Actual vacating date cannot precede joining date.");
            }
            admission.setActualVacatingDate(actualDate);
        } else if (request.actualVacatingDate() != null) {
            if (request.actualVacatingDate().isBefore(admission.getJoiningDate())) {
                throw new BadRequestException("INVALID_ADMISSION_DATES", "Actual vacating date cannot precede joining date.");
            }
            admission.setActualVacatingDate(request.actualVacatingDate());
        }
        if (request.notes() != null) {
            admission.setNotes(trimToNull(request.notes()));
        }
        return ResponseMapper.admission(admission);
    }

    @Transactional
    public Responses.AdmissionView checkout(Long ownerId, Long hostelId, Long admissionId) {
        Admission admission = requireOwnedAdmission(ownerId, hostelId, admissionId);
        if (admission.getStatus() != AdmissionStatus.ACTIVE && admission.getStatus() != AdmissionStatus.VACATING) {
            throw new ConflictException("ADMISSION_NOT_ACTIVE", "Only an active admission can be checked out.");
        }
        admission.setStatus(AdmissionStatus.COMPLETED);
        admission.setActualVacatingDate(LocalDate.now());
        admission.getHosteller().setStatus(HostellerStatus.INACTIVE);
        return ResponseMapper.admission(admission);
    }

    public Admission requireOwnedAdmission(Long ownerId, Long hostelId, Long admissionId) {
        return admissions.findOwnedAdmission(admissionId, hostelId, ownerId)
                .orElseThrow(() -> new NotFoundException("Admission was not found."));
    }

    private static boolean allowedTransition(AdmissionStatus current, AdmissionStatus next) {
        return switch (current) {
            case ACTIVE -> next == AdmissionStatus.VACATING || next == AdmissionStatus.COMPLETED
                    || next == AdmissionStatus.CANCELLED;
            case VACATING -> next == AdmissionStatus.ACTIVE || next == AdmissionStatus.COMPLETED
                    || next == AdmissionStatus.CANCELLED;
            case COMPLETED, CANCELLED -> false;
        };
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
