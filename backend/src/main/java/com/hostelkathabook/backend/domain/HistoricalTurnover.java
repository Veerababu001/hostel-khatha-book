package com.hostelkathabook.backend.domain;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.UniqueConstraint;
import org.hibernate.annotations.JdbcTypeCode;

import java.math.BigDecimal;
import java.sql.Types;

@Entity
@Table(name = "historical_turnovers", uniqueConstraints =
        @UniqueConstraint(name = "uk_historical_turnovers_hostel_year", columnNames = {"hostel_id", "turnover_year"}))
public class HistoricalTurnover {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "historical_turnover_id")
    private Long historicalTurnoverId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hostel_id", nullable = false)
    private Hostel hostel;

    @Column(name = "turnover_year", nullable = false)
    @JdbcTypeCode(Types.SMALLINT)
    private Integer turnoverYear;

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal amount;

    protected HistoricalTurnover() { }

    public HistoricalTurnover(Hostel hostel, Integer turnoverYear, BigDecimal amount) {
        this.hostel = hostel;
        this.turnoverYear = turnoverYear;
        this.amount = amount;
    }

    public Long getHistoricalTurnoverId() { return historicalTurnoverId; }
    public Hostel getHostel() { return hostel; }
    public Integer getTurnoverYear() { return turnoverYear; }
    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }
}
