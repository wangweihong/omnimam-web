import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ToastViewport";
import { i18n } from "@/i18n";
import type { Agent, AgentInvocation, AgentSession } from "@/shared/api/generated/agent-client";
import type { StudioApplication, StudioWorkspace } from "@/shared/api/generated/appstudio-client";
import { TooltipProvider } from "./tooltip";
import { AgentOverview, AppStudioDetailPage, AppStudioOverview, InfrastructureOverview, type StudioDomainPermissions } from "./studio-domains";

const agentApi = vi.hoisted(() => ({
  listAgents: vi.fn(),
  listProviders: vi.fn(),
  listSessions: vi.fn(),
  listInvocations: vi.fn(),
  createAgent: vi.fn(),
  createSession: vi.fn(),
  createInvocation: vi.fn(),
}));
const appStudioApi = vi.hoisted(() => ({
  listApplications: vi.fn(),
  createApplication: vi.fn(),
  getApplication: vi.fn(),
  getApplicationWorkspace: vi.fn(),
}));

vi.mock("@/shared/api/generated/agent-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/agent-client")>(),
  list_agents: agentApi.listAgents,
  list_agent_runtime_providers: agentApi.listProviders,
  list_agent_sessions: agentApi.listSessions,
  list_agent_invocations: agentApi.listInvocations,
  create_agent: agentApi.createAgent,
  create_agent_session: agentApi.createSession,
  create_agent_invocation: agentApi.createInvocation,
}));

vi.mock("@/shared/api/generated/appstudio-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/appstudio-client")>(),
  list_studio_applications: appStudioApi.listApplications,
  create_studio_application: appStudioApi.createApplication,
  get_studio_application: appStudioApi.getApplication,
  get_studio_application_workspace: appStudioApi.getApplicationWorkspace,
}));

const agent = {
  id: "agent-1",
  name: "Omni Coding Agent",
  description: "AppStudio coding agent",
  owner_user_id: "user-1",
  kind: "coding",
  provider: "opencode",
  workspace_type: "studio",
  workspace_id: "workspace-1",
  workspace: { id: "workspace-1", workspace_type: "studio", name: "Studio Workspace", status: "ready", current_revision: 12 },
  status: "RUNNING",
  disabled: false,
  current_runtime_id: "runtime-1",
  current_runtime: { id: "runtime-1", state: "RUNNING", activity_state: "BUSY", generation: 2 },
  resource_version: 1,
  created_at: "2026-08-02T01:00:00Z",
  updated_at: "2026-08-03T01:00:00Z",
} satisfies Agent;

const createdAgent = {
  ...agent,
  id: "agent-2",
  name: "独立 Agent",
  description: "独立工作区",
  kind: "platform",
  provider: "hermes",
  workspace_type: "agent",
  workspace_id: "agent-workspace-2",
  workspace: { id: "agent-workspace-2", workspace_type: "agent", name: "独立 Agent", status: "ready" },
} satisfies Agent;

const studioAgent = {
  ...agent,
  id: "studio-agent-2",
  name: "新应用 Coding Agent",
  description: "AppStudio project agent",
  workspace_id: "workspace-2",
  workspace: { id: "workspace-2", workspace_type: "studio", name: "新应用", status: "ready", current_revision: 0 },
} satisfies Agent;

const application = {
  id: "studio-app-1",
  name: "AI 图片对比工具",
  description: "对比多个生成结果",
  status: "READY",
  workspace_id: "workspace-1",
  current_version_id: null,
  created_at: "2026-08-02T01:00:00Z",
  updated_at: "2026-08-03T01:00:00Z",
} satisfies StudioApplication;

const createdApplication = {
  ...application,
  id: "studio-app-2",
  name: "新应用",
  description: "新应用。应用描述",
  workspace_id: "workspace-2",
} satisfies StudioApplication;

const createdWorkspace = {
  id: "workspace-2",
  studio_application_id: "studio-app-2",
  current_revision: 0,
  status: "CREATING",
  created_at: "2026-08-04T01:00:00Z",
  updated_at: "2026-08-04T01:00:00Z",
} satisfies StudioWorkspace;

