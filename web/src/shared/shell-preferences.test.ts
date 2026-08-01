import { beforeEach, describe, expect, it } from "vitest";

import { readSidebarCollapsed, sidebarCollapsedStorageKey, writeSidebarCollapsed } from "./shell-preferences";

describe("shell preferences", () => {
  beforeEach(() => window.localStorage.clear());

  it("defaults to expanded and persists both collapse states", () => {
    expect(readSidebarCollapsed()).toBe(false);
    writeSidebarCollapsed(true);
    expect(window.localStorage.getItem(sidebarCollapsedStorageKey)).toBe("true");
    expect(readSidebarCollapsed()).toBe(true);
    writeSidebarCollapsed(false);
    expect(window.localStorage.getItem(sidebarCollapsedStorageKey)).toBe("false");
    expect(readSidebarCollapsed()).toBe(false);
  });
});
