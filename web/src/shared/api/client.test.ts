import { afterEach, describe, expect, it, vi } from "vitest";

import { clearAuthSession, storeAuthSession } from "../auth/session";
import { ApiClient } from "./client";

afterEach(() => {
  clearAuthSession();
  vi.restoreAllMocks();
});

describe("ApiClient protected content requests", () => {
  it.each([
    ["blob", () => new ApiClient().requestBlob("/protected"), new Blob(["content"])],
    ["text", () => new ApiClient().requestText("/protected"), "content"],
  ])("adds the stored bearer token to %s responses", async (_kind, request, body) => {
    const response = body instanceof Blob
      ? {
          ok: true,
          status: 200,
          headers: new Headers({ "Content-Type": "application/octet-stream" }),
          blob: vi.fn().mockResolvedValue(body),
        } as unknown as Response
      : new Response(body, { headers: { "Content-Type": "text/plain" } });
    const fetchMock = vi.fn().mockResolvedValue(response);
    vi.stubGlobal("fetch", fetchMock);
    storeAuthSession({ accessToken: "access-token", refreshToken: "refresh-token", expiresIn: 300, remember: false });

    await request();

    const init = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer access-token");
  });
});
