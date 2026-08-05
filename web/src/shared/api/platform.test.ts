import { afterEach, describe, expect, it, vi } from "vitest";

import {
  getSystemLLMConfig,
  listProviders,
  listUserModelProviderTypes,
  logoutCurrentSession,
  updateProviderModel
} from "./platform";
import { clearAuthSession, storeAuthSession } from "../auth/session";

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

afterEach(() => {
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("logoutCurrentSession", () => {
  it("revokes the current session with the stored access token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ success: true, message: "Logged out" }));
    vi.stubGlobal("fetch", fetchMock);
    storeAuthSession({ accessToken: "access-token", refreshToken: "refresh-token", expiresIn: 300, remember: false });

    await logoutCurrentSession();

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/iam/auth/logout", expect.objectContaining({ method: "POST" }));
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(request.headers).get("Authorization")).toBe("Bearer access-token");
  });
});

describe("User Model API", () => {
  it("loads Provider Types from the canonical endpoint", async () => {
    const response = {
      total: 1,
      items: [{
        id: "openai-compatible",
        display_name: "OpenAI Compatible",
        authentication_types: ["api_key"],
        configuration_schema: {},
        supports_model_discovery: true,
        supports_model_probe: true
      }]
    };
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(response));
    vi.stubGlobal("fetch", fetchMock);

    await expect(listUserModelProviderTypes()).resolves.toEqual(response);
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/user-model/provider-types",
      expect.objectContaining({ method: "GET" })
    );
  });

  it("loads Providers from the canonical endpoint", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({ total: 0, items: [] }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(listProviders()).resolves.toEqual({ total: 0, providers: [] });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/user-model/providers",
      expect.objectContaining({ method: "GET" })
    );
  });

  it.each([120600, "ERR_DEFAULT_MODEL_MISSING"])(
    "treats missing per-usage defaults (%s) as an empty configuration",
    async (code) => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({
      code,
      message: "Current user has not configured a default model for the requested usage."
    })));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSystemLLMConfig()).resolves.toEqual({ configs: [] });
    expect(fetchMock).toHaveBeenCalledTimes(3);
    }
  );

  it("preserves unexpected errors while loading default configurations", async () => {
    const fetchMock = vi.fn().mockImplementation(() => Promise.resolve(jsonResponse({
      code: "USER_MODEL_UNAVAILABLE",
      message: "User Model unavailable"
    }, 503)));
    vi.stubGlobal("fetch", fetchMock);

    await expect(getSystemLLMConfig()).rejects.toMatchObject({ status: 503, code: "USER_MODEL_UNAVAILABLE" });
  });

  it("updates only writable model fields and maps labels to feature_labels", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      id: "model-1",
      provider_id: "provider-1",
      provider_name: "Provider",
      model: "gpt-5",
      display_name: "GPT-5",
      feature_labels: ["chat", "reasoning"],
      disabled_capability_definition_ids: [],
      capability_definition_ids: ["chat-completion"],
      stream_supported: true,
      executable: true,
      capability_resolution_status: "resolved",
      health_status: "healthy",
      enabled: true
    }));
    vi.stubGlobal("fetch", fetchMock);

    await updateProviderModel("provider-1", "model-1", {
      name: "GPT-5",
      group_name: "OpenAI",
      model_types: ["chat", "reasoning"],
      capabilities: ["legacy-capability"],
      capability_definition_ids: ["read-only-capability"],
      stream_supported: false,
      default_params: { supports_stream: false },
      enabled: true
    });

    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/user-model/models/model-1",
      expect.objectContaining({ method: "PATCH" })
    );
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(JSON.parse(String(request.body))).toEqual({
      display_name: "GPT-5",
      group: "OpenAI",
      feature_labels: ["chat", "reasoning"],
      disabled_capability_definition_ids: [],
      enabled: true
    });
  });

  it("does not retry a failed User Model request against legacy endpoints", async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse({
      code: "USER_MODEL_UNAVAILABLE",
      message: "User Model unavailable"
    }, 503));
    vi.stubGlobal("fetch", fetchMock);

    await expect(listProviders()).rejects.toMatchObject({ status: 503 });
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/v1/user-model/providers");
  });
});
