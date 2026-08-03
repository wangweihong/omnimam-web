import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { AtomicTask, DAGTaskGroup, ScheduleExecution, ScheduleReconcileState, TaskAttempt, TaskGroup, TaskSchedule } from "@/shared/api/generated/task-center-client";
import { ToastProvider } from "../components/ToastViewport";
import { TooltipProvider } from "../components/ui/tooltip";
import { TaskCenter, TaskResourceDetail } from "./TaskCenter";

const api = vi.hoisted(() => ({
  getAtomicTask: vi.fn(),
  listAtomicTasks: vi.fn(),
  listAtomicTaskAttempts: vi.fn(),
  listTaskGroups: vi.fn(),
  listDAGTaskGroups: vi.fn(),
  listTaskSchedules: vi.fn(),
  getTaskSchedule: vi.fn(),
  listTaskScheduleExecutions: vi.fn(),
  getTaskScheduleReconcileState: vi.fn(),
  runTaskSchedule: vi.fn(),
  updateTaskSchedule: vi.fn(),
}));

vi.mock("@omnimam/shared", async (importOriginal) => ({
  ...await importOriginal<typeof import("@omnimam/shared")>(),
  get_atomic_task: api.getAtomicTask,
  list_atomic_tasks: api.listAtomicTasks,
  list_atomic_task_attempts: api.listAtomicTaskAttempts,
  list_task_groups: api.listTaskGroups,
  list_dag_task_groups: api.listDAGTaskGroups,
  list_task_schedules: api.listTaskSchedules,
  get_task_schedule: api.getTaskSchedule,
  list_task_schedule_executions: api.listTaskScheduleExecutions,
  get_task_schedule_reconcile_state: api.getTaskScheduleReconcileState,
  run_task_schedule: api.runTaskSchedule,
  update_task_schedule: api.updateTaskSchedule,
}));

