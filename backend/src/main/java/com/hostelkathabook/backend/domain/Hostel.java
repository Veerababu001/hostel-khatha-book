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

@Entity
@Table(name = "hostels")
public class Hostel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "hostel_id")
    private Long hostelId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "owner_id", nullable = false)
    private Owner owner;

    @Column(name = "hostel_name", nullable = false, length = 150)
    private String hostelName;

    @Column(nullable = false, length = 255)
    private String location;

    @Column(name = "address_line", length = 255)
    private String addressLine;

    @Column(length = 100)
    private String city;

    @Column(name = "address_line_2", length = 255)
    private String addressLine2;

    @Column(length = 20)
    private String pincode;

    @Column(length = 100)
    private String state;

    @Column(length = 100)
    private String country;

    @Column(name = "location_url", length = 500)
    private String locationUrl;

    @Column(name = "image_url", length = 500)
    private String imageUrl;

    @Column(name = "elevation_design", nullable = false, length = 30)
    private String elevationDesign = "courtyard";

    @Column(name = "monthly_food_expense", nullable = false, precision = 12, scale = 2)
    private BigDecimal monthlyFoodExpense = BigDecimal.ZERO;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private HostelStatus status = HostelStatus.ACTIVE;

    protected Hostel() { }

    public Hostel(Owner owner, String hostelName, String location, String addressLine, String city,
                  String imageUrl, BigDecimal monthlyFoodExpense, HostelStatus status) {
        this.owner = owner;
        this.hostelName = hostelName;
        this.location = location;
        this.addressLine = addressLine;
        this.city = city;
        this.imageUrl = imageUrl;
        this.monthlyFoodExpense = monthlyFoodExpense;
        this.status = status;
    }

    public Long getHostelId() { return hostelId; }
    public Owner getOwner() { return owner; }
    public String getHostelName() { return hostelName; }
    public void setHostelName(String hostelName) { this.hostelName = hostelName; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getAddressLine() { return addressLine; }
    public void setAddressLine(String addressLine) { this.addressLine = addressLine; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public String getAddressLine2() { return addressLine2; }
    public void setAddressLine2(String addressLine2) { this.addressLine2 = addressLine2; }
    public String getPincode() { return pincode; }
    public void setPincode(String pincode) { this.pincode = pincode; }
    public String getState() { return state; }
    public void setState(String state) { this.state = state; }
    public String getCountry() { return country; }
    public void setCountry(String country) { this.country = country; }
    public String getLocationUrl() { return locationUrl; }
    public void setLocationUrl(String locationUrl) { this.locationUrl = locationUrl; }
    public String getImageUrl() { return imageUrl; }
    public void setImageUrl(String imageUrl) { this.imageUrl = imageUrl; }
    public String getElevationDesign() { return elevationDesign; }
    public void setElevationDesign(String elevationDesign) { this.elevationDesign = elevationDesign; }
    public BigDecimal getMonthlyFoodExpense() { return monthlyFoodExpense; }
    public void setMonthlyFoodExpense(BigDecimal monthlyFoodExpense) { this.monthlyFoodExpense = monthlyFoodExpense; }
    public HostelStatus getStatus() { return status; }
    public void setStatus(HostelStatus status) { this.status = status; }
}
