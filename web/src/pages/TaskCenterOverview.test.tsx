import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import type { ReactNode } from "react";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { i18n } from "../i18n";
import type { AtomicTask } from "../shared/api/generated/task-center-client";
import { TaskCenterOverview, type TaskCenterOverviewProps } from "./TaskCenterOverview";

const api = vi.hoisted(() => ({
  listAtomicTasks: vi.fn(),
}));

vi.mock("../shared/api/generated/task-center-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../shared/api/generated/task-center-client")>(),
  list_atomic_tasks: api.listAtomicTasks,
}));

const recentTask = {
  id: "atomic-1",
  key: "video-interpolation",
  name: "Video Interpolation",
  name_i18n: { "zh-CN": "视频插帧任务", "en-US": "Video Interpolation" },
  function_ref: "media.video.interpolate",
  status: "RUNNING",
  progress: 0.62,
  resource_version: 1,
  project_id: "project-1",
  namespace: "media",
  created_at: "2026-08-01T01:00:00Z",
  updated_at: "2026-08-01T02:00:00Z",
} satisfies AtomicTask;

const permissions: TaskCenterOverviewProps = {
  canManageSchedules: true,
  canOperateAtomic: true,
  canOperateGroups: true,
};

const previousLanguage = i18n.resolvedLanguage;

beforeAll(async () => {
  await i18n.changeLanguage("zh-CN");
});

beforeEach(() => {
  api.listAtomicTasks.mockReset();
  api.listAtomicTasks.mockImplementation((params: { status?: string }) => {
    if (params.status === "RUNNING") return Promise.resolve({ total: 6, items: [] });
    if (params.status === "PENDING") return Promise.resolve({ total: 7, items: [] });
    if (params.status === "FAILED") return Promise.resolve({ total: 3, items: [] });
    return Promise.resolve({ total: 42, items: [recentTask] });
  });
});

afterEach(cleanup);

afterAll(async () => {
  await i18n.changeLanguage(previousLanguage);
});

function providers(children: ReactNode) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
}

function RouteProbe() {
  const location = useLocation();
  return <div>{`${location.pathname}${location.search}`}</div>;
}

function renderOverview(overrides: Partial<TaskCenterOverviewProps> = {}) {
  return render(providers(
    <MemoryRouter initialEntries={["/task-center"]}>
      <Routes>
        <Route path="/task-center" element={<TaskCenterOverview {...permissions} {...overrides} />} />
        <Route path="*" element={<RouteProbe />} />
      </Routes>
    </MemoryRouter>,
  ));
}

describe("TaskCenterOverview", () => {
  it("renders the Demo domain hierarchy with released task data", async () => {
    const { container } = renderOverview();

    expect(screen.getByRole("heading", { level: 1, name: "任务中心" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="domain-hero"]')).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "查看运行中" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "查看失败任务" })).toBeInTheDocument();

    const cards = container.querySelectorAll('[data-slot="submodule-card"]');
    expect(cards).toHaveLength(6);
    expect(within(cards[0] as HTMLElement).getByText("运行中任务")).toBeInTheDocument();
    expect(within(cards[1] as HTMLElement).getByText("全部任务")).toBeInTheDocument();
    expect(within(cards[2] as HTMLElement).getByText("任务组")).toBeInTheDocument();
    expect(within(cards[3] as HTMLElement).getByText("任务组与 DAG")).toBeInTheDocument();
    expect(within(cards[4] as HTMLElement).getByText("调度计划")).toBeInTheDocument();
    expect(within(cards[5] as HTMLElement).getByText("失败与重试")).toBeInTheDocument();

    await waitFor(() => expect(screen.getByText("视频插帧任务")).toBeInTheDocument());
    expect(screen.getByText("6")).toBeInTheDocument();
    expect(screen.getByText("7")).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "视频插帧任务: 62%" })).toHaveAttribute("aria-valuenow", "62");
    expect(api.listAtomicTasks).toHaveBeenCalledWith({ page_num: 0, page_size: 3 });
    expect(api.listAtomicTasks).toHaveBeenCalledWith({ page_num: 0, page_size: 1, status: "RUNNING" });
    expect(api.listAtomicTasks).toHaveBeenCalledWith({ page_num: 0, page_size: 1, status: "PENDING" });
    expect(api.listAtomicTasks).toHaveBeenCalledWith({ page_num: 0, page_size: 1, status: "FAILED" });
  });

  it("filters cards and data queries with the existing permissions", () => {
    const { container } = renderOverview({
      canManageSchedules: false,
      canOperateAtomic: false,
      canOperateGroups: true,
    });

    const cards = container.querySelectorAll('[data-slot="submodule-card"]');
    expect(cards).toHaveLength(2);
    expect(within(cards[0] as HTMLElement).getByText("任务组")).toBeInTheDocument();
    expect(within(cards[1] as HTMLElement).getByText("任务组与 DAG")).toBeInTheDocument();
    expect(screen.getByText("当前账号无权查看原子任务")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "查看 DAG 任务组" })).toBeInTheDocument();
    expect(api.listAtomicTasks).not.toHaveBeenCalled();
  });

  it("opens the existing filtered list and task detail routes", async () => {
    renderOverview();

    fireEvent.click(screen.getByRole("button", { name: "查看运行中" }));
    expect(screen.getByText("/task-center/atomic?status=RUNNING")).toBeInTheDocument();
  });
});
