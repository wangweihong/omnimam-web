import { describe, expect, it } from "vitest";

import { isUnauthorized } from "./errors";

describe("isUnauthorized", () => {
  it.each([
    { code: 220205, message: "Access Token 已过期。" },
    { code: "220206", message: "Token 或会话已撤销。" },
    { code: "ERR_IDENTITY_TOKEN_EXPIRED", message: "The access token has expired." },
    { code: "ERR_IDENTITY_TOKEN_REVOKED", message: "The token or session has been revoked." },
    { status: 401, message: "Unauthorized" },
    { message: "access token expired: access token expired" }
  ])("recognizes authentication failure: $code $status", (error) => {
    expect(isUnauthorized(error)).toBe(true);
  });

  it.each([
    { code: 220200, message: "The username or password is invalid." },
    { status: 403, message: "Forbidden" },
    { code: 500, message: "Internal server error" },
    new Error("request failed")
  ])("does not classify unrelated errors as authentication failures", (error) => {
    expect(isUnauthorized(error)).toBe(false);
  });
});
