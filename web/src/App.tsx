import { useEffect, useMemo, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Activity, Archive, Bot, BotMessageSquare, Boxes, CheckCircle2, ChevronDown, FileCode2, LayoutDashboard, ListChecks, Maximize2, Minimize2, PanelLeftClose, PanelLeftOpen, PanelsTopLeft, RefreshCw } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { featureEnabled, getMe, hasPermission, type MeResponse } from "@omnimam/shared";
import { ApiErrorView } from "./components/ApiErrorView";
import { ModeToggle } from "./components/mode-toggle";
import { WorkspaceHeaderProvider, useWorkspaceHeaderState, type WorkspaceHeaderConfig, type WorkspaceLayoutMode } from "./components/WorkspaceHeaderContext";
import { Dashboard } from "./pages/Dashboard";
import { Assets } from "./pages/Assets";
import { Providers } from "./pages/Providers";
import { TaskCenter, TaskRunDetail } from "./pages/TaskCenter";
import { Canvases } from "./pages/Canvases";
import { CanvasEditor } from "./pages/CanvasEditor";
import { AIChat } from "./pages/AIChat";
import { ApplicationEngines, ApplicationPlatform, ApplicationTemplateDetail } from "./pages/ApplicationPlatform";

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
  description: string;
  status: string;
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
    permission: ["aiapp.adapter.read", "aiapp.template.manage_own", "aiapp.application.manage_own", "aiapp.engine.manage_own", "aiapp.admin.manage_all"],
    basePath: "/applications",
    children: [
      { type: "item", path: "/applications/templates", label: "模板", icon: FileCode2, permission: ["aiapp.template.manage_own", "aiapp.admin.manage_all"] },
      { type: "item", path: "/applications/apps", label: "应用", icon: Boxes, permission: ["aiapp.application.manage_own", "aiapp.admin.manage_all"] },
      { type: "item", path: "/applications/engines", label: "引擎", icon: Activity, permission: ["aiapp.engine.manage_own", "aiapp.admin.manage_all"] }
    ]
  },
  { type: "item", path: "/task-center", label: "任务中心", icon: ListChecks, permission: "task.run.operate" },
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
    setOpenGroup(location.pathname === "/applications" || location.pathname.startsWith("/applications/") ? "applications" : null);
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
              <div className="workspace-meta">
                <span>{workspaceHeader.status || "Ready"}</span>
                {workspaceHeader.description ? <p>{workspaceHeader.description}</p> : null}
              </div>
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
            <Route path="/applications/apps" element={<ApplicationPlatform viewMode="applications" />} />
            <Route path="/applications/templates" element={<ApplicationPlatform viewMode="templates" />} />
            <Route path="/applications/templates/:templateId" element={<ApplicationTemplateDetail />} />
            <Route path="/applications/engines" element={<ApplicationEngines />} />
            <Route path="/settings" element={<Navigate to="/providers" replace />} />
            <Route path="/providers" element={<Providers canWrite={hasPermission(me, "provider.manage")} />} />
            <Route
              path="/task-center"
              element={
                <TaskCenter
                  canOperateRuns={hasPermission(me, "task.run.operate")}
                  canManageDefinitions={hasPermission(me, "task.definition.manage")}
                  canViewOperations={hasPermission(me, "task.operation.admin")}
                />
              }
            />
            <Route
              path="/task-center/:runId"
              element={
                <TaskRunDetail
                  canOperateRuns={hasPermission(me, "task.run.operate")}
                />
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

function hasNavPermission(me: MeResponse | null, permission: NavPermission) {
  if (Array.isArray(permission)) {
    return permission.some((item) => hasPermission(me, item));
  }
  return hasPermission(me, permission);
}

function getRouteWorkspaceMeta(pathname: string): RouteWorkspaceMeta {
  if (pathname.startsWith("/canvases/")) {
    return {
      title: "画布",
      description: "无限画布工作区",
      status: "Canvas",
      layoutMode: "canvas",
      fullscreenAvailable: true
    };
  }
  if (pathname === "/canvases") {
    return {
      title: "画布",
      description: "管理 classic/smart canvas，编辑节点、资产引用和工作流。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname === "/ai-chat") {
    return {
      title: "AI 聊天",
      description: "面向生产工作流的 AI 会话、助手和快捷短语。",
      status: "AI workflow",
      layoutMode: "workflow",
      fullscreenAvailable: true
    };
  }
  if (pathname.startsWith("/applications/templates/")) {
    return {
      title: "应用平台 / 模板详情",
      description: "查看模板能力、版本和应用转换。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname === "/applications/templates") {
    return {
      title: "应用平台 / 模板",
      description: "管理工作流模板、能力图和模板到应用的转换。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname === "/applications/engines") {
    return {
      title: "应用平台 / 引擎",
      description: "管理 AppEngine endpoint、认证、能力、健康状态和并发。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/applications")) {
    return {
      title: "应用平台 / 应用",
      description: "管理应用输入输出、运行引擎、测试运行和正式运行。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/task-center/")) {
    return {
      title: "任务中心 / 运行详情",
      description: "查看异步任务运行详情、尝试记录和日志。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname === "/task-center") {
    return {
      title: "任务中心",
      description: "查看异步任务运行、进度、失败尝试和运维健康状态。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname === "/assets") {
    return {
      title: "资产",
      description: "统一平面管理图片、视频、音频、文本和提示词资产。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  if (pathname === "/providers") {
    return {
      title: "模型管理",
      description: "管理模型提供商、API 地址、模型能力标签和系统默认模型。",
      status: "Ready",
      layoutMode: "management"
    };
  }
  return {
    title: "工作台",
    description: "统一查看 OmniMAM 当前能力、权限和常用入口。",
    status: "Ready",
    layoutMode: "management"
  };
}
