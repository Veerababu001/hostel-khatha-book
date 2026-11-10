package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostelService;
import com.hostelkathabook.backend.application.OccupancyService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/v1/hostels")
public class HostelController {
    private final HostelService service;
    private final OccupancyService occupancyService;

    public HostelController(HostelService service, OccupancyService occupancyService) {
        this.service = service;
        this.occupancyService = occupancyService;
    }

    @GetMapping
    public List<Responses.HostelView> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(CurrentOwner.id(jwt));
    }

    @GetMapping("/{hostelId}")
    public Responses.HostelView get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId) {
        return service.get(CurrentOwner.id(jwt), hostelId);
    }

    @GetMapping("/{hostelId}/occupancy")
    public Responses.OccupancyView occupancy(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId) {
        return occupancyService.get(CurrentOwner.id(jwt), hostelId);
    }

    @PostMapping
    public ResponseEntity<Responses.HostelView> create(@AuthenticationPrincipal Jwt jwt,
                                                       @Valid @RequestBody Requests.HostelSave request) {
        Responses.HostelView created = service.create(CurrentOwner.id(jwt), request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + created.hostelId())).body(created);
    }

    @PutMapping("/{hostelId}")
    public Responses.HostelView update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                       @Valid @RequestBody Requests.HostelSave request) {
        return service.update(CurrentOwner.id(jwt), hostelId, request);
    }

    @DeleteMapping("/{hostelId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId) {
        service.delete(CurrentOwner.id(jwt), hostelId);
        return ResponseEntity.noContent().build();
    }
}
