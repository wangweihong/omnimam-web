import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Activity, Archive, ArrowLeft, Atom, Bell, Bot, BotMessageSquare, Boxes, CalendarClock, CheckCircle2, CircleHelp, ClipboardCheck, FileCode2, FileSearch, FolderTree, GitBranch, Images, Info, KeyRound, Layers3, LayoutDashboard, ListChecks, LogOut, Maximize2, Menu, Minimize2, MonitorSmartphone, PackageOpen, PanelLeftClose, PanelLeftOpen, PanelsTopLeft, RefreshCw, Server, Settings2, ShieldCheck, Trash2, Upload, UserRound, UsersRound, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { clearAuthSession, featureEnabled, getMe, hasPermission, isSystemAdmin, isUnauthorized, logoutCurrentSession, readAuthSession, type MeResponse } from "@omnimam/shared";
import { RealtimeProvider, RealtimeStatusBanner } from "./shared/realtime/realtime-provider";
import { ApiErrorView } from "./components/ApiErrorView";
import { ModeToggle } from "./components/mode-toggle";
import { LanguageMenu } from "./components/ui/language-menu";
import { translate } from "./i18n";
import { useLanguage } from "./i18n/LanguageProvider";
import { PageHeader } from "./components/PageHeader";
import { WorkspaceHeaderProvider, useWorkspaceHeaderState, type WorkspaceHeaderConfig, type WorkspaceLayoutMode } from "./components/WorkspaceHeaderContext";
import { AgentDetailPage, AgentOverview, AgentSessionPage, AppStudioDetailPage, AppStudioOverview, AppStudioProjectsPage, Button, DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger, ErrorBoundary, GitLabRepositoryPage, IconButton, InfrastructureOverview, Modal, NavigationItem, NavigationItemDescription, NavigationItemIcon, NavigationItemLabel, NavigationItemTail, NavigationItemTitle, NotificationCenterBell, NotificationCenterPage, NotificationCenterProvider, SearchInput, SidebarDomainNavigation, Tooltip, TooltipContent, TooltipTrigger, type GitLabPermissions, type InfrastructurePermissions, type SidebarDomain, type StudioDomainPermissions } from "./components/ui";
import { useToast } from "./components/ToastViewport";
import { Dashboard, type DashboardModule } from "./pages/Dashboard";
import { ArtifactsPage, AssetDetailPage, Assets, RecycleBinPage, type AssetPermissions } from "./pages/Assets";
import { AssetCollectionsPage } from "./pages/AssetCollections";
import { AssetOverview } from "./pages/AssetOverview";
import { Providers } from "./pages/Providers";
import { TaskCenter, TaskResourceDetail } from "./pages/TaskCenter";
import { TaskCenterOverview } from "./pages/TaskCenterOverview";
import { Canvases } from "./pages/Canvases";
import { CanvasOverview } from "./pages/CanvasOverview";
import { CanvasEditor } from "./pages/CanvasEditor";
import { AIChat } from "./pages/AIChat";
import { ApplicationDetail, ApplicationEngineDetail, ApplicationEngines, ApplicationPlatform, ApplicationRunDetail, ApplicationTemplateDetail } from "./pages/ApplicationPlatform";
import { ApplicationOverview } from "./pages/ApplicationOverview";
import { ApplicationWorkflowDetail, ApplicationWorkflows } from "./pages/ApplicationWorkflows";
import { ProviderCapabilities, ProviderCapabilityDetail } from "./pages/ProviderCapabilities";
import brandLockup from "./assets/brand/omnimam-creative-intelligence-studio.png";
import brandSymbol from "./assets/brand/omnimam-intelligence-mark.png";
import aboutVisual from "./assets/brand/omnimam-about.webp";
import { readSidebarCollapsed, writeSidebarCollapsed } from "./shared/shell-preferences";
import { LoginPage } from "./pages/LoginPage";
import { IdentityManagement, type IdentityPermissions } from "./pages/IdentityManagement";
import { PlatformAuditLogsPage, PlatformAuthConfigPage, PlatformOverviewPage } from "./pages/PlatformManagement";

type NavPermission = string | string[];

interface NavLeaf {
  type: "item";
  path: string;
  labelKey: string;
  descriptionKey: string;
  icon: LucideIcon;
  permission: NavPermission;
  feature?: string;
}

