import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { ToastProvider } from "@/components/ToastViewport";
import { i18n } from "@/i18n";
import type { Agent, AgentProfile } from "@/shared/api/generated/agent-client";
import type { StudioAgentInvocation, StudioAgentMessage, StudioAgentStatus, StudioApplication, StudioApplicationInitialization, StudioApplicationVersion, StudioBuild, StudioPreviewRuntime, StudioRuntimeInstance, StudioSourceState } from "@/shared/api/generated/appstudio-client";
import type { ProviderModel } from "@/shared/api/generated/user-model-client";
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
  getInitialization: vi.fn(),
  retryInitialization: vi.fn(),
  getSourceState: vi.fn(),
  listSourceFiles: vi.fn(),
  getFileContent: vi.fn(),
  getPreview: vi.fn(),
  refreshPreview: vi.fn(),
  listVersions: vi.fn(),
  listBuilds: vi.fn(),
  listReleases: vi.fn(),
  listRuntimes: vi.fn(),
  getAgentStatus: vi.fn(),
  listMessages: vi.fn(),
  listInvocations: vi.fn(),
  sendMessage: vi.fn(),
  cancelInvocation: vi.fn(),
  suspendAgent: vi.fn(),
  resumeAgent: vi.fn(),
  replaceAgent: vi.fn(),
  restoreSource: vi.fn(),
}));

const userModelApi = vi.hoisted(() => ({ listOptions: vi.fn() }));
const appStudioStream = vi.hoisted(() => ({ fetchEventSource: vi.fn() }));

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
  get_studio_application_initialization: appStudioApi.getInitialization,
  retry_studio_application_initialization: appStudioApi.retryInitialization,
  get_studio_source_state: appStudioApi.getSourceState,
  list_studio_source_files: appStudioApi.listSourceFiles,
  get_studio_file_content: appStudioApi.getFileContent,
  get_studio_preview_runtime: appStudioApi.getPreview,
  refresh_studio_preview: appStudioApi.refreshPreview,
  list_studio_application_versions: appStudioApi.listVersions,
  list_studio_builds: appStudioApi.listBuilds,
  list_studio_releases: appStudioApi.listReleases,
  list_studio_runtime_instances: appStudioApi.listRuntimes,
  get_studio_agent_status: appStudioApi.getAgentStatus,
  list_studio_agent_messages: appStudioApi.listMessages,
  list_studio_agent_invocations: appStudioApi.listInvocations,
  send_studio_agent_message: appStudioApi.sendMessage,
  cancel_studio_agent_invocation: appStudioApi.cancelInvocation,
  suspend_studio_agent: appStudioApi.suspendAgent,
  resume_studio_agent: appStudioApi.resumeAgent,
  replace_studio_agent: appStudioApi.replaceAgent,
  restore_studio_source_revision: appStudioApi.restoreSource,
}));

vi.mock("@microsoft/fetch-event-source", async (importOriginal) => ({
  ...await importOriginal<typeof import("@microsoft/fetch-event-source")>(),
  fetchEventSource: appStudioStream.fetchEventSource,
}));

vi.mock("@/shared/auth/session", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/auth/session")>(),
  getAccessToken: () => "access-token",
}));

vi.mock("@/shared/api/generated/user-model-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/user-model-client")>(),
  listModelOptions: userModelApi.listOptions,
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

const createdReservation = {
  ...createdApplication,
  status: "CREATING",
} satisfies StudioApplication;

const initialization = {
  studio_application_id: createdReservation.id,
  dag_task_group_id: "dag-appstudio-init-1",
  status: "RUNNING",
  progress: 0.5,
  stages: [
    { stage: "GITLAB_PROJECT", status: "SUCCESS", attempt_count: 1, updated_at: "2026-08-12T01:00:00Z" },
    { stage: "GITLAB_WEBHOOK", status: "SUCCESS", attempt_count: 1, updated_at: "2026-08-12T01:01:00Z" },
    { stage: "APPLICATION_INITIALIZATION", status: "RUNNING", attempt_count: 1, updated_at: "2026-08-12T01:02:00Z" },
    { stage: "FIRST_CODING_INVOCATION", status: "PENDING", attempt_count: 0, updated_at: "2026-08-12T01:02:00Z" },
  ],
  updated_at: "2026-08-12T01:02:00Z",
} satisfies StudioApplicationInitialization;

