import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ToastViewport";
import { i18n } from "@/i18n";
import type { Agent, AgentProfile } from "@/shared/api/generated/agent-client";
import type { StudioApplication, StudioSourceState } from "@/shared/api/generated/appstudio-client";
import { TooltipProvider } from "./tooltip";
import { AgentOverview, AppStudioDetailPage, AppStudioOverview, type StudioDomainPermissions } from "./studio-domains";

const agentApi = vi.hoisted(() => ({
  listAgents: vi.fn(),
  listProfiles: vi.fn(),
  createAgent: vi.fn(),
}));

const appStudioApi = vi.hoisted(() => ({
  listApplications: vi.fn(),
  createApplication: vi.fn(),
  getApplication: vi.fn(),
  getSourceState: vi.fn(),
}));

vi.mock("@/shared/api/generated/agent-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/agent-client")>(),
  list_agents: agentApi.listAgents,
  list_agent_profiles: agentApi.listProfiles,
  create_agent: agentApi.createAgent,
}));

vi.mock("@/shared/api/generated/appstudio-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/appstudio-client")>(),
  list_studio_applications: appStudioApi.listApplications,
  create_studio_application: appStudioApi.createApplication,
  get_studio_application: appStudioApi.getApplication,
  get_studio_source_state: appStudioApi.getSourceState,
}));

const profile = {
  id: "profile-platform-1",
  name: "Platform Standard",
  revision: "2026-08-04",
  status: "ACTIVE",
  supported_agent_kinds: ["platform"],
  description: "Default Platform Agent profile",
} satisfies AgentProfile;

const agent = {
  id: "agent-1",
  name: "Operations Agent",
  description: "Platform operations assistant",
  agent_profile_id: profile.id,
  agent_profile_revision: profile.revision,
  kind: "platform",
  status: "RUNNING",
  disabled: false,
  resource_version: 1,
  created_at: "2026-08-02T01:00:00Z",
  updated_at: "2026-08-03T01:00:00Z",
  last_active_at: "2026-08-03T01:00:00Z",
} satisfies Agent;

const createdAgent = {
  ...agent,
  id: "agent-2",
  name: "独立 Agent",
  description: "处理平台任务",
  status: "READY",
} satisfies Agent;

const application = {
  id: "studio-app-1",
  name: "AI 图片对比工具",
  description: "对比多个生成结果",
  status: "READY",
  current_version_id: null,
  created_at: "2026-08-02T01:00:00Z",
  updated_at: "2026-08-03T01:00:00Z",
} satisfies StudioApplication;

const createdApplication = {
  ...application,
  id: "studio-app-2",
  name: "新应用",
  description: "新应用。应用描述",
} satisfies StudioApplication;

const sourceState = {
  studio_application_id: createdApplication.id,
  current_revision: 3,
  status: "READY",
  updated_at: "2026-08-04T01:00:00Z",
} satisfies StudioSourceState;

const fullPermissions: StudioDomainPermissions = {
  canReadAgents: true,
  canManageAgents: true,
  canInvokeAgents: true,
  canOperateAgentRuntime: true,
  canReadAgentProfiles: true,
  canReadStudioApplications: true,
  canManageStudioApplications: true,
  canReadStudioSource: true,
  canWriteStudioSource: true,
  canManageSnapshots: true,
  canManageBuilds: true,
  canOperatePreview: true,
  canManageReleases: true,
  canOperateAtomicTasks: true,
};

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  agentApi.listAgents.mockReset().mockResolvedValue({ total: 1, items: [agent] });
  agentApi.listProfiles.mockReset().mockResolvedValue({ total: 1, items: [profile] });
  agentApi.createAgent.mockReset().mockResolvedValue(createdAgent);
  appStudioApi.listApplications.mockReset().mockResolvedValue({ total: 1, items: [application] });
  appStudioApi.createApplication.mockReset().mockResolvedValue(createdApplication);
  appStudioApi.getApplication.mockReset().mockResolvedValue(createdApplication);
  appStudioApi.getSourceState.mockReset().mockResolvedValue(sourceState);
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={client}><ToastProvider><TooltipProvider>{children}</TooltipProvider></ToastProvider></QueryClientProvider>;
}

function RouteProbe() {
  const location = useLocation();
  return <div>{location.pathname}</div>;
}

