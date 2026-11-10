package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.RoomService;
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
@RequestMapping("/api/v1/hostels/{hostelId}/rooms")
public class RoomController {
    private final RoomService service;

    public RoomController(RoomService service) { this.service = service; }

    @GetMapping
    public List<Responses.RoomView> list(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId) {
        return service.list(CurrentOwner.id(jwt), hostelId);
    }

    @GetMapping("/{roomId}")
    public Responses.RoomView get(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                  @PathVariable Long roomId) {
        return service.get(CurrentOwner.id(jwt), hostelId, roomId);
    }

    @PostMapping
    public ResponseEntity<Responses.RoomView> create(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                                     @Valid @RequestBody Requests.RoomSave request) {
        Responses.RoomView created = service.create(CurrentOwner.id(jwt), hostelId, request);
        return ResponseEntity.created(URI.create("/api/v1/hostels/" + hostelId + "/rooms/" + created.roomId()))
                .body(created);
    }

    @PutMapping("/{roomId}")
    public Responses.RoomView update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                     @PathVariable Long roomId, @Valid @RequestBody Requests.RoomSave request) {
        return service.update(CurrentOwner.id(jwt), hostelId, roomId, request);
    }

    @DeleteMapping("/{roomId}")
    public ResponseEntity<Void> delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long hostelId,
                                       @PathVariable Long roomId) {
        service.delete(CurrentOwner.id(jwt), hostelId, roomId);
        return ResponseEntity.noContent().build();
    }
}
