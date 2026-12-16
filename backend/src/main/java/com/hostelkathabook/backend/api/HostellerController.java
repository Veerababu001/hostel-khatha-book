package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.HostellerService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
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
@RequestMapping("/api/v1/hostellers")
public class HostellerController {
    private final HostellerService service;

    public HostellerController(HostellerService service) { this.service = service; }

    @GetMapping
    public List<Responses.HostellerView> list(@AuthenticationPrincipal Jwt jwt) {
        return service.list(CurrentOwner.id(jwt));
    }

    @GetMapping("/{hostellerId}")
    public Responses.HostellerView get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostellerId) {
        return service.get(CurrentOwner.id(jwt), hostellerId);
    }

    @PostMapping
    public ResponseEntity<Responses.HostellerView> create(@AuthenticationPrincipal Jwt jwt,
                                                          @Valid @RequestBody Requests.HostellerSave request) {
        Responses.HostellerView created = service.create(CurrentOwner.id(jwt), request);
        return ResponseEntity.created(URI.create("/api/v1/hostellers/" + created.hostellerId())).body(created);
    }

    @PutMapping("/{hostellerId}")
    public Responses.HostellerView update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostellerId,
                                          @Valid @RequestBody Requests.HostellerSave request) {
        return service.update(CurrentOwner.id(jwt), hostellerId, request);
    }

    @DeleteMapping("/{hostellerId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostellerId) {
        service.delete(CurrentOwner.id(jwt), hostellerId);
        return ResponseEntity.noContent().build();
    }
}
