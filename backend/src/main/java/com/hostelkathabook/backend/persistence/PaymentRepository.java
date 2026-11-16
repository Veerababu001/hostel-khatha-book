package com.hostelkathabook.backend.persistence;

import com.hostelkathabook.backend.domain.Payment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public interface PaymentRepository extends JpaRepository<Payment, Long> {
    @Query("select p from Payment p where p.billingCycle.billingCycleId = :cycleId and p.billingCycle.admission.admissionId = :admissionId and p.billingCycle.admission.bed.room.hostel.hostelId = :hostelId and p.billingCycle.admission.bed.room.hostel.owner.ownerId = :ownerId order by p.paymentDate desc, p.paymentId desc")
    List<Payment> findAllOwnedByCycle(@Param("cycleId") Long cycleId,
                                      @Param("admissionId") Long admissionId,
                                      @Param("hostelId") Long hostelId,
                                      @Param("ownerId") Long ownerId);

    @Query("select coalesce(sum(p.amount), 0.00) from Payment p where p.billingCycle.admission.bed.room.hostel.hostelId = :hostelId and p.billingCycle.admission.bed.room.hostel.owner.ownerId = :ownerId and p.paymentDate between :fromDate and :toDate")
    BigDecimal sumOwnedPayments(@Param("hostelId") Long hostelId,
                                @Param("ownerId") Long ownerId,
                                @Param("fromDate") LocalDate fromDate,
                                @Param("toDate") LocalDate toDate);

    @Query("select coalesce(sum(c.amountPaid), 0.00) from BillingCycle c "
            + "where c.admission.bed.room.hostel.hostelId = :hostelId "
            + "and c.admission.bed.room.hostel.owner.ownerId = :ownerId "
            + "and c.dueDate between :fromDate and :toDate and c.amountPaid > 0 "
            + "and not exists (select p.paymentId from Payment p where p.billingCycle = c)")
    BigDecimal sumOwnedLegacyCollected(@Param("hostelId") Long hostelId,
                                       @Param("ownerId") Long ownerId,
                                       @Param("fromDate") LocalDate fromDate,
                                       @Param("toDate") LocalDate toDate);

    @Query("select coalesce(sum(p.amount), 0.00) from Payment p where p.billingCycle.admission.bed.room.hostel.hostelId = :hostelId and p.paymentDate between :fromDate and :toDate")
    BigDecimal sumHostelPayments(@Param("hostelId") Long hostelId,
                                 @Param("fromDate") LocalDate fromDate,
                                 @Param("toDate") LocalDate toDate);
}
