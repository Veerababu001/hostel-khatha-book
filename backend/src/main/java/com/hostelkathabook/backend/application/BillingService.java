package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Admission;
import com.hostelkathabook.backend.domain.AdmissionStatus;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.domain.BillingCycle;
import com.hostelkathabook.backend.domain.BillingStatus;
import com.hostelkathabook.backend.domain.Payment;
import com.hostelkathabook.backend.domain.PaymentStatus;
import com.hostelkathabook.backend.persistence.BillingCycleRepository;
import com.hostelkathabook.backend.persistence.AdmissionRepository;
import com.hostelkathabook.backend.persistence.PaymentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
public class BillingService {
    private final BillingCycleRepository billingCycles;
    private final PaymentRepository payments;
    private final AdmissionService admissionService;
    private final AdmissionRepository admissions;

    public BillingService(BillingCycleRepository billingCycles, PaymentRepository payments,
                          AdmissionService admissionService, AdmissionRepository admissions) {
        this.billingCycles = billingCycles;
        this.payments = payments;
        this.admissionService = admissionService;
        this.admissions = admissions;
    }

    @Transactional
    public List<Responses.BillingCycleView> listCycles(Long ownerId, Long hostelId, Long admissionId) {
        Admission admission = admissionService.requireOwnedAdmission(ownerId, hostelId, admissionId);
        List<BillingCycle> cycles = billingCycles.findAllOwnedByAdmission(admissionId, hostelId, ownerId);
        cycles.forEach(cycle -> updateCycleStatus(cycle, LocalDate.now()));
        recalculateAdmission(admission, ownerId, hostelId);
        return cycles.stream().map(ResponseMapper::billingCycle).toList();
    }

    @Transactional
    public void refreshHostelState(Long ownerId, Long hostelId) {
        List<Admission> hostelAdmissions = admissions.findAllOwnedByHostel(hostelId, ownerId);
        hostelAdmissions.forEach(admission -> recalculateAdmission(admission, ownerId, hostelId));
    }

    @Transactional
    public Responses.BillingCycleView issueCycle(Long ownerId, Long hostelId, Long admissionId,
                                                 Requests.BillingCycleCreate request) {
        Admission admission = admissionService.requireOwnedAdmission(ownerId, hostelId, admissionId);
        if (admission.getStatus() != AdmissionStatus.ACTIVE && admission.getStatus() != AdmissionStatus.VACATING) {
            throw new ConflictException("ADMISSION_NOT_BILLABLE", "Only active or vacating admissions can be billed.");
        }
        if (request.billingPeriod().getDayOfMonth() != 1) {
            throw new BadRequestException("INVALID_BILLING_PERIOD", "Billing period must be the first day of a month.");
        }
        if (request.dueDate().isBefore(request.billingPeriod())) {
            throw new BadRequestException("INVALID_DUE_DATE", "Due date cannot precede the billing period.");
        }
        if (admission.getMonthlyFee().signum() <= 0) {
            throw new ConflictException("ZERO_MONTHLY_FEE", "A billing cycle cannot be issued for a zero monthly fee.");
        }
        if (billingCycles.existsByAdmission_AdmissionIdAndBillingPeriod(admissionId, request.billingPeriod())) {
            throw new ConflictException("BILLING_CYCLE_EXISTS", "A billing cycle already exists for this admission and month.");
        }
        BillingCycle cycle = new BillingCycle(admission, request.billingPeriod(), request.dueDate(),
                admission.getMonthlyFee());
        if (cycle.getDueDate().isBefore(LocalDate.now())) {
            cycle.setStatus(BillingStatus.OVERDUE);
        }
        BillingCycle saved = billingCycles.save(cycle);
        admission.setNextDueDate(request.dueDate());
        recalculateAdmission(admission, ownerId, hostelId);
        return ResponseMapper.billingCycle(saved);
    }

    @Transactional(readOnly = true)
    public List<Responses.PaymentView> listPayments(Long ownerId, Long hostelId, Long admissionId, Long cycleId) {
        requireOwnedCycle(ownerId, hostelId, admissionId, cycleId, false);
        return payments.findAllOwnedByCycle(cycleId, admissionId, hostelId, ownerId).stream()
                .map(ResponseMapper::payment).toList();
    }

