const API_BASE = (import.meta.env.VITE_API_URL || "http://localhost:8080/api/v1").replace(/\/+$/, "");
const TOKEN_KEY = "hkb.accessToken";

export function getToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token) {
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearToken() {
  localStorage.removeItem(TOKEN_KEY);
}

export async function api(path, options = {}) {
  const headers = new Headers(options.headers || {});
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body !== undefined) headers.set("Content-Type", "application/json");
  headers.set("Accept", "application/json, application/problem+json");

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
  } catch {
    throw new Error(`Could not reach the API at ${API_BASE}. Check that the backend is running.`);
  }

  if (response.status === 401 && token) {
    clearToken();
    window.dispatchEvent(new Event("hkb:unauthorized"));
  }

  if (response.status === 204) return null;

  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("json") ? await response.json() : await response.text();
  if (!response.ok) {
    const message = typeof result === "object" && result
      ? result.detail || result.message || result.title
      : result;
    throw new Error(message || `Request failed with status ${response.status}.`);
  }
  return result;
}

export async function uploadFile(path, formData) {
  const headers = new Headers({ Accept: "application/json, application/problem+json" });
  const token = getToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);

  let response;
  try {
    response = await fetch(`${API_BASE}${path}`, { method: "POST", headers, body: formData });
  } catch {
    throw new Error(`Could not reach the API at ${API_BASE}. Check that the backend is running.`);
  }

  if (response.status === 401 && token) {
    clearToken();
    window.dispatchEvent(new Event("hkb:unauthorized"));
  }
  if (response.status === 204) return null;
  const contentType = response.headers.get("content-type") || "";
  const result = contentType.includes("json") ? await response.json() : await response.text();
  if (!response.ok) {
    const message = typeof result === "object" && result
      ? result.detail || result.message || result.title
      : result;
    throw new Error(message || `Request failed with status ${response.status}.`);
  }
  return result;
}

export const authApi = {
  signup: (body) => api("/auth/signup", { method: "POST", body }),
  login: (body) => api("/auth/login", { method: "POST", body }),
  requestPasswordReset: (body) => api("/auth/password/forgot", { method: "POST", body }),
  resetPassword: (body) => api("/auth/password/reset", { method: "POST", body }),
  me: () => api("/auth/me"),
};

export const hostellerImportApi = {
  preview(file) {
    const formData = new FormData();
    formData.append("file", file);
    return uploadFile("/hostellers/import/preview", formData);
  },
  confirm(hostellers) {
    return api("/hostellers/import/confirm", { method: "POST", body: { hostellers } });
  },
};

export const hostelStructureImportApi = {
  preview(file) {
    const formData = new FormData();
    formData.append("file", file);
    return uploadFile("/hostels/import/preview", formData);
  },
};
