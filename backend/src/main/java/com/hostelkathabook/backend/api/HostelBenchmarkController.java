package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostelBenchmarkService;
import com.hostelkathabook.backend.security.CurrentOwner;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;

@RestController
@RequestMapping("/api/v1/hostels/{hostelId}/benchmark")
public class HostelBenchmarkController {
    private final HostelBenchmarkService service;

    public HostelBenchmarkController(HostelBenchmarkService service) {
        this.service = service;
    }

    @GetMapping
    public Responses.HostelBenchmarkView compare(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                                  @RequestParam(required = false) LocalDate from,
                                                  @RequestParam(required = false) LocalDate to,
                                                  @RequestParam(required = false) String category) {
        return service.compare(CurrentOwner.id(jwt), hostelId, from, to, category);
    }
}
