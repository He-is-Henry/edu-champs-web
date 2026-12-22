import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { AuthResponse } from "./types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3500/api";

/** One shared axios instance. All domain files in lib/api use it. */
export const http = axios.create({
  baseURL: API_URL,
  withCredentials: true, // sends the httpOnly refresh cookie
});

// The access token lives in memory only (never localStorage), so XSS can't read it.
// A page reload starts with no token and gets a new one from the refresh cookie.
let accessToken: string | null = null;
export const setAccessToken = (token: string | null) => {
  accessToken = token;
};
export const getAccessToken = () => accessToken;

// Admin "view as student" preview. Kept in sessionStorage so a reload stays in preview, per tab.
export interface ViewAs {
  id: string;
  name: string;
}
const VIEW_AS_KEY = "ec_view_as";
let viewAs: ViewAs | null | undefined; // undefined = not loaded from storage yet

export function getViewAs(): ViewAs | null {
  if (viewAs === undefined) {
    try {
      viewAs = typeof window === "undefined" ? null : JSON.parse(window.sessionStorage.getItem(VIEW_AS_KEY) ?? "null");
    } catch {
      viewAs = null;
    }
  }
  return viewAs ?? null;
}
export function setViewAs(next: ViewAs | null) {
  viewAs = next;
  try {
    if (next) window.sessionStorage.setItem(VIEW_AS_KEY, JSON.stringify(next));
    else window.sessionStorage.removeItem(VIEW_AS_KEY);
  } catch {
    /* storage unavailable: preview just won't survive a reload */
  }
}
// The server only honours the header for GETs on these routes, so only send it there
const VIEW_AS_PATHS = /^\/(cohorts|profiles)(\/|$)/;

let onAuthFailure: (() => void) | null = null;
/** AuthProvider registers this so a dead session sends the user to /login. */
export const setAuthFailureHandler = (fn: (() => void) | null) => {
  onAuthFailure = fn;
};

let refreshing: Promise<AuthResponse | null> | null = null;

/** Asks the server for a new access token. Concurrent callers share one request. */
export function refreshSession(): Promise<AuthResponse | null> {
  refreshing ??= http
    .post<AuthResponse>("/auth/refresh")
    .then((res) => {
      setAccessToken(res.data.accessToken);
      return res.data;
    })
    .catch(() => {
      setAccessToken(null);
      return null;
    })
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

const NO_REFRESH_PATHS = ["/auth/login", "/auth/signup", "/auth/refresh", "/auth/logout"];

type Retryable = InternalAxiosRequestConfig & { _retried?: boolean };

http.interceptors.request.use((config) => {
  if (accessToken) config.headers.Authorization = `Bearer ${accessToken}`;
  const preview = getViewAs();
  if (preview && config.method?.toLowerCase() === "get" && VIEW_AS_PATHS.test(config.url ?? "")) {
    config.headers["X-View-As"] = preview.id;
  }
  return config;
});

http.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as Retryable | undefined;
    const skip = NO_REFRESH_PATHS.some((p) => original?.url?.startsWith(p));

    if (error.response?.status === 401 && original && !original._retried && !skip) {
      original._retried = true;
      const session = await refreshSession();
      if (session) {
        original.headers.Authorization = `Bearer ${session.accessToken}`;
        return http(original);
      }
      onAuthFailure?.();
    }
    return Promise.reject(error);
  },
);

/** Turns any thrown value into a message that is safe to show the user. */
export function apiError(err: unknown, fallback = "Something went wrong. Please try again."): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as
      | { error?: { message?: string; issues?: { path: string; message: string }[] } }
      | undefined;
    const issues = data?.error?.issues;
    if (issues?.length) return issues.map((i) => i.message).join(". ");
    if (data?.error?.message) return data.error.message;
    if (!err.response) return "Can't reach the server. Check your connection.";
  }
  return fallback;
}
