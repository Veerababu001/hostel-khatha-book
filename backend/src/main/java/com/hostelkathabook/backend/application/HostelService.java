package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.ResponseMapper;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.persistence.HostelRepository;
import com.hostelkathabook.backend.persistence.OwnerRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class HostelService {
    private final HostelRepository hostels;
    private final OwnerRepository owners;

    public HostelService(HostelRepository hostels, OwnerRepository owners) {
        this.hostels = hostels;
        this.owners = owners;
    }

    @Transactional(readOnly = true)
    public List<Responses.HostelView> list(Long ownerId) {
        return hostels.findAllByOwner_OwnerIdOrderByHostelName(ownerId).stream()
                .map(ResponseMapper::hostel).toList();
    }

    @Transactional(readOnly = true)
    public Responses.HostelView get(Long ownerId, Long hostelId) {
        return ResponseMapper.hostel(requireOwnedHostel(ownerId, hostelId));
    }

    @Transactional
    public Responses.HostelView create(Long ownerId, Requests.HostelSave request) {
        Owner owner = owners.findById(ownerId).orElseThrow(() -> new NotFoundException("Owner account was not found."));
        Hostel hostel = new Hostel(owner, request.hostelName().trim(), request.location().trim(),
                trimToNull(request.addressLine()), trimToNull(request.city()), trimToNull(request.imageUrl()),
                request.monthlyFoodExpense(), request.status());
        hostel.setAddressLine2(trimToNull(request.addressLine2()));
        hostel.setPincode(trimToNull(request.pincode()));
        hostel.setState(trimToNull(request.state()));
        hostel.setCountry(trimToNull(request.country()));
        hostel.setLocationUrl(trimToNull(request.locationUrl()));
        if (request.elevationDesign() != null) hostel.setElevationDesign(request.elevationDesign());
        return ResponseMapper.hostel(hostels.save(hostel));
    }

    @Transactional
    public Responses.HostelView update(Long ownerId, Long hostelId, Requests.HostelSave request) {
        Hostel hostel = requireOwnedHostel(ownerId, hostelId);
        hostel.setHostelName(request.hostelName().trim());
        hostel.setLocation(request.location().trim());
        hostel.setAddressLine(trimToNull(request.addressLine()));
        hostel.setCity(trimToNull(request.city()));
        hostel.setAddressLine2(trimToNull(request.addressLine2()));
        hostel.setPincode(trimToNull(request.pincode()));
        hostel.setState(trimToNull(request.state()));
        hostel.setCountry(trimToNull(request.country()));
        hostel.setLocationUrl(trimToNull(request.locationUrl()));
        hostel.setImageUrl(trimToNull(request.imageUrl()));
        hostel.setMonthlyFoodExpense(request.monthlyFoodExpense());
        hostel.setStatus(request.status());
        if (request.elevationDesign() != null) hostel.setElevationDesign(request.elevationDesign());
        return ResponseMapper.hostel(hostel);
    }

    @Transactional
    public void delete(Long ownerId, Long hostelId) {
        hostels.delete(requireOwnedHostel(ownerId, hostelId));
    }

    public Hostel requireOwnedHostel(Long ownerId, Long hostelId) {
        return hostels.findByHostelIdAndOwner_OwnerId(hostelId, ownerId)
                .orElseThrow(() -> new NotFoundException("Hostel was not found."));
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
