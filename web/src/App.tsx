import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Activity, Archive, Atom, Bot, BotMessageSquare, Boxes, CalendarClock, CheckCircle2, ChevronDown, FileCode2, GitBranch, Layers3, LayoutDashboard, ListChecks, Maximize2, Minimize2, PanelLeftClose, PanelLeftOpen, PanelsTopLeft, RefreshCw, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { featureEnabled, getMe, hasPermission, type MeResponse } from "@omnimam/shared";
import { ApiErrorView } from "./components/ApiErrorView";
import { ModeToggle } from "./components/mode-toggle";
import { PageHeader } from "./components/PageHeader";
import { WorkspaceHeaderProvider, useWorkspaceHeaderState, type WorkspaceHeaderConfig, type WorkspaceLayoutMode } from "./components/WorkspaceHeaderContext";
import { Button, ErrorBoundary } from "./components/ui";
import { Dashboard } from "./pages/Dashboard";
import { Assets } from "./pages/Assets";
import { Providers } from "./pages/Providers";
import { TaskCenter, TaskResourceDetail } from "./pages/TaskCenter";
import { Canvases } from "./pages/Canvases";
import { CanvasEditor } from "./pages/CanvasEditor";
import { AIChat } from "./pages/AIChat";
import { ApplicationEngines, ApplicationPlatform, ApplicationTemplateDetail } from "./pages/ApplicationPlatform";
import { ApplicationWorkflowDetail, ApplicationWorkflows } from "./pages/ApplicationWorkflows";
import { ProviderCapabilities, ProviderCapabilityDetail } from "./pages/ProviderCapabilities";

type NavPermission = string | string[];

interface NavLeaf {
  type: "item";
  path: string;
  label: string;
  icon: LucideIcon;
  permission: NavPermission;
  feature?: string;
}

interface NavGroup {
  type: "group";
  id: string;
  label: string;
  icon: LucideIcon;
  permission: NavPermission;
  feature?: string;
  basePath: string;
  children: NavLeaf[];
}

type NavEntry = NavLeaf | NavGroup;

interface RouteWorkspaceMeta {
  title: string;
  layoutMode: WorkspaceLayoutMode;
  fullscreenAvailable?: boolean;
}

