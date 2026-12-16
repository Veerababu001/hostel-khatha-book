package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Bed;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface BedRepository extends JpaRepository<Bed, Long> {
    @Query("select b from Bed b where b.room.roomId = :roomId and b.room.hostel.hostelId = :hostelId and b.room.hostel.owner.ownerId = :ownerId order by b.bedNumber")
    List<Bed> findAllOwnedByRoom(@Param("roomId") Long roomId, @Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    @Query("select b from Bed b where b.bedId = :bedId and b.room.hostel.hostelId = :hostelId and b.room.hostel.owner.ownerId = :ownerId")
    Optional<Bed> findOwnedBed(@Param("bedId") Long bedId, @Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    @Query("select b from Bed b where b.room.hostel.hostelId = :hostelId and b.room.hostel.owner.ownerId = :ownerId")
    List<Bed> findAllOwnedByHostel(@Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    @Query("select b from Bed b where b.room.hostel.hostelId = :hostelId")
    List<Bed> findAllByHostel(@Param("hostelId") Long hostelId);

    long countByRoom_RoomId(Long roomId);
    boolean existsByRoom_RoomIdAndBedNumberIgnoreCase(Long roomId, String bedNumber);
}
