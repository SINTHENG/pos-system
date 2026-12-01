import axios, { AxiosError } from "axios";
import type { ApiError } from "@/types";

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080/api";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK !== "false";

export const apiClient = axios.create({
  baseURL: API_URL,
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// Built-in Next.js /api/[resource] client (backed by Supabase) used as fallback
// when an external backend does not yet implement a given resource endpoint.
export const localApiClient = axios.create({
  baseURL: "/api",
  headers: { "Content-Type": "application/json" },
  timeout: 10000,
});

// Attach the JWT issued by the Spring Boot backend (when auth is wired up).
apiClient.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("pos_token");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

/** True when the remote endpoint doesn't exist yet or failed on the external backend (401/403/404/405/5xx/network). */
export function isEndpointUnavailable(error: unknown, includeServerErrors = true): boolean {
  if (error instanceof AxiosError) {
    const status = error.response?.status;
    if (!status) return true;
    if (status === 401 || status === 403 || status === 404 || status === 405 || status === 501) {
      return true;
    }
    if (includeServerErrors && status >= 500) {
      return true;
    }
  }
  return false;
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof AxiosError) {
    return {
      message: (error.response?.data as { message?: string })?.message ?? error.message,
      status: error.response?.status,
    };
  }
  return { message: error instanceof Error ? error.message : "Unknown error" };
}
