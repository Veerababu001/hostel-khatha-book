package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.AdmissionService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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
@RequestMapping("/api/v1/hostels/{hostelId}/admissions")
public class AdmissionController {
    private final AdmissionService service;

    public AdmissionController(AdmissionService service) { this.service = service; }

    @GetMapping
    public List<Responses.AdmissionView> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId) {
        return service.list(CurrentOwner.id(jwt), hostelId);
    }

    @GetMapping("/{admissionId}")
    public Responses.AdmissionView get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                       @PathVariable Long admissionId) {
        return service.get(CurrentOwner.id(jwt), hostelId, admissionId);
    }

    @PostMapping
    public ResponseEntity<Responses.AdmissionView> create(@AuthenticationPrincipal Jwt jwt,
                                                          @PathVariable Long hostelId,
                                                          @Valid @RequestBody Requests.AdmissionCreate request) {
        Responses.AdmissionView created = service.create(CurrentOwner.id(jwt), hostelId, request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + hostelId + "/admissions/" + created.admissionId()))
                .body(created);
    }

    @PutMapping("/{admissionId}/status")
    public Responses.AdmissionView changeStatus(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                                @PathVariable Long admissionId,
                                                @Valid @RequestBody Requests.AdmissionStatusChange request) {
        return service.changeStatus(CurrentOwner.id(jwt), hostelId, admissionId, request);
    }

    @PostMapping("/{admissionId}/checkout")
    public Responses.AdmissionView checkout(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                            @PathVariable Long admissionId) {
        return service.checkout(CurrentOwner.id(jwt), hostelId, admissionId);
    }
}
