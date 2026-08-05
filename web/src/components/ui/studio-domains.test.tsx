import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ToastViewport";
import { i18n } from "@/i18n";
import type { Agent, AgentProfile } from "@/shared/api/generated/agent-client";
import type { StudioApplication, StudioApplicationVersion, StudioBuild, StudioRuntimeInstance, StudioSourceState } from "@/shared/api/generated/appstudio-client";
import { TooltipProvider } from "./tooltip";
import { AgentOverview, AppStudioDetailPage, AppStudioOverview, AppStudioProjectsPage, type StudioDomainPermissions } from "./studio-domains";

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
  getPreview: vi.fn(),
  listVersions: vi.fn(),
  listBuilds: vi.fn(),
  listReleases: vi.fn(),
  listRuntimes: vi.fn(),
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
  get_studio_preview_runtime: appStudioApi.getPreview,
  list_studio_application_versions: appStudioApi.listVersions,
  list_studio_builds: appStudioApi.listBuilds,
  list_studio_releases: appStudioApi.listReleases,
  list_studio_runtime_instances: appStudioApi.listRuntimes,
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

const version = {
  id: "version-1",
  studio_application_id: application.id,
  source_snapshot_id: "snapshot-1",
  version: "1.0.0",
  status: "DRAFT",
} satisfies StudioApplicationVersion;

const build = {
  id: "build-1",
  owner_user_id: "user-1",
  name: "Production bundle",
  studio_application_id: application.id,
  source_snapshot_id: version.source_snapshot_id,
  artifact_id: "artifact-1",
  artifact_digest: "sha256:artifact",
  status: "SUCCEEDED",
  created_at: "2026-08-04T02:00:00Z",
  updated_at: "2026-08-04T02:05:00Z",
} satisfies StudioBuild;

const runtime = {
  id: "runtime-1",
  studio_release_id: "release-1",
  environment: "production",
  status: "READY",
  health_status: "HEALTHY",
  is_current: true,
  endpoint_summary: { display_ref: "https://app.example.test", visibility: "USER_ACCESSIBLE", status: "READY" },
  created_at: "2026-08-04T03:00:00Z",
  updated_at: "2026-08-04T03:05:00Z",
} satisfies StudioRuntimeInstance;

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
  canManageRuntimeConfigs: true,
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
  appStudioApi.getPreview.mockReset().mockResolvedValue({ id: "preview-1", studio_application_id: application.id, source_revision: 3, status: "STOPPED", created_at: "2026-08-04T01:00:00Z", updated_at: "2026-08-04T01:00:00Z" });
  appStudioApi.listVersions.mockReset().mockResolvedValue({ total: 1, items: [version] });
  appStudioApi.listBuilds.mockReset().mockResolvedValue({ total: 1, items: [build] });
  appStudioApi.listReleases.mockReset().mockResolvedValue({ total: 0, items: [] });
  appStudioApi.listRuntimes.mockReset().mockResolvedValue({ total: 1, items: [runtime] });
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

  it("fills a quick-create suggestion and links to the full project list", async () => {
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));

    fireEvent.click(screen.getByRole("button", { name: "开发一个 AI 图片对比工具" }));
    expect(screen.getByPlaceholderText(/描述你想创建的应用/)).toHaveValue("开发一个 AI 图片对比工具");
    expect(screen.getByRole("heading", { level: 2, name: "最新项目" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "查看全部" })).toHaveAttribute("href", "/studio/appstudio/projects");
  });

  it("orders the latest AppStudio projects by update time", async () => {
    const olderApplication = { ...application, id: "studio-app-old", name: "较早项目", updated_at: "2026-08-01T01:00:00Z" };
    const latestApplication = { ...application, id: "studio-app-latest", name: "最近更新项目", updated_at: "2026-08-05T01:00:00Z" };
    appStudioApi.listApplications.mockResolvedValue({ total: 2, items: [olderApplication, latestApplication] });
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));

    const latestCard = await screen.findByRole("button", { name: /最近更新项目/ });
    const olderCard = screen.getByRole("button", { name: /较早项目/ });
    expect(latestCard.compareDocumentPosition(olderCard) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(appStudioApi.listApplications).toHaveBeenCalledWith({ page_num: 0, page_size: 20 });
  });

  it("submits the AppStudio keyword and uses the localized create-project title", async () => {
    render(providers(<MemoryRouter><AppStudioProjectsPage permissions={fullPermissions} /></MemoryRouter>));

    const search = await screen.findByRole("searchbox", { name: "搜索" });
    fireEvent.change(search, { target: { value: "unique" } });
    fireEvent.submit(search.closest("form")!);
    await waitFor(() => expect(appStudioApi.listApplications).toHaveBeenLastCalledWith(expect.objectContaining({ page_num: 0, page_size: 20, keyword: "unique" })));

    fireEvent.click(screen.getByRole("button", { name: "创建" }));
    expect(await screen.findByRole("heading", { name: "创建项目" })).toBeInTheDocument();
  });

  it("shows the released AppStudio lifecycle actions and runtime endpoint", async () => {
    appStudioApi.getApplication.mockResolvedValue(application);
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${application.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByRole("heading", { level: 1, name: application.name })).toBeInTheDocument();
    expect(screen.getByText("项目详情与发布").closest("details")).toHaveAttribute("open");
    expect(screen.getByRole("button", { name: "创建 Version" })).toBeInTheDocument();
    expect(await screen.findByRole("button", { name: "创建 Build" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "配置运行环境" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "创建 Release" })).toBeEnabled();
    expect(screen.getByText(build.name)).toBeInTheDocument();
    expect(screen.queryByText(build.id)).not.toBeInTheDocument();
    expect(await screen.findByRole("link", { name: "打开访问入口" })).toHaveAttribute("href", "https://app.example.test");

    fireEvent.click(screen.getByRole("button", { name: "创建 Release" }));
    const releaseDialog = await screen.findByRole("dialog");
    fireEvent.click(within(releaseDialog).getAllByRole("combobox")[0]);
    expect(await screen.findByRole("option", { name: build.name })).toBeInTheDocument();
    expect(screen.queryByText(build.artifact_digest!)).not.toBeInTheDocument();
  });
});