describe("Studio domain pages", () => {
  it("renders Platform Agent metrics and opens the released Agent detail route", async () => {
    const { container } = render(providers(<MemoryRouter initialEntries={["/studio/agents"]}><Routes><Route path="/studio/agents" element={<AgentOverview permissions={fullPermissions} />} /><Route path="*" element={<RouteProbe />} /></Routes></MemoryRouter>));

    expect(screen.getByRole("heading", { level: 1, name: "管理 Agent、Session、Memory 与 Runtime Binding。" })).toBeInTheDocument();
    await screen.findByText("Operations Agent");
    expect(container.querySelectorAll('[data-slot="domain-hero"] [aria-label$="metrics"] > div')).toHaveLength(4);
    expect(agentApi.listAgents).toHaveBeenCalledWith(expect.objectContaining({ page_num: 0, page_size: 20 }));
    expect(agentApi.listProfiles).toHaveBeenCalledOnce();

    fireEvent.click(screen.getByRole("button", { name: /Operations Agent/ }));
    expect(screen.getByText("/studio/agents/agent-1")).toBeInTheDocument();
  });

  it("creates a Platform Agent from an active Agent Profile", async () => {
    render(providers(<MemoryRouter initialEntries={["/studio/agents"]}><Routes><Route path="/studio/agents" element={<AgentOverview permissions={fullPermissions} />} /><Route path="*" element={<RouteProbe />} /></Routes></MemoryRouter>));

    await screen.findByText("Operations Agent");
    fireEvent.click(screen.getAllByRole("button", { name: "创建 Agent" })[0]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("Workspace")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Agent Provider")).not.toBeInTheDocument();

    const fields = within(dialog).getAllByRole("textbox");
    fireEvent.change(fields[0], { target: { value: "独立 Agent" } });
    fireEvent.change(fields[1], { target: { value: "处理平台任务" } });
    fireEvent.click(within(dialog).getByRole("combobox"));
    fireEvent.click(await screen.findByRole("option", { name: "Platform Standard" }));
    fireEvent.click(within(dialog).getByRole("button", { name: "创建 Agent" }));

    await waitFor(() => expect(agentApi.createAgent).toHaveBeenCalledWith({
      name: "独立 Agent",
      description: "处理平台任务",
      agent_profile_id: profile.id,
    }));
    expect(screen.getByText("/studio/agents/agent-2")).toBeInTheDocument();
  });

  it("quick-creates an AppStudio project and reads application-scoped source state", async () => {
    const detailPermissions = { ...fullPermissions, canManageSnapshots: false, canManageBuilds: false, canOperatePreview: false, canManageReleases: false };
    render(providers(<MemoryRouter initialEntries={["/studio/appstudio"]}><Routes>
      <Route path="/studio/appstudio" element={<AppStudioOverview permissions={fullPermissions} />} />
      <Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={detailPermissions} />} />
    </Routes></MemoryRouter>));

    expect(screen.getByRole("heading", { level: 1, name: "一句话，创建你的应用" })).toBeInTheDocument();
    await screen.findByText("AI 图片对比工具");
    fireEvent.change(screen.getByPlaceholderText(/描述你想创建的应用/), { target: { value: "新应用。应用描述" } });
    fireEvent.click(screen.getByRole("button", { name: "创建项目" }));

    await waitFor(() => expect(appStudioApi.createApplication).toHaveBeenCalledWith({ name: "新应用", description: "新应用。应用描述" }));
    expect(await screen.findByRole("heading", { level: 1, name: "新应用" })).toBeInTheDocument();
    expect(screen.getByText("新应用。应用描述")).toBeInTheDocument();
    expect(appStudioApi.getApplication).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(appStudioApi.getSourceState).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(agentApi.listAgents).not.toHaveBeenCalled();
  });

  it("fills a quick-create suggestion and expands the full project list", async () => {
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));

    fireEvent.click(screen.getByRole("button", { name: "开发一个 AI 图片对比工具" }));
    expect(screen.getByPlaceholderText(/描述你想创建的应用/)).toHaveValue("开发一个 AI 图片对比工具");
    fireEvent.click(screen.getByRole("button", { name: "查看全部" }));
    expect(await screen.findByRole("button", { name: "创建" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "收起全部项目" })).toHaveAttribute("aria-expanded", "true");
  });
});
