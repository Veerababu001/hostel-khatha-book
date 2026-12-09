import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

// Security headers for the local dev server and `vite preview`.
// Whoever hosts the production build (CDN, Nginx, ...) must send the same headers;
// see SECURITY.md.
const baseHeaders = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "camera=(), microphone=(), geolocation=(), payment=()",
};

function contentSecurityPolicy(apiOrigin) {
  return [
    "default-src 'self'",
    // The built app loads scripts only from its own origin.
    "script-src 'self'",
    // React and Motion set inline style attributes.
    "style-src 'self' 'unsafe-inline'",
    // Hostel and hosteller photos may be uploads (blob/data) or https links an owner saved.
    "img-src 'self' data: blob: https:",
    "font-src 'self'",
    `connect-src 'self' ${apiOrigin}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join("; ");
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "VITE_");
  const apiOrigin = new URL(env.VITE_API_URL || "http://localhost:8080/api/v1").origin;
  return {
    plugins: [react()],
    publicDir: "public",
    // The dev server needs inline scripts and websockets for hot reload, so the strict
    // CSP is applied to the production preview only.
    server: { headers: baseHeaders },
    preview: { headers: { ...baseHeaders, "Content-Security-Policy": contentSecurityPolicy(apiOrigin) } },
  };
});
