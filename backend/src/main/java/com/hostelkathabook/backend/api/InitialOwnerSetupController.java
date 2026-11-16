package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.application.InitialOwnerSetupService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/onboarding")
public class InitialOwnerSetupController {
    private final InitialOwnerSetupService setupService;

    public InitialOwnerSetupController(InitialOwnerSetupService setupService) {
        this.setupService = setupService;
    }

    @PostMapping("/initial-setup")
    public ResponseEntity<Void> complete(@AuthenticationPrincipal Jwt jwt,
                                         @Valid @RequestBody Requests.InitialOwnerSetup request) {
        setupService.complete(CurrentOwner.id(jwt), request);
        return ResponseEntity.noContent().build();
    }
}
