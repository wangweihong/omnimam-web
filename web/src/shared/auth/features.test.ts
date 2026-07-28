import { describe, expect, it } from "vitest";

import type { MeResponse } from "../api/types";
import { isSystemAdmin } from "./features";

function meWithRoles(...roles: string[]): MeResponse {
  return {
    user: { id: "user-1", name: "User" },
    roles,
    permissions: [],
    feature_flags: {},
  };
}

describe("isSystemAdmin", () => {
  it.each(["admin", "ADMIN", "super_admin", "SUPER_ADMIN"])("accepts backend role %s", (role) => {
    expect(isSystemAdmin(meWithRoles(role))).toBe(true);
  });

  it("rejects ordinary users and missing sessions", () => {
    expect(isSystemAdmin(meWithRoles("regular_user"))).toBe(false);
    expect(isSystemAdmin(null)).toBe(false);
  });
});
