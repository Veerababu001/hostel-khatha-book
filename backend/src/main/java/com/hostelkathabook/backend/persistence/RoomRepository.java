package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Room;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.math.BigDecimal;

public interface RoomRepository extends JpaRepository<Room, Long> {
    @Query("select r from Room r where r.hostel.hostelId = :hostelId and r.hostel.owner.ownerId = :ownerId order by r.floorNumber, r.roomNumber")
    List<Room> findAllOwnedByHostel(@Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    @Query("select r from Room r where r.roomId = :roomId and r.hostel.hostelId = :hostelId and r.hostel.owner.ownerId = :ownerId")
    Optional<Room> findOwnedRoom(@Param("roomId") Long roomId, @Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    boolean existsByHostel_HostelIdAndRoomNumberIgnoreCase(Long hostelId, String roomNumber);

    @Query("select coalesce(sum(r.monthlyRoomExpense), 0.00) from Room r where r.hostel.hostelId = :hostelId and r.hostel.owner.ownerId = :ownerId")
    BigDecimal sumRecurringRoomExpenses(@Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    @Query("select coalesce(sum(r.monthlyRoomExpense), 0.00) from Room r where r.hostel.hostelId = :hostelId")
    BigDecimal sumHostelRecurringRoomExpenses(@Param("hostelId") Long hostelId);
}
