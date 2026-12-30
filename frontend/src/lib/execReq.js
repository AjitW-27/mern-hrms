// import axios from "axios";

// export const API_BASE_URL = String(
//   import.meta.env.VITE_API_URL || "/api",
// ).replace(/\/+$/, "");

// export const SOCKET_BASE_URL = API_BASE_URL.replace(/\/api\/?$/, "");

// const client = axios.create({
//   baseURL: API_BASE_URL,
//   timeout: 20000,
// });

// const getToken = () =>
//   localStorage.getItem("hrms_token") ||
//   localStorage.getItem("token") ||
//   sessionStorage.getItem("token");

// client.interceptors.request.use(
//   (config) => {
//     const token = getToken();
//     if (token) {
//       config.headers = config.headers || {};
//       config.headers.Authorization = `Bearer ${token}`;
//     }
//     return config;
//   },
//   (error) => Promise.reject(error),
// );

// client.interceptors.response.use(
//   (response) => response,
//   (error) => {
//     if (error?.response?.status === 401) {
//       ["token", "hrms_token", "refreshToken", "hrms_refresh_token"].forEach((key) => {
//         localStorage.removeItem(key);
//         sessionStorage.removeItem(key);
//       });
//       if (window.location.pathname !== "/") {
//         window.location.href = "/";
//       }
//     }
//     return Promise.reject(error);
//   },
// );

// /**
//  * Central HRMS request helper.
//  * GET can be used directly: execReq("/attendance?date=2026-09-18")
//  * Other verbs stay available as familiar helpers: execReq.post(...), etc.
//  */
// const execReq = (url, config = {}) => client.get(url, config);

// execReq.get = (url, config = {}) => client.get(url, config);
// execReq.post = (url, data, config = {}) => client.post(url, data, config);
// execReq.put = (url, data, config = {}) => client.put(url, data, config);
// execReq.patch = (url, data, config = {}) => client.patch(url, data, config);
// execReq.delete = (url, config = {}) => client.delete(url, config);
// execReq.request = (config) => client.request(config);
// execReq.client = client;

// export default execReq;
import axios from "axios";

export const API_BASE_URL = String(
  import.meta.env.VITE_API_URL || "/api"
).replace(/\/+$/, "");

export const SOCKET_BASE_URL =
  API_BASE_URL.replace(/\/api\/?$/, "") || window.location.origin;

const client = axios.create({
  baseURL: API_BASE_URL,
  timeout: 20000,
});

const storageKeys = ["hrms_token", "token"];
const refreshKeys = ["hrms_refresh_token", "refreshToken"];
const remembered = () => localStorage.getItem("rememberMe") === "true";
const readFirst = (storage, keys) => keys.map((key) => storage.getItem(key)).find(Boolean) || "";
const getToken = () => {
  const preferred = remembered() ? localStorage : sessionStorage;
  const fallback = remembered() ? sessionStorage : localStorage;
  return readFirst(preferred, storageKeys) || readFirst(fallback, storageKeys);
};

const getRefreshToken = () => {
  const preferred = remembered() ? localStorage : sessionStorage;
  const fallback = remembered() ? sessionStorage : localStorage;
  return readFirst(preferred, refreshKeys) || readFirst(fallback, refreshKeys);
};

const clearAuth = () => {
  ["token", "hrms_token", "refreshToken", "hrms_refresh_token", "rememberMe"].forEach((key) => {
    localStorage.removeItem(key);
    sessionStorage.removeItem(key);
  });
  localStorage.removeItem("hrms_user");
  sessionStorage.removeItem("hrms_user");
};

const storeTokens = ({ accessToken, refreshToken }) => {
  const storage = remembered() ? localStorage : sessionStorage;
  const otherStorage = storage === localStorage ? sessionStorage : localStorage;
  [...storageKeys, ...refreshKeys].forEach((key) => otherStorage.removeItem(key));
  if (accessToken) {
    storage.setItem("token", accessToken);
    storage.setItem("hrms_token", accessToken);
  }
  if (refreshToken) {
    storage.setItem("refreshToken", refreshToken);
    storage.setItem("hrms_refresh_token", refreshToken);
  }
};

