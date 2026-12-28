package com.hostelkathabook.backend.integration;

import com.jayway.jsonpath.JsonPath;
import jakarta.servlet.Filter;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;

import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.request;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Starts the whole application with real security and an isolated H2 database. */
@SpringBootTest(properties =
        "spring.datasource.url=jdbc:h2:mem:integration-test;DB_CLOSE_DELAY=-1;MODE=MySQL")
abstract class IntegrationTestBase {
    protected static final String PASSWORD = "test-password-1";

    @Autowired private WebApplicationContext context;
    @Autowired private Filter springSecurityFilterChain;
    private MockMvc mockMvc;

    @BeforeEach
    void setUpMockMvc() {
        mockMvc = MockMvcBuilders.webAppContextSetup(context).addFilters(springSecurityFilterChain).build();
    }

    /** Sends one request. Each uses a new client address, so the sign-in rate limit is not reached. */
    protected ResultActions send(HttpMethod method, String path, String token, String json) throws Exception {
        String address = "10." + random(256) + "." + random(256) + "." + random(256);
        var builder = request(method, "/api/v1" + path).with(call -> {
            call.setRemoteAddr(address);
            return call;
        });
        if (token != null) builder.header("Authorization", "Bearer " + token);
        if (json != null) builder.contentType(MediaType.APPLICATION_JSON).content(json);
        return mockMvc.perform(builder);
    }

    /** Creates a record, expects 201, and returns its id. */
    protected long create(String path, String token, String json, String idField) throws Exception {
        String body = send(HttpMethod.POST, path, token, json).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        return ((Number) JsonPath.read(body, "$." + idField)).longValue();
    }

    /** Registers a new owner and returns the access token. */
    protected String signup(String email) throws Exception {
        String body = send(HttpMethod.POST, "/auth/signup", null, signupJson(email))
                .andExpect(status().isCreated()).andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.accessToken");
    }

    protected String signupJson(String email) {
        return """
                {"fullName":"Test Owner","email":"%s","phone":"%s","password":"%s"}
                """.formatted(email, uniquePhone(), PASSWORD);
    }

    protected String uniqueEmail() {
        return "it-" + UUID.randomUUID() + "@example.test";
    }

    protected String uniquePhone() {
        return "+919" + String.format("%09d", random(1_000_000_000));
    }

    private static int random(int bound) {
        return ThreadLocalRandom.current().nextInt(bound);
    }
}