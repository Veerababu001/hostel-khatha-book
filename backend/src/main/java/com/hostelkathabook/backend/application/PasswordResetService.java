package com.hostelkathabook.backend.application;

import com.hostelkathabook.backend.common.BadRequestException;
import com.hostelkathabook.backend.domain.Owner;
import com.hostelkathabook.backend.domain.PasswordResetToken;
import com.hostelkathabook.backend.persistence.OwnerRepository;
import com.hostelkathabook.backend.persistence.PasswordResetTokenRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.Locale;

@Service
public class PasswordResetService {
    private static final Logger logger = LoggerFactory.getLogger(PasswordResetService.class);
    private static final Duration TOKEN_LIFETIME = Duration.ofMinutes(30);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final OwnerRepository owners;
    private final PasswordResetTokenRepository resetTokens;
    private final PasswordEncoder passwordEncoder;
    private final JavaMailSender mailSender;
    private final String frontendUrl;
    private final String senderAddress;

    public PasswordResetService(OwnerRepository owners, PasswordResetTokenRepository resetTokens,
                                PasswordEncoder passwordEncoder, JavaMailSender mailSender,
                                @Value("${app.frontend-url}") String frontendUrl,
                                @Value("${app.mail.from}") String senderAddress) {
        this.owners = owners;
        this.resetTokens = resetTokens;
        this.passwordEncoder = passwordEncoder;
        this.mailSender = mailSender;
        this.frontendUrl = frontendUrl;
        this.senderAddress = senderAddress;
    }

    @Transactional
    public void requestReset(String email) {
        owners.findByEmailIgnoreCase(email.trim().toLowerCase(Locale.ROOT)).ifPresent(owner -> {
            String rawToken = createToken();
            Instant now = Instant.now();
            resetTokens.deleteAllByOwner_OwnerId(owner.getOwnerId());
            PasswordResetToken token = resetTokens.save(new PasswordResetToken(
                    owner, hashToken(rawToken), now, now.plus(TOKEN_LIFETIME)));

            try {
                sendResetEmail(owner, rawToken);
            } catch (MailException exception) {
                resetTokens.delete(token);
                logger.warn("Password reset email could not be delivered. Check the SMTP configuration.");
            }
        });
    }

    @Transactional
    public void resetPassword(String rawToken, String newPassword) {
        if (newPassword.getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new BadRequestException("PASSWORD_TOO_LONG", "Password must be no more than 72 UTF-8 bytes.");
        }
        PasswordResetToken token = resetTokens.findByTokenHashForUpdate(hashToken(rawToken))
                .orElseThrow(PasswordResetService::invalidToken);
        Instant now = Instant.now();
        if (token.getUsedAt() != null || !token.getExpiresAt().isAfter(now)) {
            throw invalidToken();
        }

        Owner owner = token.getOwner();
        owner.setPasswordHash(passwordEncoder.encode(newPassword));
        token.setUsedAt(now);
    }

    private void sendResetEmail(Owner owner, String rawToken) {
        String resetLink = UriComponentsBuilder.fromUriString(frontendUrl)
                .queryParam("resetToken", rawToken)
                .build().encode().toUriString();
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(senderAddress);
        message.setTo(owner.getEmail());
        message.setSubject("Reset your Hostel Katha Book password");
        message.setText("Use this one-time link to reset your password. It expires in 30 minutes:\n\n"
                + resetLink + "\n\nIf you did not request this, you can ignore this email.");
        mailSender.send(message);
    }

    private static String createToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String hashToken(String rawToken) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(rawToken.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is not available.", exception);
        }
    }

    private static BadRequestException invalidToken() {
        return new BadRequestException("INVALID_OR_EXPIRED_RESET_TOKEN",
                "This password reset link is invalid or has expired.");
    }
}