interface NavGroup {
  type: "group";
  id: string;
  labelKey: string;
  descriptionKey: string;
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
  { type: "item", path: "/dashboard", labelKey: "nav.dashboard", descriptionKey: "navDescriptions.dashboard", icon: LayoutDashboard, permission: "" },
  {
    type: "group",
    id: "assets",
    labelKey: "nav.assets",
    descriptionKey: "navDescriptions.assets",
    icon: Archive,
    permission: ["asset.read", "asset.artifact.read"],
    basePath: "/assets",
    children: [
      { type: "item", path: "/assets", labelKey: "nav.assetOverview", descriptionKey: "navDescriptions.assetOverview", icon: Archive, permission: ["asset.read", "asset.artifact.read"] },
      { type: "item", path: "/assets/library", labelKey: "nav.assetLibrary", descriptionKey: "navDescriptions.assetLibrary", icon: Images, permission: "asset.read" },
      { type: "item", path: "/assets/collections", labelKey: "nav.collections", descriptionKey: "navDescriptions.collections", icon: FolderTree, permission: "asset.collection.read" },
      { type: "item", path: "/assets/artifacts", labelKey: "nav.artifacts", descriptionKey: "navDescriptions.artifacts", icon: PackageOpen, permission: "asset.artifact.read" },
      { type: "item", path: "/assets/recycle-bin", labelKey: "nav.recycleBin", descriptionKey: "navDescriptions.recycleBin", icon: Trash2, permission: ["asset.read", "asset.delete"] }
    ]
  },
  { type: "item", path: "/ai-chat", labelKey: "nav.aiChat", descriptionKey: "navDescriptions.aiChat", icon: BotMessageSquare, permission: "", feature: "ai_chat_system" },
  {
    type: "group",
    id: "applications",
    labelKey: "nav.applications",
    descriptionKey: "navDescriptions.applications",
    icon: Boxes,
    permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run", "aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage", "aiapp.comfyui_workflow.read", "aiapp.provider_capability.read"],
    basePath: "/applications",
    children: [
      { type: "item", path: "/applications/overview", labelKey: "nav.applicationOverview", descriptionKey: "navDescriptions.applicationOverview", icon: LayoutDashboard, permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run", "aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage", "aiapp.comfyui_workflow.read", "aiapp.provider_capability.read"] },
      { type: "item", path: "/applications/provider-capabilities", labelKey: "nav.providerCapabilities", descriptionKey: "navDescriptions.providerCapabilities", icon: Workflow, permission: "aiapp.provider_capability.read" },
      { type: "item", path: "/applications/workflows", labelKey: "nav.workflows", descriptionKey: "navDescriptions.workflows", icon: GitBranch, permission: "aiapp.comfyui_workflow.read" },
      { type: "item", path: "/applications/templates", labelKey: "nav.templates", descriptionKey: "navDescriptions.templates", icon: FileCode2, permission: "aiapp.application.manage" },
      { type: "item", path: "/applications/apps", labelKey: "nav.apps", descriptionKey: "navDescriptions.apps", icon: Boxes, permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run"] },
      { type: "item", path: "/applications/engines", labelKey: "nav.engines", descriptionKey: "navDescriptions.engines", icon: Activity, permission: ["aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage"] }
    ]
  },
  {
    type: "group",
    id: "task-center",
    labelKey: "nav.taskCenter",
    descriptionKey: "navDescriptions.taskCenter",
    icon: ListChecks,
    permission: ["task.atomic.operate", "task.group.operate", "task.schedule.manage"],
    basePath: "/task-center",
    children: [
      { type: "item", path: "/task-center", labelKey: "nav.taskCenterOverview", descriptionKey: "navDescriptions.taskCenterOverview", icon: LayoutDashboard, permission: ["task.atomic.operate", "task.group.operate", "task.schedule.manage"] },
      { type: "item", path: "/task-center/schedules", labelKey: "nav.schedules", descriptionKey: "navDescriptions.schedules", icon: CalendarClock, permission: "task.schedule.manage" },
      { type: "item", path: "/task-center/dags", labelKey: "nav.dagGroups", descriptionKey: "navDescriptions.dagGroups", icon: GitBranch, permission: "task.group.operate" },
      { type: "item", path: "/task-center/groups", labelKey: "nav.taskGroups", descriptionKey: "navDescriptions.taskGroups", icon: Layers3, permission: "task.group.operate" },
      { type: "item", path: "/task-center/atomic", labelKey: "nav.atomicTasks", descriptionKey: "navDescriptions.atomicTasks", icon: Atom, permission: "task.atomic.operate" }
    ]
  },
  {
    type: "group",
    id: "appstudio",
    labelKey: "nav.appstudio",
    descriptionKey: "navDescriptions.appstudio",
    icon: FileCode2,
    permission: "appstudio.application.read",
    basePath: "/studio/appstudio",
    children: [
      { type: "item", path: "/studio/appstudio", labelKey: "nav.appstudioOverview", descriptionKey: "navDescriptions.appstudioOverview", icon: LayoutDashboard, permission: "appstudio.application.read" },
      { type: "item", path: "/studio/appstudio/projects", labelKey: "nav.appstudioProjects", descriptionKey: "navDescriptions.appstudioProjects", icon: Boxes, permission: "appstudio.application.read" }
    ]
  },
  { type: "item", path: "/studio/agents", labelKey: "nav.agents", descriptionKey: "navDescriptions.agents", icon: Bot, permission: "agent.read" },
  {
    type: "group",
    id: "canvases",
    labelKey: "nav.canvases",
    descriptionKey: "navDescriptions.canvases",
    icon: PanelsTopLeft,
    permission: "workflow.canvas.read",
    basePath: "/canvases",
    children: [
      { type: "item", path: "/canvases/overview", labelKey: "nav.canvasOverview", descriptionKey: "navDescriptions.canvasOverview", icon: LayoutDashboard, permission: "workflow.canvas.read" },
      { type: "item", path: "/canvases", labelKey: "nav.myCanvases", descriptionKey: "navDescriptions.myCanvases", icon: PanelsTopLeft, permission: "workflow.canvas.read" }
    ]
  },
  { type: "item", path: "/providers", labelKey: "nav.userModel", descriptionKey: "navDescriptions.userModel", icon: Bot, permission: "MODEL_CONFIG_READ" }
  ,{
    type: "group",
    id: "identity",
    labelKey: "identity.nav.identity",
    descriptionKey: "identity.nav.identityDesc",
    icon: ShieldCheck,
    permission: ["identity.user.manage", "identity.group.manage", "identity.role.manage", "identity.service_account.read", "identity.service_account.manage", "identity.registration.review"],
    basePath: "/identity",
    children: [
      { type: "item", path: "/identity/users", labelKey: "identity.nav.users", descriptionKey: "identity.pages.usersDesc", icon: UserRound, permission: "identity.user.manage" },
      { type: "item", path: "/identity/groups", labelKey: "identity.nav.groups", descriptionKey: "identity.pages.groupsDesc", icon: UsersRound, permission: "identity.group.manage" },
      { type: "item", path: "/identity/roles", labelKey: "identity.nav.roles", descriptionKey: "identity.pages.rolesDesc", icon: KeyRound, permission: "identity.role.manage" },
      { type: "item", path: "/identity/permissions", labelKey: "identity.nav.permissions", descriptionKey: "identity.pages.permissionsDesc", icon: ListChecks, permission: "identity.permission.read" },
      { type: "item", path: "/identity/service-accounts", labelKey: "identity.nav.serviceAccounts", descriptionKey: "identity.pages.serviceAccountsDesc", icon: Bot, permission: ["identity.service_account.read", "identity.service_account.manage"] },
      { type: "item", path: "/identity/registration-applications", labelKey: "identity.nav.registrationApplications", descriptionKey: "identity.pages.registrationApplicationsDesc", icon: ClipboardCheck, permission: "identity.registration.review" },
      { type: "item", path: "/identity/sessions", labelKey: "identity.nav.sessions", descriptionKey: "identity.pages.sessionsDesc", icon: MonitorSmartphone, permission: "identity.auth.session" },
      { type: "item", path: "/identity/profile", labelKey: "identity.nav.profile", descriptionKey: "identity.pages.profileDesc", icon: UserRound, permission: "identity.user.read" }
    ]
  },
  {
    type: "group",
    id: "platform",
    labelKey: "platform-management.nav.platform",
    descriptionKey: "platform-management.nav.platformDesc",
    icon: Settings2,
    permission: ["platform.overview.read", "platform.auth_config.read", "platform.auth_config.manage", "platform.audit.read", "infra.runtime.read", "infra.node.read", "infra.profile.read", "gitlab.server.read", "gitlab.server.manage", "gitlab.project.read", "gitlab.project.manage"],
    basePath: "/platform",
    children: [
      { type: "item", path: "/platform/overview", labelKey: "platform-management.nav.overview", descriptionKey: "platform-management.pages.overviewDesc", icon: LayoutDashboard, permission: "platform.overview.read" },
      { type: "item", path: "/platform/infrastructure", labelKey: "nav.infrastructure", descriptionKey: "navDescriptions.infrastructure", icon: Server, permission: ["infra.runtime.read", "infra.node.read", "infra.profile.read"] },
      { type: "item", path: "/platform/code-repositories", labelKey: "platform-management.nav.codeRepositories", descriptionKey: "platform-management.pages.codeRepositoriesDesc", icon: GitBranch, permission: "gitlab.server.read" },
      { type: "item", path: "/platform/auth-config", labelKey: "platform-management.nav.authConfig", descriptionKey: "platform-management.pages.authConfigDesc", icon: ShieldCheck, permission: ["platform.auth_config.read", "platform.auth_config.manage"] },
      { type: "item", path: "/platform/audit-logs", labelKey: "platform-management.nav.audit", descriptionKey: "platform-management.pages.auditDesc", icon: FileSearch, permission: "platform.audit.read" }
    ]
  }
];

export function App() {
  const location = useLocation();
  if (location.pathname === "/login") return readAuthSession() ? <Navigate to="/dashboard" replace /> : <LoginPage />;
  if (!readAuthSession()) return <Navigate to={`/login?next=${encodeURIComponent(location.pathname)}`} replace />;
  return <WorkspaceHeaderProvider><AuthenticatedApp /></WorkspaceHeaderProvider>;
}

function AuthenticatedApp() {
  const { locale } = useLanguage();
  const toast = useToast();
  const location = useLocation();
  const navigate = useNavigate();
  const registeredHeader = useWorkspaceHeaderState();
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [sidebarExpanded, setSidebarExpanded] = useState(() => !readSidebarCollapsed());
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);
  const [shellSearch, setShellSearch] = useState("");
  const [workspaceFullscreen, setWorkspaceFullscreen] = useState(false);
  const shellSearchInputRef = useRef<HTMLInputElement>(null);

  async function loadMe() {
    setLoading(true);
    setError(null);
    try {
      setMe(await getMe());
    } catch (err) {
      if (isUnauthorized(err)) {
        clearAuthSession();
        navigate("/login", { replace: true });
        return;
      }
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function handleLogout() {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logoutCurrentSession();
    } catch {
      // Local credentials must be removed even when the session is already invalid or the API is unavailable.
    } finally {
      returnToLogin();
    }
  }

  function returnToLogin() {
    clearAuthSession();
    navigate("/login", { replace: true });
  }

  useEffect(() => {
    void loadMe();
  }, []);

  useEffect(() => {
    setMobileSidebarOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    function handleShellKeyDown(event: KeyboardEvent) {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        shellSearchInputRef.current?.focus();
      }
      if (event.key === "Escape") setMobileSidebarOpen(false);
    }

    window.addEventListener("keydown", handleShellKeyDown);
    return () => window.removeEventListener("keydown", handleShellKeyDown);
  }, []);

  useEffect(() => {
    document.body.classList.toggle("shell-drawer-open", mobileSidebarOpen);
    return () => document.body.classList.remove("shell-drawer-open");
  }, [mobileSidebarOpen]);

  const visibleNav = useMemo<NavEntry[]>(
    () => navItems.reduce<NavEntry[]>((items, item) => {
      if (!hasNavPermission(me, item.permission) || !featureEnabled(me?.feature_flags, item.feature || "")) return items;
      if (item.type === "item") return [...items, item];
      const children = item.children.filter((child) => hasNavPermission(me, child.permission) && featureEnabled(me?.feature_flags, child.feature || ""));
      return children.length ? [...items, { ...item, children }] : items;
    }, []),
    [me]
  );

  const shellSearchTargets = useMemo(
    () => visibleNav.flatMap((item) => {
      if (item.type === "item") return [{ label: translate(item.labelKey), path: item.path }];
      return [
        { label: translate(item.labelKey), path: item.children[0].path },
        ...item.children.map((child) => ({ label: translate(child.labelKey), path: child.path }))
      ];
    }),
    [locale, visibleNav]
  );
  const sidebarDomains = useMemo<SidebarDomain[]>(
    () => visibleNav.flatMap((item) => {
      if (item.type === "item" && item.path === "/dashboard") return [];
      if (item.type === "item") {
        const label = translate(item.labelKey);
        const description = translate(item.descriptionKey);
        return [{
          id: item.path.slice(1),
          basePath: item.path,
          path: item.path,
          label,
          description,
          icon: item.icon,
          submodules: [{ path: item.path, label, description, icon: item.icon }]
        }];
      }
      return [{
        id: item.id,
        basePath: item.basePath,
        path: item.children[0].path,
        label: translate(item.labelKey),
        description: translate(item.descriptionKey),
        icon: item.icon,
        submodules: item.children.map((child) => ({
          path: child.path,
          label: translate(child.labelKey),
          description: translate(child.descriptionKey),
          icon: child.icon
        }))
      }];
    }),
    [locale, visibleNav]
  );
  const activeDomain = useMemo(
    () => sidebarDomains.find((domain) => (
      location.pathname === domain.basePath || location.pathname.startsWith(`${domain.basePath}/`)
    )),
    [location.pathname, sidebarDomains]
  );
  const dashboardModules = useMemo<DashboardModule[]>(
    () => sidebarDomains.map((domain) => ({
      description: domain.description,
      id: domain.id,
      itemCount: domain.submodules.length,
      path: domain.path,
      title: domain.label,
    })),
    [sidebarDomains]
  );
  const assetShortcutPath = visibleNav
    .flatMap((item) => item.type === "group" && item.id === "assets" ? item.children : [])
    .find((item) => item.path === "/assets/library")?.path;

  const routeMeta = useMemo(() => getRouteWorkspaceMeta(location.pathname), [location.pathname, locale]);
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
  const assetViewerOpen = /^\/assets\/library\/[^/]+$/.test(location.pathname);
  const assetLibraryWorkspaceShell = location.pathname.startsWith("/assets/library") || location.pathname.startsWith("/assets/collections");
  const assetPermissions: AssetPermissions = {
    canCreate: hasPermission(me, "asset.create"),
    canUpload: hasPermission(me, "asset.upload"),
    canUpdate: hasPermission(me, "asset.update"),
    canDelete: hasPermission(me, "asset.delete"),
    canManageLabels: hasPermission(me, "asset.label.manage"),
    canReadArtifacts: hasPermission(me, "asset.artifact.read"),
    canRegisterArtifacts: hasPermission(me, "asset.artifact.register"),
    canDeleteArtifacts: hasPermission(me, "asset.artifact.delete"),
    canReadCollections: hasPermission(me, "asset.collection.read"),
    canManageCollections: hasPermission(me, "asset.collection.manage"),
    canReadRepresentations: hasPermission(me, "asset.representation.read"),
    canReadContent: hasPermission(me, "asset.content.read"),
    canReadReferences: hasPermission(me, "asset.reference.read"),
    canReadStorage: hasPermission(me, "asset.storage.read")
  };
  const canvasPermissions = {
    canRead: hasPermission(me, "workflow.canvas.read"),
    canEdit: hasPermission(me, "workflow.canvas.edit"),
    canPublish: hasPermission(me, "workflow.canvas.publish"),
    canRun: hasPermission(me, "workflow.run.create"),
    canCancel: hasPermission(me, "workflow.run.cancel"),
    canRetry: hasPermission(me, "workflow.run.retry")
  };
  const canReadNotifications = hasPermission(me, "notification.inbox.read");
  const canManageNotifications = hasPermission(me, "notification.inbox.manage");
  const studioPermissions: StudioDomainPermissions = {
    canReadAgents: hasPermission(me, "agent.read"),
    canManageAgents: hasPermission(me, "agent.manage"),
    canInvokeAgents: hasPermission(me, "agent.invoke"),
    canOperateAgentRuntime: hasPermission(me, "agent.runtime.operate"),
    canReadAgentProfiles: hasPermission(me, "agent.profile.read"),
    canReadStudioApplications: hasPermission(me, "appstudio.application.read"),
    canManageStudioApplications: hasPermission(me, "appstudio.application.manage"),
    canReadStudioAgents: hasPermission(me, "appstudio.agent.read"),
    canReadStudioRuntimeLogs: hasPermission(me, "appstudio.agent.runtime.logs.read"),
    canOperateStudioAgents: hasPermission(me, "appstudio.agent.operate"),
    canReadStudioSource: hasPermission(me, "appstudio.source.read"),
    canWriteStudioSource: hasPermission(me, "appstudio.source.write"),
    canManageSnapshots: hasPermission(me, "appstudio.snapshot.manage"),
    canManageBuilds: hasPermission(me, "appstudio.build.manage"),
    canOperatePreview: hasPermission(me, "appstudio.preview.operate"),
    canManageRuntimeConfigs: hasPermission(me, "appstudio.runtime_config.manage"),
    canManageReleases: hasPermission(me, "appstudio.release.manage"),
    canOperateAtomicTasks: hasPermission(me, "task.atomic.operate"),
    canOperateTaskGroups: hasPermission(me, "task.group.operate")
  };
  const infrastructurePermissions: InfrastructurePermissions = {
    canReadRuntimes: hasPermission(me, "infra.runtime.read"),
    canReconcileRuntimes: hasPermission(me, "infra.runtime.reconcile"),
    canDeleteRuntimes: hasPermission(me, "infra.runtime.delete"),
    canReadNodes: hasPermission(me, "infra.node.read"),
    canReadProfiles: hasPermission(me, "infra.profile.read")
  };

  function handleShellSearchSubmit() {
    const query = shellSearch.trim().toLocaleLowerCase(locale);
    if (!query) return;
    const target = shellSearchTargets.find((item) => item.label.toLocaleLowerCase(locale).startsWith(query))
      ?? shellSearchTargets.find((item) => item.label.toLocaleLowerCase(locale).includes(query));
    if (!target) return;
    navigate(target.path);
    setShellSearch("");
    setMobileSidebarOpen(false);
  }

  function toggleSidebarExpanded() {
    setSidebarExpanded((expanded) => {
      writeSidebarCollapsed(expanded);
      return !expanded;
    });
  }

  if (loading) {
    return <div className="boot">{translate("shell.connecting")}</div>;
  }

  if (error) {
    return (
      <div className="boot boot-error">
        <ApiErrorView error={error} title={translate("errors.loadUser")} />
        <div className="flex flex-wrap justify-center gap-2">
          <button className="button primary" type="button" onClick={() => void loadMe()}>
            <RefreshCw size={16} /> {translate("actions.retry")}
          </button>
          <button className="button" type="button" onClick={returnToLogin}>
            <ArrowLeft size={16} /> {translate("actions.backToLogin")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <RealtimeProvider enabled={hasPermission(me, "sse.stream.read")} userId={me?.user.id || "anonymous"}>
    <NotificationCenterProvider>
    <div className={`app-shell ${sidebarExpanded ? "" : "sidebar-collapsed"} ${mobileSidebarOpen ? "mobile-sidebar-open" : ""} shell-${layoutMode} ${assetLibraryWorkspaceShell ? "asset-library-workspace-shell" : ""} ${workspaceFullscreen ? "workspace-fullscreen" : ""}`}>
      <aside className={`sidebar ${sidebarExpanded ? "expanded" : ""} ${mobileSidebarOpen ? "open" : ""}`} aria-label={translate("shell.sidebarLabel")}>
        <div className="brand brand-row" role="img" aria-label="OmniMAM Creative Intelligence Studio">
          <div className="brand-symbol" aria-hidden="true">
            <img src={brandSymbol} alt="" />
          </div>
          <div className="brand-wordmark" aria-hidden="true">
            <img src={brandLockup} alt="" />
          </div>
        </div>
        <button
          className="sidebar-toggle sidebar-collapse"
          type="button"
          aria-expanded={sidebarExpanded}
          aria-label={sidebarExpanded ? translate("shell.collapseNav") : translate("shell.expandNav")}
          title={sidebarExpanded ? translate("shell.collapseNav") : translate("shell.expandNav")}
          data-tooltip={sidebarExpanded ? translate("shell.collapseNav") : translate("shell.expandNav")}
          onClick={toggleSidebarExpanded}
        >
          {sidebarExpanded ? <PanelLeftClose size={20} /> : <PanelLeftOpen size={20} />}
        </button>
        <div className="sidebar-context">
          <span className="sidebar-kicker">{activeDomain ? translate("shell.domain") : translate("shell.workspace")}</span>
          <div className="domain-title-row">
            <strong className="domain-title">{activeDomain?.label || translate("nav.dashboard")}</strong>
            {activeDomain ? (
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    className="size-8 rounded-[var(--radius-md)] bg-[var(--shell-sidebar-hover)] text-[var(--shell-sidebar-text)] hover:-translate-x-0.5 hover:translate-y-0 hover:bg-[var(--shell-sidebar-control-hover)] hover:text-[var(--shell-sidebar-text)]"
                    variant="ghost"
                    size="icon"
                    type="button"
                    aria-label={translate("shell.backHome")}
                    onClick={() => {
                      navigate("/dashboard");
                      setMobileSidebarOpen(false);
                    }}
                  >
                    <ArrowLeft aria-hidden="true" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{translate("shell.backHome")}</TooltipContent>
              </Tooltip>
            ) : null}
          </div>
        </div>
        <div className="nav-scroll">
          <SidebarDomainNavigation
            domains={sidebarDomains}
            activeDomain={activeDomain}
            collapsed={!sidebarExpanded}
            homeSectionLabel={translate("shell.primaryDomains")}
            domainSectionLabel={translate("shell.domainNavigation")}
            crossDomainSectionLabel={translate("shell.crossDomainShortcuts")}
            navigationLabel={translate("shell.primaryNavigation")}
            onNavigate={() => setMobileSidebarOpen(false)}
          />
        </div>
        <div className="sidebar-shortcuts">
          <div className="shortcut-title">
            <span>{translate("shell.shortcuts")}</span>
            <span>⌘ K</span>
          </div>
          <div className="shortcut-grid">
            {hasPermission(me, "workflow.canvas.read") ? (
              <button className="shortcut-button" type="button" data-tip={translate("shell.shortcutCanvas")} aria-label={translate("shell.shortcutCanvas")} onClick={() => navigate("/canvases")}>
                <Workflow aria-hidden="true" />
              </button>
            ) : null}
            {assetShortcutPath ? (
              <button className="shortcut-button" type="button" data-tip={translate("shell.shortcutAssets")} aria-label={translate("shell.shortcutAssets")} onClick={() => navigate(assetShortcutPath)}>
                <Upload aria-hidden="true" />
              </button>
            ) : null}
            {visibleNav.some((item) => item.type === "group" && item.id === "task-center") ? (
              <button className="shortcut-button" type="button" data-tip={translate("shell.shortcutTasks")} aria-label={translate("shell.shortcutTasks")} onClick={() => navigate("/task-center")}>
                <ListChecks aria-hidden="true" />
              </button>
            ) : null}
            {canReadNotifications ? (
              <button className="shortcut-button" type="button" data-tip={translate("shell.shortcutNotifications")} aria-label={translate("shell.shortcutNotifications")} onClick={() => navigate("/notifications")}>
                <Bell aria-hidden="true" />
              </button>
            ) : null}
          </div>
        </div>
        <div className="sidebar-about">
          <NavigationItem className="about-button" collapsed={!sidebarExpanded} title={translate("shell.about")} onClick={() => setAboutOpen(true)}>
            <NavigationItemIcon><Info /></NavigationItemIcon>
            <NavigationItemLabel>
              <NavigationItemTitle>{translate("shell.about")}</NavigationItemTitle>
              <NavigationItemDescription>{translate("shell.aboutSubtitle")}</NavigationItemDescription>
            </NavigationItemLabel>
            <NavigationItemTail>↗</NavigationItemTail>
          </NavigationItem>
        </div>
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <button className="sidebar-user" type="button" aria-label={translate("shell.userMenu")}>
              <div className="avatar" aria-hidden="true">{getUserInitials(me?.user?.name)}</div>
              <div className="user-meta">
                <strong>{me?.user?.name || "default-user"}</strong>
                <small>{me?.roles?.[0] || translate("shell.userRoleFallback")}</small>
              </div>
              <CheckCircle2 className="user-status" size={16} aria-label={translate("status.online")} />
            </button>
          </DropdownMenuTrigger>
          <DropdownMenuContent side="right" align="end" sideOffset={8} className="w-48">
            <DropdownMenuLabel>{me?.user?.name || "default-user"}</DropdownMenuLabel>
            <DropdownMenuItem onSelect={() => navigate("/identity/profile")}>
              <UserRound aria-hidden="true" />
              {translate("nav.profile", undefined, "identity")}
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem variant="danger" disabled={loggingOut} onSelect={() => void handleLogout()}>
              <LogOut aria-hidden="true" />
              {translate("actions.logout")}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </aside>
      <button className="sidebar-backdrop" type="button" aria-label={translate("shell.closeSidebar")} onClick={() => setMobileSidebarOpen(false)} />
      <main className="workspace main">
        <RealtimeStatusBanner />
        {!workspaceFullscreen && !assetViewerOpen ? (
          <header className="workspace-header topbar">
            <div className="topbar-leading">
              <IconButton className="mobile-menu" label={translate("shell.openSidebar")} onClick={() => setMobileSidebarOpen(true)}>
                <Menu aria-hidden="true" />
              </IconButton>
              <div className="workspace-heading breadcrumb">
                <span>OmniMAM</span>
                <span aria-hidden="true">/</span>
                {location.pathname === "/assets" || location.pathname === "/applications/overview" || location.pathname === "/canvases/overview" || location.pathname === "/task-center"
                  ? <strong className="workspace-title">{workspaceHeader.title}</strong>
                  : <h1 className="workspace-title">{workspaceHeader.title}</h1>}
                {workspaceHeader.status ? <div className="workspace-meta"><span>{workspaceHeader.status}</span></div> : null}
              </div>
            </div>
            <SearchInput
              ref={shellSearchInputRef}
              list="shell-navigation-targets"
              label={translate("shell.searchLabel")}
              value={shellSearch}
              placeholder={translate("shell.searchPlaceholder")}
              onChange={(event) => setShellSearch(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleShellSearchSubmit();
                }
              }}
            />
            <datalist id="shell-navigation-targets">
              {shellSearchTargets.map((target) => <option key={`${target.path}-${target.label}`} value={target.label} />)}
            </datalist>
            <div className="workspace-actions top-actions">
              {workspaceHeader.actions}
              {canFullscreen ? (
                <IconButton
                  className="workspace-fullscreen-toggle"
                  label={translate("shell.enterFullscreen")}
                  title={translate("shell.enterFullscreen")}
                  onClick={() => setWorkspaceFullscreen(true)}
                >
                  <Maximize2 size={16} />
                </IconButton>
              ) : null}
              <LanguageMenu />
              <ModeToggle />
              <IconButton label={translate("shell.help")} onClick={() => toast.info(translate("shell.helpOpened"))}>
                <CircleHelp aria-hidden="true" />
              </IconButton>
              {canReadNotifications ? <NotificationCenterBell canManage={canManageNotifications} /> : null}
            </div>
          </header>
        ) : workspaceFullscreen ? (
          <button
            className="workspace-exit-fullscreen"
            type="button"
            aria-label={translate("shell.exitFullscreen")}
            title={translate("shell.exitFullscreen")}
            onClick={() => setWorkspaceFullscreen(false)}
          >
            <Minimize2 size={16} />
          </button>
        ) : null}
        <div className="workspace-content">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard
              canReadAssets={hasPermission(me, "asset.read")}
              canReadRunningTasks={hasPermission(me, "task.atomic.operate")}
              canReadStorage={hasPermission(me, "asset.storage.read")}
              modules={dashboardModules}
            />} />
            <Route path="/notifications" element={canReadNotifications ? <NotificationCenterPage canManage={canManageNotifications} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/assets" element={<AssetOverview canReadAssets={hasPermission(me, "asset.read")} permissions={assetPermissions} />} />
            <Route path="/assets/library/:assetId/details" element={<AssetDetailPage permissions={assetPermissions} />} />
            <Route path="/assets/library/:assetId?" element={<Assets permissions={assetPermissions} />} />
            <Route path="/assets/artifacts" element={<ArtifactsPage permissions={assetPermissions} />} />
            <Route path="/assets/collections/:collectionId?" element={<AssetCollectionsPage permissions={assetPermissions} />} />
            <Route path="/assets/recycle-bin" element={<RecycleBinPage permissions={assetPermissions} />} />
            <Route path="/ai-chat" element={<AIChat canWrite={featureEnabled(me?.feature_flags, "ai_chat_system")} />} />
            <Route path="/applications" element={<Navigate to="/applications/apps" replace />} />
            <Route path="/applications/overview" element={<ApplicationOverview
              canManageApplications={hasPermission(me, "aiapp.application.manage")}
              canManageTemplates={hasPermission(me, "aiapp.application.manage")}
              canReadApplications={hasNavPermission(me, ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run"])}
              canReadCapabilities={hasPermission(me, "aiapp.provider_capability.read")}
              canReadEngines={hasNavPermission(me, ["aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage"])}
              canReadWorkflows={hasPermission(me, "aiapp.comfyui_workflow.read")}
            />} />
            <Route path="/applications/provider-capabilities" element={<ProviderCapabilities />} />
            <Route path="/applications/provider-capabilities/:providerCapabilityId" element={<ProviderCapabilityDetail />} />
            <Route path="/applications/apps" element={<ApplicationPlatform viewMode="applications" />} />
            <Route path="/applications/apps/:applicationId" element={<ApplicationDetail />} />
            <Route path="/applications/runs/:runId" element={<ApplicationRunDetail />} />
            <Route path="/applications/workflows" element={<ApplicationWorkflows permissions={{ canRead: hasPermission(me, "aiapp.comfyui_workflow.read"), canManage: hasPermission(me, "aiapp.comfyui_workflow.manage"), canValidate: hasPermission(me, "aiapp.comfyui_workflow.validate"), canConvert: hasPermission(me, "aiapp.comfyui_workflow.convert") && hasPermission(me, "aiapp.application.manage"), canTest: hasPermission(me, "aiapp.comfyui_workflow.test") }} />} />
            <Route path="/applications/workflows/:workflowId" element={<ApplicationWorkflowDetail permissions={{ canRead: hasPermission(me, "aiapp.comfyui_workflow.read"), canManage: hasPermission(me, "aiapp.comfyui_workflow.manage"), canValidate: hasPermission(me, "aiapp.comfyui_workflow.validate"), canConvert: hasPermission(me, "aiapp.comfyui_workflow.convert") && hasPermission(me, "aiapp.application.manage"), canTest: hasPermission(me, "aiapp.comfyui_workflow.test") }} />} />
            <Route path="/applications/templates" element={<ApplicationPlatform viewMode="templates" />} />
            <Route path="/applications/templates/:templateId" element={<ApplicationTemplateDetail />} />
            <Route path="/applications/engines" element={<ApplicationEngines canManageEngines={hasPermission(me, "aiapp.engine_instance.manage")} />} />
            <Route path="/applications/engines/:engineId" element={<ApplicationEngineDetail canManageBindings={hasPermission(me, "aiapp.engine_binding.manage")} canReadCapabilities={hasPermission(me, "aiapp.provider_capability.read")} />} />
            <Route path="/settings" element={<Navigate to="/providers" replace />} />
            <Route path="/providers" element={hasPermission(me, "MODEL_CONFIG_READ") ? <Providers canWrite={hasPermission(me, "MODEL_CONFIG_WRITE")} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/identity/*" element={<IdentityRoute me={me} permissions={identityPermissions(me)} />} />
            <Route path="/platform/overview" element={hasPermission(me, "platform.overview.read") ? <PlatformOverviewPage /> : <Navigate to="/dashboard" replace />} />
            <Route path="/platform/infrastructure" element={hasNavPermission(me, ["infra.runtime.read", "infra.node.read", "infra.profile.read"]) ? <InfrastructureOverview permissions={infrastructurePermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/platform/code-repositories" element={hasPermission(me, "gitlab.server.read") ? <GitLabRepositoryPage permissions={gitlabPermissions(me)} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/platform/code-repositories/:repositoryId" element={hasPermission(me, "gitlab.server.read") && hasPermission(me, "gitlab.project.read") ? <GitLabRepositoryPage permissions={gitlabPermissions(me)} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/platform/auth-config" element={hasNavPermission(me, ["platform.auth_config.read", "platform.auth_config.manage"]) ? <PlatformAuthConfigPage canManage={hasPermission(me, "platform.auth_config.manage")} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/platform/audit-logs" element={hasPermission(me, "platform.audit.read") ? <PlatformAuditLogsPage /> : <Navigate to="/dashboard" replace />} />
            <Route path="/studio" element={<Navigate to={studioLandingPath(studioPermissions)} replace />} />
            <Route path="/studio/agents" element={studioPermissions.canReadAgents ? <AgentOverview permissions={studioPermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/studio/agents/:agentId" element={studioPermissions.canReadAgents ? <AgentDetailPage permissions={studioPermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/studio/agents/:agentId/sessions/:sessionId" element={studioPermissions.canInvokeAgents ? <AgentSessionPage permissions={studioPermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/studio/appstudio" element={studioPermissions.canReadStudioApplications ? <AppStudioOverview permissions={studioPermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/studio/appstudio/projects" element={studioPermissions.canReadStudioApplications ? <AppStudioProjectsPage permissions={studioPermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/studio/appstudio/:studioApplicationId" element={studioPermissions.canReadStudioApplications ? <AppStudioDetailPage permissions={studioPermissions} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/task-center" element={new URLSearchParams(location.search).has("view") ? (
              <Navigate to={taskCenterLandingPath(me, location.search)} replace />
            ) : (
              <TaskCenterOverview
                canOperateAtomic={hasPermission(me, "task.atomic.operate")}
                canOperateGroups={hasPermission(me, "task.group.operate")}
                canManageSchedules={hasPermission(me, "task.schedule.manage")}
              />
            )} />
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
                      dagWorkbenchEnabled={me?.feature_flags.task_dag_workbench !== false}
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
                    dagWorkbenchEnabled={me?.feature_flags.task_dag_workbench !== false}
                  />
                </TaskCenterRouteBoundary>
              }
            />
            <Route path="/canvases" element={<Canvases permissions={{ canRead: canvasPermissions.canRead, canCreate: canvasPermissions.canEdit, canDelete: hasPermission(me, "workflow.canvas.delete") }} />} />
            <Route path="/canvases/overview" element={<CanvasOverview canRead={canvasPermissions.canRead} canCreate={canvasPermissions.canEdit} canReadRuns={hasPermission(me, "workflow.run.read")} />} />
            <Route path="/canvases/:canvasId" element={<CanvasEditor permissions={canvasPermissions} />} />
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
      <Modal
        open={aboutOpen}
        onOpenChange={setAboutOpen}
        title={translate("shell.about")}
        description={translate("shell.aboutDescription")}
        closeLabel={translate("actions.close")}
        footer={<p>created by wangweihong</p>}
      >
        <img src={aboutVisual} alt={translate("shell.aboutVisualAlt")} />
      </Modal>
    </div>
    </NotificationCenterProvider>
    </RealtimeProvider>
  );
}

function TaskCenterRouteBoundary({ children, resetKey }: { children: ReactNode; resetKey: string }) {
  return (
    <ErrorBoundary
      key={resetKey}
      fallback={({ error, reset }) => (
        <section className="grid gap-4">
          <PageHeader title={`${translate("nav.taskCenter")} / ${translate("shell.pageError")}`} />
          <ApiErrorView error={error} title={translate("shell.pageUnavailable")} />
          <div>
            <Button variant="outline" type="button" onClick={reset}>
              <RefreshCw />{translate("actions.reload")}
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

function identityPermissions(me: MeResponse | null): IdentityPermissions {
  return {
    canReadUsers: hasPermission(me, "identity.user.read"),
    canManageUsers: hasPermission(me, "identity.user.manage"),
    canManageGroups: hasPermission(me, "identity.group.manage"),
    canManageRoles: hasPermission(me, "identity.role.manage"),
    canReadPermissions: hasPermission(me, "identity.permission.read"),
    canReadServiceAccounts: hasPermission(me, "identity.service_account.read"),
    canManageServiceAccounts: hasPermission(me, "identity.service_account.manage"),
    canReviewRegistrations: hasPermission(me, "identity.registration.review"),
    canManageSessions: hasPermission(me, "identity.auth.session")
  };
}

function gitlabPermissions(me: MeResponse | null): GitLabPermissions {
  return {
    canReadRepositories: hasPermission(me, "gitlab.server.read"),
    canManageRepositories: hasPermission(me, "gitlab.server.manage"),
    canReadProjects: hasPermission(me, "gitlab.project.read"),
    canManageProjects: hasPermission(me, "gitlab.project.manage")
  };
}

function IdentityRoute({ me, permissions }: { me: MeResponse | null; permissions: IdentityPermissions }) {
  const location = useLocation();
  const view = location.pathname.split("/")[2];
  const isPersonalView = view === "profile" || view === "sessions";
  if (!isPersonalView && !hasIdentityAdminAccess(me)) return <Navigate to="/dashboard" replace />;
  return <IdentityManagement me={me} permissions={permissions} />;
}

function hasIdentityAdminAccess(me: MeResponse | null) {
  return ["identity.user.manage", "identity.group.manage", "identity.role.manage", "identity.service_account.read", "identity.service_account.manage", "identity.registration.review"].some((permission) => hasPermission(me, permission));
}

function getUserInitials(name?: string) {
  const parts = name?.trim().split(/\s+/).filter(Boolean) ?? [];
  if (!parts.length) return "OM";
  if (parts.length === 1) return parts[0].slice(0, 2).toLocaleUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1]?.[0] || ""}`.toLocaleUpperCase();
}

function taskCenterLandingPath(me: MeResponse | null, search: string) {
  const requestedView = new URLSearchParams(search).get("view");
  if (requestedView === "atomic" && hasPermission(me, "task.atomic.operate")) return "/task-center/atomic";
  if ((requestedView === "groups" || requestedView === "dags") && hasPermission(me, "task.group.operate")) return `/task-center/${requestedView}`;
  if (requestedView === "schedules" && hasPermission(me, "task.schedule.manage")) return "/task-center/schedules";
  if (hasPermission(me, "task.schedule.manage")) return "/task-center/schedules";
  if (hasPermission(me, "task.group.operate")) return "/task-center/dags";
  return "/task-center/atomic";
}

function studioLandingPath(permissions: StudioDomainPermissions) {
  if (permissions.canReadAgents) return "/studio/agents";
  if (permissions.canReadStudioApplications) return "/studio/appstudio";
  return "/dashboard";
}

function getRouteWorkspaceMeta(pathname: string): RouteWorkspaceMeta {
  const path = (...keys: string[]) => keys.map((key) => translate(key)).join(" / ");
  if (pathname === "/notifications") {
    return {
      title: translate("title", undefined, "notification-center"),
      layoutMode: "management"
    };
  }
  if (pathname === "/canvases/overview") {
    return {
      title: translate("nav.canvases"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/canvases/")) {
    return {
      title: path("nav.canvases", "nav.myCanvases", "shell.details"),
      layoutMode: "canvas",
      fullscreenAvailable: true
    };
  }
  if (pathname === "/canvases") {
    return {
      title: path("nav.canvases", "nav.myCanvases"),
      layoutMode: "management"
    };
  }
  if (pathname === "/ai-chat") {
    return {
      title: translate("nav.aiChat"),
      layoutMode: "workflow",
      fullscreenAvailable: true
    };
  }
  if (pathname === "/applications/overview") {
    return { title: translate("nav.applications"), layoutMode: "management" };
  }
  if (pathname.startsWith("/applications/workflows/")) {
    return { title: path("nav.applications", "nav.workflows", "shell.details"), layoutMode: "management" };
  }
  if (pathname.startsWith("/applications/provider-capabilities/")) {
    return { title: path("nav.applications", "nav.providerCapabilities", "shell.details"), layoutMode: "management" };
  }
  if (pathname === "/applications/provider-capabilities") {
    return { title: path("nav.applications", "nav.providerCapabilities"), layoutMode: "management" };
  }
  if (pathname === "/applications/workflows") {
    return { title: path("nav.applications", "nav.workflows"), layoutMode: "management" };
  }
  if (pathname.startsWith("/applications/templates/")) {
    return {
      title: path("nav.applications", "nav.templates", "shell.details"),
      layoutMode: "management"
    };
  }
  if (pathname === "/applications/templates") {
    return {
      title: path("nav.applications", "nav.templates"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/applications/engines/")) {
    return {
      title: path("nav.applications", "nav.engines", "shell.details"),
      layoutMode: "management"
    };
  }
  if (pathname === "/applications/engines") {
    return {
      title: path("nav.applications", "nav.engines"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/applications/apps/")) {
    return {
      title: path("nav.applications", "nav.apps", "shell.details"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/applications")) {
    return {
      title: path("nav.applications", "nav.apps"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/studio/agents/")) return { title: path("nav.agents", "shell.details"), layoutMode: "management" };
  if (pathname === "/studio/agents") return { title: translate("nav.agents"), layoutMode: "management" };
  if (pathname === "/studio/appstudio/projects") return { title: path("nav.appstudio", "nav.appstudioProjects"), layoutMode: "management" };
  if (pathname.startsWith("/studio/appstudio/")) return { title: path("nav.appstudio", "nav.appstudioProjects", "shell.details"), layoutMode: "management" };
  if (pathname === "/studio/appstudio" || pathname === "/studio") return { title: path("nav.appstudio", "nav.appstudioOverview"), layoutMode: "management" };
  const taskCenterMatch = pathname.match(/^\/task-center\/(atomic|groups|dags|schedules)(?:\/|$)/);
  if (taskCenterMatch) {
    const labelKey = ({ atomic: "nav.atomicTasks", groups: "nav.taskGroups", dags: "nav.dagGroups", schedules: "nav.schedules" } as const)[taskCenterMatch[1] as "atomic" | "groups" | "dags" | "schedules"];
    return {
      title: pathname.split("/").length > 3 ? path("nav.taskCenter", labelKey, "shell.details") : path("nav.taskCenter", labelKey),
      layoutMode: "management"
    };
  }
  if (pathname === "/task-center") {
    return {
      title: translate("nav.taskCenter"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/assets")) {
    return {
      title: pathname === "/assets" ? translate("nav.assets") : pathname.startsWith("/assets/artifacts") ? path("nav.assets", "nav.artifacts") : pathname.startsWith("/assets/collections") ? path("nav.assets", "nav.collections") : pathname.startsWith("/assets/recycle-bin") ? path("nav.assets", "nav.recycleBin") : pathname.endsWith("/details") ? path("nav.assets", "nav.assetLibrary", "shell.details") : path("nav.assets", "nav.assetLibrary"),
      layoutMode: pathname.endsWith("/details") ? "management" : pathname.startsWith("/assets/library") || pathname.startsWith("/assets/collections") ? "workflow" : "management"
    };
  }
  if (pathname === "/providers") {
    return {
      title: translate("nav.userModel"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/identity/")) {
    const segments = pathname.split("/").filter(Boolean);
    const identityRouteKeys: Record<string, string> = {
      "service-accounts": "serviceAccounts",
      "registration-applications": "registrationApplications"
    };
    const view = segments[1] || "users";
    const identityPath = (...keys: string[]) => keys.map((key) => translate(key, undefined, "identity")).join(" / ");
    return { title: identityPath("nav.identity", `nav.${identityRouteKeys[view] || view}`), layoutMode: "management" };
  }
  if (pathname === "/platform/overview") return { title: path("platform-management.nav.platform", "platform-management.nav.overview"), layoutMode: "management" };
  if (pathname === "/platform/infrastructure") return { title: path("platform-management.nav.platform", "nav.infrastructure"), layoutMode: "management" };
  if (pathname === "/platform/code-repositories" || pathname.startsWith("/platform/code-repositories/")) return { title: path("platform-management.nav.platform", "platform-management.nav.codeRepositories"), layoutMode: "management" };
  if (pathname === "/platform/auth-config") return { title: path("platform-management.nav.platform", "platform-management.nav.authConfig"), layoutMode: "management" };
  if (pathname === "/platform/audit-logs") return { title: path("platform-management.nav.platform", "platform-management.nav.audit"), layoutMode: "management" };
  if (pathname.startsWith("/platform/")) {
    const module = pathname.split("/")[2] || "overview";
    return { title: path("platform-management.nav.platform", `platform-management.nav.${module}`), layoutMode: "management" };
  }
  return {
    title: translate("nav.dashboard"),
    layoutMode: "management"
  };
}
