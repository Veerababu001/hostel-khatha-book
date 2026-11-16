package com.hostelkathabook.backend.api;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.HttpClientErrorException;
import org.springframework.web.client.RestTemplate;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

/** Exercises the finance write/read path through HTTP, services, JPA, and the test database. */
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = "spring.datasource.url=jdbc:h2:mem:finance-flow-test;DB_CLOSE_DELAY=-1;MODE=MySQL")
class FinancialFlowIntegrationTest {

    @LocalServerPort
    private int port;

    private final RestTemplate http = new RestTemplate();

    @Test
    @SuppressWarnings("unchecked")
    void ownerCanSaveExpenseAndHistoricalTurnoverAndReadThemBackInSummary() {
        String unique = UUID.randomUUID().toString().replace("-", "");
        Map<String, Object> signup = Map.of(
                "fullName", "Finance Integration Owner",
                "email", "finance-" + unique + "@example.test",
                "phone", "+919876543210",
                "password", "integration-password-123"
        );
        ResponseEntity<Map> signupResponse = http.exchange(url("/api/v1/auth/signup"), HttpMethod.POST,
                json(signup), Map.class);
        assertThat(signupResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        String token = (String) signupResponse.getBody().get("accessToken");
        assertThat(token).isNotBlank();

        Map<String, Object> hostelRequest = Map.of(
                "hostelName", "Finance Integration Hostel",
                "location", "Test City",
                "monthlyFoodExpense", BigDecimal.ZERO,
                "status", "ACTIVE"
        );
        ResponseEntity<Map> hostelResponse = http.exchange(url("/api/v1/hostels"), HttpMethod.POST,
                authenticated(token, hostelRequest), Map.class);
        assertThat(hostelResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        Long hostelId = ((Number) hostelResponse.getBody().get("hostelId")).longValue();
        assertThat(hostelResponse.getBody()).containsEntry("elevationDesign", "courtyard");

        Map<String, Object> elevationUpdate = Map.of(
                "hostelName", "Finance Integration Hostel",
                "location", "Test City",
                "monthlyFoodExpense", BigDecimal.ZERO,
                "status", "ACTIVE",
                "elevationDesign", "brick"
        );
        ResponseEntity<Map> updatedHostel = http.exchange(url("/api/v1/hostels/" + hostelId), HttpMethod.PUT,
                authenticated(token, elevationUpdate), Map.class);
        assertThat(updatedHostel.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(updatedHostel.getBody()).containsEntry("elevationDesign", "brick");
        ResponseEntity<Map> reloadedHostel = http.exchange(url("/api/v1/hostels/" + hostelId), HttpMethod.GET,
                authenticated(token, null), Map.class);
        assertThat(reloadedHostel.getBody()).containsEntry("elevationDesign", "brick");

        Map<String, Object> invalidElevationUpdate = Map.of(
                "hostelName", "Finance Integration Hostel",
                "location", "Test City",
                "monthlyFoodExpense", BigDecimal.ZERO,
                "status", "ACTIVE",
                "elevationDesign", "wood"
        );
        assertThatThrownBy(() -> http.exchange(url("/api/v1/hostels/" + hostelId), HttpMethod.PUT,
                authenticated(token, invalidElevationUpdate), Map.class))
                .isInstanceOf(HttpClientErrorException.BadRequest.class);

        Map<String, Object> expenseRequest = Map.of(
                "category", "Utilities",
                "description", "Water and electricity",
                "amount", new BigDecimal("875.50"),
                "expenseDate", "2024-06-15"
        );
        ResponseEntity<Map> expenseResponse = http.exchange(
                url("/api/v1/hostels/" + hostelId + "/expenses"), HttpMethod.POST,
                authenticated(token, expenseRequest), Map.class);
        assertThat(expenseResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThat(expenseResponse.getBody()).containsEntry("category", "Utilities");

        ResponseEntity<Map> turnoverResponse = http.exchange(
                url("/api/v1/hostels/" + hostelId + "/historical-turnover/2024"), HttpMethod.PUT,
                authenticated(token, Map.of("amount", new BigDecimal("240000.00"))), Map.class);
        assertThat(turnoverResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(new BigDecimal(turnoverResponse.getBody().get("amount").toString()))
                .isEqualByComparingTo("240000.00");

        ResponseEntity<List> turnoversResponse = http.exchange(
                url("/api/v1/hostels/" + hostelId + "/historical-turnover"), HttpMethod.GET,
                authenticated(token, null), List.class);
        assertThat(turnoversResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(turnoversResponse.getBody()).hasSize(1);

        ResponseEntity<List> expensesResponse = http.exchange(
                url("/api/v1/hostels/" + hostelId + "/expenses?from=2024-01-01&to=2024-12-31"),
                HttpMethod.GET, authenticated(token, null), List.class);
        assertThat(expensesResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        assertThat(expensesResponse.getBody()).hasSize(1);

        ResponseEntity<Map> summaryResponse = http.exchange(
                url("/api/v1/hostels/" + hostelId + "/financial-summary?from=2024-01-01&to=2024-12-31"),
                HttpMethod.GET, authenticated(token, null), Map.class);
        assertThat(summaryResponse.getStatusCode()).isEqualTo(HttpStatus.OK);
        Map<String, Object> summary = summaryResponse.getBody();
        assertThat(new BigDecimal(summary.get("collectedIncome").toString())).isEqualByComparingTo("240000.00");
        assertThat(new BigDecimal(summary.get("recordedExpenses").toString())).isEqualByComparingTo("875.50");
        assertThat((List<?>) summary.get("expenses")).hasSize(1);

        Map<String, Object> secondSignup = Map.of(
                "fullName", "Different Owner",
                "email", "other-" + unique + "@example.test",
                "phone", "+919876543211",
                "password", "integration-password-123"
        );
        ResponseEntity<Map> secondSignupResponse = http.exchange(url("/api/v1/auth/signup"), HttpMethod.POST,
                json(secondSignup), Map.class);
        String secondToken = (String) secondSignupResponse.getBody().get("accessToken");
        assertThat(secondSignupResponse.getStatusCode()).isEqualTo(HttpStatus.CREATED);
        assertThatThrownBy(() -> http.exchange(
                url("/api/v1/hostels/" + hostelId + "/financial-summary?from=2024-01-01&to=2024-12-31"),
                HttpMethod.GET, authenticated(secondToken, null), Map.class))
                .isInstanceOf(HttpClientErrorException.NotFound.class);
    }

    private String url(String path) {
        return "http://localhost:" + port + path;
    }

    private static HttpEntity<Object> authenticated(String token, Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(token);
        headers.setContentType(MediaType.APPLICATION_JSON);
        return new HttpEntity<>(body, headers);
    }

    private static HttpEntity<Object> json(Object body) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        return new HttpEntity<>(body, headers);
    }
}