const studioSession = {
  id: "session-2",
  name: "新应用",
  agent_id: studioAgent.id,
  agent: { id: studioAgent.id, name: studioAgent.name, kind: "coding", provider: "opencode", status: "RUNNING" },
  owner_user_id: "user-1",
  title: "新应用",
  status: "IDLE",
  context_version: 1,
  summary: "",
  resource_version: 1,
  created_at: "2026-08-04T01:00:00Z",
  updated_at: "2026-08-04T01:00:00Z",
} satisfies AgentSession;

const studioInvocation = {
  id: "invocation-2",
  name: "实现应用",
  agent_id: studioAgent.id,
  agent: studioSession.agent,
  session_id: studioSession.id,
  owner_user_id: "user-1",
  atomic_task_id: "task-2",
  sequence_no: 1,
  status: "SUCCEEDED",
  output_summary: "首页已经完成",
  messages: [{
    id: "message-2",
    session_id: studioSession.id,
    invocation_id: "invocation-2",
    role: "assistant",
    message_type: "text",
    content: "首页已经完成，可以继续告诉我需要调整的内容。",
    sequence_no: 1,
    created_at: "2026-08-04T01:05:00Z",
  }],
  resource_version: 1,
  created_at: "2026-08-04T01:04:00Z",
  updated_at: "2026-08-04T01:05:00Z",
} satisfies AgentInvocation;

