import { useEffect, useMemo, useState } from "react";
import { Navigate, NavLink, Route, Routes } from "react-router-dom";
import { Archive, BotMessageSquare, CheckCircle2, LayoutDashboard, ListChecks, PanelsTopLeft, RefreshCw, Settings } from "lucide-react";
import { featureEnabled, getMe, hasPermission, type MeResponse } from "@omnimam/shared";
import { ApiErrorView } from "./components/ApiErrorView";
import { Dashboard } from "./pages/Dashboard";
import { Assets } from "./pages/Assets";
import { Providers } from "./pages/Providers";
import { TaskCenter } from "./pages/TaskCenter";
import { Canvases } from "./pages/Canvases";
import { CanvasEditor } from "./pages/CanvasEditor";
import { SettingsHome } from "./pages/SettingsHome";
import { AIChat } from "./pages/AIChat";

const navItems = [
  { path: "/dashboard", label: "工作台", icon: LayoutDashboard, permission: "" },
  { path: "/assets", label: "资产", icon: Archive, permission: "asset.read" },
  { path: "/ai-chat", label: "AI 聊天", icon: BotMessageSquare, permission: "", feature: "ai_chat_system" },
  { path: "/task-center", label: "任务中心", icon: ListChecks, permission: "task.run.operate" },
  { path: "/canvases", label: "画布", icon: PanelsTopLeft, permission: "canvas.read" },
  { path: "/settings", label: "设置", icon: Settings, permission: "provider.manage" }
];

export function App() {
  const [me, setMe] = useState<MeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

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

  const visibleNav = useMemo(
    () => navItems.filter((item) => hasPermission(me, item.permission) && featureEnabled(me?.feature_flags, item.feature || "")),
    [me]
  );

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
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">O</div>
          <div>
            <strong>OmniMAM</strong>
            <span>AI capability hub</span>
          </div>
        </div>
        <nav className="nav-list">
          {visibleNav.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink key={item.path} to={item.path} className={({ isActive }) => (isActive ? "active" : "")} title={item.label}>
                <Icon size={18} />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
        <div className="sidebar-footer">
          <CheckCircle2 size={16} />
          <span>{me?.user?.name || "default-user"}</span>
        </div>
      </aside>
      <main className="main">
        <Routes>
          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="/dashboard" element={<Dashboard me={me} />} />
          <Route path="/assets" element={<Assets canWrite={hasPermission(me, "asset.create")} />} />
          <Route path="/ai-chat" element={<AIChat canWrite={featureEnabled(me?.feature_flags, "ai_chat_system")} />} />
          <Route path="/settings" element={<SettingsHome />} />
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
          <Route path="/tasks" element={<Navigate to="/task-center" replace />} />
          <Route path="/canvases" element={<Canvases />} />
          <Route path="/canvases/:canvasId" element={<CanvasEditor />} />
          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Routes>
      </main>
    </div>
  );
}
