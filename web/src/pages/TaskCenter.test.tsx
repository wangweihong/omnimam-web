import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { AtomicTask, TaskSchedule } from "@/shared/api/generated/task-center-client";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { TaskCenter, TaskResourceDetail } from "./TaskCenter";

const api = vi.hoisted(() => ({
  getAtomicTask: vi.fn(),
  listAtomicTasks: vi.fn(),
  listAtomicTaskAttempts: vi.fn(),
  listTaskSchedules: vi.fn(),
}));

vi.mock("@omnimam/shared", async (importOriginal) => ({
  ...await importOriginal<typeof import("@omnimam/shared")>(),
  get_atomic_task: api.getAtomicTask,
  list_atomic_tasks: api.listAtomicTasks,
  list_atomic_task_attempts: api.listAtomicTaskAttempts,
  list_task_schedules: api.listTaskSchedules,
}));

const names = {
  task: { "zh-CN": "生成系统预览", "en-US": "Generate system preview" },
  owner: { "zh-CN": "素材派生 DAG", "en-US": "Asset representation DAG" },
  retry: { "zh-CN": "原始生成任务", "en-US": "Original generation task" },
  schedule: { "zh-CN": "素材派生补全巡检", "en-US": "Backfill asset representations" },
  target: { "zh-CN": "生成素材派生", "en-US": "Generate asset representation" },
};

const atomicTask: AtomicTask = {
  id: "atomic-1",
  key: "generate",
  name: "Generate system preview",
  name_i18n: names.task,
  function_ref: "asset-library.representation.generate",
  status: "RUNNING",
  progress: 0.5,
  resource_version: 3,
  owner_type: "DAG_TASK_GROUP",
  owner_id: "dag-1",
  owner: { type: "DAG_TASK_GROUP", id: "dag-1", name: "Asset representation DAG", name_i18n: names.owner, status: "RUNNING", progress: 0.5 },
  retry_of_task_id: "atomic-0",
  retry_of_task: { id: "atomic-0", name: "Original generation task", name_i18n: names.retry, status: "FAILED", progress: 1 },
  root_task_id: "atomic-0",
  root_task: { id: "atomic-0", name: "Original generation task", name_i18n: names.retry, status: "FAILED", progress: 1 },
  schedule_source: { schedule_id: "schedule-1", schedule_name: "Backfill asset representations", schedule_name_i18n: names.schedule, schedule_execution_id: "execution-1", scheduled_at: "2026-07-23T01:00:00Z" },
  project_id: "project-1",
  namespace: "asset",
  created_at: "2026-07-23T01:00:00Z",
  updated_at: "2026-07-23T01:01:00Z",
};

const customTask: AtomicTask = {
  ...atomicTask,
  id: "atomic-custom",
  name: "用户自定义 application.execute",
  name_i18n: undefined,
  function_ref: "application.execute",
  owner: undefined,
  owner_id: undefined,
  owner_type: "",
  retry_of_task: undefined,
  retry_of_task_id: undefined,
  root_task: undefined,
  root_task_id: undefined,
  schedule_source: undefined,
};

const schedule: TaskSchedule = {
  id: "schedule-1",
  name: "Backfill asset representations",
  name_i18n: names.schedule,
  execution_mode: "MATERIALIZED",
  management_mode: "SYSTEM",
  trigger_type: "CRON",
  cron_expression: "0 30 3 * * *",
  time_zone: "UTC",
  target: { type: "ATOMIC_TASK", template: {} },
  target_summary: { type: "ATOMIC_TASK", name: "Generate asset representation", name_i18n: names.target, function_ref: "asset-library.representation.generate" },
  history_retention: { success_count: 4, failure_count: 20, failure_duration_seconds: 604800, skipped_count: 4, runtime_retention_seconds: 86400 },
  status: "ACTIVE",
  summary: {},
  project_id: "project-1",
  namespace: "asset",
  resource_version: 1,
  created_at: "2026-07-23T01:00:00Z",
  updated_at: "2026-07-23T01:01:00Z",
};

describe("Task Center localized resource names", () => {
  beforeEach(async () => {
    api.getAtomicTask.mockReset();
    api.listAtomicTasks.mockReset();
    api.listAtomicTaskAttempts.mockReset();
    api.listTaskSchedules.mockReset();
    await setLanguagePreference("zh-CN");
  });

  afterEach(async () => setLanguagePreference("en-US"));

  it("renders localized resource and schedule-source names while preserving custom names", async () => {
    api.listAtomicTasks.mockResolvedValue({ total: 2, items: [atomicTask, customTask] });
    renderTaskPage(<TaskCenter view="atomic" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />);

    expect(await screen.findByText("生成系统预览")).toBeInTheDocument();
    expect(screen.getByText(/素材派生补全巡检/)).toBeInTheDocument();
    expect(screen.getByText("用户自定义 application.execute")).toBeInTheDocument();
    expect(screen.queryByText("Generate system preview")).not.toBeInTheDocument();
  });

  it("renders localized schedule and target summary names", async () => {
    api.listTaskSchedules.mockResolvedValue({ total: 1, items: [schedule] });
    renderTaskPage(<TaskCenter view="schedules" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />);

    expect(await screen.findByText("素材派生补全巡检")).toBeInTheDocument();
    expect(screen.getByText("生成素材派生")).toBeInTheDocument();
  });

  it("renders localized owner, retry, and root summaries on task details", async () => {
    api.getAtomicTask.mockResolvedValue(atomicTask);
    api.listAtomicTaskAttempts.mockResolvedValue({ total: 0, items: [] });
    renderTaskPage(
      <Routes>
        <Route path="/task-center/:resourceType/:resourceId" element={<TaskResourceDetail canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />} />
      </Routes>,
      ["/task-center/atomic/atomic-1"],
    );

    expect(await screen.findByText(/素材派生 DAG · RUNNING/)).toBeInTheDocument();
    expect(screen.getAllByText(/原始生成任务 · FAILED/)).toHaveLength(2);
  });
});

function renderTaskPage(node: React.ReactNode, initialEntries = ["/task-center/atomic"]) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <TooltipProvider>
          <MemoryRouter initialEntries={initialEntries}>{node}</MemoryRouter>
        </TooltipProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}
