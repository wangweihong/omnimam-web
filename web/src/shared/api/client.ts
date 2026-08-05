import type { CoreErrorResponse } from "./types";
import { getAccessToken } from "../auth/session";

export class ApiError extends Error {
  code: number | string;
  detail?: string;
  messages?: Record<string, string>;
  causes?: unknown[];
  status: number;
  retryable: boolean;
  data?: Record<string, unknown>;

  constructor(status: number, body: CoreErrorResponse) {
    super(body.detail || body.message || `HTTP ${status}`);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
    this.detail = body.detail;
    this.messages = body.messages;
    this.causes = body.causes;
    this.retryable = Boolean(body.retryable);
    this.data = body.data && typeof body.data === "object" && !Array.isArray(body.data)
      ? body.data as Record<string, unknown>
      : undefined;
  }
}

export interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  query?: Record<string, string | number | boolean | undefined | null>;
}

export class ApiClient {
  constructor(private readonly baseURL = "/api/v1") {}

  async get<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "GET" });
  }

  async post<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "POST", body });
  }

  async patch<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "PATCH", body });
  }

  async put<T>(path: string, body?: unknown, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "PUT", body });
  }

  async delete<T>(path: string, options: RequestOptions = {}): Promise<T> {
    return this.request<T>(path, { ...options, method: "DELETE" });
  }

  async request<T>(path: string, options: RequestOptions = {}): Promise<T> {
    const url = this.buildURL(path, options.query);
    const headers = new Headers(options.headers);
    const accessToken = getAccessToken();
    if (accessToken && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${accessToken}`);
    const { body, query, ...requestOptions } = options;
    void query;
    const init: RequestInit = { ...requestOptions, headers };

    if (body instanceof FormData || body instanceof Blob || body instanceof ArrayBuffer) {
      init.body = body;
    } else if (body !== undefined) {
      headers.set("Content-Type", "application/json");
      init.body = JSON.stringify(body);
    }

    const response = await fetch(url, init);
    await throwForResponseError(response);

    if (response.status === 204) {
      return undefined as T;
    }
    const data = await response.json();
    if (isBusinessErrorResponse(data)) {
      throw new ApiError(response.status, data);
    }
    return data as T;
  }

  async requestBlob(path: string, options: RequestOptions = {}): Promise<Blob> {
    const url = this.buildURL(path, options.query);
    const headers = new Headers(options.headers);
    const accessToken = getAccessToken();
    if (accessToken && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${accessToken}`);
    const { body, query, ...requestOptions } = options;
    void query;
    const init: RequestInit = { ...requestOptions, headers };
    if (body instanceof Blob || body instanceof ArrayBuffer || body instanceof FormData) init.body = body;
    else if (body !== undefined) {
      headers.set("Content-Type", "application/json");
      init.body = JSON.stringify(body);
    }
    const response = await fetch(url, init);
    await throwForResponseError(response);
    if (response.headers.get("content-type")?.includes("application/json")) {
      const data = await response.json();
      if (isBusinessErrorResponse(data)) throw new ApiError(response.status, data);
      throw new Error("Expected binary response but received JSON");
    }
    return response.blob();
  }

  async requestText(path: string, options: RequestOptions = {}): Promise<string> {
    const url = this.buildURL(path, options.query);
    const headers = new Headers(options.headers);
    const accessToken = getAccessToken();
    if (accessToken && !headers.has("Authorization")) headers.set("Authorization", `Bearer ${accessToken}`);
    const { body, query, ...requestOptions } = options;
    void query;
    const init: RequestInit = { ...requestOptions, headers };
    if (body !== undefined) {
      headers.set("Content-Type", "text/plain;charset=UTF-8");
      init.body = String(body);
    }
    const response = await fetch(url, init);
    await throwForResponseError(response);
    if (response.headers.get("content-type")?.includes("application/json")) {
      const data = await response.json();
      if (isBusinessErrorResponse(data)) throw new ApiError(response.status, data);
      throw new Error("Expected text response but received JSON");
    }
    return response.text();
  }

  private buildURL(path: string, query?: RequestOptions["query"]): string {
    const url = new URL(`${this.baseURL}${path}`, window.location.origin);
    Object.entries(query || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== "") {
        url.searchParams.set(key, String(value));
      }
    });
    return url.pathname + url.search;
  }
}

export const apiClient = new ApiClient();

function isBusinessErrorResponse(value: unknown): value is CoreErrorResponse {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const body = value as Partial<CoreErrorResponse>;
  if (!((typeof body.code === "number" || typeof body.code === "string") && typeof body.message === "string")) return false;
  return !(body.code === 0 || body.code === "0");
}

async function throwForResponseError(response: Response) {
  if (response.ok) return;
  const body = await response.json().catch(() => ({
    code: response.status,
    message: response.statusText,
    detail: response.statusText,
    retryable: response.status >= 500
  }));
  throw new ApiError(response.status, body as CoreErrorResponse);
}

export function mergeHeaders(...sources: Array<HeadersInit | undefined>): Headers {
  const result = new Headers();
  sources.forEach((source) => new Headers(source).forEach((value, key) => result.set(key, value)));
  return result;
}
