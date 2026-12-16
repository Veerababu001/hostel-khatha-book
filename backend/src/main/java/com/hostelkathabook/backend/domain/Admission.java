package com.hostelkathabook.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;

import java.math.BigDecimal;
import java.time.LocalDate;

@Entity
@Table(name = "admissions")
public class Admission {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "admission_id")
    private Long admissionId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hosteller_id", nullable = false)
    private Hosteller hosteller;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "bed_id", nullable = false)
    private Bed bed;

    @Enumerated(EnumType.STRING)
    @Column(name = "admission_status", nullable = false)
    private AdmissionStatus status = AdmissionStatus.ACTIVE;

    @Column(name = "joining_date", nullable = false)
    private LocalDate joiningDate;
    @Column(name = "expected_vacating_date")
    private LocalDate expectedVacatingDate;
    @Column(name = "actual_vacating_date")
    private LocalDate actualVacatingDate;
    @Column(name = "monthly_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlyFee;
    @Column(name = "advance_amount", nullable = false, precision = 12, scale = 2)
    private BigDecimal advanceAmount = BigDecimal.ZERO;
    @Column(name = "outstanding_due", nullable = false, precision = 12, scale = 2)
    private BigDecimal outstandingDue = BigDecimal.ZERO;
    @Column(name = "next_due_date")
    private LocalDate nextDueDate;
    @Enumerated(EnumType.STRING)
    @Column(name = "payment_status", nullable = false)
    private PaymentStatus paymentStatus = PaymentStatus.PENDING;
    @Column(length = 500)
    private String notes;

    protected Admission() { }

    public Admission(Hosteller hosteller, Bed bed, LocalDate joiningDate, LocalDate expectedVacatingDate,
                     BigDecimal monthlyFee, BigDecimal advanceAmount, LocalDate nextDueDate, String notes) {
        this.hosteller = hosteller;
        this.bed = bed;
        this.joiningDate = joiningDate;
        this.expectedVacatingDate = expectedVacatingDate;
        this.monthlyFee = monthlyFee;
        this.advanceAmount = advanceAmount;
        this.outstandingDue = BigDecimal.ZERO;
        this.nextDueDate = nextDueDate;
        this.paymentStatus = PaymentStatus.PENDING;
        this.status = AdmissionStatus.ACTIVE;
        this.notes = notes;
    }

    public Long getAdmissionId() { return admissionId; }
    public Hosteller getHosteller() { return hosteller; }
    public Bed getBed() { return bed; }
    public AdmissionStatus getStatus() { return status; }
    public void setStatus(AdmissionStatus status) { this.status = status; }
    public LocalDate getJoiningDate() { return joiningDate; }
    public LocalDate getExpectedVacatingDate() { return expectedVacatingDate; }
    public void setExpectedVacatingDate(LocalDate expectedVacatingDate) { this.expectedVacatingDate = expectedVacatingDate; }
    public LocalDate getActualVacatingDate() { return actualVacatingDate; }
    public void setActualVacatingDate(LocalDate actualVacatingDate) { this.actualVacatingDate = actualVacatingDate; }
    public BigDecimal getMonthlyFee() { return monthlyFee; }
    public void setMonthlyFee(BigDecimal monthlyFee) { this.monthlyFee = monthlyFee; }
    public BigDecimal getAdvanceAmount() { return advanceAmount; }
    public BigDecimal getOutstandingDue() { return outstandingDue; }
    public void setOutstandingDue(BigDecimal outstandingDue) { this.outstandingDue = outstandingDue; }
    public LocalDate getNextDueDate() { return nextDueDate; }
    public void setNextDueDate(LocalDate nextDueDate) { this.nextDueDate = nextDueDate; }
    public PaymentStatus getPaymentStatus() { return paymentStatus; }
    public void setPaymentStatus(PaymentStatus paymentStatus) { this.paymentStatus = paymentStatus; }
    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
