import { afterEach, describe, expect, it, vi } from "vitest";
import { createUUID } from "./uuid";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("createUUID", () => {
  it("uses crypto.randomUUID when the browser supports it", () => {
    vi.stubGlobal("crypto", {
      randomUUID: () => "123e4567-e89b-42d3-a456-426614174000",
    });

    expect(createUUID()).toBe("123e4567-e89b-42d3-a456-426614174000");
  });

  it("creates an RFC 4122 v4 UUID when randomUUID is blocked", () => {
    vi.stubGlobal("crypto", {
      randomUUID: () => {
        throw new DOMException("Secure context required", "SecurityError");
      },
      getRandomValues: (bytes: Uint8Array) => {
        bytes.fill(0);
        return bytes;
      },
    });

    expect(createUUID()).toBe("00000000-0000-4000-8000-000000000000");
  });

  it("still creates a v4 UUID when Web Crypto is unavailable", () => {
    vi.stubGlobal("crypto", undefined);

    expect(createUUID()).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
});
