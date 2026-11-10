package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.BedService;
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
@RequestMapping("/api/v1/hostels/{hostelId}")
public class BedController {
    private final BedService service;

    public BedController(BedService service) { this.service = service; }

    @GetMapping("/rooms/{roomId}/beds")
    public List<Responses.BedView> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                        @PathVariable Long roomId) {
        return service.list(CurrentOwner.id(jwt), hostelId, roomId);
    }

    @PostMapping("/rooms/{roomId}/beds")
    public ResponseEntity<Responses.BedView> create(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                                    @PathVariable Long roomId,
                                                    @Valid @RequestBody Requests.BedSave request) {
        Responses.BedView created = service.create(CurrentOwner.id(jwt), hostelId, roomId, request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + hostelId + "/rooms/" + roomId
                + "/beds/" + created.bedId())).body(created);
    }

    @GetMapping("/beds/{bedId}")
    public Responses.BedView get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                 @PathVariable Long bedId) {
        return service.get(CurrentOwner.id(jwt), hostelId, bedId);
    }

    @PutMapping("/beds/{bedId}")
    public Responses.BedView update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                    @PathVariable Long bedId, @Valid @RequestBody Requests.BedSave request) {
        return service.update(CurrentOwner.id(jwt), hostelId, bedId, request);
    }

    @DeleteMapping("/beds/{bedId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                       @PathVariable Long bedId) {
        service.delete(CurrentOwner.id(jwt), hostelId, bedId);
        return ResponseEntity.noContent().build();
    }
}
