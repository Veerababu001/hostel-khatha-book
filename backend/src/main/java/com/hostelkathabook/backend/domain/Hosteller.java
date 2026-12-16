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

@Entity
@Table(name = "hostellers")
public class Hosteller {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "hosteller_id")
    private Long hostellerId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner_id")
    private Owner owner;

    @Column(name = "full_name", nullable = false, length = 120)
    private String fullName;
    @Column(nullable = false, length = 20)
    private String phone;
    @Column(length = 160)
    private String email;
    @Column(name = "profile_image_url", length = 500)
    private String profileImageUrl;
    @Column(name = "emergency_contact_name", length = 120)
    private String emergencyContactName;
    @Column(name = "emergency_contact_phone", length = 20)
    private String emergencyContactPhone;
    @Column(name = "identity_document_type", length = 50)
    private String identityDocumentType;
    @Column(name = "identity_document_number", length = 100)
    private String identityDocumentNumber;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private HostellerStatus status = HostellerStatus.ACTIVE;

    protected Hosteller() { }

    public Hosteller(Owner owner, String fullName, String phone, String email, String profileImageUrl,
                     String emergencyContactName, String emergencyContactPhone, String identityDocumentType,
                     String identityDocumentNumber, HostellerStatus status) {
        this.owner = owner;
        this.fullName = fullName;
        this.phone = phone;
        this.email = email;
        this.profileImageUrl = profileImageUrl;
        this.emergencyContactName = emergencyContactName;
        this.emergencyContactPhone = emergencyContactPhone;
        this.identityDocumentType = identityDocumentType;
        this.identityDocumentNumber = identityDocumentNumber;
        this.status = status;
    }

    public Long getHostellerId() { return hostellerId; }
    public Owner getOwner() { return owner; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }
    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }
    public String getProfileImageUrl() { return profileImageUrl; }
    public void setProfileImageUrl(String profileImageUrl) { this.profileImageUrl = profileImageUrl; }
    public String getEmergencyContactName() { return emergencyContactName; }
    public void setEmergencyContactName(String emergencyContactName) { this.emergencyContactName = emergencyContactName; }
    public String getEmergencyContactPhone() { return emergencyContactPhone; }
    public void setEmergencyContactPhone(String emergencyContactPhone) { this.emergencyContactPhone = emergencyContactPhone; }
    public String getIdentityDocumentType() { return identityDocumentType; }
    public void setIdentityDocumentType(String identityDocumentType) { this.identityDocumentType = identityDocumentType; }
    public String getIdentityDocumentNumber() { return identityDocumentNumber; }
    public void setIdentityDocumentNumber(String identityDocumentNumber) { this.identityDocumentNumber = identityDocumentNumber; }
    public HostellerStatus getStatus() { return status; }
    public void setStatus(HostellerStatus status) { this.status = status; }
}