    @Transactional
    public Responses.PaymentView recordPayment(Long ownerId, Long hostelId, Long admissionId, Long cycleId,
                                               Requests.PaymentCreate request) {
        BillingCycle cycle = requireOwnedCycle(ownerId, hostelId, admissionId, cycleId, true);
        BigDecimal balance = cycle.getBalance();
        if (balance.signum() <= 0) {
            throw new ConflictException("BILLING_CYCLE_ALREADY_PAID", "This billing cycle has no balance due.");
        }
        if (request.amount().compareTo(balance) > 0) {
            throw new BadRequestException("PAYMENT_EXCEEDS_BALANCE", "Payment cannot exceed the billing-cycle balance.");
        }
        if (request.paymentDate().isBefore(cycle.getBillingPeriod())) {
            throw new BadRequestException("INVALID_PAYMENT_DATE", "Payment date cannot precede the billing period.");
        }
        Payment payment = new Payment(cycle, request.amount(), request.paymentDate(), request.paymentMethod(),
                trimToNull(request.referenceNumber()), trimToNull(request.notes()));
        cycle.setAmountPaid(cycle.getAmountPaid().add(request.amount()));
        updateCycleStatus(cycle, LocalDate.now());
        payments.save(payment);
        recalculateAdmission(cycle.getAdmission(), ownerId, hostelId);
        return ResponseMapper.payment(payment);
    }

    private BillingCycle requireOwnedCycle(Long ownerId, Long hostelId, Long admissionId, Long cycleId, boolean lock) {
        return (lock
                ? billingCycles.lockOwnedCycle(cycleId, admissionId, hostelId, ownerId)
                : billingCycles.findOwnedCycle(cycleId, admissionId, hostelId, ownerId))
                .orElseThrow(() -> new NotFoundException("Billing cycle was not found."));
    }

    private void recalculateAdmission(Admission admission, Long ownerId, Long hostelId) {
        List<BillingCycle> cycles = billingCycles.findAllOwnedByAdmission(
                admission.getAdmissionId(), hostelId, ownerId);
        LocalDate today = LocalDate.now();
        cycles.forEach(cycle -> updateCycleStatus(cycle, today));

        BigDecimal balance = cycles.stream().map(BillingCycle::getBalance)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        admission.setOutstandingDue(balance);

        boolean hasOverdue = cycles.stream()
                .anyMatch(cycle -> cycle.getBalance().signum() > 0 && cycle.getStatus() == BillingStatus.OVERDUE);
        boolean hasPartialPayment = cycles.stream().anyMatch(cycle -> cycle.getAmountPaid().signum() > 0);
        if (cycles.isEmpty()) {
            admission.setPaymentStatus(PaymentStatus.PENDING);
        } else if (balance.signum() == 0) {
            admission.setPaymentStatus(PaymentStatus.PAID);
        } else if (hasOverdue) {
            admission.setPaymentStatus(PaymentStatus.OVERDUE);
        } else if (hasPartialPayment) {
            admission.setPaymentStatus(PaymentStatus.PARTIALLY_PAID);
        } else {
            admission.setPaymentStatus(PaymentStatus.PENDING);
        }

        if (admission.getStatus() == AdmissionStatus.ACTIVE || admission.getStatus() == AdmissionStatus.VACATING) {
            if (hasOverdue) {
                admission.getBed().setStatus(BedStatus.PAYMENT_OVERDUE);
            } else if (admission.getStatus() == AdmissionStatus.VACATING) {
                admission.getBed().setStatus(BedStatus.VACATING_SOON);
            } else {
                admission.getBed().setStatus(BedStatus.OCCUPIED);
            }
        }
    }

    private static void updateCycleStatus(BillingCycle cycle, LocalDate today) {
        if (cycle.getBalance().signum() == 0) {
            cycle.setStatus(BillingStatus.PAID);
        } else if (cycle.getDueDate().isBefore(today)) {
            cycle.setStatus(BillingStatus.OVERDUE);
        } else if (cycle.getAmountPaid().signum() > 0) {
            cycle.setStatus(BillingStatus.PARTIALLY_PAID);
        } else {
            cycle.setStatus(BillingStatus.PENDING);
        }
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
