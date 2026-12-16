# Security

Hostel Katha Book stores owners' sign-in details and hostellers' names, phone numbers,
photos, stay dates and payments. This file is the security checklist and the living
risk register. Check every change against it, and update the register in the same
change when a risk opens or closes.

## Checklist for every change

1. **Access.** Does the backend check that the signed-in owner owns the hostel, room,
   hosteller or payment? Hiding something in the UI is not access control. Owner IDs
   come from the verified token, never from the request body.
2. **Input.** Is every input validated on the server (type, length, range, date order),
   not only in the browser form?
3. **Abuse.** Can a bot repeat this action many times (sign-in, sign-up, password reset,
   imports, uploads)? If so, which limit covers it?
4. **Secrets.** No passwords, tokens or keys in code, `vite.config.js`, seeds or docs.
   Anything prefixed `VITE_` is shipped to every browser.
5. **Personal data.** Does it show or store hosteller details? Show only what the owner
   needs, and never put personal data in logs or URLs.
6. **Third parties.** Does it load anything from another origin? If so, add that exact
   origin to the Content Security Policy in `frontend/vite.config.js` and to the
   production host's headers, and note it below.
7. **Money.** Do totals come from recorded payments and expenses? Label any estimate
   as an estimate; never show it as collected money.
8. **Checks.** Run `npm run build --prefix frontend` and `mvn -f backend/pom.xml test`,
   and report real results.

## In place today (checked 2026-12-09)

| Area | What is done | How it was checked |
|---|---|---|
| Passwords | Stored as BCrypt hashes (cost 12); never returned by the API. | Code review |
| Sign-in tokens | Signed JWT (HS256) with issuer check; secret must be at least 32 bytes and comes from `APP_JWT_SECRET_BASE64`. The API refuses to start without it. | Code review |
| Owner isolation | Queries are scoped to the owner from the token. | `FinancialFlowIntegrationTest` |
| Sign-in abuse limits | Per client address, per 15 minutes: 10 sign-in, 5 sign-up and 5 password forgot/reset requests (adjustable with `app.security.rate-limit.*`). Extra requests get HTTP 429 with `Retry-After`. | `AuthRateLimitFilterTest` |
| API headers | `Content-Security-Policy: default-src 'none'; frame-ancestors 'none'`, `Referrer-Policy: no-referrer`, plus Spring Security defaults (`nosniff`, `X-Frame-Options: DENY`, no-cache). | Code review; test suite passes |
| Web app headers | Dev server and `vite preview`: `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. `vite preview` also sends a strict CSP (scripts only from our origin; API origin from `VITE_API_URL`). | Response headers; signed in and used the Overview under the CSP with no console errors |
| CORS | Only origins in `APP_CORS_ALLOWED_ORIGINS`; no credentials. | Code review |
| Error responses | No stack traces or internal messages returned to clients. | `application.yml` |
| Secrets in Git | `.env*` (except `.env.example`), logs, local tools and IDE files are ignored. | `.gitignore` |
| Dependencies | `npm audit --omit=dev`: 0 known vulnerabilities. | Run on 2026-12-09 |

## Risk register

| ID | Risk | Status | Plan |
|---|---|---|---|
| R-1 | The sign-in token is kept in `localStorage`, which any script on the page can read. An injected script could steal it. | Open | The strict CSP and React's escaping reduce the risk. Later: move the token to an httpOnly, SameSite cookie with CSRF protection. |
| R-2 | Abuse limits are kept in memory and keyed by client address. They reset on restart and are not shared between servers. Behind a proxy every request may share one address. | Open, acceptable for one server | Before running more than one instance or behind a proxy: rate-limit at the proxy or gateway, or use a shared store. Configure trusted forwarded headers only for the known proxy. |
| R-3 | Sign-in attempts are limited per address, not per account. Many addresses could slowly try one owner's password. | Open | Add a per-account limit or temporary lockout with a notification email. |
| R-4 | The production hosting for the built frontend is not decided, so its headers are not set yet. | Open (test setup covered) | The Docker image (`frontend/nginx.conf.template`) sends the same headers as `vite preview`, and CI checks the CSP header is present. A production host must do the same. Add HSTS once it is served over HTTPS. |
| R-5 | Development seed scripts use example owner emails. | Mitigated | Seeds are for local databases only; never run them on staging or production. Keep demo passwords outside the repository. |
| R-6 | The Overview page showed estimated fee income as "collected turnover". | Closed 2026-12-09 | Turnover now comes only from recorded payments and saved past-year totals. |
| R-7 | `docker-compose.yml` is a test setup: Flyway runs as MySQL `root`, the app user `hkb_app` has all privileges on its database, traffic is plain HTTP and ports are published. | Accepted for local testing | Ports bind to `127.0.0.1` only, and passwords and the JWT key come from an untracked `.env`. Before any shared or production use: separate least-privilege migration and runtime accounts, HTTPS, and secrets from a secret store. |
| R-8 | CI/CD publishes container images to GitHub Container Registry. | Mitigated | Images inherit the repository's private visibility, are pushed only from `develop` and `main` with the workflow's short-lived `GITHUB_TOKEN`, and contain no secrets (all come from the environment at run time). CI uses throwaway, masked passwords generated per run. |
