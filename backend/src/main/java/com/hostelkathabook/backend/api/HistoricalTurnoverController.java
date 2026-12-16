package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HistoricalTurnoverService;
import com.hostelkathabook.backend.domain.HistoricalTurnover;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/hostels/{hostelId}/historical-turnover")
public class HistoricalTurnoverController {
    private final HistoricalTurnoverService service;

    public HistoricalTurnoverController(HistoricalTurnoverService service) {
        this.service = service;
    }

    @GetMapping
    public List<Responses.HistoricalTurnoverView> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId) {
        return service.list(CurrentOwner.id(jwt), hostelId).stream().map(HistoricalTurnoverController::view).toList();
    }

    @PutMapping("/{year}")
    public Responses.HistoricalTurnoverView save(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                                  @PathVariable int year,
                                                  @Valid @RequestBody Requests.HistoricalTurnoverSave request) {
        return view(service.save(CurrentOwner.id(jwt), hostelId, year, request));
    }

    private static Responses.HistoricalTurnoverView view(HistoricalTurnover entry) {
        return new Responses.HistoricalTurnoverView(entry.getHistoricalTurnoverId(),
                entry.getHostel().getHostelId(), entry.getTurnoverYear(), entry.getAmount());
    }
}