const codingModel = {
  id: "model-coding-1",
  owner_user_id: "user-1",
  provider_id: "provider-1",
  provider_name: "DeepSeek",
  model: "deepseek-coder",
  display_name: "DeepSeek Coder",
  feature_labels: [],
  disabled_capability_definition_ids: [],
  capability_definition_ids: ["chat.completions"],
  stream_supported: true,
  executable: true,
  capability_resolution_status: "resolved",
  health_status: "healthy",
  enabled: true,
  config_version: 1,
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-04T01:00:00Z",
} satisfies ProviderModel;

const alternateCodingModel = {
  ...codingModel,
  id: "model-coding-2",
  provider_id: "provider-2",
  provider_name: "OpenAI",
  model: "gpt-coding",
  display_name: "GPT Coding",
} satisfies ProviderModel;

const studioAgent = {
  studio_application_id: createdApplication.id,
  agent_id: "coding-agent-1",
  session_id: "coding-session-1",
  generation: 1,
  status: "IDLE",
  current_invocation_id: null,
} satisfies StudioAgentStatus;

const studioInvocation = {
  id: "coding-invocation-1",
  agent_id: studioAgent.agent_id,
  session_id: studioAgent.session_id,
  generation: 1,
  type: "CODING",
  status: "SUCCEEDED",
  user_message_id: "coding-message-user-1",
  assistant_message_id: "coding-message-assistant-1",
  atomic_task_id: "atomic-coding-1",
  resulting_change_set_id: "change-set-1",
  resulting_source_revision: 2,
  created_at: "2026-08-04T00:00:00Z",
  updated_at: "2026-08-04T00:05:00Z",
} satisfies StudioAgentInvocation;

const studioMessages = [
  {
    id: studioInvocation.user_message_id,
    invocation_id: studioInvocation.id,
    role: "USER",
    content: "创建图片对比功能",
    attachments: [],
    created_at: "2026-08-04T00:00:00Z",
  },
  {
    id: studioInvocation.assistant_message_id,
    invocation_id: studioInvocation.id,
    role: "ASSISTANT",
    content: "图片对比功能已完成",
    attachments: [],
    created_at: "2026-08-04T00:05:00Z",
  },
] satisfies StudioAgentMessage[];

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

const runningPreview = {
  id: "preview-running-1",
  studio_application_id: createdApplication.id,
  source_revision: 3,
  status: "RUNNING",
  endpoint_summary: { display_ref: "https://preview.example.test/app", visibility: "USER_ACCESSIBLE", status: "READY" },
  created_at: "2026-08-04T01:00:00Z",
  updated_at: "2026-08-04T01:00:00Z",
} satisfies StudioPreviewRuntime;

