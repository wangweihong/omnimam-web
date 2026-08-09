import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";

import { i18n } from "../i18n";

import { Dashboard, type DashboardModule } from "./Dashboard";

const api = vi.hoisted(() => ({
  listAssets: vi.fn(),
  listAtomicTasks: vi.fn(),
  listStorageBackends: vi.fn(),
}));

vi.mock("../shared/api/generated/asset-library-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/asset-library-client")>(),
  list_assets: api.listAssets,
  list_storage_backends: api.listStorageBackends,
}));
vi.mock("../shared/api/generated/task-center-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/task-center-client")>(),
  list_atomic_tasks: api.listAtomicTasks,
}));

const modules: DashboardModule[] = [
  { id: "assets", itemCount: 5, path: "/assets", title: "素材管理", description: "统一管理素材。" },
  { id: "canvases", itemCount: 2, path: "/canvases/overview", title: "创作画布", description: "组织创作流程。" },
  { id: "providers", itemCount: 1, path: "/providers", title: "模型管理", description: "管理模型能力。" },
];

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function renderDashboard(permissions: { assets?: boolean; runningTasks?: boolean; storage?: boolean } = {}) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <MemoryRouter initialEntries={["/dashboard"]}>
        <Routes>
          <Route path="/dashboard" element={<Dashboard
            canReadAssets={permissions.assets}
            canReadRunningTasks={permissions.runningTasks}
            canReadStorage={permissions.storage}
            modules={modules}
          />} />
          <Route path="/assets" element={<div>素材领域概览路由</div>} />
          <Route path="/canvases" element={<div>画布列表路由</div>} />
          <Route path="/canvases/overview" element={<div>画布领域概览路由</div>} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  );
}

describe("Dashboard primary modules", () => {
  it("loads asset, running-task, and configured storage statistics from released APIs", async () => {
    api.listAssets.mockResolvedValue({ total: 12846, items: [], query_resolution: { requested_mode: "filters_only", applied_mode: "filters_only" } });
    api.listAtomicTasks.mockResolvedValue({ total: 18, items: [] });
    api.listStorageBackends.mockResolvedValue({
      total: 2,
      items: [{ quota: 8 * 1024 ** 4 }, { quota: 4 * 1024 ** 4 }],
      backends: [],
    });

    renderDashboard({ assets: true, runningTasks: true, storage: true });

    expect(await screen.findByText("12,846")).toBeInTheDocument();
    expect(screen.getByText("18")).toBeInTheDocument();
    expect(screen.getByText("12 TB")).toBeInTheDocument();
    expect(screen.getByText("2 个存储后端的配置容量")).toBeInTheDocument();
    expect(api.listAssets).toHaveBeenCalledWith({ page_num: 0, page_size: 1 });
    expect(api.listAtomicTasks).toHaveBeenCalledWith({ page_num: 0, page_size: 1, status: "RUNNING" });
  });

  it("renders the Demo section hierarchy and permission-filtered module data", () => {
    const { container } = renderDashboard();

    expect(screen.getByRole("heading", { level: 2, name: "一级主模块" })).toHaveAttribute(
      "id",
      "dashboard-modules-title",
    );
    expect(screen.getByText("主页侧边栏和此处保持一致，面向全局领域跳转。")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "自定义主页" })).toHaveAttribute("data-variant", "ghost");

    const cards = container.querySelectorAll('[data-slot="module-card"]');
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveAttribute("data-tone", "green");
    expect(cards[1]).toHaveAttribute("data-tone", "blue");
    expect(cards[2]).toHaveAttribute("data-tone", "amber");
    expect(within(cards[0] as HTMLElement).getByText("可访问")).toBeInTheDocument();
    expect(within(cards[0] as HTMLElement).getByText("5 个入口")).toBeInTheDocument();
    expect(within(cards[0] as HTMLElement).getByText("统一管理素材。")).toBeInTheDocument();
  });

  it("opens the existing accessible route from a module card", () => {
    renderDashboard();

    fireEvent.click(screen.getByRole("button", { name: /素材管理/ }));

    expect(screen.getByText("素材领域概览路由")).toBeInTheDocument();
  });

  it("renders supplied descriptions for route-shaped module ids", () => {
    const routeModules: DashboardModule[] = [
      { id: "studio/appstudio", itemCount: 1, path: "/studio/appstudio", title: "AppStudio", description: "管理生成式应用。" },
      { id: "studio/agents", itemCount: 1, path: "/studio/agents", title: "智能体", description: "管理智能体与 Runtime。" },
    ];
    const queryClient = new QueryClient();
    render(<QueryClientProvider client={queryClient}><MemoryRouter><Dashboard modules={routeModules} /></MemoryRouter></QueryClientProvider>);

    expect(screen.getByText("管理生成式应用。")).toBeInTheDocument();
    expect(screen.getByText("管理智能体与 Runtime。")).toBeInTheDocument();
    expect(screen.queryByText(/dashboard\.modules\.cards\.studio\//)).not.toBeInTheDocument();
  });

  it("renders PR 5.3 recent work with Demo thumbnails, metadata, and progress", () => {
    const { container } = renderDashboard();

    expect(screen.getByRole("heading", { level: 3, name: "继续工作" })).toHaveAttribute(
      "id",
      "dashboard-recent-work-title",
    );
    expect(screen.getByText("最近访问的画布、应用与素材集合")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "查看全部" })).toHaveAttribute("data-variant", "ghost");

    const items = container.querySelectorAll('[data-slot="work-item"]');
    expect(items).toHaveLength(3);
    expect(items[0]).toHaveAttribute("data-tone", "blue");
    expect(items[1]).toHaveAttribute("data-tone", "purple");
    expect(items[2]).toHaveAttribute("data-tone", "green");
    expect(within(items[0] as HTMLElement).getByText("CV")).toBeInTheDocument();
    expect(within(items[0] as HTMLElement).getByText("画布 · 8 分钟前编辑")).toBeInTheDocument();

    const progress = container.querySelectorAll('[data-slot="progress"]');
    expect(progress).toHaveLength(3);
    expect(progress[0]).toHaveAttribute("aria-valuenow", "72");
    expect(progress[1]).toHaveAttribute("aria-valuetext", "就绪");
    expect(progress[2]).toHaveAttribute("aria-valuenow", "48");
  });

  it("renders PR 5.4 activity markers, timestamps, and live label", () => {
    const { container } = renderDashboard();

    expect(screen.getByRole("heading", { level: 3, name: "系统动态" })).toHaveAttribute(
      "id",
      "dashboard-system-activity-title",
    );
    expect(screen.getByText("实时")).toHaveAttribute("data-slot", "panel-meta");

    const activity = container.querySelectorAll('[data-slot="activity-item"]');
    expect(activity).toHaveLength(3);
    expect(activity[0]).toHaveAttribute("data-tone", "good");
    expect(activity[1]).toHaveAttribute("data-tone", "warning");
    expect(activity[2]).toHaveAttribute("data-tone", "blue");
    expect(within(activity[0] as HTMLElement).getByText("2 分钟前 · 任务中心")).toBeInTheDocument();
  });

  it("opens the existing canvas route from recent work", () => {
    renderDashboard();

    fireEvent.click(screen.getByRole("button", { name: /角色一致性视频工作流/ }));

    expect(screen.getByText("画布列表路由")).toBeInTheDocument();
  });
});
