import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ToastViewport";
import { i18n } from "@/i18n";
import type { InfraNode, InfraRuntime, RuntimeProfile } from "@/shared/api/generated/infrastructure-client";
import { InfrastructureOverview, type InfrastructurePermissions } from "./infrastructure-overview";
import { TooltipProvider } from "./tooltip";

const api = vi.hoisted(() => ({
  listRuntimes: vi.fn(),
  reconcileRuntime: vi.fn(),
  deleteRuntime: vi.fn(),
  listNodes: vi.fn(),
  listProfiles: vi.fn(),
}));

vi.mock("@/shared/api/generated/infrastructure-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/infrastructure-client")>(),
  list_infra_runtimes: api.listRuntimes,
  reconcile_infra_runtime: api.reconcileRuntime,
  delete_infra_runtime: api.deleteRuntime,
  list_infra_nodes: api.listNodes,
  list_infra_runtime_profiles: api.listProfiles,
}));

const runningRuntime = {
  id: "runtime-running",
  runtime_mode: "SERVICE",
  status: "RUNNING",
  requesting_service: "task-center",
  owner_domain: "agent",
  owner_reference: "agent-1",
  runtime_profile_id: "agent-service",
  runtime_profile_revision: "1",
  provider_type: "docker",
  request_id: "request-1",
  created_at: "2026-08-04T01:00:00Z",
  updated_at: "2026-08-04T01:05:00Z",
} satisfies InfraRuntime;

const stoppedRuntime = {
  ...runningRuntime,
  id: "runtime-stopped",
  status: "STOPPED",
  request_id: "request-2",
} satisfies InfraRuntime;

const node = {
  id: "node-local",
  status: "ONLINE",
  cpu_cores: 8,
  memory_mb: 16384,
  gpu_count: 1,
  provider_type: "docker",
} satisfies InfraNode;

const profile = {
  id: "agent-service",
  revision: "1",
  status: "ACTIVE",
  runtime_mode: "SERVICE",
  provider_type: "docker",
  capabilities: ["workspace", "endpoint"],
} satisfies RuntimeProfile;

const permissions: InfrastructurePermissions = {
  canReadRuntimes: true,
  canReconcileRuntimes: true,
  canDeleteRuntimes: true,
  canReadNodes: true,
  canReadProfiles: true,
};

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listRuntimes.mockReset().mockResolvedValue({ total: 2, items: [runningRuntime, stoppedRuntime] });
  api.reconcileRuntime.mockReset().mockResolvedValue(runningRuntime);
  api.deleteRuntime.mockReset().mockResolvedValue({ ...stoppedRuntime, status: "DELETED" });
  api.listNodes.mockReset().mockResolvedValue({ total: 1, items: [node] });
  api.listProfiles.mockReset().mockResolvedValue({ total: 1, items: [profile] });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return <QueryClientProvider client={client}><ToastProvider><TooltipProvider>{children}</TooltipProvider></ToastProvider></QueryClientProvider>;
}

describe("InfrastructureOverview", () => {
  it("loads Infrastructure resources from the independent API", async () => {
    render(providers(<InfrastructureOverview permissions={permissions} />));

    expect(screen.getByRole("heading", { level: 1, name: "基础设施" })).toBeInTheDocument();
    expect(await screen.findByText("runtime-running")).toBeInTheDocument();
    expect(api.listRuntimes).toHaveBeenCalledWith({ page_num: 0, page_size: 20, status: undefined });
    expect(api.listNodes).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("tab", { name: "Node" }));
    expect(await screen.findByText("node-local")).toBeInTheDocument();
    expect(api.listNodes).toHaveBeenCalledWith({ page_num: 0, page_size: 20, status: undefined });

    fireEvent.click(screen.getByRole("tab", { name: "RuntimeProfile" }));
    expect(await screen.findByText("workspace")).toBeInTheDocument();
    expect(api.listProfiles).toHaveBeenCalledTimes(1);
  });

  it("offers reconciliation and terminal-runtime cleanup according to permissions", async () => {
    render(providers(<InfrastructureOverview permissions={permissions} />));

    await screen.findByText("runtime-running");
    const reconcileButtons = screen.getAllByRole("button", { name: "对账" });
    expect(reconcileButtons).toHaveLength(2);
    fireEvent.click(reconcileButtons[0]);
    await waitFor(() => expect(api.reconcileRuntime).toHaveBeenCalledWith({ runtime_id: "runtime-running" }, {}));

    const cleanupButton = screen.getByRole("button", { name: "清理" });
    fireEvent.click(cleanupButton);
    const dialog = await screen.findByRole("alertdialog");
    expect(within(dialog).getByText(/runtime-stopped/)).toBeInTheDocument();
    fireEvent.click(within(dialog).getByRole("button", { name: "清理" }));
    await waitFor(() => expect(api.deleteRuntime).toHaveBeenCalledWith({ runtime_id: "runtime-stopped" }, {}));
  });

  it("hides runtime operations without their permissions", async () => {
    render(providers(<InfrastructureOverview permissions={{ ...permissions, canReconcileRuntimes: false, canDeleteRuntimes: false }} />));

    await screen.findByText("runtime-running");
    expect(screen.queryByRole("button", { name: "对账" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "清理" })).not.toBeInTheDocument();
  });
});
