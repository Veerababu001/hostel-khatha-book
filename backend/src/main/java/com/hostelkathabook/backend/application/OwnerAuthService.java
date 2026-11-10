package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.api.dto.Responses;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.common.NotFoundException;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.domain.OwnerStatus;
import com.hostelkathabook.backend.persistence.OwnerRepository;
import com.hostelkathabook.backend.security.JwtTokenService;
import com.hostelkathabook.backend.security.OwnerPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;
import java.nio.charset.StandardCharsets;

@Service
public class OwnerAuthService {
    private final OwnerRepository owners;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenService jwtTokenService;

    public OwnerAuthService(OwnerRepository owners, PasswordEncoder passwordEncoder,
                            AuthenticationManager authenticationManager, JwtTokenService jwtTokenService) {
        this.owners = owners;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenService = jwtTokenService;
    }

    @Transactional
    public Responses.AuthView signup(Requests.Signup request) {
        if (request.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new com.hostelkathabook.backend.common.BadRequestException(
                    "PASSWORD_TOO_LONG", "Password must be no more than 72 UTF-8 bytes.");
        }
        String email = normalizeEmail(request.email());
        if (owners.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("EMAIL_ALREADY_REGISTERED", "An owner account already uses this email.");
        }
        if (owners.existsByPhone(request.phone().trim())) {
            throw new ConflictException("PHONE_ALREADY_REGISTERED", "An owner account already uses this phone number.");
        }
        Owner owner = owners.save(new Owner(request.fullName().trim(), email, request.phone().trim(),
                passwordEncoder.encode(request.password())));
        return authView(owner);
    }

    @Transactional(readOnly = true)
    public Responses.AuthView login(Requests.Login request) {
        String email = normalizeEmail(request.email());
        Authentication authentication = authenticationManager.authenticate(
                UsernamePasswordAuthenticationToken.unauthenticated(email, request.password()));
        OwnerPrincipal principal = (OwnerPrincipal) authentication.getPrincipal();
        Owner owner = owners.findById(principal.ownerId())
                .orElseThrow(() -> new NotFoundException("Owner account was not found."));
        return authView(owner);
    }

    @Transactional(readOnly = true)
    public Responses.OwnerView currentOwner(Long ownerId) {
        return owners.findById(ownerId).map(OwnerAuthService::ownerView)
                .orElseThrow(() -> new NotFoundException("Owner account was not found."));
    }

    @Transactional
    public Responses.OwnerView updateProfile(Long ownerId, Requests.OwnerProfileUpdate request) {
        Owner owner = owners.findById(ownerId)
                .orElseThrow(() -> new NotFoundException("Owner account was not found."));
        String email = normalizeEmail(request.email());
        String phone = request.phone().trim();
        owners.findByEmailIgnoreCase(email).filter(existing -> !existing.getOwnerId().equals(ownerId))
                .ifPresent(existing -> { throw new ConflictException("EMAIL_ALREADY_REGISTERED",
                        "An owner account already uses this email."); });
        if (!owner.getPhone().equals(phone) && owners.existsByPhone(phone)) {
            throw new ConflictException("PHONE_ALREADY_REGISTERED", "An owner account already uses this phone.");
        }
        owner.setFullName(request.fullName().trim());
        owner.setEmail(email);
        owner.setPhone(phone);
        return ownerView(owner);
    }

    @Transactional
    public void deactivate(Long ownerId) {
        Owner owner = owners.findById(ownerId)
                .orElseThrow(() -> new NotFoundException("Owner account was not found."));
        owner.setStatus(OwnerStatus.INACTIVE);
    }

    private Responses.AuthView authView(Owner owner) {
        return new Responses.AuthView(jwtTokenService.issue(owner), "Bearer",
                jwtTokenService.expiresInSeconds(), ownerView(owner));
    }

    private static Responses.OwnerView ownerView(Owner owner) {
        return new Responses.OwnerView(owner.getOwnerId(), owner.getFullName(), owner.getEmail(),
                owner.getPhone(), owner.getStatus());
    }

    private String normalizeEmail(String email) {
        return email.trim().toLowerCase(Locale.ROOT);
    }
}
