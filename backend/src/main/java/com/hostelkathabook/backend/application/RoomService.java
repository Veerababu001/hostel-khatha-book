package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.domain.Room;
import com.hostelkathabook.backend.domain.HostelStatus;
import com.hostelkathabook.backend.persistence.BedRepository;
import com.hostelkathabook.backend.persistence.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class RoomService {
    private final RoomRepository rooms;
    private final BedRepository beds;
    private final HostelService hostelService;

    public RoomService(RoomRepository rooms, BedRepository beds, HostelService hostelService) {
        this.rooms = rooms;
        this.beds = beds;
        this.hostelService = hostelService;
    }

    @Transactional(readOnly = true)
    public List<Responses.RoomView> list(Long ownerId, Long hostelId) {
        hostelService.requireOwnedHostel(ownerId, hostelId);
        return rooms.findAllOwnedByHostel(hostelId, ownerId).stream().map(this::view).toList();
    }

    @Transactional(readOnly = true)
    public Responses.RoomView get(Long ownerId, Long hostelId, Long roomId) {
        return view(requireOwnedRoom(ownerId, hostelId, roomId));
    }

    @Transactional
    public Responses.RoomView create(Long ownerId, Long hostelId, Requests.RoomSave request) {
        Hostel hostel = hostelService.requireOwnedHostel(ownerId, hostelId);
        if (hostel.getStatus() != HostelStatus.ACTIVE) {
            throw new ConflictException("HOSTEL_INACTIVE", "Rooms cannot be added to an inactive hostel.");
        }
        if (rooms.existsByHostel_HostelIdAndRoomNumberIgnoreCase(hostelId, request.roomNumber().trim())) {
            throw new ConflictException("ROOM_NUMBER_EXISTS", "This room number already exists in the hostel.");
        }
        Room room = new Room(hostel, request.floorNumber(), request.floorName().trim(), request.roomNumber().trim(),
                request.roomType(), request.monthlyRoomExpense(), request.layoutX(), request.layoutY(),
                request.layoutWidth(), request.layoutHeight(), request.status());
        return view(rooms.save(room));
    }

    @Transactional
    public Responses.RoomView update(Long ownerId, Long hostelId, Long roomId, Requests.RoomSave request) {
        Room room = requireOwnedRoom(ownerId, hostelId, roomId);
        String number = request.roomNumber().trim();
        if (!room.getRoomNumber().equalsIgnoreCase(number)
                && rooms.existsByHostel_HostelIdAndRoomNumberIgnoreCase(hostelId, number)) {
            throw new ConflictException("ROOM_NUMBER_EXISTS", "This room number already exists in the hostel.");
        }
        room.setFloorNumber(request.floorNumber());
        room.setFloorName(request.floorName().trim());
        room.setRoomNumber(number);
        room.setRoomType(request.roomType());
        room.setMonthlyRoomExpense(request.monthlyRoomExpense());
        room.setLayoutX(request.layoutX());
        room.setLayoutY(request.layoutY());
        room.setLayoutWidth(request.layoutWidth());
        room.setLayoutHeight(request.layoutHeight());
        room.setStatus(request.status());
        return view(room);
    }

    @Transactional
    public void delete(Long ownerId, Long hostelId, Long roomId) {
        rooms.delete(requireOwnedRoom(ownerId, hostelId, roomId));
    }

    public Room requireOwnedRoom(Long ownerId, Long hostelId, Long roomId) {
        return rooms.findOwnedRoom(roomId, hostelId, ownerId)
                .orElseThrow(() -> new NotFoundException("Room was not found."));
    }

    private Responses.RoomView view(Room room) {
        return ResponseMapper.room(room, beds.countByRoom_RoomId(room.getRoomId()));
    }
}