export const persistAuthTokens = (accessToken, refreshToken, rememberMe = remembered()) => {
  localStorage.setItem("rememberMe", String(Boolean(rememberMe)));
  const storage = rememberMe ? localStorage : sessionStorage;
  const otherStorage = rememberMe ? sessionStorage : localStorage;
  [...storageKeys, ...refreshKeys].forEach((key) => otherStorage.removeItem(key));
  if (accessToken) storageKeys.forEach((key) => storage.setItem(key, accessToken));
  if (refreshToken) refreshKeys.forEach((key) => storage.setItem(key, refreshToken));
};

client.interceptors.request.use(
  (config) => {
    const token = getToken();

    if (token) {
      config.headers = config.headers || {};
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

let refreshPromise = null;
let redirectingForAuthFailure = false;

const redirectToLogin = () => {
  if (redirectingForAuthFailure || typeof window === "undefined" || window.location.pathname === "/") return;
  redirectingForAuthFailure = true;
  window.location.assign("/");
};

client.interceptors.response.use(
  (response) => response,
  async (error) => {
    const request = error?.config;
    const path = String(request?.url || "");
    const isAuthRequest = path.includes("/auth/login") || path.includes("/auth/refresh-token") || path.includes("/auth/google");
    const status = error?.response?.status;

    if (status === 403) {
      console.warn("[api] Permission denied", {
        method: request?.method?.toUpperCase(),
        url: path,
        code: error?.response?.data?.code,
        message: error?.response?.data?.message,
      });
      return Promise.reject(error);
    }

    // Invalid credentials must be shown by Login.jsx, not treated as an
    // expired session. Protected requests refresh once before signing out.
    if (status !== 401 || !request || isAuthRequest || request._retry) {
      return Promise.reject(error);
    }

    const refreshToken = getRefreshToken();
    if (refreshToken) {
      request._retry = true;
      try {
        refreshPromise ||= client.post("/auth/refresh-token", { refreshToken });
        const response = await refreshPromise;
        const payload = response?.data?.data || response?.data || {};
        if (!payload.accessToken) throw new Error("Refresh response is missing an access token.");
        storeTokens(payload);
        request.headers = request.headers || {};
        request.headers.Authorization = `Bearer ${payload.accessToken}`;
        return client(request);
      } catch (refreshError) {
        clearAuth();
        console.warn("[api] Session refresh failed", { status: refreshError?.response?.status, message: refreshError?.response?.data?.message });
      } finally {
        refreshPromise = null;
      }
    } else {
      clearAuth();
    }

    redirectToLogin();
    return Promise.reject(error);
  }
);

/**
 * Central HRMS request helper.
 *
 * GET:
 *   execReq("/attendance?date=2026-09-18")
 *
 * Other verbs:
 *   execReq.post(...)
 *   execReq.put(...)
 *   execReq.patch(...)
 *   execReq.delete(...)
 */

const execReq = (url, config = {}) => client.get(url, config);

export const requirePathParam = (name, value, url = "") => {
  if (value === undefined || value === null || String(value).trim() === "") {
    const error = new Error(`Missing required path parameter: ${name}`);
    console.error(`[api] ${error.message}`, { name, url });
    throw error;
  }
  return encodeURIComponent(String(value));
};

execReq.get = (url, config = {}) => client.get(url, config);

execReq.post = (url, data, config = {}) =>
  client.post(url, data, config);

execReq.put = (url, data, config = {}) =>
  client.put(url, data, config);

execReq.patch = (url, data, config = {}) =>
  client.patch(url, data, config);

execReq.delete = (url, config = {}) =>
  client.delete(url, config);

execReq.request = (config) => client.request(config);

execReq.client = client;

export default execReq;
