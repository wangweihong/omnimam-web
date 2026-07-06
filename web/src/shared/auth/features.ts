import type { FeatureFlags, MeResponse } from "../api/types";

const legacyPermissionAliases: Record<string, string[]> = {
  // Temporary bridge while backend /me migrates to SSOT task-center permissions.
  "task.run.operate": ["task.create", "task.read", "task.cancel"]
};

export function hasPermission(me: MeResponse | null, permission: string) {
  if (!permission) return true;
  const permissions = me?.permissions ?? [];
  return permissions.includes(permission) || Boolean(legacyPermissionAliases[permission]?.some((alias) => permissions.includes(alias)));
}

export function featureEnabled(flags: FeatureFlags | undefined, feature: string) {
  if (!feature) return true;
  return Boolean(flags?.[feature]);
}
