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
@Table(name = "billing_cycles")
public class BillingCycle {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "billing_cycle_id")
    private Long billingCycleId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "admission_id", nullable = false)
    private Admission admission;

    @Column(name = "billing_period", nullable = false)
    private LocalDate billingPeriod;
    @Column(name = "due_date", nullable = false)
    private LocalDate dueDate;
    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;
    @Column(name = "amount_paid", nullable = false, precision = 12, scale = 2)
    private BigDecimal amountPaid = BigDecimal.ZERO;
    @Enumerated(EnumType.STRING)
    @Column(name = "billing_status", nullable = false)
    private BillingStatus status = BillingStatus.PENDING;

    protected BillingCycle() { }

    public BillingCycle(Admission admission, LocalDate billingPeriod, LocalDate dueDate, BigDecimal amount) {
        this.admission = admission;
        this.billingPeriod = billingPeriod;
        this.dueDate = dueDate;
        this.amount = amount;
        this.amountPaid = BigDecimal.ZERO;
        this.status = BillingStatus.PENDING;
    }

    public Long getBillingCycleId() { return billingCycleId; }
    public Admission getAdmission() { return admission; }
    public LocalDate getBillingPeriod() { return billingPeriod; }
    public LocalDate getDueDate() { return dueDate; }
    public BigDecimal getAmount() { return amount; }
    public BigDecimal getAmountPaid() { return amountPaid; }
    public void setAmountPaid(BigDecimal amountPaid) { this.amountPaid = amountPaid; }
    public BillingStatus getStatus() { return status; }
    public void setStatus(BillingStatus status) { this.status = status; }
    public BigDecimal getBalance() { return amount.subtract(amountPaid); }
}
