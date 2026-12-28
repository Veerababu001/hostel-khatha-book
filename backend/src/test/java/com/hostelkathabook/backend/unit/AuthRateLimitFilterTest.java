package com.hostelkathabook.backend.unit;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import com.hostelkathabook.backend.security.AuthRateLimitFilter;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;

import static org.assertj.core.api.Assertions.assertThat;

class AuthRateLimitFilterTest {
    private final MutableClock clock = new MutableClock();
    private final AuthRateLimitFilter filter = new AuthRateLimitFilter(3, 2, 2, Duration.ofMinutes(15), clock);

    @Test
    void blocksLoginAfterLimitAndAllowsAgainWhenWindowEnds() throws Exception {
        for (int attempt = 1; attempt <= 3; attempt++) {
            assertThat(send("POST", "/api/v1/auth/login", "10.0.0.1").getStatus()).isEqualTo(200);
        }

        MockHttpServletResponse blocked = send("POST", "/api/v1/auth/login", "10.0.0.1");
        assertThat(blocked.getStatus()).isEqualTo(429);
        assertThat(blocked.getHeader("Retry-After")).isEqualTo("900");
        assertThat(blocked.getContentAsString()).contains("TOO_MANY_ATTEMPTS");

        clock.advance(Duration.ofMinutes(15));
        assertThat(send("POST", "/api/v1/auth/login", "10.0.0.1").getStatus()).isEqualTo(200);
    }

    @Test
    void countsEachClientAddressSeparately() throws Exception {
        for (int attempt = 1; attempt <= 3; attempt++) {
            send("POST", "/api/v1/auth/login", "10.0.0.1");
        }
        assertThat(send("POST", "/api/v1/auth/login", "10.0.0.1").getStatus()).isEqualTo(429);
        assertThat(send("POST", "/api/v1/auth/login", "10.0.0.2").getStatus()).isEqualTo(200);
    }

    @Test
    void forgotAndResetShareOnePasswordLimit() throws Exception {
        send("POST", "/api/v1/auth/password/forgot", "10.0.0.1");
        send("POST", "/api/v1/auth/password/reset", "10.0.0.1");
        assertThat(send("POST", "/api/v1/auth/password/forgot", "10.0.0.1").getStatus()).isEqualTo(429);
        // The login limit is separate.
        assertThat(send("POST", "/api/v1/auth/login", "10.0.0.1").getStatus()).isEqualTo(200);
    }

    @Test
    void ignoresOtherEndpointsAndMethods() throws Exception {
        for (int attempt = 1; attempt <= 10; attempt++) {
            assertThat(send("GET", "/api/v1/auth/me", "10.0.0.1").getStatus()).isEqualTo(200);
            assertThat(send("GET", "/api/v1/hostels", "10.0.0.1").getStatus()).isEqualTo(200);
            assertThat(send("OPTIONS", "/api/v1/auth/login", "10.0.0.1").getStatus()).isEqualTo(200);
        }
    }

    private MockHttpServletResponse send(String method, String path, String address) throws Exception {
        MockHttpServletRequest request = new MockHttpServletRequest(method, path);
        request.setRemoteAddr(address);
        MockHttpServletResponse response = new MockHttpServletResponse();
        filter.doFilter(request, response, new MockFilterChain());
        return response;
    }

    private static final class MutableClock extends Clock {
        private Instant now = Instant.parse("2026-01-01T00:00:00Z");

        void advance(Duration duration) {
            now = now.plus(duration);
        }

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return now;
        }
    }
}
