import axios from "axios";

const TOKEN_KEY = "yy_token";

export const api = axios.create({
  baseURL: "/api",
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
    const message =
      error.response?.data?.message ||
      error.response?.data?.errors?.[0]?.message ||
      error.message ||
      "Something went wrong";
    error.friendlyMessage = message;
    if (status === 401 && !error.config?.url?.includes("/auth/login") && !error.config?.url?.includes("/admin/login")) {
      // Let the caller/context handle clearing the session.
      window.dispatchEvent(new CustomEvent("yy:unauthorized"));
    }
    return Promise.reject(error);
  }
);

export const TOKEN_STORAGE_KEY = TOKEN_KEY;
export const getErrorMessage = (error) => error?.friendlyMessage || error?.response?.data?.message || "Something went wrong";

export const notifyError = (error) => getErrorMessage(error);

export default api;