const fullPermissions: StudioDomainPermissions = {
  canReadAgents: true,
  canManageAgents: true,
  canInvokeAgents: true,
  canOperateAgentRuntime: true,
  canReadAgentWorkspaces: true,
  canAdminRuntimeProviders: true,
  canReadStudioApplications: true,
  canManageStudioApplications: true,
  canReadStudioWorkspaces: true,
  canWriteStudioWorkspaces: true,
  canManageSnapshots: true,
  canManageBuilds: true,
  canOperatePreview: true,
  canManageReleases: true,
  canOperateAtomicTasks: true,
  canOperateTaskGroups: true,
};

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  agentApi.listAgents.mockReset().mockResolvedValue({ total: 2, items: [agent, studioAgent] });
  agentApi.listProviders.mockReset().mockResolvedValue({ total: 1, items: [{ id: "provider-1", name: "Rootless Docker", description: "", provider_type: "docker", status: "ACTIVE", enabled: true, is_default: true, capacity_summary: {}, resource_version: 1, created_at: "2026-08-02T01:00:00Z", updated_at: "2026-08-03T01:00:00Z" }] });
  agentApi.listSessions.mockReset().mockResolvedValue({ total: 1, items: [studioSession] });
  agentApi.listInvocations.mockReset().mockResolvedValue({ total: 1, items: [studioInvocation] });
  agentApi.createAgent.mockReset().mockResolvedValue(createdAgent);
  agentApi.createSession.mockReset().mockResolvedValue(studioSession);
  agentApi.createInvocation.mockReset().mockResolvedValue(studioInvocation);
  appStudioApi.listApplications.mockReset().mockResolvedValue({ total: 1, items: [application] });
  appStudioApi.createApplication.mockReset().mockResolvedValue(createdApplication);
  appStudioApi.getApplication.mockReset().mockResolvedValue(createdApplication);
  appStudioApi.getApplicationWorkspace.mockReset().mockResolvedValue(createdWorkspace);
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
  it("renders prototype-derived Agent metrics and opens the released Agent detail route", async () => {
    const permissions = { ...fullPermissions, canAdminRuntimeProviders: false };
    const { container } = render(providers(<MemoryRouter initialEntries={["/studio/agents"]}><Routes><Route path="/studio/agents" element={<AgentOverview permissions={permissions} />} /><Route path="*" element={<RouteProbe />} /></Routes></MemoryRouter>));

    expect(screen.getByRole("heading", { level: 1, name: "管理 Agent、Session、Memory 与 Runtime Binding。" })).toBeInTheDocument();
    await screen.findByText("Omni Coding Agent");
    expect(container.querySelectorAll('[data-slot="domain-hero"] [aria-label$="metrics"] > div')).toHaveLength(4);
    expect(agentApi.listAgents).toHaveBeenCalledWith(expect.objectContaining({ page_num: 0, page_size: 20, sort_field: "updated_at", sort_order: "desc" }));

    fireEvent.click(screen.getByRole("button", { name: /Omni Coding Agent/ }));
    expect(screen.getByText("/studio/agents/agent-1")).toBeInTheDocument();
  });

  it("creates an Agent-owned workspace from the Agent page without workspace selection", async () => {
    render(providers(<MemoryRouter initialEntries={["/studio/agents"]}><Routes><Route path="/studio/agents" element={<AgentOverview permissions={fullPermissions} />} /><Route path="*" element={<RouteProbe />} /></Routes></MemoryRouter>));

    await screen.findByText("Omni Coding Agent");
    fireEvent.click(screen.getAllByRole("button", { name: "创建 Agent" })[0]);
    const dialog = await screen.findByRole("dialog");
    expect(within(dialog).queryByText("Workspace")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Coding Agent")).not.toBeInTheDocument();

    const fields = within(dialog).getAllByRole("textbox");
    fireEvent.change(fields[0], { target: { value: "独立 Agent" } });
    fireEvent.change(fields[1], { target: { value: "独立工作区" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "创建 Agent" }));

    await waitFor(() => expect(agentApi.createAgent).toHaveBeenCalledWith({
      name: "独立 Agent",
      description: "独立工作区",
      kind: "platform",
      provider: "hermes",
      system_prompt: undefined,
    }));
    expect(screen.getByText("/studio/agents/agent-2")).toBeInTheDocument();
  });

  it("quick-creates an AppStudio project and opens its Coding Agent workspace", async () => {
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
    expect(agentApi.createAgent).not.toHaveBeenCalled();
    expect(await screen.findByRole("heading", { level: 1, name: "新应用" })).toBeInTheDocument();
    expect(screen.getByText("新应用。应用描述")).toBeInTheDocument();
    expect(await screen.findByText("首页已经完成，可以继续告诉我需要调整的内容。")).toBeInTheDocument();
    expect(appStudioApi.getApplication).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(appStudioApi.getApplicationWorkspace).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(agentApi.listAgents).toHaveBeenCalledWith({ page_num: 0, page_size: 100, kinds: "coding", sort_field: "updated_at", sort_order: "desc" });
    expect(agentApi.listSessions).toHaveBeenCalledWith({ agent_id: studioAgent.id, page_num: 0, page_size: 20, sort_field: "updated_at", sort_order: "desc" });

    fireEvent.change(screen.getByPlaceholderText("继续描述修改需求..."), { target: { value: "增加深色模式" } });
    fireEvent.click(screen.getByRole("button", { name: "发送需求" }));
    await waitFor(() => expect(agentApi.createInvocation).toHaveBeenCalledWith(
      { session_id: studioSession.id },
      expect.objectContaining({ content: "增加深色模式", idempotency_key: expect.any(String) }),
    ));
  });

  it("fills a quick-create suggestion and expands the full project list", async () => {
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));

    fireEvent.click(screen.getByRole("button", { name: "开发一个 AI 图片对比工具" }));
    expect(screen.getByPlaceholderText(/描述你想创建的应用/)).toHaveValue("开发一个 AI 图片对比工具");
    fireEvent.click(screen.getByRole("button", { name: "查看全部" }));
    expect(await screen.findByRole("button", { name: "创建" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "收起全部项目" })).toHaveAttribute("aria-expanded", "true");
  });

  it("projects only released runtime-provider, Agent and Studio runtime facts on Infrastructure", async () => {
    const { container } = render(providers(<MemoryRouter><InfrastructureOverview permissions={fullPermissions} /></MemoryRouter>));

    expect(screen.getByRole("heading", { level: 1, name: "统一观察 Agent 与 AppStudio 的运行承载事实。" })).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("Rootless Docker")).toBeInTheDocument());
    expect(container.querySelectorAll('[data-slot="submodule-card"]')).toHaveLength(4);
    expect(agentApi.listProviders).toHaveBeenCalledWith({ page_num: 0, page_size: 100 });
    expect(agentApi.listAgents).toHaveBeenCalledWith({ page_num: 0, page_size: 100 });
    expect(appStudioApi.listApplications).toHaveBeenCalledWith({ page_num: 0, page_size: 100 });
  });
});
