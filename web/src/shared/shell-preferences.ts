export const sidebarCollapsedStorageKey = "omnimam-sidebar-collapsed";

export function readSidebarCollapsed() {
  if (typeof window === "undefined") return false;
  return window.localStorage.getItem(sidebarCollapsedStorageKey) === "true";
}

export function writeSidebarCollapsed(collapsed: boolean) {
  if (typeof window !== "undefined") {
    window.localStorage.setItem(sidebarCollapsedStorageKey, String(collapsed));
  }
}
