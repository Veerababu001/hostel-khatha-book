package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.domain.HostellerStatus;
import com.hostelkathabook.backend.domain.RoomStatus;
import com.hostelkathabook.backend.persistence.HostellerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class InitialOwnerSetupService {
    private final HostelService hostelService;
    private final RoomService roomService;
    private final BedService bedService;
    private final HostellerService hostellerService;
    private final AdmissionService admissionService;
    private final HostellerRepository hostellers;

    public InitialOwnerSetupService(HostelService hostelService, RoomService roomService, BedService bedService,
                                    HostellerService hostellerService, AdmissionService admissionService,
                                    HostellerRepository hostellers) {
        this.hostelService = hostelService;
        this.roomService = roomService;
        this.bedService = bedService;
        this.hostellerService = hostellerService;
        this.admissionService = admissionService;
        this.hostellers = hostellers;
    }

    @Transactional
    public void complete(Long ownerId, Requests.InitialOwnerSetup request) {
        if (request.hostellers() != null && request.hostellers().size() > 500) {
            throw new BadRequestException("IMPORT_TOO_LARGE", "Set up no more than 500 hostellers at a time.");
        }

        Map<String, Long> bedIds = new HashMap<>();
        List<Responses.HostelView> createdHostels = new ArrayList<>();
        for (int hostelIndex = 0; hostelIndex < request.hostels().size(); hostelIndex++) {
            Requests.InitialHostel hostelRequest = request.hostels().get(hostelIndex);
            Responses.HostelView hostel = hostelService.create(ownerId, new Requests.HostelSave(
                    hostelRequest.hostelName(), hostelRequest.location(), hostelRequest.addressLine(),
                    hostelRequest.city(), null, null, null, null, null, null,
                    hostelRequest.monthlyFoodExpense(), HostelStatus.ACTIVE, null));
            createdHostels.add(hostel);

            Set<String> roomNumbers = new HashSet<>();
            for (Requests.InitialRoom roomRequest : hostelRequest.rooms()) {
                String normalizedRoom = normalize(roomRequest.roomNumber());
                if (!roomNumbers.add(normalizedRoom)) {
                    throw new ConflictException("ROOM_NUMBER_EXISTS", "Room numbers must be unique within each hostel.");
                }
                Responses.RoomView room = roomService.create(ownerId, hostel.hostelId(), new Requests.RoomSave(
                        roomRequest.floorNumber(), roomRequest.floorName(), roomRequest.roomNumber(),
                        roomRequest.roomType(), roomRequest.monthlyRoomExpense(), null, null,
                        null, null, RoomStatus.ACTIVE));
                Set<String> bedNumbers = new HashSet<>();
                for (String bedNumber : roomRequest.bedNumbers()) {
                    String normalizedBed = normalize(bedNumber);
                    if (!bedNumbers.add(normalizedBed)) {
                        throw new ConflictException("BED_NUMBER_EXISTS", "Bed numbers must be unique within each room.");
                    }
                    Responses.BedView bed = bedService.create(ownerId, hostel.hostelId(), room.roomId(),
                            new Requests.BedSave(bedNumber, BedStatus.AVAILABLE, null));
                    bedIds.put(bedKey(hostelIndex, roomRequest.roomNumber(), bedNumber), bed.bedId());
                }
            }
        }

        Set<String> hostellerPhones = new HashSet<>();
        Set<Long> assignedBedIds = new HashSet<>();
        for (Requests.InitialHosteller person : request.hostellers() == null ? List.<Requests.InitialHosteller>of() : request.hostellers()) {
            if (person.hostelIndex() >= createdHostels.size()) {
                throw new BadRequestException("INVALID_HOSTEL_ASSIGNMENT", "Choose a hostel for every hosteller.");
            }
            String phone = person.phone().trim();
            if (!hostellerPhones.add(normalize(phone)) || hostellers.existsByOwner_OwnerIdAndPhone(ownerId, phone)) {
                throw new ConflictException("HOSTELLER_PHONE_EXISTS", "A hosteller phone number is duplicated or already belongs to this owner.");
            }
            Long bedId = bedIds.get(bedKey(person.hostelIndex(), person.roomNumber(), person.bedNumber()));
            if (bedId == null) {
                throw new BadRequestException("INVALID_BED_ASSIGNMENT", "Each hosteller must be assigned to a bed in the selected room.");
            }
            if (!assignedBedIds.add(bedId)) {
                throw new ConflictException("BED_ASSIGNED_TWICE", "Assign a different bed to each hosteller.");
            }
        }

        if (request.hostellers() != null) {
            for (Requests.InitialHosteller person : request.hostellers()) {
                Responses.HostellerView hosteller = hostellerService.create(ownerId, new Requests.HostellerSave(
                        person.fullName(), person.phone(), person.email(), null,
                        person.emergencyContactName(), person.emergencyContactPhone(),
                        person.identityDocumentType(), person.identityDocumentNumber(), HostellerStatus.ACTIVE));
                Long bedId = bedIds.get(bedKey(person.hostelIndex(), person.roomNumber(), person.bedNumber()));
                admissionService.create(ownerId, createdHostels.get(person.hostelIndex()).hostelId(),
                        new Requests.AdmissionCreate(hosteller.hostellerId(), bedId, person.joiningDate(),
                                person.expectedVacatingDate(), person.monthlyFee(), person.advanceAmount(),
                                person.nextDueDate(), person.notes()));
            }
        }
    }

    private static String bedKey(int hostelIndex, String roomNumber, String bedNumber) {
        return hostelIndex + ":" + normalize(roomNumber) + ":" + normalize(bedNumber);
    }

    private static String normalize(String value) {
        return value == null ? "" : value.trim().toLowerCase(Locale.ROOT);
    }
}