const navItems: NavEntry[] = [
  { type: "item", path: "/dashboard", label: "工作台", icon: LayoutDashboard, permission: "" },
  { type: "item", path: "/assets", label: "资产", icon: Archive, permission: "asset.read" },
  { type: "item", path: "/ai-chat", label: "AI 聊天", icon: BotMessageSquare, permission: "", feature: "ai_chat_system" },
  {
    type: "group",
    id: "applications",
    label: "应用平台",
    icon: Boxes,
    permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run", "aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage", "aiapp.comfyui_workflow.read", "aiapp.provider_capability.read"],
    basePath: "/applications",
    children: [
      { type: "item", path: "/applications/provider-capabilities", label: "Provider 能力", icon: Workflow, permission: "aiapp.provider_capability.read" },
      { type: "item", path: "/applications/workflows", label: "工作流", icon: GitBranch, permission: "aiapp.comfyui_workflow.read" },
      { type: "item", path: "/applications/templates", label: "模板", icon: FileCode2, permission: "aiapp.application.manage" },
      { type: "item", path: "/applications/apps", label: "应用", icon: Boxes, permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run"] },
      { type: "item", path: "/applications/engines", label: "引擎", icon: Activity, permission: ["aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage"] }
    ]
  },
  {
    type: "group",
    id: "task-center",
    label: "任务中心",
    icon: ListChecks,
    permission: ["task.atomic.operate", "task.group.operate", "task.schedule.manage"],
    basePath: "/task-center",
    children: [
      { type: "item", path: "/task-center/atomic", label: "原子任务", icon: Atom, permission: "task.atomic.operate" },
      { type: "item", path: "/task-center/groups", label: "任务组", icon: Layers3, permission: "task.group.operate" },
      { type: "item", path: "/task-center/dags", label: "DAG 任务组", icon: GitBranch, permission: "task.group.operate" },
      { type: "item", path: "/task-center/schedules", label: "调度计划", icon: CalendarClock, permission: "task.schedule.manage" }
    ]
  },
  { type: "item", path: "/canvases", label: "画布", icon: PanelsTopLeft, permission: "canvas.read" },
  { type: "item", path: "/providers", label: "模型管理", icon: Bot, permission: "provider.manage" }
];

export function App() {
  return (
    <WorkspaceHeaderProvider>
      <AuthenticatedApp />
    </WorkspaceHeaderProvider>
  );
}

function AuthenticatedApp() {
  const location = useLocation();
  const navigate = useNavigate();
  const registeredHeader = useWorkspaceHeaderState();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(false);
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [workspaceFullscreen, setWorkspaceFullscreen] = useState(false);

  async function loadMe() {
    setLoading(true);
    setError(null);
    try {
      setMe(await getMe());
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadMe();
  }, []);

  useEffect(() => {
    if (location.pathname === "/applications" || location.pathname.startsWith("/applications/")) setOpenGroup("applications");
    else if (location.pathname === "/task-center" || location.pathname.startsWith("/task-center/")) setOpenGroup("task-center");
    else setOpenGroup(null);
  }, [location.pathname]);

  const visibleNav = useMemo<NavEntry[]>(
    () => navItems.reduce<NavEntry[]>((items, item) => {
      if (!hasNavPermission(me, item.permission) || !featureEnabled(me?.feature_flags, item.feature || "")) return items;
      if (item.type === "item") return [...items, item];
      const children = item.children.filter((child) => hasNavPermission(me, child.permission) && featureEnabled(me?.feature_flags, child.feature || ""));
      return children.length ? [...items, { ...item, children }] : items;
    }, []),
    [me]
  );

  const routeMeta = useMemo(() => getRouteWorkspaceMeta(location.pathname), [location.pathname]);
  const workspaceHeader = useMemo<WorkspaceHeaderConfig>(
    () => ({
      ...routeMeta,
      ...(registeredHeader || {}),
      layoutMode: registeredHeader?.layoutMode || routeMeta.layoutMode,
      fullscreenAvailable: registeredHeader?.fullscreenAvailable ?? routeMeta.fullscreenAvailable
    }),
    [registeredHeader, routeMeta]
  );

  const layoutMode = workspaceHeader.layoutMode || "management";
  const canFullscreen = Boolean(workspaceHeader.fullscreenAvailable);

  function handleGroupClick(item: NavGroup) {
    if (!sidebarExpanded) {
      setSidebarExpanded(true);
      setOpenGroup(item.id);
      navigate(item.children[0].path);
      return;
    }
    setOpenGroup((current) => current === item.id ? null : item.id);
  }

  if (loading) {
    return <div className="boot">正在连接 OmniMAM API...</div>;
  }

  if (error) {
    return (
      <div className="boot boot-error">
        <ApiErrorView error={error} title="无法加载当前用户能力" />
        <button className="button primary" type="button" onClick={() => void loadMe()}>
          <RefreshCw size={16} /> 重试
        </button>
      </div>
    );
  }

  return (
    <div className={`app-shell shell-${layoutMode} ${workspaceFullscreen ? "workspace-fullscreen" : ""}`}>
      <aside className={`sidebar ${sidebarExpanded ? "expanded" : ""}`}>
        <div className="brand">
          <div className="brand-mark">O</div>
          <div>
            <strong>OmniMAM</strong>
            <span>AI capability hub</span>
          </div>
        </div>
        <button
          className="sidebar-toggle"
          type="button"
          aria-expanded={sidebarExpanded}
          aria-label={sidebarExpanded ? "收起导航" : "展开导航"}
          title={sidebarExpanded ? "收起导航" : "展开导航"}
          data-tooltip={sidebarExpanded ? "收起导航" : "展开导航"}
          onClick={() => setSidebarExpanded((value) => !value)}
        >
          {sidebarExpanded ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
        </button>
        <nav className="nav-list">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            if (item.type === "item") {
              return (
                <NavLink key={item.path} to={item.path} className={({ isActive }) => (isActive ? "active" : "")} title={item.label} onClick={() => setOpenGroup(null)}>
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            }

            const groupActive = location.pathname === item.basePath || location.pathname.startsWith(`${item.basePath}/`);
            const expanded = openGroup === item.id;
            return (
              <div className={`nav-group ${expanded ? "expanded" : ""} ${groupActive ? "active" : ""}`} key={item.id}>
                <button
                  className="nav-group-button"
                  type="button"
                  aria-expanded={expanded}
                  aria-label={item.label}
                  title={item.label}
                  onClick={() => handleGroupClick(item)}
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                  <ChevronDown className="nav-group-caret" size={15} />
                </button>
                <div className="nav-sublist">
                  {item.children.map((child) => {
                    const ChildIcon = child.icon;
                    return (
                      <NavLink key={child.path} to={child.path} className={({ isActive }) => `nav-subitem ${isActive ? "active" : ""}`} title={child.label} onClick={() => setOpenGroup(item.id)}>
                        <ChildIcon size={15} />
                        <span>{child.label}</span>
                      </NavLink>
                    );
                  })}
                </div>
                <div className="nav-flyout" role="menu" aria-label={`${item.label} 子菜单`}>
                  <strong>{item.label}</strong>
                  {item.children.map((child) => (
                    <NavLink key={child.path} to={child.path} className={({ isActive }) => (isActive ? "active" : "")} role="menuitem">
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
        <div className={`mt-2 flex w-12 shrink-0 justify-center pt-2 max-[920px]:w-full max-[920px]:justify-end max-[920px]:pt-0 ${sidebarExpanded ? "min-[921px]:w-[188px] min-[921px]:justify-start min-[921px]:pl-1" : ""}`}>
          <ModeToggle />
        </div>
        <div className="sidebar-footer">
          <CheckCircle2 size={16} />
          <span>{me?.user?.name || "default-user"}</span>
        </div>
      </aside>
      <main className="workspace">
        {!workspaceFullscreen ? (
          <header className="workspace-header">
            <div className="workspace-heading">
              <h1>{workspaceHeader.title}</h1>
              {workspaceHeader.status ? <div className="workspace-meta"><span>{workspaceHeader.status}</span></div> : null}
            </div>
            <div className="workspace-actions">
              {workspaceHeader.actions}
              {canFullscreen ? (
                <button
                  className="icon-button workspace-fullscreen-toggle"
                  type="button"
                  aria-label="进入全屏工作区"
                  title="进入全屏工作区"
                  onClick={() => setWorkspaceFullscreen(true)}
                >
                  <Maximize2 size={16} />
                </button>
              ) : null}
            </div>
          </header>
        ) : (
          <button
            className="workspace-exit-fullscreen"
            type="button"
            aria-label="退出全屏工作区"
            title="退出全屏工作区"
            onClick={() => setWorkspaceFullscreen(false)}
          >
            <Minimize2 size={16} />
          </button>
        )}
        <div className="workspace-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard me={me} />} />
            <Route path="/assets" element={<Assets canWrite={hasPermission(me, "asset.create")} />} />
            <Route path="/ai-chat" element={<AIChat canWrite={featureEnabled(me?.feature_flags, "ai_chat_system")} />} />
            <Route path="/applications" element={<Navigate to="/applications/apps" replace />} />
            <Route path="/applications/provider-capabilities" element={<ProviderCapabilities />} />
            <Route path="/applications/provider-capabilities/:providerCapabilityId" element={<ProviderCapabilityDetail />} />
            <Route path="/applications/apps" element={<ApplicationPlatform viewMode="applications" />} />
            <Route path="/applications/workflows" element={<ApplicationWorkflows permissions={{ canRead: hasPermission(me, "aiapp.comfyui_workflow.read"), canManage: hasPermission(me, "aiapp.comfyui_workflow.manage"), canValidate: hasPermission(me, "aiapp.comfyui_workflow.validate"), canConvert: hasPermission(me, "aiapp.comfyui_workflow.convert") && hasPermission(me, "aiapp.application.manage"), canTest: hasPermission(me, "aiapp.comfyui_workflow.test") }} />} />
            <Route path="/applications/workflows/:workflowId" element={<ApplicationWorkflowDetail permissions={{ canRead: hasPermission(me, "aiapp.comfyui_workflow.read"), canManage: hasPermission(me, "aiapp.comfyui_workflow.manage"), canValidate: hasPermission(me, "aiapp.comfyui_workflow.validate"), canConvert: hasPermission(me, "aiapp.comfyui_workflow.convert") && hasPermission(me, "aiapp.application.manage"), canTest: hasPermission(me, "aiapp.comfyui_workflow.test") }} />} />
            <Route path="/applications/templates" element={<ApplicationPlatform viewMode="templates" />} />
            <Route path="/applications/templates/:templateId" element={<ApplicationTemplateDetail />} />
            <Route path="/applications/engines" element={<ApplicationEngines canManageEngines={hasPermission(me, "aiapp.engine_instance.manage")} canManageBindings={hasPermission(me, "aiapp.engine_binding.manage")} />} />
            <Route path="/settings" element={<Navigate to="/providers" replace />} />
            <Route path="/providers" element={<Providers canWrite={hasPermission(me, "provider.manage")} />} />
            <Route path="/task-center" element={<Navigate to={taskCenterLandingPath(me, location.search)} replace />} />
            {(["atomic", "groups", "dags", "schedules"] as const).map((view) => (
              <Route
                key={view}
                path={`/task-center/${view}`}
                element={
                  <TaskCenterRouteBoundary resetKey={location.pathname}>
                    <TaskCenter
                      view={view}
                      canOperateAtomic={hasPermission(me, "task.atomic.operate")}
                      canOperateGroups={hasPermission(me, "task.group.operate")}
                      canManageSchedules={hasPermission(me, "task.schedule.manage")}
                      canAdministerSystemSchedules={hasPermission(me, "task.schedule.manage") && isSystemAdmin(me)}
                    />
                  </TaskCenterRouteBoundary>
                }
              />
            ))}
            <Route
              path="/task-center/:resourceType/:resourceId"
              element={
                <TaskCenterRouteBoundary resetKey={location.pathname}>
                  <TaskResourceDetail
                    canOperateAtomic={hasPermission(me, "task.atomic.operate")}
                    canOperateGroups={hasPermission(me, "task.group.operate")}
                    canManageSchedules={hasPermission(me, "task.schedule.manage")}
                    canAdministerSystemSchedules={hasPermission(me, "task.schedule.manage") && isSystemAdmin(me)}
                  />
                </TaskCenterRouteBoundary>
              }
            />
            <Route path="/canvases" element={<Canvases />} />
            <Route path="/canvases/:canvasId" element={<CanvasEditor />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

function TaskCenterRouteBoundary({ children, resetKey }: { children: ReactNode; resetKey: string }) {
  return (
    <ErrorBoundary
      key={resetKey}
      fallback={({ error, reset }) => (
        <section className="task-center-page">
          <PageHeader title="任务中心 / 页面错误" />
          <ApiErrorView error={error} title="任务中心页面无法显示" />
          <div>
            <Button variant="outline" type="button" onClick={reset}>
              <RefreshCw />重新加载
            </Button>
          </div>
        </section>
      )}
    >
      {children}
    </ErrorBoundary>
  );
}

function hasNavPermission(me: MeResponse | null, permission: NavPermission) {
  if (Array.isArray(permission)) {
    return permission.some((item) => hasPermission(me, item));
  }
  return hasPermission(me, permission);
}

function isSystemAdmin(me: MeResponse | null) {
  return Boolean(me?.roles.some((role) => role === "ADMIN" || role === "SUPER_ADMIN"));
}

function taskCenterLandingPath(me: MeResponse | null, search: string) {
  const requestedView = new URLSearchParams(search).get("view");
  if (requestedView === "atomic" && hasPermission(me, "task.atomic.operate")) return "/task-center/atomic";
  if ((requestedView === "groups" || requestedView === "dags") && hasPermission(me, "task.group.operate")) return `/task-center/${requestedView}`;
  if (requestedView === "schedules" && hasPermission(me, "task.schedule.manage")) return "/task-center/schedules";
  if (hasPermission(me, "task.atomic.operate")) return "/task-center/atomic";
  if (hasPermission(me, "task.group.operate")) return "/task-center/groups";
  return "/task-center/schedules";
}

function getRouteWorkspaceMeta(pathname: string): RouteWorkspaceMeta {
  if (pathname.startsWith("/canvases/")) {
    return {
      title: "画布",
      layoutMode: "canvas",
      fullscreenAvailable: true
    };
  }
  if (pathname === "/canvases") {
    return {
      title: "画布",
      layoutMode: "management"
    };
  }
  if (pathname === "/ai-chat") {
    return {
      title: "AI 聊天",
      layoutMode: "workflow",
      fullscreenAvailable: true
    };
  }
  if (pathname.startsWith("/applications/workflows/")) {
    return { title: "应用平台 / 工作流详情", layoutMode: "management" };
  }
  if (pathname.startsWith("/applications/provider-capabilities/")) {
    return { title: "应用平台 / Provider 能力详情", layoutMode: "management" };
  }
  if (pathname === "/applications/provider-capabilities") {
    return { title: "应用平台 / Provider 能力", layoutMode: "management" };
  }
  if (pathname === "/applications/workflows") {
    return { title: "应用平台 / 工作流", layoutMode: "management" };
  }
  if (pathname.startsWith("/applications/templates/")) {
    return {
      title: "应用平台 / 模板详情",
      layoutMode: "management"
    };
  }
  if (pathname === "/applications/templates") {
    return {
      title: "应用平台 / 模板",
      layoutMode: "management"
    };
  }
  if (pathname === "/applications/engines") {
    return {
      title: "应用平台 / 引擎",
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/applications")) {
    return {
      title: "应用平台 / 应用",
      layoutMode: "management"
    };
  }
  const taskCenterMatch = pathname.match(/^\/task-center\/(atomic|groups|dags|schedules)(?:\/|$)/);
  if (taskCenterMatch) {
    const label = ({ atomic: "原子任务", groups: "任务组", dags: "DAG 任务组", schedules: "调度计划" } as const)[taskCenterMatch[1] as "atomic" | "groups" | "dags" | "schedules"];
    return {
      title: pathname.split("/").length > 3 ? `任务中心 / ${label} / 详情` : `任务中心 / ${label}`,
      layoutMode: "management"
    };
  }
  if (pathname === "/task-center") {
    return {
      title: "任务中心",
      layoutMode: "management"
    };
  }
  if (pathname === "/assets") {
    return {
      title: "资产",
      layoutMode: "management"
    };
  }
  if (pathname === "/providers") {
    return {
      title: "模型管理",
      layoutMode: "management"
    };
  }
  return {
    title: "工作台",
    layoutMode: "management"
  };
}
