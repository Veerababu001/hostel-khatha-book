package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.domain.HistoricalTurnover;
import com.hostelkathabook.backend.domain.Hostel;
import com.hostelkathabook.backend.persistence.HistoricalTurnoverRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
public class HistoricalTurnoverService {
    private final HistoricalTurnoverRepository turnovers;
    private final HostelService hostels;

    public HistoricalTurnoverService(HistoricalTurnoverRepository turnovers, HostelService hostels) {
        this.turnovers = turnovers;
        this.hostels = hostels;
    }

    @Transactional(readOnly = true)
    public List<HistoricalTurnover> list(Long ownerId, Long hostelId) {
        hostels.requireOwnedHostel(ownerId, hostelId);
        return turnovers.findAllByHostel_HostelIdAndHostel_Owner_OwnerIdOrderByTurnoverYearDesc(hostelId, ownerId);
    }

    @Transactional
    public HistoricalTurnover save(Long ownerId, Long hostelId, int year, Requests.HistoricalTurnoverSave request) {
        int lastPastYear = LocalDate.now().getYear() - 1;
        if (year < 2010 || year > lastPastYear) {
            throw new BadRequestException("INVALID_TURNOVER_YEAR", "Choose a year from 2010 through " + lastPastYear + ".");
        }
        Hostel hostel = hostels.requireOwnedHostel(ownerId, hostelId);
        HistoricalTurnover entry = turnovers.findByHostel_HostelIdAndTurnoverYear(hostelId, year)
                .orElseGet(() -> new HistoricalTurnover(hostel, year, request.amount()));
        entry.setAmount(request.amount());
        return turnovers.save(entry);
    }
}
