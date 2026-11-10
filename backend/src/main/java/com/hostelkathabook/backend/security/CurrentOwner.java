package com.hostelkathabook.backend.security;

import com.hostelkathabook.backend.common.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;

public final class CurrentOwner {
    private CurrentOwner() { }

    public static Long id(Jwt token) {
        try {
            return Long.parseLong(token.getSubject());
        } catch (RuntimeException exception) {
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_ACCESS_TOKEN", "The access token is invalid.");
        }
    }
}
