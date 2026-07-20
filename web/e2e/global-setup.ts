import type { FullConfig } from "@playwright/test";
import { execFileSync } from "node:child_process";

export default async function globalSetup(config: FullConfig) {
  if (process.env.OMNIMAM_E2E_ALLOW_MUTATION !== "1") {
    throw new Error("Real E2E requires OMNIMAM_E2E_ALLOW_MUTATION=1 and a disposable database.");
  }
  const baseURL = config.projects.find((project) => project.name.startsWith("real-"))?.use.baseURL as string;
  const apiURL = new URL("/api/v1/me", baseURL).toString().replace(":9990", ":8080");
  const response = await fetch(apiURL);
  if (!response.ok) throw new Error(`Backend readiness failed: ${response.status}`);
  const me = await response.json() as { permissions?: string[] };
  const required = [
    "asset.read", "asset.create", "asset.upload", "asset.update", "asset.delete", "asset.label.manage",
    "asset.collection.read", "asset.collection.manage", "asset.artifact.read", "asset.artifact.register",
    "asset.content.read", "asset.representation.read", "asset.reference.read",
    "task.atomic.operate", "task.group.operate", "task.schedule.manage",
    "aiapp.application.read", "aiapp.application.run", "sse.stream.read", "sse.history.read"
  ];
  const missing = required.filter((permission) => !me.permissions?.includes(permission));
  if (missing.length) throw new Error(`Backend is not ready for v1.5.1 E2E. Missing permissions: ${missing.join(", ")}`);

  const databaseName = process.env.OMNIMAM_E2E_DATABASE_NAME || "";
  if (!/(e2e|test)/i.test(databaseName)) {
    throw new Error("OMNIMAM_E2E_DATABASE_NAME must identify a disposable E2E/test database.");
  }
  const resetExecutable = process.env.OMNIMAM_E2E_RESET_EXECUTABLE;
  if (!resetExecutable) throw new Error("OMNIMAM_E2E_RESET_EXECUTABLE is required to reset and seed the disposable database.");
  const resetArgs = JSON.parse(process.env.OMNIMAM_E2E_RESET_ARGS || "[]") as unknown;
  if (!Array.isArray(resetArgs) || !resetArgs.every((value) => typeof value === "string")) {
    throw new Error("OMNIMAM_E2E_RESET_ARGS must be a JSON array of strings.");
  }
  execFileSync(resetExecutable, resetArgs, { stdio: "inherit", env: process.env });
}
