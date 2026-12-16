package com.hostelkathabook.backend.api;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.application.OwnerAuthService;
import com.hostelkathabook.backend.application.PasswordResetService;
import com.hostelkathabook.backend.security.CurrentOwner;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final OwnerAuthService authService;
    private final PasswordResetService passwordResetService;

    public AuthController(OwnerAuthService authService, PasswordResetService passwordResetService) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
    }

    @PostMapping("/signup")
    public ResponseEntity<Responses.AuthView> signup(@Valid @RequestBody Requests.Signup request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.signup(request));
    }

    @PostMapping("/login")
    public Responses.AuthView login(@Valid @RequestBody Requests.Login request) {
        return authService.login(request);
    }

    @PostMapping("/password/forgot")
    public ResponseEntity<Void> requestPasswordReset(@Valid @RequestBody Requests.PasswordResetRequest request) {
        passwordResetService.requestReset(request.email());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/password/reset")
    public ResponseEntity<Void> resetPassword(@Valid @RequestBody Requests.PasswordResetConfirm request) {
        passwordResetService.resetPassword(request.token(), request.password());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/me")
    public Responses.OwnerView me(@AuthenticationPrincipal Jwt jwt) {
        return authService.currentOwner(CurrentOwner.id(jwt));
    }

    @PutMapping("/me")
    public Responses.OwnerView updateMe(@AuthenticationPrincipal Jwt jwt,
                                        @Valid @RequestBody Requests.OwnerProfileUpdate request) {
        return authService.updateProfile(CurrentOwner.id(jwt), request);
    }

    @DeleteMapping("/me")
    public ResponseEntity<Void> deactivateMe(@AuthenticationPrincipal Jwt jwt) {
        authService.deactivate(CurrentOwner.id(jwt));
        return ResponseEntity.noContent().build();
    }
}
