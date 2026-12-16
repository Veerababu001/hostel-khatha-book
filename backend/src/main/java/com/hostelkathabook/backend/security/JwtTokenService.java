package com.hostelkathabook.backend.security;

import com.hostelkathabook.backend.domain.Owner;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.time.Instant;

@Service
public class JwtTokenService {
    private final JwtEncoder encoder;
    private final String issuer;
    private final Duration tokenTtl;

    public JwtTokenService(JwtEncoder encoder,
                           @Value("${app.security.jwt.issuer}") String issuer,
                           @Value("${app.security.jwt.access-token-ttl}") Duration tokenTtl) {
        this.encoder = encoder;
        this.issuer = issuer;
        this.tokenTtl = tokenTtl;
    }

    public String issue(Owner owner) {
        Instant now = Instant.now();
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(issuer)
                .subject(owner.getOwnerId().toString())
                .issuedAt(now)
                .expiresAt(now.plus(tokenTtl))
                .claim("email", owner.getEmail())
                .claim("roles", new String[]{"OWNER"})
                .build();
        JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
        return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
    }

    public long expiresInSeconds() { return tokenTtl.toSeconds(); }
}
