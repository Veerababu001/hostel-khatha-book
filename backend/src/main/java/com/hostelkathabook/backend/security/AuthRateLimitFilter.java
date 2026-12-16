package com.hostelkathabook.backend.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Clock;
import java.time.Duration;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Limits how often one client address may call the public sign-in endpoints, so a bot cannot
 * guess passwords, create accounts in bulk, or flood owners with password-reset emails.
 *
 * <p>Counts are kept in memory per application instance (fixed time window per address and
 * endpoint group). That is enough for a single server. Running several instances, or running
 * behind a proxy where every request shares one address, needs a shared store or proxy-level
 * limit instead; see SECURITY.md.
 */
public class AuthRateLimitFilter extends OncePerRequestFilter {
    private static final int MAX_TRACKED_CLIENTS = 10_000;

    private final Map<String, Rule> rules;
    private final Clock clock;
    private final Map<String, Window> windows = new ConcurrentHashMap<>();

    public AuthRateLimitFilter(int loginAttempts, int signupAttempts, int passwordAttempts, Duration window, Clock clock) {
        this.rules = Map.of(
                "/api/v1/auth/login", new Rule("login", loginAttempts, window),
                "/api/v1/auth/signup", new Rule("signup", signupAttempts, window),
                "/api/v1/auth/password/forgot", new Rule("password", passwordAttempts, window),
                "/api/v1/auth/password/reset", new Rule("password", passwordAttempts, window));
        this.clock = clock;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equalsIgnoreCase(request.getMethod()) || !rules.containsKey(request.getRequestURI());
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        Rule rule = rules.get(request.getRequestURI());
        long now = clock.millis();
        if (windows.size() > MAX_TRACKED_CLIENTS) {
            windows.values().removeIf(window -> window.isExpired(now));
        }
        String key = rule.group() + '|' + request.getRemoteAddr();
        Window window = windows.compute(key, (ignored, existing) ->
                existing == null || existing.isExpired(now)
                        ? new Window(now + rule.window().toMillis(), 1)
                        : existing.next());
        if (window.count() > rule.maxAttempts()) {
            long retryAfterSeconds = Math.max(1, (window.resetsAtMillis() - now + 999) / 1000);
            response.setStatus(429);
            response.setHeader("Retry-After", String.valueOf(retryAfterSeconds));
            response.setCharacterEncoding("UTF-8");
            response.setContentType("application/problem+json");
            response.getWriter().write("{\"type\":\"about:blank\",\"title\":\"Too Many Requests\",\"status\":429,"
                    + "\"detail\":\"Too many attempts. Please wait a few minutes and try again.\","
                    + "\"code\":\"TOO_MANY_ATTEMPTS\"}");
            return;
        }
        chain.doFilter(request, response);
    }

    private record Rule(String group, int maxAttempts, Duration window) { }

    private record Window(long resetsAtMillis, int count) {
        boolean isExpired(long now) {
            return now >= resetsAtMillis;
        }

        Window next() {
            return new Window(resetsAtMillis, count + 1);
        }
    }
}
