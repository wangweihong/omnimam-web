import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { AtomicTask, TaskAttempt } from "@/shared/api/generated/task-center-client";
import { DAGAttemptLogsPanel, DAGExactTimeline, DAGNodeEventsPanel } from "./dag-run-observability";
import { TooltipProvider } from "./tooltip";

const mocks = vi.hoisted(() => ({
  events: vi.fn(),
  timeline: vi.fn(),
  logs: vi.fn(),
  download: vi.fn(),
}));

vi.mock("@/shared/api/generated/task-center-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/task-center-client")>(),
  list_dag_task_group_events: mocks.events,
  list_dag_task_group_timeline: mocks.timeline,
  list_task_attempt_logs: mocks.logs,
  download_task_attempt_logs: mocks.download,
}));

describe("DAG observability panels", () => {
  beforeEach(() => {
    mocks.events.mockReset();
    mocks.timeline.mockReset();
    mocks.logs.mockReset();
    mocks.download.mockReset();
  });
  afterEach(async () => setLanguagePreference("en-US"));

  it("renders normalized node events without runtime payloads", async () => {
    mocks.events.mockResolvedValue({ total: 1, items: [{ id: "event-1", event_type: "NODE_FAILED", node_key: "generate", status: "FAILED", message: "Provider rejected the request", occurred_at: "2026-07-22T08:00:03Z" }] });
    renderPanel(<DAGNodeEventsPanel dagId="dag-1" nodeKey="generate" atomicTaskId="task-1" />);
    expect(await screen.findByText("Provider rejected the request")).toBeInTheDocument();
    expect(screen.getByText(/Node failed|节点失败/i)).toBeInTheDocument();
  });

  it("renders attempt executor context and filtered log rows", async () => {
    mocks.logs.mockResolvedValue({ total: 1, items: [{ sequence: 7, source: "WORKER", level: "ERROR", message: "generation failed", occurred_at: "2026-07-22T08:00:04Z" }] });
    renderPanel(<DAGAttemptLogsPanel task={task} attempt={attempt} />);
    expect(await screen.findByText("generation failed")).toBeInTheDocument();
    expect(screen.getByText(/GPU worker 2/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /download filtered logs|下载筛选后的日志/i })).toBeInTheDocument();
  });

  it("renders localized server-normalized timeline phases and partial history", async () => {
    await setLanguagePreference("zh-CN");
    mocks.timeline.mockResolvedValue({ total: 1, items: [{ node_key: "generate", atomic_task_id: "task-1", atomic_task_name: "Generate", atomic_task_name_i18n: { "zh-CN": "生成素材", "en-US": "Generate" }, status: "RUNNING", complete: false, segments: [{ phase: "QUEUE_WAIT", started_at: "2026-07-22T08:00:00Z", completed_at: "2026-07-22T08:00:01Z", complete: true }, { phase: "RUNNING", attempt_no: 1, started_at: "2026-07-22T08:00:01Z", complete: false }] }] });
    renderPanel(<DAGExactTimeline dagId="dag-1" active onSelect={() => undefined} />);
    const timelineRow = await screen.findByRole("button", { name: /生成素材/ });
    expect(screen.queryByRole("button", { name: /Generate/ })).not.toBeInTheDocument();
    fireEvent.focus(timelineRow);
    expect(await screen.findByRole("tooltip")).toHaveTextContent(/Partial history|历史不完整/i);
  });
});

function renderPanel(node: React.ReactNode) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(<QueryClientProvider client={client}><TooltipProvider>{node}</TooltipProvider></QueryClientProvider>);
}

const task: AtomicTask = {
  key: "generate",
  function_ref: "asset.generate",
  id: "task-1",
  name: "Generate",
  node_key: "generate",
  status: "FAILED",
  progress: 1,
  resource_version: 1,
  project_id: "project-1",
  namespace: "default",
  created_at: "2026-07-22T08:00:00Z",
  updated_at: "2026-07-22T08:00:04Z",
};

const attempt: TaskAttempt = {
  id: "attempt-1",
  atomic_task_id: task.id,
  attempt_no: 1,
  status: "FAILED",
  retryable: false,
  resource_version: 1,
  executor: { type: "WORKER", display_name: "GPU worker 2" },
  created_at: "2026-07-22T08:00:00Z",
  updated_at: "2026-07-22T08:00:04Z",
};
