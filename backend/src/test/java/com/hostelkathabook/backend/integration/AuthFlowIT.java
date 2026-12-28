package com.hostelkathabook.backend.integration;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class AuthFlowIT extends IntegrationTestBase {

    private String loginJson(String email, String password) {
        return """
                {"email":"%s","password":"%s"}
                """.formatted(email, password);
    }

    @Test
    void signup_thenLogin_returnsTokenWithoutPassword() throws Exception {
        String email = uniqueEmail();
        signup(email);

        send(HttpMethod.POST, "/auth/login", null, loginJson(email, PASSWORD))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.owner.email").value(email))
                .andExpect(jsonPath("$.owner.passwordHash").doesNotExist());
    }

    @Test
    void login_wrongPassword_returns401() throws Exception {
        String email = uniqueEmail();
        signup(email);

        send(HttpMethod.POST, "/auth/login", null, loginJson(email, "wrong-password"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
    }

    @Test
    void signup_duplicateEmail_returns409() throws Exception {
        String email = uniqueEmail();
        signup(email);

        send(HttpMethod.POST, "/auth/signup", null, signupJson(email))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_REGISTERED"));
    }

    @Test
    void signup_invalidBody_returns400() throws Exception {
        send(HttpMethod.POST, "/auth/signup", null, "{}")
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.email").exists());
    }

    @Test
    void privatePage_needsValidToken() throws Exception {
        send(HttpMethod.GET, "/hostels", null, null).andExpect(status().isUnauthorized());
        send(HttpMethod.GET, "/hostels", "fake-token", null).andExpect(status().isUnauthorized());
        send(HttpMethod.GET, "/hostels", signup(uniqueEmail()), null).andExpect(status().isOk());
    }
}