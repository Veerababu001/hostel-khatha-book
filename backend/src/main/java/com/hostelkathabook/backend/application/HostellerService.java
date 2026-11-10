package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Hosteller;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.persistence.HostellerRepository;
import com.hostelkathabook.backend.persistence.OwnerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HostellerService {
    private final HostellerRepository hostellers;
    private final OwnerRepository owners;

    public HostellerService(HostellerRepository hostellers, OwnerRepository owners) {
        this.hostellers = hostellers;
        this.owners = owners;
    }

    @Transactional(readOnly = true)
    public List<Responses.HostellerView> list(Long ownerId) {
        return hostellers.findAllByOwner_OwnerIdOrderByFullName(ownerId).stream()
                .map(ResponseMapper::hosteller).toList();
    }

    @Transactional(readOnly = true)
    public Responses.HostellerView get(Long ownerId, Long hostellerId) {
        return ResponseMapper.hosteller(requireOwnedHosteller(ownerId, hostellerId));
    }

    @Transactional
    public Responses.HostellerView create(Long ownerId, Requests.HostellerSave request) {
        Owner owner = owners.findById(ownerId).orElseThrow(() -> new NotFoundException("Owner account was not found."));
        String phone = request.phone().trim();
        if (hostellers.existsByOwner_OwnerIdAndPhone(ownerId, phone)) {
            throw new ConflictException("HOSTELLER_PHONE_EXISTS", "A hosteller with this phone number already exists.");
        }
        Hosteller hosteller = new Hosteller(owner, request.fullName().trim(), phone, trimToNull(request.email()),
                trimToNull(request.profileImageUrl()), trimToNull(request.emergencyContactName()),
                trimToNull(request.emergencyContactPhone()), trimToNull(request.identityDocumentType()),
                trimToNull(request.identityDocumentNumber()), request.status());
        return ResponseMapper.hosteller(hostellers.save(hosteller));
    }

    @Transactional
    public Responses.HostellerView update(Long ownerId, Long hostellerId, Requests.HostellerSave request) {
        Hosteller hosteller = requireOwnedHosteller(ownerId, hostellerId);
        String phone = request.phone().trim();
        if (!hosteller.getPhone().equals(phone) && hostellers.existsByOwner_OwnerIdAndPhone(ownerId, phone)) {
            throw new ConflictException("HOSTELLER_PHONE_EXISTS", "A hosteller with this phone number already exists.");
        }
        hosteller.setFullName(request.fullName().trim());
        hosteller.setPhone(phone);
        hosteller.setEmail(trimToNull(request.email()));
        hosteller.setProfileImageUrl(trimToNull(request.profileImageUrl()));
        hosteller.setEmergencyContactName(trimToNull(request.emergencyContactName()));
        hosteller.setEmergencyContactPhone(trimToNull(request.emergencyContactPhone()));
        hosteller.setIdentityDocumentType(trimToNull(request.identityDocumentType()));
        hosteller.setIdentityDocumentNumber(trimToNull(request.identityDocumentNumber()));
        hosteller.setStatus(request.status());
        return ResponseMapper.hosteller(hosteller);
    }

    @Transactional
    public void delete(Long ownerId, Long hostellerId) {
        hostellers.delete(requireOwnedHosteller(ownerId, hostellerId));
    }

    public Hosteller requireOwnedHosteller(Long ownerId, Long hostellerId) {
        return hostellers.findByHostellerIdAndOwner_OwnerId(hostellerId, ownerId)
                .orElseThrow(() -> new NotFoundException("Hosteller was not found."));
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
