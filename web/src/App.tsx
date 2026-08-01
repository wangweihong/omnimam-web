import { type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { Activity, Archive, Atom, Bell, Bot, BotMessageSquare, Boxes, CalendarClock, CheckCircle2, ChevronDown, CircleHelp, FileCode2, FolderTree, GitBranch, Images, Info, Layers3, LayoutDashboard, ListChecks, Maximize2, Menu, Minimize2, PackageOpen, PanelLeftClose, PanelLeftOpen, PanelsTopLeft, Plus, RefreshCw, Trash2, Upload, Workflow } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { featureEnabled, getMe, hasPermission, isSystemAdmin, type MeResponse } from "@omnimam/shared";
import { RealtimeProvider, RealtimeStatusBanner } from "./shared/realtime/realtime-provider";
import { ApiErrorView } from "./components/ApiErrorView";
import { ModeToggle } from "./components/mode-toggle";
import { LanguageMenu } from "./components/ui/language-menu";
import { translate } from "./i18n";
import { useLanguage } from "./i18n/LanguageProvider";
import { PageHeader } from "./components/PageHeader";
import { WorkspaceHeaderProvider, useWorkspaceHeaderState, type WorkspaceHeaderConfig, type WorkspaceLayoutMode } from "./components/WorkspaceHeaderContext";
import { Button, ErrorBoundary, IconButton, Modal, NavigationItem, NavigationItemDescription, NavigationItemIcon, NavigationItemLabel, NavigationItemTail, NavigationItemTitle, NotificationCenterBell, NotificationCenterPage, NotificationCenterProvider, SearchInput } from "./components/ui";
import { useToast } from "./components/ToastViewport";
import { Dashboard } from "./pages/Dashboard";
import { ArtifactsPage, AssetDetailPage, Assets, RecycleBinPage, type AssetPermissions } from "./pages/Assets";
import { AssetCollectionsPage } from "./pages/AssetCollections";
import { Providers } from "./pages/Providers";
import { TaskCenter, TaskResourceDetail } from "./pages/TaskCenter";
import { Canvases } from "./pages/Canvases";
import { CanvasEditor } from "./pages/CanvasEditor";
import { AIChat } from "./pages/AIChat";
import { ApplicationDetail, ApplicationEngineDetail, ApplicationEngines, ApplicationPlatform, ApplicationRunDetail, ApplicationTemplateDetail } from "./pages/ApplicationPlatform";
import { ApplicationWorkflowDetail, ApplicationWorkflows } from "./pages/ApplicationWorkflows";
import { ProviderCapabilities, ProviderCapabilityDetail } from "./pages/ProviderCapabilities";
import brandMark from "./assets/brand/omnimam-mark.webp";
import brandWordmark from "./assets/brand/omnimam-wordmark.webp";
import aboutVisual from "./assets/brand/omnimam-about.webp";
import { readSidebarCollapsed, writeSidebarCollapsed } from "./shared/shell-preferences";

type NavPermission = string | string[];

interface NavLeaf {
  type: "item";
  path: string;
  labelKey: string;
  icon: LucideIcon;
  permission: NavPermission;
  feature?: string;
}

interface NavGroup {
  type: "group";
  id: string;
  labelKey: string;
  icon: LucideIcon;
  permission: NavPermission;
  feature?: string;
  basePath: string;
  children: NavLeaf[];
}

type NavEntry = NavLeaf | NavGroup;

const shellPrimaryButtonClass = "h-[42px] gap-[7px] rounded-[14px] bg-[var(--shell-primary-background)] px-4 font-bold text-[var(--shell-primary-foreground)] shadow-none transition-[transform,background-color,box-shadow] duration-[180ms] hover:-translate-y-0.5 hover:bg-[var(--shell-primary-hover-background)] hover:text-[var(--shell-primary-foreground)] hover:shadow-[var(--shadow-shell-primary)] max-[1180px]:size-[42px] max-[1180px]:px-0 max-[920px]:hidden";

interface RouteWorkspaceMeta {
  title: string;
  layoutMode: WorkspaceLayoutMode;
  fullscreenAvailable?: boolean;
}

const navItems: NavEntry[] = [
  { type: "item", path: "/dashboard", labelKey: "nav.dashboard", icon: LayoutDashboard, permission: "" },
  {
    type: "group",
    id: "assets",
    labelKey: "nav.assets",
    icon: Archive,
    permission: ["asset.read", "asset.artifact.read"],
    basePath: "/assets",
    children: [
      { type: "item", path: "/assets/library", labelKey: "nav.assetLibrary", icon: Images, permission: "asset.read" },
      { type: "item", path: "/assets/collections", labelKey: "nav.collections", icon: FolderTree, permission: "asset.collection.read" },
      { type: "item", path: "/assets/artifacts", labelKey: "nav.artifacts", icon: PackageOpen, permission: "asset.artifact.read" },
      { type: "item", path: "/assets/recycle-bin", labelKey: "nav.recycleBin", icon: Trash2, permission: ["asset.read", "asset.delete"] }
    ]
  },
  { type: "item", path: "/ai-chat", labelKey: "nav.aiChat", icon: BotMessageSquare, permission: "", feature: "ai_chat_system" },
  {
    type: "group",
    id: "applications",
    labelKey: "nav.applications",
    icon: Boxes,
    permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run", "aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage", "aiapp.comfyui_workflow.read", "aiapp.provider_capability.read"],
    basePath: "/applications",
    children: [
      { type: "item", path: "/applications/provider-capabilities", labelKey: "nav.providerCapabilities", icon: Workflow, permission: "aiapp.provider_capability.read" },
      { type: "item", path: "/applications/workflows", labelKey: "nav.workflows", icon: GitBranch, permission: "aiapp.comfyui_workflow.read" },
      { type: "item", path: "/applications/templates", labelKey: "nav.templates", icon: FileCode2, permission: "aiapp.application.manage" },
      { type: "item", path: "/applications/apps", labelKey: "nav.apps", icon: Boxes, permission: ["aiapp.application.read", "aiapp.application.manage", "aiapp.application.run"] },
      { type: "item", path: "/applications/engines", labelKey: "nav.engines", icon: Activity, permission: ["aiapp.engine_instance.read", "aiapp.engine_instance.manage", "aiapp.engine_binding.manage"] }
    ]
  },
  {
    type: "group",
    id: "task-center",
    labelKey: "nav.taskCenter",
    icon: ListChecks,
    permission: ["task.atomic.operate", "task.group.operate", "task.schedule.manage"],
    basePath: "/task-center",
    children: [
      { type: "item", path: "/task-center/schedules", labelKey: "nav.schedules", icon: CalendarClock, permission: "task.schedule.manage" },
      { type: "item", path: "/task-center/dags", labelKey: "nav.dagGroups", icon: GitBranch, permission: "task.group.operate" },
      { type: "item", path: "/task-center/groups", labelKey: "nav.taskGroups", icon: Layers3, permission: "task.group.operate" },
      { type: "item", path: "/task-center/atomic", labelKey: "nav.atomicTasks", icon: Atom, permission: "task.atomic.operate" }
    ]
  },
  { type: "item", path: "/canvases", labelKey: "nav.canvases", icon: PanelsTopLeft, permission: "workflow.canvas.read" },
  { type: "item", path: "/providers", labelKey: "nav.modelManagement", icon: Bot, permission: "provider.manage" }
];

export function App() {
  return (
    <WorkspaceHeaderProvider>
      <AuthenticatedApp />
    </WorkspaceHeaderProvider>
  );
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
  const [shellSearch, setShellSearch] = useState("");
  const [openGroup, setOpenGroup] = useState<string | null>(null);
  const [workspaceFullscreen, setWorkspaceFullscreen] = useState(false);
  const shellSearchInputRef = useRef<HTMLInputElement>(null);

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
    else if (location.pathname === "/assets" || location.pathname.startsWith("/assets/")) setOpenGroup("assets");
    else if (location.pathname === "/task-center" || location.pathname.startsWith("/task-center/")) setOpenGroup("task-center");
    else setOpenGroup(null);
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
  const assetShortcutPath = visibleNav.flatMap((item) => item.type === "group" && item.id === "assets" ? item.children : [])[0]?.path;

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

  function handleGroupClick(item: NavGroup) {
    if (window.matchMedia("(max-width: 920px)").matches) {
      setOpenGroup((current) => current === item.id ? null : item.id);
      return;
    }
    if (!sidebarExpanded) {
      setSidebarExpanded(true);
      writeSidebarCollapsed(false);
      setOpenGroup(item.id);
      navigate(item.children[0].path);
      return;
    }
    setOpenGroup((current) => current === item.id ? null : item.id);
  }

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
        <button className="button primary" type="button" onClick={() => void loadMe()}>
          <RefreshCw size={16} /> {translate("actions.retry")}
        </button>
      </div>
    );
  }

  return (
    <RealtimeProvider enabled={hasPermission(me, "sse.stream.read")} userId={me?.user.id || "anonymous"}>
    <NotificationCenterProvider>
    <div className={`app-shell ${sidebarExpanded ? "" : "sidebar-collapsed"} ${mobileSidebarOpen ? "mobile-sidebar-open" : ""} shell-${layoutMode} ${assetLibraryWorkspaceShell ? "asset-library-workspace-shell" : ""} ${workspaceFullscreen ? "workspace-fullscreen" : ""}`}>
      <aside className={`sidebar ${sidebarExpanded ? "expanded" : ""} ${mobileSidebarOpen ? "open" : ""}`} aria-label={translate("shell.sidebarLabel")}>
        <div className="brand brand-row">
          <div className="brand-mark">
            <img src={brandMark} alt="" aria-hidden="true" />
          </div>
          <div className="brand-wordmark">
            <img src={brandWordmark} alt="OmniMAM" />
            <span>{translate("shell.brandTagline")}</span>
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
          <span className="sidebar-kicker">Workspace</span>
          <strong className="domain-title">{workspaceHeader.title?.split(" / ")[0] || translate("nav.dashboard")}</strong>
        </div>
        <div className="nav-scroll">
        <nav className="nav-list" aria-label={translate("shell.primaryNavigation")}>
          {visibleNav.map((item) => {
            const Icon = item.icon;
            if (item.type === "item") {
              const itemActive = location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
              return (
                <NavigationItem key={item.path} asChild active={itemActive} collapsed={!sidebarExpanded}>
                  <NavLink to={item.path} title={translate(item.labelKey)} onClick={() => { setOpenGroup(null); setMobileSidebarOpen(false); }}>
                    <NavigationItemIcon><Icon /></NavigationItemIcon>
                    <NavigationItemLabel><NavigationItemTitle>{translate(item.labelKey)}</NavigationItemTitle></NavigationItemLabel>
                  </NavLink>
                </NavigationItem>
              );
            }

            const groupActive = location.pathname === item.basePath || location.pathname.startsWith(`${item.basePath}/`);
            const expanded = openGroup === item.id;
            return (
              <div className={`nav-group ${expanded ? "expanded" : ""} ${groupActive ? "active" : ""}`} key={item.id}>
                <NavigationItem
                  active={groupActive}
                  collapsed={!sidebarExpanded}
                  aria-expanded={expanded}
                  aria-label={translate(item.labelKey)}
                  title={translate(item.labelKey)}
                  onClick={() => handleGroupClick(item)}
                >
                  <NavigationItemIcon><Icon /></NavigationItemIcon>
                  <NavigationItemLabel><NavigationItemTitle>{translate(item.labelKey)}</NavigationItemTitle></NavigationItemLabel>
                  <NavigationItemTail expanded={expanded}><ChevronDown /></NavigationItemTail>
                </NavigationItem>
                <div className="nav-sublist">
                  {item.children.map((child) => {
                    const ChildIcon = child.icon;
                    const childActive = location.pathname === child.path || location.pathname.startsWith(`${child.path}/`);
                    return (
                      <NavigationItem key={child.path} asChild active={childActive} collapsed={!sidebarExpanded} depth="child">
                        <NavLink to={child.path} title={translate(child.labelKey)} onClick={() => { setOpenGroup(item.id); setMobileSidebarOpen(false); }}>
                          <NavigationItemIcon><ChildIcon /></NavigationItemIcon>
                          <NavigationItemLabel><NavigationItemTitle>{translate(child.labelKey)}</NavigationItemTitle></NavigationItemLabel>
                        </NavLink>
                      </NavigationItem>
                    );
                  })}
                </div>
                <div className="nav-flyout" role="menu" aria-label={translate("nav.submenu", { name: translate(item.labelKey) })}>
                  <strong>{translate(item.labelKey)}</strong>
                  {item.children.map((child) => (
                    <NavLink key={child.path} to={child.path} className={({ isActive }) => (isActive ? "active" : "")} role="menuitem" onClick={() => setMobileSidebarOpen(false)}>
                      {translate(child.labelKey)}
                    </NavLink>
                  ))}
                </div>
              </div>
            );
          })}
        </nav>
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
              <button className="shortcut-button" type="button" data-tip={translate("shell.shortcutTasks")} aria-label={translate("shell.shortcutTasks")} onClick={() => navigate(taskCenterLandingPath(me, location.search))}>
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
        <div className="sidebar-user">
          <div className="avatar" aria-hidden="true">{getUserInitials(me?.user?.name)}</div>
          <div className="user-meta">
            <strong>{me?.user?.name || "default-user"}</strong>
            <small>{me?.roles?.[0] || translate("shell.userRoleFallback")}</small>
          </div>
          <CheckCircle2 className="user-status" size={16} aria-label={translate("status.online")} />
        </div>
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
                <h1>{workspaceHeader.title}</h1>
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
              <Button className={shellPrimaryButtonClass} type="button" onClick={() => toast.info(translate("shell.globalCreateOpened"))}>
                <Plus aria-hidden="true" />
                <span className="shell-primary-label">{translate("shell.globalCreate")}</span>
              </Button>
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
            <Route path="/dashboard" element={<Dashboard me={me} />} />
            <Route path="/notifications" element={canReadNotifications ? <NotificationCenterPage canManage={canManageNotifications} /> : <Navigate to="/dashboard" replace />} />
            <Route path="/assets" element={<Navigate to="/assets/library" replace />} />
            <Route path="/assets/library/:assetId/details" element={<AssetDetailPage permissions={assetPermissions} />} />
            <Route path="/assets/library/:assetId?" element={<Assets permissions={assetPermissions} />} />
            <Route path="/assets/artifacts" element={<ArtifactsPage permissions={assetPermissions} />} />
            <Route path="/assets/collections/:collectionId?" element={<AssetCollectionsPage permissions={assetPermissions} />} />
            <Route path="/assets/recycle-bin" element={<RecycleBinPage permissions={assetPermissions} />} />
            <Route path="/ai-chat" element={<AIChat canWrite={featureEnabled(me?.feature_flags, "ai_chat_system")} />} />
            <Route path="/applications" element={<Navigate to="/applications/apps" replace />} />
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

function getRouteWorkspaceMeta(pathname: string): RouteWorkspaceMeta {
  const path = (...keys: string[]) => keys.map((key) => translate(key)).join(" / ");
  if (pathname === "/notifications") {
    return {
      title: translate("title", undefined, "notification-center"),
      layoutMode: "management"
    };
  }
  if (pathname.startsWith("/canvases/")) {
    return {
      title: translate("nav.canvases"),
      layoutMode: "canvas",
      fullscreenAvailable: true
    };
  }
  if (pathname === "/canvases") {
    return {
      title: translate("nav.canvases"),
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
      title: pathname.startsWith("/assets/artifacts") ? path("nav.assets", "nav.artifacts") : pathname.startsWith("/assets/collections") ? path("nav.assets", "nav.collections") : pathname.startsWith("/assets/recycle-bin") ? path("nav.assets", "nav.recycleBin") : pathname.endsWith("/details") ? path("nav.assets", "nav.assetLibrary", "shell.details") : path("nav.assets", "nav.assetLibrary"),
      layoutMode: pathname.endsWith("/details") ? "management" : pathname.startsWith("/assets/library") || pathname.startsWith("/assets/collections") ? "workflow" : "management"
    };
  }
  if (pathname === "/providers") {
    return {
      title: translate("nav.modelManagement"),
      layoutMode: "management"
    };
  }
  return {
    title: translate("nav.dashboard"),
    layoutMode: "management"
  };
}