const fullPermissions: StudioDomainPermissions = {
  canReadAgents: true,
  canManageAgents: true,
  canInvokeAgents: true,
  canOperateAgentRuntime: true,
  canReadAgentProfiles: true,
  canReadStudioApplications: true,
  canManageStudioApplications: true,
  canReadStudioAgents: true,
  canOperateStudioAgents: true,
  canReadStudioSource: true,
  canWriteStudioSource: true,
  canManageSnapshots: true,
  canManageBuilds: true,
  canOperatePreview: true,
  canManageRuntimeConfigs: true,
  canManageReleases: true,
  canOperateAtomicTasks: true,
  canOperateTaskGroups: true,
};

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", { configurable: true, value: vi.fn() });
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  agentApi.listAgents.mockReset().mockResolvedValue({ total: 1, items: [agent] });
  agentApi.listProfiles.mockReset().mockResolvedValue({ total: 1, items: [profile] });
  agentApi.createAgent.mockReset().mockResolvedValue(createdAgent);
  appStudioApi.listApplications.mockReset().mockResolvedValue({ total: 1, items: [application] });
  appStudioApi.createApplication.mockReset().mockResolvedValue({ application: createdReservation, dag_task_group_id: "dag-appstudio-init-1" });
  appStudioApi.getApplication.mockReset().mockResolvedValue(createdApplication);
  appStudioApi.getInitialization.mockReset().mockResolvedValue(initialization);
  appStudioApi.retryInitialization.mockReset().mockResolvedValue({ ...initialization, status: "RUNNING", progress: 0 });
  appStudioApi.getSourceState.mockReset().mockResolvedValue(sourceState);
  appStudioApi.listSourceFiles.mockReset().mockResolvedValue({ total: 3, items: [
    { path: "src/app.ts", content_digest: "sha256:app", size_bytes: 48, deleted: false, protected: true },
    { path: "README.md", content_digest: "sha256:readme", size_bytes: 24, deleted: false },
    { path: "legacy.ts", content_digest: "sha256:legacy", size_bytes: 12, deleted: true },
  ] });
  appStudioApi.getFileContent.mockReset().mockResolvedValue({ path: "src/app.ts", content: "export const app = 'OmniMAM';", truncated: true, source_revision: 3 });
  appStudioApi.getPreview.mockReset().mockResolvedValue({ id: "preview-1", studio_application_id: application.id, source_revision: 3, status: "STOPPED", created_at: "2026-08-04T01:00:00Z", updated_at: "2026-08-04T01:00:00Z" });
  appStudioApi.refreshPreview.mockReset().mockResolvedValue(runningPreview);
  appStudioApi.listVersions.mockReset().mockResolvedValue({ total: 1, items: [version] });
  appStudioApi.listBuilds.mockReset().mockResolvedValue({ total: 1, items: [build] });
  appStudioApi.listReleases.mockReset().mockResolvedValue({ total: 0, items: [] });
  appStudioApi.listRuntimes.mockReset().mockResolvedValue({ total: 1, items: [runtime] });
  appStudioApi.getAgentStatus.mockReset().mockResolvedValue(studioAgent);
  appStudioApi.listMessages.mockReset().mockResolvedValue({ total: studioMessages.length, items: [...studioMessages].reverse() });
  appStudioApi.listInvocations.mockReset().mockResolvedValue({ total: 1, items: [studioInvocation] });
  appStudioApi.sendMessage.mockReset().mockResolvedValue({
    ...studioInvocation,
    id: "coding-invocation-2",
    status: "QUEUED",
    user_message_id: "coding-message-user-2",
    assistant_message_id: "coding-message-assistant-2",
    resulting_source_revision: null,
  });
  appStudioApi.cancelInvocation.mockReset().mockResolvedValue({ ...studioInvocation, status: "CANCELING" });
  appStudioApi.suspendAgent.mockReset().mockResolvedValue({ ...studioAgent, status: "SUSPENDED" });
  appStudioApi.resumeAgent.mockReset().mockResolvedValue(studioAgent);
  appStudioApi.replaceAgent.mockReset().mockResolvedValue({ ...studioAgent, agent_id: "coding-agent-2", session_id: "coding-session-2", generation: 2 });
  appStudioApi.restoreSource.mockReset().mockResolvedValue({ id: "change-set-restore", studio_application_id: createdApplication.id, base_revision: 3, target_revision: 4, status: "APPLIED", idempotency_key: "restore-key", created_at: "2026-08-04T01:10:00Z" });
  userModelApi.listOptions.mockReset().mockResolvedValue({ total: 1, items: [codingModel] });
  appStudioStream.fetchEventSource.mockReset().mockResolvedValue(undefined);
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
    expect(screen.queryByText("描述你的需求，Coding Agent 将基于真实项目上下文开始构建。")).not.toBeInTheDocument();
    await screen.findByText("开发一个 AI 图片对比工具");
    await waitFor(() => expect(screen.getByRole("combobox", { name: "Coding 模型" })).toHaveTextContent("DeepSeek Coder · DeepSeek"));
    fireEvent.change(screen.getByPlaceholderText(/描述你想创建的应用/), { target: { value: "新应用。应用描述" } });
    fireEvent.click(screen.getByRole("button", { name: "创建项目" }));

    await waitFor(() => expect(appStudioApi.createApplication).toHaveBeenCalledWith({
      name: "新应用",
      description: "新应用。应用描述",
      initial_requirement: "新应用。应用描述",
      application_type: "STATIC_WEB",
      backend_required: false,
      coding_model_selection: { source_type: "USER_PROVIDER_MODEL", source_ref: codingModel.id },
      idempotency_key: expect.any(String),
    }));
    expect(userModelApi.listOptions).toHaveBeenCalledWith({ usage: "agent.coding", sort_field: "display_name", sort_order: "asc" });
    expect(await screen.findByRole("heading", { level: 1, name: "新应用" })).toBeInTheDocument();
    expect(screen.getByText("新应用。应用描述")).toBeInTheDocument();
    expect(appStudioApi.getApplication).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(appStudioApi.getSourceState).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(appStudioApi.getAgentStatus).toHaveBeenCalledWith({ studio_application_id: "studio-app-2" });
    expect(agentApi.listAgents).not.toHaveBeenCalled();
  });

  it("remembers the selected Coding model and defaults to the first available model", async () => {
    userModelApi.listOptions.mockResolvedValue({ total: 2, items: [codingModel, alternateCodingModel] });
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));

    const modelSelect = await screen.findByRole("combobox", { name: "Coding 模型" });
    await waitFor(() => expect(modelSelect).toHaveTextContent("DeepSeek Coder · DeepSeek"));
    fireEvent.click(modelSelect);
    fireEvent.click(await screen.findByRole("option", { name: "GPT Coding · OpenAI" }));
    expect(localStorage.getItem("omnimam-appstudio-coding-model")).toBe(alternateCodingModel.id);

    cleanup();
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));
    const restoredSelect = await screen.findByRole("combobox", { name: "Coding 模型" });
    await waitFor(() => expect(restoredSelect).toHaveTextContent("GPT Coding · OpenAI"));
  });

  it("fills a quick-create suggestion and links to the full project list", async () => {
    render(providers(<MemoryRouter><AppStudioOverview permissions={fullPermissions} /></MemoryRouter>));

    fireEvent.click(screen.getByRole("button", { name: "开发一个 AI 图片对比工具" }));
    expect(screen.getByPlaceholderText(/描述你想创建的应用/)).toHaveValue("开发一个 AI 图片对比工具");
    expect(screen.getByRole("heading", { level: 2, name: "最新项目" })).toBeInTheDocument();
    expect(await screen.findByRole("link", { name: /AI 图片对比工具/ })).toHaveAttribute("href", `/studio/appstudio/${application.id}`);
    expect(screen.getByRole("link", { name: "查看全部" })).toHaveAttribute("href", "/studio/appstudio/projects");
  });

  it("keeps CREATING applications out of the workbench until initialization completes", async () => {
    appStudioApi.getApplication.mockResolvedValue(createdReservation);
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdReservation.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByRole("heading", { level: 1, name: createdReservation.name })).toBeInTheDocument();
    expect(screen.getByText(/应用初始化正在后台进行/)).toBeInTheDocument();
    expect(await screen.findByText("总进度 50%")).toBeInTheDocument();
    expect(screen.getByText("GitLab Project")).toBeInTheDocument();
    expect(screen.getByText("首次 Coding Invocation")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /查看 DAG 详情/ })).toHaveAttribute("href", "/task-center/dags/dag-appstudio-init-1");
    expect(appStudioApi.getSourceState).not.toHaveBeenCalled();
    expect(appStudioApi.getAgentStatus).not.toHaveBeenCalled();
  });

  it("keeps ERROR diagnostics, links GitLab configuration, and retries the original reservation", async () => {
    const failedApplication = { ...createdReservation, status: "ERROR" as const };
    const failedInitialization: StudioApplicationInitialization = {
      ...initialization,
      status: "ERROR",
      progress: 0,
      stages: initialization.stages.map((stage) => stage.stage === "GITLAB_PROJECT" ? {
        ...stage,
        status: "ERROR",
        attempt_count: 5,
        failed_at: "2026-08-12T01:05:00Z",
        latest_error: {
          code: "ERR_GITLAB_APPSTUDIO_DEFAULT_SERVER_UNAVAILABLE",
          message: "No READY GitLabServer is configured as the AppStudio default.",
          messages: { "zh-CN": "没有 READY 且标记为 AppStudio 默认的 GitLabServer，请先完成代码仓库配置和连接检测。", "en-US": "No READY GitLabServer is configured as the AppStudio default." },
          occurred_at: "2026-08-12T01:05:00Z",
        },
      } : { ...stage, status: "PENDING", attempt_count: 0 }) as StudioApplicationInitialization["stages"],
    };
    appStudioApi.getApplication.mockResolvedValue(failedApplication);
    appStudioApi.getInitialization.mockResolvedValue(failedInitialization);
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${failedApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByText(/没有 READY 且标记为 AppStudio 默认/)).toBeInTheDocument();
    expect(screen.getByText("已尝试 5 次")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /前往代码仓库配置/ })).toHaveAttribute("href", "/platform/code-repositories");
    fireEvent.click(screen.getByRole("button", { name: /重试初始化/ }));
    await waitFor(() => expect(appStudioApi.retryInitialization).toHaveBeenCalledWith(
      { studio_application_id: failedApplication.id },
      { idempotency_key: expect.any(String) },
    ));
  });

  it("renders AppStudio project table fields and current-page status statistics", async () => {
    const creatingApplication = { ...application, id: "studio-app-creating", name: "创建中的项目", status: "CREATING" as const };
    const archivedApplication = { ...application, id: "studio-app-archived", name: "已归档项目", status: "ARCHIVED" as const, current_version_id: "version-archived" };
    appStudioApi.listApplications.mockResolvedValue({ total: 8, items: [application, creatingApplication, archivedApplication] });
    render(providers(<MemoryRouter><AppStudioProjectsPage permissions={fullPermissions} /></MemoryRouter>));

    expect(await screen.findByText("AI 图片对比工具")).toBeInTheDocument();
    expect(screen.getByText("创建中的项目")).toBeInTheDocument();
    expect(screen.getByText("已归档项目")).toBeInTheDocument();
    const summary = screen.getByLabelText("项目概览");
    expect(within(summary).getByText("8")).toBeInTheDocument();
    expect(within(summary).getAllByText("1")).toHaveLength(3);
    expect(screen.getByText("version-archived")).toBeInTheDocument();
    expect(appStudioApi.listApplications).toHaveBeenCalledWith({ page_num: 0, page_size: 20, keyword: undefined });
    expect(appStudioApi.getPreview).not.toHaveBeenCalled();
  });

  it("submits the AppStudio keyword and uses the localized create-project title", async () => {
    render(providers(<MemoryRouter><AppStudioProjectsPage permissions={fullPermissions} /></MemoryRouter>));

    const search = await screen.findByRole("searchbox", { name: "搜索" });
    fireEvent.change(search, { target: { value: "unique" } });
    fireEvent.submit(search.closest("form")!);
    await waitFor(() => expect(appStudioApi.listApplications).toHaveBeenLastCalledWith(expect.objectContaining({ page_num: 0, page_size: 20, keyword: "unique" })));

    fireEvent.click(screen.getByRole("button", { name: "新建应用" }));
    expect(await screen.findByRole("heading", { name: "创建项目" })).toBeInTheDocument();
  });

  it("shows the released AppStudio lifecycle actions and runtime endpoint", async () => {
    appStudioApi.getApplication.mockResolvedValue(application);
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${application.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByRole("heading", { level: 1, name: application.name })).toBeInTheDocument();
    const details = screen.getByText("项目详情与发布").closest("details")!;
    expect(details).toHaveAttribute("open");
    expect(within(details).getByRole("button", { name: "创建 Version" })).toBeInTheDocument();
    expect(await within(details).findByRole("button", { name: "创建 Build" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "配置运行环境" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "创建 Release" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "查看 Build" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "查看 Release" })).toBeEnabled();
    expect(within(details).getByRole("button", { name: "查看 Runtime Instance" })).toBeEnabled();
    expect(screen.queryByText(build.name)).not.toBeInTheDocument();
    expect(screen.queryByText(build.id)).not.toBeInTheDocument();
    await waitFor(() => {
      expect(appStudioApi.listBuilds).toHaveBeenCalledTimes(1);
      expect(appStudioApi.listReleases).toHaveBeenCalledTimes(1);
      expect(appStudioApi.listRuntimes).toHaveBeenCalledTimes(1);
    });
    appStudioApi.listBuilds.mockClear();
    appStudioApi.listReleases.mockClear();
    appStudioApi.listRuntimes.mockClear();

    fireEvent.click(within(details).getByRole("button", { name: "查看 Build" }));
    await waitFor(() => expect(appStudioApi.listBuilds).toHaveBeenCalledWith({ studio_application_id: application.id, page_num: 0, page_size: 100 }));
    const buildDialog = await screen.findByRole("dialog");
    expect(within(buildDialog).getByText(build.name)).toBeInTheDocument();
    fireEvent.click(within(buildDialog).getByRole("button", { name: "关闭" }));

    fireEvent.click(within(details).getByRole("button", { name: "查看 Runtime Instance" }));
    await waitFor(() => expect(appStudioApi.listRuntimes).toHaveBeenCalledWith({ studio_application_id: application.id, page_num: 0, page_size: 100 }));
    const runtimeDialog = await screen.findByRole("dialog");
    expect(await within(runtimeDialog).findByRole("link", { name: "打开访问入口" })).toHaveAttribute("href", "https://app.example.test");
    fireEvent.click(within(runtimeDialog).getByRole("button", { name: "关闭" }));

    fireEvent.click(within(details).getByRole("button", { name: "查看 Release" }));
    await waitFor(() => expect(appStudioApi.listReleases).toHaveBeenCalledWith({ studio_application_id: application.id, page_num: 0, page_size: 100 }));
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "关闭" }));

    fireEvent.click(within(details).getByRole("button", { name: "创建 Release" }));
    const releaseDialog = await screen.findByRole("dialog");
    fireEvent.click(within(releaseDialog).getAllByRole("combobox")[0]);
    expect(await screen.findByRole("option", { name: build.name })).toBeInTheDocument();
    expect(screen.queryByText(build.artifact_digest!)).not.toBeInTheDocument();
  });

  it("sends a Coding Agent instruction and restores a completed source revision", async () => {
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByRole("heading", { level: 1, name: createdApplication.name })).toBeInTheDocument();
    const instruction = screen.getByPlaceholderText("告诉 Coding Agent 下一步要修改什么");
    fireEvent.change(instruction, { target: { value: "增加导出按钮" } });
    fireEvent.click(screen.getByRole("button", { name: "发送开发指令" }));

    await waitFor(() => expect(appStudioApi.sendMessage).toHaveBeenCalledWith(
      { studio_application_id: createdApplication.id },
      { instruction: "增加导出按钮", idempotency_key: expect.any(String) },
    ));
    expect(instruction).toHaveValue("");

    fireEvent.click(screen.getByRole("button", { name: "恢复到 Revision 2" }));
    const restoreDialog = await screen.findByRole("alertdialog");
    expect(within(restoreDialog).getByRole("heading", { name: "恢复构建阶段" })).toBeInTheDocument();
    fireEvent.click(within(restoreDialog).getByRole("button", { name: "确认" }));

    await waitFor(() => expect(appStudioApi.restoreSource).toHaveBeenCalledWith(
      { studio_application_id: createdApplication.id },
      { source_revision: 2, base_revision: 3, idempotency_key: expect.any(String) },
    ));
    expect(appStudioApi.getSourceState.mock.calls.length).toBeGreaterThan(0);
  });

  it("loads AppStudio message history and merges ordered SSE events by stable message ID", async () => {
    const runningInvocation = { ...studioInvocation, status: "RUNNING" as const, last_event_sequence: 2, resulting_source_revision: null };
    appStudioApi.getAgentStatus.mockResolvedValue({ ...studioAgent, status: "RUNNING", current_invocation_id: runningInvocation.id });
    appStudioApi.listInvocations.mockResolvedValue({ total: 1, items: [runningInvocation] });
    appStudioApi.listMessages.mockResolvedValue({
      total: 2,
      items: [
        { ...studioMessages[1], content: "基础内容：" },
        studioMessages[0],
      ],
    });

    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByText("创建图片对比功能")).toBeInTheDocument();
    expect(screen.getByText("基础内容：")).toBeInTheDocument();
    expect(appStudioApi.listMessages).toHaveBeenCalledWith({ studio_application_id: createdApplication.id, page_num: 0, page_size: 100 });
    await waitFor(() => expect(appStudioStream.fetchEventSource).toHaveBeenCalledOnce());
    const [streamUrl, streamOptions] = appStudioStream.fetchEventSource.mock.calls[0] as [string, {
      headers: Record<string, string>;
      signal: AbortSignal;
      onopen: (response: Response) => Promise<void>;
      onmessage: (message: { id: string; event: string; data: string }) => void;
    }];
    expect(streamUrl).toBe(`/api/v1/studio-applications/${createdApplication.id}/agent/invocations/${runningInvocation.id}/events`);
    expect(streamOptions.headers).toEqual({ Authorization: "Bearer access-token", "last-event-id": "2" });

    await act(async () => streamOptions.onopen(new Response(null, { status: 200, headers: { "Content-Type": "text/event-stream" } })));
    act(() => streamOptions.onmessage({
      id: "3",
      event: "message.delta",
      data: JSON.stringify({
        invocation_id: runningInvocation.id,
        sequence_no: 3,
        occurred_at: "2026-08-04T00:04:00Z",
        event: "message.delta",
        payload: { message_id: runningInvocation.assistant_message_id, delta: "新增导出按钮" },
      }),
    }));
    expect(await screen.findByText("基础内容：新增导出按钮")).toBeInTheDocument();
    expect(sessionStorage.getItem(`appstudio:sse:last-event-id:${createdApplication.id}:${runningInvocation.id}`)).toBe("3");

    act(() => streamOptions.onmessage({
      id: "4",
      event: "invocation.completed",
      data: JSON.stringify({
        invocation_id: runningInvocation.id,
        sequence_no: 4,
        occurred_at: "2026-08-04T00:05:00Z",
        event: "invocation.completed",
        payload: { status: "SUCCEEDED", assistant_message_id: runningInvocation.assistant_message_id },
      }),
    }));
    expect(streamOptions.signal.aborted).toBe(true);
    await waitFor(() => expect(appStudioApi.listMessages.mock.calls.length).toBeGreaterThan(1));
  });

  it("cancels an active Coding Agent invocation", async () => {
    appStudioApi.listInvocations.mockResolvedValue({ total: 1, items: [{ ...studioInvocation, status: "RUNNING", resulting_source_revision: null }] });
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    fireEvent.click(await screen.findByRole("button", { name: "取消执行" }));
    const cancelDialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(cancelDialog).getByRole("button", { name: "确认" }));

    await waitFor(() => expect(appStudioApi.cancelInvocation).toHaveBeenCalledWith(
      { studio_application_id: createdApplication.id, agent_invocation_id: studioInvocation.id },
      { request_id: expect.any(String) },
    ));
  });

  it("browses the current source revision without exposing write actions", async () => {
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    const sourceTabs = await screen.findAllByRole("tab", { name: "源码" });
    fireEvent.click(sourceTabs[sourceTabs.length - 1]);
    expect(await screen.findByRole("tree")).toBeInTheDocument();
    expect(appStudioApi.listSourceFiles).toHaveBeenCalledWith({
      studio_application_id: createdApplication.id,
      page_num: 0,
      page_size: 100,
      source_revision: sourceState.current_revision,
    });
    const sourceFolder = screen.getByText("src");
    expect(sourceFolder).toBeInTheDocument();
    expect(screen.getByTitle("legacy.ts")).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(sourceFolder);
    expect(screen.queryByText("app.ts")).not.toBeInTheDocument();
    fireEvent.click(sourceFolder);
    expect(await screen.findByText("app.ts")).toBeInTheDocument();

    fireEvent.click(screen.getByText("app.ts"));
    expect(await screen.findByText("内容过长，仅显示服务端返回的部分内容。")).toBeInTheDocument();
    expect(screen.getByLabelText("src/app.ts")).toHaveTextContent("export const app = 'OmniMAM';");
    expect(screen.getByText("受保护")).toBeInTheDocument();
    expect(screen.getByTitle("Digest: sha256:app")).toHaveTextContent("sha256:app");
    expect(appStudioApi.getFileContent).toHaveBeenCalledWith({
      studio_application_id: createdApplication.id,
      path: "src/app.ts",
      source_revision: sourceState.current_revision,
    });
    expect(screen.queryByRole("button", { name: /保存|删除文件|移动文件/ })).not.toBeInTheDocument();
  });

  it("embeds only a running Preview with a controlled HTTP(S) endpoint", async () => {
    appStudioApi.getPreview.mockResolvedValue(runningPreview);
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    const frame = await screen.findByTitle("应用 Preview");
    expect(frame).toHaveAttribute("src", "https://preview.example.test/app");
    expect(screen.getAllByRole("link", { name: "打开访问入口" }).some((link) => link.getAttribute("href") === "https://preview.example.test/app")).toBe(true);
  });

  it("shows a controlled state for an endpoint that cannot be embedded", async () => {
    appStudioApi.getPreview.mockResolvedValue({ ...runningPreview, endpoint_summary: { display_ref: "private-service:8080", visibility: "USER_ACCESSIBLE", status: "READY" } });
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    expect(await screen.findByText("当前访问入口不是可安全嵌入的 HTTP(S) 地址。")).toBeInTheDocument();
    expect(screen.queryByTitle("应用 Preview")).not.toBeInTheDocument();
  });

  it("refreshes Preview with the current source revision and an idempotency key", async () => {
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    fireEvent.click((await screen.findAllByRole("button", { name: "运行 Preview 检查" }))[0]);
    fireEvent.click(within(await screen.findByRole("dialog")).getByRole("button", { name: "提交" }));
    await waitFor(() => expect(appStudioApi.refreshPreview).toHaveBeenCalledWith(
      { studio_application_id: createdApplication.id },
      { source_revision: sourceState.current_revision, idempotency_key: expect.any(String) },
    ));
  });

  it("suspends and replaces the application Coding Agent", async () => {
    render(providers(<MemoryRouter initialEntries={[`/studio/appstudio/${createdApplication.id}`]}><Routes><Route path="/studio/appstudio/:studioApplicationId" element={<AppStudioDetailPage permissions={fullPermissions} />} /></Routes></MemoryRouter>));

    fireEvent.click(await screen.findByRole("button", { name: "挂起 Coding Agent" }));
    await waitFor(() => expect(appStudioApi.suspendAgent).toHaveBeenCalledWith(
      { studio_application_id: createdApplication.id },
      { request_id: expect.any(String) },
    ));

    fireEvent.click(screen.getByRole("button", { name: "替换 Coding Agent" }));
    const replaceDialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(replaceDialog).getByRole("button", { name: "确认" }));

    await waitFor(() => expect(appStudioApi.replaceAgent).toHaveBeenCalledWith(
      { studio_application_id: createdApplication.id },
      { idempotency_key: expect.any(String) },
    ));
  });
});
