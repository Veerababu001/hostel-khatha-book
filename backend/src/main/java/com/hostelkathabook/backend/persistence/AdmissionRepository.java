package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Admission;
import com.hostelkathabook.backend.domain.AdmissionStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface AdmissionRepository extends JpaRepository<Admission, Long> {
    @Query("select a from Admission a where a.bed.room.hostel.hostelId = :hostelId and a.bed.room.hostel.owner.ownerId = :ownerId order by a.joiningDate desc")
    List<Admission> findAllOwnedByHostel(@Param("hostelId") Long hostelId, @Param("ownerId") Long ownerId);

    @Query("select a from Admission a where a.admissionId = :admissionId and a.bed.room.hostel.hostelId = :hostelId and a.bed.room.hostel.owner.ownerId = :ownerId")
    Optional<Admission> findOwnedAdmission(@Param("admissionId") Long admissionId,
                                           @Param("hostelId") Long hostelId,
                                           @Param("ownerId") Long ownerId);

    boolean existsByHosteller_HostellerIdAndStatus(Long hostellerId, AdmissionStatus status);
    boolean existsByBed_BedIdAndStatus(Long bedId, AdmissionStatus status);
}
