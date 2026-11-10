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
import org.hibernate.annotations.JdbcTypeCode;

import java.math.BigDecimal;
import java.sql.Types;

@Entity
@Table(name = "rooms")
public class Room {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "room_id")
    private Long roomId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "hostel_id", nullable = false)
    private Hostel hostel;

    @Column(name = "floor_number", nullable = false)
    @JdbcTypeCode(Types.SMALLINT)
    private Integer floorNumber;

    @Column(name = "floor_name", nullable = false, length = 80)
    private String floorName;

    @Column(name = "room_number", nullable = false, length = 20)
    private String roomNumber;

    @Enumerated(EnumType.STRING)
    @Column(name = "room_type", nullable = false)
    private RoomType roomType;

    @Column(name = "monthly_room_expense", nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlyRoomExpense = BigDecimal.ZERO;

    @Column(name = "layout_x", precision = 6, scale = 2)
    private BigDecimal layoutX;
    @Column(name = "layout_y", precision = 6, scale = 2)
    private BigDecimal layoutY;
    @Column(name = "layout_width", precision = 6, scale = 2)
    private BigDecimal layoutWidth;
    @Column(name = "layout_height", precision = 6, scale = 2)
    private BigDecimal layoutHeight;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private RoomStatus status = RoomStatus.ACTIVE;

    protected Room() { }

    public Room(Hostel hostel, Integer floorNumber, String floorName, String roomNumber,
                RoomType roomType, BigDecimal monthlyRoomExpense, BigDecimal layoutX,
                BigDecimal layoutY, BigDecimal layoutWidth, BigDecimal layoutHeight, RoomStatus status) {
        this.hostel = hostel;
        this.floorNumber = floorNumber;
        this.floorName = floorName;
        this.roomNumber = roomNumber;
        this.roomType = roomType;
        this.monthlyRoomExpense = monthlyRoomExpense;
        this.layoutX = layoutX;
        this.layoutY = layoutY;
        this.layoutWidth = layoutWidth;
        this.layoutHeight = layoutHeight;
        this.status = status;
    }

    public Long getRoomId() { return roomId; }
    public Hostel getHostel() { return hostel; }
    public Integer getFloorNumber() { return floorNumber; }
    public void setFloorNumber(Integer floorNumber) { this.floorNumber = floorNumber; }
    public String getFloorName() { return floorName; }
    public void setFloorName(String floorName) { this.floorName = floorName; }
    public String getRoomNumber() { return roomNumber; }
    public void setRoomNumber(String roomNumber) { this.roomNumber = roomNumber; }
    public RoomType getRoomType() { return roomType; }
    public void setRoomType(RoomType roomType) { this.roomType = roomType; }
    public BigDecimal getMonthlyRoomExpense() { return monthlyRoomExpense; }
    public void setMonthlyRoomExpense(BigDecimal monthlyRoomExpense) { this.monthlyRoomExpense = monthlyRoomExpense; }
    public BigDecimal getLayoutX() { return layoutX; }
    public void setLayoutX(BigDecimal layoutX) { this.layoutX = layoutX; }
    public BigDecimal getLayoutY() { return layoutY; }
    public void setLayoutY(BigDecimal layoutY) { this.layoutY = layoutY; }
    public BigDecimal getLayoutWidth() { return layoutWidth; }
    public void setLayoutWidth(BigDecimal layoutWidth) { this.layoutWidth = layoutWidth; }
    public BigDecimal getLayoutHeight() { return layoutHeight; }
    public void setLayoutHeight(BigDecimal layoutHeight) { this.layoutHeight = layoutHeight; }
    public RoomStatus getStatus() { return status; }
    public void setStatus(RoomStatus status) { this.status = status; }
}
