import { afterEach, describe, expect, it, vi } from "vitest";

import { logoutCurrentSession } from "./platform";
import { clearAuthSession, storeAuthSession } from "../auth/session";

describe("logoutCurrentSession", () => {
  afterEach(() => {
    clearAuthSession();
    vi.restoreAllMocks();
  });

  it("revokes the current session with the stored access token", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(JSON.stringify({ success: true, message: "Logged out" }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }));
    vi.stubGlobal("fetch", fetchMock);
    storeAuthSession({ accessToken: "access-token", refreshToken: "refresh-token", expiresIn: 300, remember: false });

    await logoutCurrentSession();

    expect(fetchMock).toHaveBeenCalledWith("/api/v1/iam/auth/logout", expect.objectContaining({ method: "POST" }));
    const request = fetchMock.mock.calls[0]?.[1] as RequestInit;
    expect(new Headers(request.headers).get("Authorization")).toBe("Bearer access-token");
  });
});
