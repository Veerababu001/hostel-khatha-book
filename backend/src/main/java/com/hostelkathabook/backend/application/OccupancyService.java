package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.domain.BedStatus;
import com.hostelkathabook.backend.persistence.BedRepository;
import com.hostelkathabook.backend.persistence.RoomRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;

@Service
public class OccupancyService {
    private final HostelService hostels;
    private final RoomRepository rooms;
    private final BedRepository beds;

    public OccupancyService(HostelService hostels, RoomRepository rooms, BedRepository beds) {
        this.hostels = hostels;
        this.rooms = rooms;
        this.beds = beds;
    }

    @Transactional(readOnly = true)
    public Responses.OccupancyView get(Long ownerId, Long hostelId) {
        hostels.requireOwnedHostel(ownerId, hostelId);
        var allBeds = beds.findAllOwnedByHostel(hostelId, ownerId);
        long occupied = allBeds.stream().filter(bed -> bed.getStatus() == BedStatus.OCCUPIED
                || bed.getStatus() == BedStatus.VACATING_SOON
                || bed.getStatus() == BedStatus.PAYMENT_OVERDUE).count();
        long available = allBeds.stream().filter(bed -> bed.getStatus() == BedStatus.AVAILABLE).count();
        long maintenance = allBeds.stream().filter(bed -> bed.getStatus() == BedStatus.UNDER_MAINTENANCE).count();
        long total = allBeds.size();
        BigDecimal percent = total == 0 ? BigDecimal.ZERO
                : BigDecimal.valueOf(occupied).multiply(BigDecimal.valueOf(100))
                .divide(BigDecimal.valueOf(total), 2, RoundingMode.HALF_UP);
        return new Responses.OccupancyView(hostelId, rooms.findAllOwnedByHostel(hostelId, ownerId).size(),
                total, occupied, available, maintenance, percent);
    }
}