const names = {
  task: { "zh-CN": "生成系统预览", "en-US": "Generate system preview" },
  owner: { "zh-CN": "素材派生 DAG", "en-US": "Asset representation DAG" },
  retry: { "zh-CN": "原始生成任务", "en-US": "Original generation task" },
  schedule: { "zh-CN": "素材派生补全巡检", "en-US": "Backfill asset representations" },
  target: { "zh-CN": "生成素材派生", "en-US": "Generate asset representation" },
  group: { "zh-CN": "素材批处理组", "en-US": "Asset batch group" },
  dag: { "zh-CN": "素材处理 DAG", "en-US": "Asset processing DAG" },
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
  node_key: "loop-1:application",
  child_key: "loop-1:application:07",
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

const taskGroup: TaskGroup = {
  id: "group-1",
  name: "Asset batch group",
  name_i18n: names.group,
  mode: "SERIAL",
  tasks: [{ key: "generate", name: "Generate asset", function_ref: "asset.generate" }],
  strategy: { fail_fast: true },
  project_id: "project-1",
  namespace: "asset",
  status: "RUNNING",
  progress: 0.5,
  summary: { total: 1, running: 1 },
  resource_version: 1,
  created_at: "2026-07-23T01:00:00Z",
  updated_at: "2026-07-23T01:01:00Z",
};

const dagTaskGroup: DAGTaskGroup = {
  id: "dag-1",
  name: "Asset processing DAG",
  name_i18n: names.dag,
  nodes: [{ key: "generate", task: { key: "generate", name: "Generate asset", function_ref: "asset.generate" } }],
  edges: [],
  project_id: "project-1",
  namespace: "asset",
  status: "RUNNING",
  progress: 0.5,
  summary: { total: 1, running: 1 },
  runtime_definition_name: "asset_processing",
  runtime_definition_version: 1,
  resource_version: 1,
  created_at: "2026-07-23T01:00:00Z",
  updated_at: "2026-07-23T01:01:00Z",
};

const scheduleExecution: ScheduleExecution = {
  id: "execution-1",
  schedule_id: "schedule-1",
  execution_mode: "RECONCILE",
  trigger_source: "SCHEDULE",
  triggered_by: "task-center",
  scheduled_at: "2026-07-25T03:00:00Z",
  triggered_at: "2026-07-25T03:00:00Z",
  completed_at: "2026-07-25T03:00:01Z",
  status: "SUCCESS",
  reconcile_summary: {
    scanned: 40,
    findings: 2,
    actions_created: 1,
    deferred: 0,
    duration_ms: 980,
    checkpoint_advanced: true,
    cycle_completed: true,
    summary: {
      engine_instances_total: 2,
      engine_instances_truncated: false,
      engine_instances: [
        { id: "engine-1", name: "Primary ComfyUI", application_engine_type_id: "comfyui", health_status: "online", previous_health_status: "online", changed: false, deferred: false, checked_at: "2026-07-25T03:00:00Z" },
        { id: "engine-2", name: "ModelArk", application_engine_type_id: "byteplus_modelark", health_status: "offline", previous_health_status: "online", changed: true, deferred: false, checked_at: "2026-07-25T03:00:01Z", failure_summary: "provider request timed out" },
      ],
    },
  },
  created_at: "2026-07-23T03:00:00Z",
};

const taskAttempt: TaskAttempt = {
  id: "25a9c73c-6fe3-49d8-8d88-80a3c6692569",
  atomic_task_id: atomicTask.id,
  attempt_no: 1,
  status: "RUNNING",
  retryable: true,
  resource_version: 1,
  created_at: "2026-07-23T01:00:00Z",
  updated_at: "2026-07-23T01:01:00Z",
};

const reconcileState: ScheduleReconcileState = {
  schedule_id: "schedule-1",
  last_started_at: "2026-07-23T03:00:00Z",
  last_completed_at: "2026-07-23T03:00:01Z",
  checkpoint_age_seconds: 60,
  consecutive_failures: 0,
  total_runs: 12,
  total_scanned: 480,
  total_findings: 8,
  total_actions_created: 3,
  resource_version: 5,
  updated_at: "2026-07-23T03:00:01Z",
};

describe("Task Center localized resource names", () => {
  beforeEach(async () => {
    api.getAtomicTask.mockReset();
    api.listAtomicTasks.mockReset();
    api.listAtomicTaskAttempts.mockReset();
    api.listTaskGroups.mockReset();
    api.listDAGTaskGroups.mockReset();
    api.listTaskSchedules.mockReset();
    api.getTaskSchedule.mockReset();
    api.listTaskScheduleExecutions.mockReset();
    api.getTaskScheduleReconcileState.mockReset();
    api.runTaskSchedule.mockReset();
    api.updateTaskSchedule.mockReset();
    await setLanguagePreference("zh-CN");
  });

  afterEach(async () => {
    cleanup();
    await setLanguagePreference("en-US");
  });

  it("renders localized resource and schedule-source names while preserving custom names", async () => {
    api.listAtomicTasks.mockResolvedValue({ total: 2, items: [atomicTask, customTask] });
    renderTaskPage(<TaskCenter view="atomic" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />);

    expect(await screen.findByText("生成系统预览")).toBeInTheDocument();
    const sourceButton = screen.getByRole("button", { name: /素材派生补全巡检/ });
    fireEvent.focus(sourceButton);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("素材派生补全巡检");
    expect(screen.getByText("用户自定义 application.execute")).toBeInTheDocument();
    expect(screen.queryByText("Generate system preview")).not.toBeInTheDocument();
    const resourceRow = screen.getByText("生成系统预览").closest<HTMLElement>('[role="row"]');
    expect(resourceRow).not.toBeNull();
    expect(within(resourceRow!).queryByText(atomicTask.id)).not.toBeInTheDocument();
  });

  it("uses the standard list system with page-local sequence, selection, sorting, row actions, and 0-based URL pagination", async () => {
    api.listAtomicTasks.mockResolvedValue({ total: 65, items: [atomicTask, customTask] });
    const { container } = renderTaskPage(
      <>
        <TaskCenter view="atomic" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />
        <LocationProbe />
      </>,
      ["/task-center/atomic?page_num=2&page_size=20"],
    );

    const table = await screen.findByRole("table", { name: "原子任务" });
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));
    expect(container.querySelector('[data-slot="list-result-summary"]')).not.toBeInTheDocument();
    expect(api.listAtomicTasks).toHaveBeenCalledWith(expect.objectContaining({ page_num: 2, page_size: 20 }));
    expect(api.listAtomicTasks.mock.calls[0][0]).not.toHaveProperty("sort");
    const headers = within(table).getAllByRole("columnheader");
    expect(within(headers[0]).getByRole("checkbox", { name: "选择当前页" })).toBeInTheDocument();
    expect(headers[1]).toHaveTextContent("序号");
    expect(screen.getByRole("spinbutton", { name: "输入页码" })).toHaveValue(3);

    const taskRow = screen.getByText("生成系统预览").closest<HTMLElement>('[role="row"]');
    expect(taskRow).not.toBeNull();
    expect(taskRow!.querySelector('[data-slot="sequence-column"]')).toHaveTextContent("1");
    expect(within(taskRow!).getByRole("button", { name: "取消" })).toBeInTheDocument();
    fireEvent.click(within(taskRow!).getByRole("checkbox", { name: "选择 生成系统预览" }));
    expect(screen.getByText("已选择 1 项")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "选择全部筛选结果" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: /按.*名称.*升序.*排序/ }));
    await waitFor(() => expect(screen.getByTestId("location-search")).toHaveTextContent("sort=name"));
    expect(screen.getByTestId("location-search")).toHaveTextContent("direction=asc");
    expect(screen.getByTestId("location-search")).toHaveTextContent("page_num=2");

    fireEvent.click(screen.getByRole("button", { name: "下一页" }));
    await waitFor(() => expect(screen.getByTestId("location-search")).toHaveTextContent("page_num=3"));
    expect(taskRow!.querySelector('[data-slot="sequence-column"]')).toHaveTextContent("1");
  });

  it("renders the atomic-task loading skeleton and empty state inside the standard table", async () => {
    let resolveList: ((value: { total: number; items: AtomicTask[] }) => void) | undefined;
    api.listAtomicTasks.mockImplementation(() => new Promise((resolve) => { resolveList = resolve; }));
    const { container } = renderTaskPage(<TaskCenter view="atomic" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />);

    expect(await screen.findByRole("table", { name: "原子任务" })).toHaveAttribute("aria-busy", "true");
    expect(container.querySelector('[data-slot="list-skeleton"]')).toBeInTheDocument();

    await act(async () => resolveList?.({ total: 0, items: [] }));
    expect(await screen.findByText("暂无原子任务")).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "原子任务" })).toHaveAttribute("aria-busy", "false");
  });

  it("renders localized schedule and target summary names", async () => {
    api.listTaskSchedules.mockResolvedValue({ total: 1, items: [schedule] });
    const { container } = renderTaskPage(<TaskCenter view="schedules" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />);

    const scheduleName = await screen.findByText("素材派生补全巡检");
    const scheduleRow = scheduleName.closest<HTMLElement>('[role="row"]');
    expect(scheduleRow).not.toBeNull();
    expect(scheduleRow).toHaveTextContent("生成素材派生");
    expect(screen.getByRole("table", { name: "调度计划" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="list-shell"]')).not.toBeInTheDocument();
  });

  it("uses the standard list system for task groups with 0-based pagination and row actions", async () => {
    api.listTaskGroups.mockResolvedValue({ total: 21, items: [taskGroup] });
    const { container } = renderTaskPage(
      <TaskCenter view="groups" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />,
      ["/task-center/groups?page_num=1&page_size=20"],
    );

    const table = await screen.findByRole("table", { name: "任务组" });
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));
    expect(api.listTaskGroups).toHaveBeenCalledWith(expect.objectContaining({ page_num: 1, page_size: 20 }));
    expect(within(table).getByRole("columnheader", { name: "模式" })).toBeInTheDocument();
    expect(screen.getByRole("spinbutton", { name: "输入页码" })).toHaveValue(2);
    const row = screen.getByText("素材批处理组").closest<HTMLElement>('[role="row"]');
    expect(row).not.toBeNull();
    expect(row!.querySelector('[data-slot="sequence-column"]')).toHaveTextContent("1");
    expect(within(row!).getByRole("button", { name: "取消" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="list-shell"]')).not.toBeInTheDocument();
  });

  it("uses the standard list system for DAG task groups with node and edge structure", async () => {
    api.listDAGTaskGroups.mockResolvedValue({ total: 1, items: [dagTaskGroup] });
    const { container } = renderTaskPage(
      <TaskCenter view="dags" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />,
      ["/task-center/dags"],
    );

    const table = await screen.findByRole("table", { name: "DAG 任务组" });
    await waitFor(() => expect(table).toHaveAttribute("aria-busy", "false"));
    expect(api.listDAGTaskGroups).toHaveBeenCalledWith(expect.objectContaining({ page_num: 0, page_size: 20 }));
    expect(within(table).getByRole("columnheader", { name: "节点 / 边" })).toBeInTheDocument();
    const row = screen.getByText("素材处理 DAG").closest<HTMLElement>('[role="row"]');
    expect(row).not.toBeNull();
    expect(row).toHaveTextContent("1 / 0");
    expect(within(row!).getByRole("button", { name: "取消" })).toBeInTheDocument();
    expect(container.querySelector('[data-slot="list-shell"]')).not.toBeInTheDocument();
  });

  it("runs an active schedule with a stable request idempotency key", async () => {
    api.listTaskSchedules.mockResolvedValue({ total: 1, items: [schedule] });
    api.runTaskSchedule.mockResolvedValue({
      ...scheduleExecution,
      id: "execution-manual-1",
      execution_mode: "MATERIALIZED",
      trigger_source: "MANUAL",
      triggered_by: "demo-user",
      status: "TRIGGERED",
    });
    renderTaskPage(<TaskCenter view="schedules" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />,
      ["/task-center/schedules"]);

    fireEvent.click(await screen.findByRole("button", { name: "立即执行" }));
    const dialog = await screen.findByRole("alertdialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "立即执行" }));

    await waitFor(() => expect(api.runTaskSchedule).toHaveBeenCalledTimes(1));
    const [params, body] = api.runTaskSchedule.mock.calls[0];
    expect(params).toEqual({ task_schedule_id: schedule.id });
    expect(body.idempotency_key).toMatch(/^[0-9a-f-]{36}$/);
  });

  it("edits a reconcile schedule without exposing cron or inspection config", async () => {
    const reconcileSchedule: TaskSchedule = {
      ...schedule,
      execution_mode: "RECONCILE",
      cron_expression: "0 30 3 * * *",
      target: undefined,
      target_summary: undefined,
      reconcile_spec: {
        reconcile_ref: "asset-library.representation-backfill",
        display_name: "素材派生补全巡检",
        config: { batch_size: 50 },
        max_parallelism: 16,
        max_items_per_run: 1000,
        per_item_timeout_seconds: 4,
        overall_timeout_seconds: 5,
      },
    };
    api.listTaskSchedules.mockResolvedValue({ total: 1, items: [reconcileSchedule] });
    api.updateTaskSchedule.mockResolvedValue(reconcileSchedule);
    renderTaskPage(<TaskCenter view="schedules" canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />,
      ["/task-center/schedules"]);

    const reconcileLabels = await screen.findAllByText(/轻量巡检/);
    const scheduleRow = reconcileLabels[reconcileLabels.length - 1].closest<HTMLElement>('[role="row"]');
    expect(scheduleRow).not.toBeNull();
    fireEvent.click(within(scheduleRow!).getByRole("button", { name: "编辑" }));

    const dialog = screen.getByRole("dialog");
    expect(within(dialog).queryByText("CRON")).not.toBeInTheDocument();
    expect(within(dialog).queryByText("Config JSON")).not.toBeInTheDocument();
    expect(within(dialog).getByRole("combobox")).toHaveTextContent("每天固定时间");

    const form = dialog.querySelector("form");
    expect(form).not.toBeNull();
    fireEvent.submit(form!);

    await waitFor(() => expect(api.updateTaskSchedule).toHaveBeenCalledTimes(1));
    expect(api.updateTaskSchedule).toHaveBeenCalledWith(
      { task_schedule_id: reconcileSchedule.id },
      {
        cron_expression: "0 30 3 * * *",
        time_zone: "UTC",
        reconcile_spec: {
          max_parallelism: 16,
          max_items_per_run: 1000,
          per_item_timeout_seconds: 4,
          overall_timeout_seconds: 5,
        },
      },
    );
  });

  it("renders localized owner, retry, and root summaries on task details", async () => {
    api.getAtomicTask.mockResolvedValue(atomicTask);
    api.listAtomicTaskAttempts.mockResolvedValue({ total: 1, items: [taskAttempt] });
    renderTaskPage(
      <Routes>
        <Route path="/task-center/:resourceType/:resourceId" element={<TaskResourceDetail canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />} />
      </Routes>,
      ["/task-center/atomic/atomic-1"],
    );

    expect(await screen.findByText(/素材派生 DAG · RUNNING/)).toBeInTheDocument();
    expect(screen.getAllByText(/原始生成任务 · FAILED/)).toHaveLength(2);
    expect(screen.getByText("DAG 节点键")).toBeInTheDocument();
    expect(screen.getByText("loop-1:application")).toBeInTheDocument();
    expect(screen.getByText("静态展开子键")).toBeInTheDocument();
    expect(screen.getByText("loop-1:application:07")).toBeInTheDocument();
    expect(screen.getByText("Attempt 1")).toBeInTheDocument();
    expect(screen.queryByText(taskAttempt.id)).not.toBeInTheDocument();
  });

  it("renders the schedule dashboard and a standards-compliant execution history table", async () => {
    api.getTaskSchedule.mockResolvedValue({
      ...schedule,
      execution_mode: "RECONCILE",
      target: undefined,
      target_summary: undefined,
      reconcile_spec: { reconcile_ref: "asset-library.representation-backfill", display_name: "Backfill asset representations", config: {}, max_parallelism: 8, max_items_per_run: 200, per_item_timeout_seconds: 4, overall_timeout_seconds: 30 },
      summary: { total_triggered: 12, running: 0, success: 11, failed: 1, canceled: 0, skipped_overlap: 0 },
      last_execution: { ...scheduleExecution, id: "execution-older" },
    });
    api.listTaskScheduleExecutions.mockResolvedValue({ total: 1, items: [scheduleExecution] });
    api.getTaskScheduleReconcileState.mockResolvedValue(reconcileState);

    renderTaskPage(
      <Routes>
        <Route path="/task-center/:resourceType/:resourceId" element={<TaskResourceDetail canOperateAtomic canOperateGroups canManageSchedules canAdministerSystemSchedules />} />
      </Routes>,
      ["/task-center/schedules/schedule-1?execution_id=execution-1"],
    );

    expect(await screen.findByRole("heading", { name: "素材派生补全巡检" })).toBeInTheDocument();
    expect(screen.getByText("配置详情")).toBeInTheDocument();
    expect(screen.getByText("最近执行详情")).toBeInTheDocument();
    expect(screen.getAllByText("历史累计")).toHaveLength(2);
    expect(screen.getAllByText(formatUserDateTime("2026-07-25T03:00:00Z")).length).toBeGreaterThan(0);
    expect(screen.getByText("调度时区")).toBeInTheDocument();
    expect(screen.getByText("显示时区")).toBeInTheDocument();
    expect(screen.getAllByText(Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC").length).toBeGreaterThan(0);
    const cronDescription = screen.getByText(/每天 03:30.*UTC/);
    expect(cronDescription).toHaveTextContent("每天 03:30");
    expect(cronDescription).toHaveTextContent("UTC");
    expect(screen.getByText("执行历史")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "刷新执行历史" })).toBeInTheDocument();
    const latestPanel = screen.getByText("最近执行详情").closest<HTMLElement>('[data-slot="card"]');
    expect(latestPanel).not.toBeNull();
    expect(within(latestPanel!).getByText("execution-1")).toBeInTheDocument();
    expect(within(latestPanel!).queryByText("execution-older")).not.toBeInTheDocument();
    expect(screen.getByText("实例巡检结果")).toBeInTheDocument();
    expect(screen.getByText("Primary ComfyUI")).toBeInTheDocument();
    expect(screen.getByText("ModelArk")).toBeInTheDocument();
    expect(screen.queryByText("engine-1")).not.toBeInTheDocument();
    expect(screen.queryByText("engine-2")).not.toBeInTheDocument();
    expect(screen.getByText("provider request timed out")).toBeInTheDocument();
    expect(screen.getByText("检测失败")).toBeInTheDocument();
    const changedEngineTable = screen.getByText("ModelArk").closest<HTMLElement>('[data-slot="list-table-viewport"]');
    expect(changedEngineTable).not.toBeNull();
    const healthStatusTrigger = changedEngineTable!.querySelector<HTMLElement>('[tabindex="0"]');
    expect(healthStatusTrigger).not.toBeNull();
    fireEvent.focus(healthStatusTrigger!);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("原状态：在线");
    expect(screen.queryByText("执行摘要")).not.toBeInTheDocument();
    const historyShell = screen.getByText("执行历史").closest<HTMLElement>('[data-slot="list-shell"]');
    expect(historyShell).not.toBeNull();
    const firstHeader = historyShell!.querySelector(".table-head > span");
    expect(firstHeader).toHaveTextContent("序号");
    expect(historyShell!.querySelector(".table-sequence-cell")).toHaveTextContent("1");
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

function LocationProbe() {
  const location = useLocation();
  return <output data-testid="location-search">{location.search}</output>;
}

function formatUserDateTime(value: string) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC",
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(value));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value || "";
  return `${part("year")}/${part("month")}/${part("day")} ${part("hour")}:${part("minute")}:${part("second")}`;
}
