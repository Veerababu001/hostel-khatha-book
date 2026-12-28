package com.hostelkathabook.backend.unit;

import com.hostelkathabook.backend.api.dto.Requests;
import com.hostelkathabook.backend.application.OwnerAuthService;
import com.hostelkathabook.backend.common.ConflictException;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.persistence.OwnerRepository;
import com.hostelkathabook.backend.security.JwtTokenService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class OwnerAuthServiceTest {
    @Mock private OwnerRepository owners;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private AuthenticationManager authenticationManager;
    @Mock private JwtTokenService jwtTokenService;
    @InjectMocks private OwnerAuthService service;

    private final Requests.Signup request =
            new Requests.Signup("Test Owner", " Owner@Example.test ", "+919876500001", "test-password-1");

    @Test
    void signup_hashesPasswordAndNormalizesEmail() {
        when(passwordEncoder.encode("test-password-1")).thenReturn("hashed");
        when(owners.save(any(Owner.class))).thenAnswer(call -> call.getArgument(0));
        when(jwtTokenService.issue(any(Owner.class))).thenReturn("token");

        assertThat(service.signup(request).accessToken()).isEqualTo("token");

        ArgumentCaptor<Owner> saved = ArgumentCaptor.forClass(Owner.class);
        verify(owners).save(saved.capture());
        assertThat(saved.getValue().getPasswordHash()).isEqualTo("hashed");
        assertThat(saved.getValue().getEmail()).isEqualTo("owner@example.test");
    }

    @Test
    void signup_duplicateEmail_isRejectedAndNotSaved() {
        when(owners.existsByEmailIgnoreCase("owner@example.test")).thenReturn(true);

        assertThatThrownBy(() -> service.signup(request))
                .isInstanceOf(ConflictException.class)
                .hasFieldOrPropertyWithValue("code", "EMAIL_ALREADY_REGISTERED");
        verify(owners, never()).save(any());
    }

    @Test
    void signup_duplicatePhone_isRejectedAndNotSaved() {
        when(owners.existsByPhone("+919876500001")).thenReturn(true);

        assertThatThrownBy(() -> service.signup(request))
                .isInstanceOf(ConflictException.class)
                .hasFieldOrPropertyWithValue("code", "PHONE_ALREADY_REGISTERED");
        verify(owners, never()).save(any());
    }

    @Test
    void login_wrongPassword_givesNoToken() {
        when(authenticationManager.authenticate(any())).thenThrow(new BadCredentialsException("bad"));

        assertThatThrownBy(() -> service.login(new Requests.Login("owner@example.test", "wrong")))
                .isInstanceOf(BadCredentialsException.class);
        verify(jwtTokenService, never()).issue(any());
    }
}