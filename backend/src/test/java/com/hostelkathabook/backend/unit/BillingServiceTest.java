package com.hostelkathabook.backend.unit;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.application.AdmissionService;
import com.hostelkathabook.backend.application.BillingService;
import com.hostelkathabook.backend.domain.*;
import com.hostelkathabook.backend.persistence.AdmissionRepository;
import com.hostelkathabook.backend.persistence.BillingCycleRepository;
import com.hostelkathabook.backend.persistence.PaymentRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillingServiceTest {
    @Mock private BillingCycleRepository billingCycles;
    @Mock private PaymentRepository payments;
    @Mock private AdmissionService admissionService;
    @Mock private AdmissionRepository admissions;
    @InjectMocks private BillingService service;

    private final LocalDate today = LocalDate.now();
    private final LocalDate month = today.withDayOfMonth(1);
    private Admission admission;
    private BillingCycle cycle;

    @BeforeEach
    void setUp() {
        Owner owner = new Owner("Owner", "owner@example.test", "+919876500001", "hash");
        Hostel hostel = new Hostel(owner, "Hostel", "City", null, null, null, BigDecimal.ZERO, HostelStatus.ACTIVE);
        Room room = new Room(hostel, 1, "First", "101", RoomType.DOUBLE, BigDecimal.ZERO,
                null, null, null, null, RoomStatus.ACTIVE);
        Hosteller hosteller = new Hosteller(owner, "Student", "+919876500002", null, null, null, null, null, null,
                HostellerStatus.ACTIVE);
        admission = new Admission(hosteller, new Bed(room, "A", BedStatus.OCCUPIED, null), month, null,
                new BigDecimal("6000"), BigDecimal.ZERO, null, null);
        cycle = new BillingCycle(admission, month, today.plusDays(5), new BigDecimal("6000"));
    }

    private void pay(String amount) {
        service.recordPayment(1L, 2L, 3L, 4L, new Requests.PaymentCreate(
                new BigDecimal(amount), today, PaymentMethod.UPI, null, null));
    }

    private void givenCycle() {
        when(billingCycles.lockOwnedCycle(4L, 3L, 2L, 1L)).thenReturn(Optional.of(cycle));
    }

    @Test
    void partPayment_thenFullPayment_updatesBalance() {
        givenCycle();
        when(billingCycles.findAllOwnedByAdmission(any(), any(), any())).thenReturn(List.of(cycle));

        pay("2000");
        assertThat(cycle.getStatus()).isEqualTo(BillingStatus.PARTIALLY_PAID);
        assertThat(admission.getOutstandingDue()).isEqualByComparingTo("4000");

        pay("4000");
        assertThat(cycle.getStatus()).isEqualTo(BillingStatus.PAID);
        assertThat(admission.getPaymentStatus()).isEqualTo(PaymentStatus.PAID);
    }

    @Test
    void paymentAboveBalance_isRejectedAndNotSaved() {
        givenCycle();

        assertThatThrownBy(() -> pay("6000.01"))
                .hasFieldOrPropertyWithValue("code", "PAYMENT_EXCEEDS_BALANCE");
        verify(payments, never()).save(any());
    }

    @Test
    void alreadyPaidCycle_rejectsAnotherPayment() {
        givenCycle();
        cycle.setAmountPaid(new BigDecimal("6000"));

        assertThatThrownBy(() -> pay("1"))
                .hasFieldOrPropertyWithValue("code", "BILLING_CYCLE_ALREADY_PAID");
    }

    @Test
    void duplicateMonth_isRejected() {
        when(admissionService.requireOwnedAdmission(1L, 2L, 3L)).thenReturn(admission);
        when(billingCycles.existsByAdmission_AdmissionIdAndBillingPeriod(3L, month)).thenReturn(true);

        assertThatThrownBy(() -> service.issueCycle(1L, 2L, 3L,
                new Requests.BillingCycleCreate(month, today.plusDays(5))))
                .hasFieldOrPropertyWithValue("code", "BILLING_CYCLE_EXISTS");
        verify(billingCycles, never()).save(any());
    }
}