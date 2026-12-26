import axios from "axios";

const TOKEN_KEY = "yy_token";

function normalizeBaseUrl(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  return trimmed.replace(/\/+$/, "") || "/";
}

function resolveApiBaseUrl() {
  const configured = normalizeBaseUrl(import.meta.env.VITE_API_URL);
  if (configured) {
    return configured.endsWith("/api") ? configured : `${configured.replace(/\/$/, "")}/api`;
  }
  if (import.meta.env.DEV && typeof window !== "undefined" && window.location.protocol === "file:") {
    return "http://localhost:5000/api";
  }
  return "/api";
}

export const API_BASE_URL = resolveApiBaseUrl();

const configuredSocketUrl = normalizeBaseUrl(import.meta.env.VITE_SOCKET_URL);
export const SOCKET_BASE_URL =
  configuredSocketUrl || (API_BASE_URL.startsWith("/") ? "/" : API_BASE_URL.replace(/\/api$/, ""));

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem(TOKEN_KEY);
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  (res) => res,
  (error) => {
    const status = error.response?.status;
    const serverMessage =
      error.response?.data?.message || error.response?.data?.errors?.[0]?.message;
    const unreachable = import.meta.env.DEV
      ? "Cannot reach the backend API at http://localhost:5000. Start it with \"npm run dev\" in frontend/backend."
      : "Cannot reach the backend API. The server may be down or still starting; please retry.";
    const message =
      serverMessage ||
      (status === 404 || status === 502 || status === 503 || status === 504 || (!error.response && error.request)
        ? unreachable
        : status >= 500
          ? "The server hit an error. Check the backend logs and try again."
          : error.message || "Something went wrong");
    error.friendlyMessage = message;
    if (status === 401 && !error.config?.url?.includes("/auth/login") && !error.config?.url?.includes("/admin/login")) {
      window.dispatchEvent(new CustomEvent("yy:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export const TOKEN_STORAGE_KEY = TOKEN_KEY;
export const getErrorMessage = (error) => error?.friendlyMessage || error?.response?.data?.message || "Something went wrong";

export const notifyError = (error) => getErrorMessage(error);

export default api;
