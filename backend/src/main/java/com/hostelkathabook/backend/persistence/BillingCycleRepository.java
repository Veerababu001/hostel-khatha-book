package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.BillingCycle;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import jakarta.persistence.LockModeType;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface BillingCycleRepository extends JpaRepository<BillingCycle, Long> {
    @Query("select c from BillingCycle c where c.admission.admissionId = :admissionId and c.admission.bed.room.hostel.hostelId = :hostelId and c.admission.bed.room.hostel.owner.ownerId = :ownerId order by c.billingPeriod desc")
    List<BillingCycle> findAllOwnedByAdmission(@Param("admissionId") Long admissionId,
                                               @Param("hostelId") Long hostelId,
                                               @Param("ownerId") Long ownerId);

    @Query("select c from BillingCycle c where c.billingCycleId = :cycleId and c.admission.admissionId = :admissionId and c.admission.bed.room.hostel.hostelId = :hostelId and c.admission.bed.room.hostel.owner.ownerId = :ownerId")
    Optional<BillingCycle> findOwnedCycle(@Param("cycleId") Long cycleId,
                                          @Param("admissionId") Long admissionId,
                                          @Param("hostelId") Long hostelId,
                                          @Param("ownerId") Long ownerId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select c from BillingCycle c where c.billingCycleId = :cycleId and c.admission.admissionId = :admissionId and c.admission.bed.room.hostel.hostelId = :hostelId and c.admission.bed.room.hostel.owner.ownerId = :ownerId")
    Optional<BillingCycle> lockOwnedCycle(@Param("cycleId") Long cycleId,
                                          @Param("admissionId") Long admissionId,
                                          @Param("hostelId") Long hostelId,
                                          @Param("ownerId") Long ownerId);

    boolean existsByAdmission_AdmissionIdAndBillingPeriod(Long admissionId, LocalDate billingPeriod);
}
