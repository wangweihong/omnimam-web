import type { FeatureFlags, MeResponse } from "../api/types";

const legacyPermissionAliases: Record<string, string[]> = {
  // Temporary bridge while backend /me migrates to workflow-canvas v1.7 permissions.
  "workflow.canvas.read": ["canvas.read"],
  "workflow.canvas.edit": ["canvas.write", "canvas.classic", "canvas.smart"],
  "workflow.canvas.publish": ["canvas.write"],
  "workflow.canvas.delete": ["canvas.write"],
  "workflow.run.create": ["canvas.execute"],
  "workflow.run.read": ["canvas.read"],
  "workflow.run.cancel": ["canvas.execute"],
  "workflow.run.retry": ["canvas.execute"],
  // Temporary bridge while backend /me migrates to SSOT task-center permissions.
  "task.atomic.operate": ["task.run.operate", "task.create", "task.read", "task.cancel"],
  "task.group.operate": ["task.run.operate", "task.definition.manage"],
  "task.schedule.manage": ["task.definition.manage", "task.operation.admin"],
  // Temporary bridge while backend /me migrates to application-platform v0.8 permissions.
  "aiapp.provider_capability.read": ["aiapp.adapter.read", "aiapp.admin.manage_all"],
  "aiapp.application.read": ["aiapp.application.manage_own", "aiapp.admin.manage_all"],
  "aiapp.application.manage": ["aiapp.application.manage_own", "aiapp.template.manage_own", "aiapp.admin.manage_all"],
  "aiapp.application.run": ["aiapp.engine.use", "aiapp.run.operate_own", "aiapp.admin.manage_all"],
  "aiapp.engine_instance.read": ["aiapp.engine.manage_own", "aiapp.application.manage_own", "aiapp.admin.manage_all"],
  "aiapp.engine_instance.manage": ["aiapp.engine.manage_own", "aiapp.admin.manage_all"],
  "aiapp.engine_binding.manage": ["aiapp.engine.manage_own", "aiapp.admin.manage_all"],
  "aiapp.comfyui_workflow.read": ["aiapp.application.manage_own", "aiapp.admin.manage_all"],
  "aiapp.comfyui_workflow.manage": ["aiapp.application.manage_own", "aiapp.admin.manage_all"],
  "aiapp.comfyui_workflow.validate": ["aiapp.application.manage_own", "aiapp.admin.manage_all"],
  "aiapp.comfyui_workflow.convert": ["aiapp.application.manage_own", "aiapp.admin.manage_all"]
};

export function hasPermission(me: MeResponse | null, permission: string) {
  if (!permission) return true;
  const permissions = me?.permissions ?? [];
  return permissions.includes(permission) || Boolean(legacyPermissionAliases[permission]?.some((alias) => permissions.includes(alias)));
}

export function isSystemAdmin(me: MeResponse | null) {
  return Boolean(me?.roles.some((role) => {
    const normalized = role.trim().toUpperCase();
    return normalized === "ADMIN" || normalized === "SUPER_ADMIN";
  }));
}

export function featureEnabled(flags: FeatureFlags | undefined, feature: string) {
  if (!feature) return true;
  return Boolean(flags?.[feature]);
}
