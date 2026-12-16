package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.AdmissionStatus;
import com.hostelkathabook.backend.domain.Bed;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.Room;
import com.hostelkathabook.backend.persistence.AdmissionRepository;
import com.hostelkathabook.backend.persistence.BedRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class BedService {
    private final BedRepository beds;
    private final AdmissionRepository admissions;
    private final RoomService roomService;

    public BedService(BedRepository beds, AdmissionRepository admissions, RoomService roomService) {
        this.beds = beds;
        this.admissions = admissions;
        this.roomService = roomService;
    }

    @Transactional(readOnly = true)
    public List<Responses.BedView> list(Long ownerId, Long hostelId, Long roomId) {
        roomService.requireOwnedRoom(ownerId, hostelId, roomId);
        return beds.findAllOwnedByRoom(roomId, hostelId, ownerId).stream().map(ResponseMapper::bed).toList();
    }

    @Transactional(readOnly = true)
    public Responses.BedView get(Long ownerId, Long hostelId, Long bedId) {
        return ResponseMapper.bed(requireOwnedBed(ownerId, hostelId, bedId));
    }

    @Transactional
    public Responses.BedView create(Long ownerId, Long hostelId, Long roomId, Requests.BedSave request) {
        Room room = roomService.requireOwnedRoom(ownerId, hostelId, roomId);
        ensureManualStatus(request.status());
        if (beds.existsByRoom_RoomIdAndBedNumberIgnoreCase(roomId, request.bedNumber().trim())) {
            throw new ConflictException("BED_NUMBER_EXISTS", "This bed number already exists in the room.");
        }
        return ResponseMapper.bed(beds.save(new Bed(room, request.bedNumber().trim(),
                request.status(), trimToNull(request.notes()))));
    }

    @Transactional
    public Responses.BedView update(Long ownerId, Long hostelId, Long bedId, Requests.BedSave request) {
        Bed bed = requireOwnedBed(ownerId, hostelId, bedId);
        ensureManualStatus(request.status());
        boolean hasCurrentAdmission = admissions.existsByBed_BedIdAndStatus(bedId, AdmissionStatus.ACTIVE)
                || admissions.existsByBed_BedIdAndStatus(bedId, AdmissionStatus.VACATING);
        if (hasCurrentAdmission) {
            throw new ConflictException("BED_HAS_CURRENT_ADMISSION", "Change the admission status before editing this bed.");
        }
        if (!bed.getBedNumber().equalsIgnoreCase(request.bedNumber().trim())
                && beds.existsByRoom_RoomIdAndBedNumberIgnoreCase(bed.getRoom().getRoomId(), request.bedNumber().trim())) {
            throw new ConflictException("BED_NUMBER_EXISTS", "This bed number already exists in the room.");
        }
        bed.setBedNumber(request.bedNumber().trim());
        bed.setStatus(request.status());
        bed.setNotes(trimToNull(request.notes()));
        return ResponseMapper.bed(bed);
    }

    @Transactional
    public void delete(Long ownerId, Long hostelId, Long bedId) {
        Bed bed = requireOwnedBed(ownerId, hostelId, bedId);
        if (admissions.existsByBed_BedIdAndStatus(bedId, AdmissionStatus.ACTIVE)
                || admissions.existsByBed_BedIdAndStatus(bedId, AdmissionStatus.VACATING)) {
            throw new ConflictException("BED_HAS_CURRENT_ADMISSION", "A bed with a current admission cannot be deleted.");
        }
        beds.delete(bed);
    }

    public Bed requireOwnedBed(Long ownerId, Long hostelId, Long bedId) {
        return beds.findOwnedBed(bedId, hostelId, ownerId)
                .orElseThrow(() -> new NotFoundException("Bed was not found."));
    }

    private static void ensureManualStatus(BedStatus status) {
        if (status != BedStatus.AVAILABLE && status != BedStatus.UNDER_MAINTENANCE) {
            throw new BadRequestException("BED_STATUS_MANAGED_BY_ADMISSIONS",
                    "Occupied, vacating, and overdue bed statuses are maintained by admission and billing rules.");
        }
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
