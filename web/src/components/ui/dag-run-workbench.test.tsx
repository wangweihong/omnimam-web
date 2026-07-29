import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { AtomicTask, AtomicTaskStatus, DAGTaskGroup, DAGTaskGroupDetail } from "@/shared/api/generated/task-center-client";
import { aggregateNodeStatus, buildDAGWorkbenchModel, collectExceptionPath, DAGExecutionStepList, DAGRunWorkbench, taskDurationMs } from "./dag-run-workbench";
import { TooltipProvider } from "./tooltip";

const { listAttemptsMock } = vi.hoisted(() => ({ listAttemptsMock: vi.fn() }));
vi.mock("@/shared/api/generated/task-center-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("@/shared/api/generated/task-center-client")>(),
  list_atomic_task_attempts: listAttemptsMock,
}));

const dag: DAGTaskGroup = {
  id: "dag-1",
  name: "Build representations",
  nodes: [
    { key: "inspect", task: { key: "inspect", name: "Inspect", function_ref: "asset.inspect" } },
    { key: "generate", task: { key: "generate", name: "Generate", name_i18n: { "zh-CN": "生成素材", "en-US": "Generate" }, function_ref: "asset.generate" } },
    { key: "finalize", task: { key: "finalize", name: "Finalize", function_ref: "asset.finalize" } },
  ],
  edges: [
    { from_node: "inspect", to_node: "generate" },
    { from_node: "generate", to_node: "finalize" },
  ],
  project_id: "project-1",
  namespace: "default",
  status: "RUNNING",
  progress: 0.5,
  summary: { total: 3, running: 1, success: 1, blocked: 1 },
  runtime_definition_name: "asset-build",
  runtime_definition_version: 1,
  resource_version: 4,
  created_at: "2026-07-22T08:00:00Z",
  updated_at: "2026-07-22T08:00:04Z",
};

const dagDetail: DAGTaskGroupDetail = {
  ...dag,
  trigger_summary: { type: "API", triggered_at: dag.created_at },
  execution_nodes: [],
};

describe("DAG run workbench model", () => {
  beforeEach(() => listAttemptsMock.mockResolvedValue({ total: 0, items: [] }));
  afterEach(async () => setLanguagePreference("en-US"));
  it("maps child tasks to definitions and aggregates output facts", () => {
    const model = buildDAGWorkbenchModel(dag, [
      task("inspect", "SUCCESS", { current_attempt: 1 }),
      task("generate", "RUNNING", { current_attempt: 2, progress: 0.5, output: { artifact_refs: [{ artifact_id: "artifact-1", output_key: "image", sequence: 0 }] } }),
    ]);

    expect(model.nodes.map((node) => [node.definition.key, node.status])).toEqual([
      ["inspect", "SUCCESS"],
      ["generate", "RUNNING"],
      ["finalize", "PENDING"],
    ]);
    expect(model.nodes[1]).toMatchObject({ attemptCount: 2, artifactCount: 1, progress: 0.5 });
    expect(model.incoming.get("finalize")).toEqual(["generate"]);
  });

  it("keeps the highest priority status for a dynamic node", () => {
    expect(aggregateNodeStatus([task("fanout", "SUCCESS"), task("fanout", "FAILED")])).toBe("FAILED");
    expect(aggregateNodeStatus([task("fanout", "SUCCESS"), task("fanout", "RUNNING")])).toBe("RUNNING");
  });

  it("keeps failed nodes and their upstream path", () => {
    const model = buildDAGWorkbenchModel(dag, [task("inspect", "SUCCESS"), task("generate", "FAILED"), task("finalize", "SKIPPED")]);
    expect([...collectExceptionPath(model)].sort()).toEqual(["finalize", "generate", "inspect"]);
  });

  it("derives elapsed time from released task timestamps", () => {
    expect(taskDurationMs(task("inspect", "SUCCESS", { started_at: "2026-07-22T08:00:01Z", completed_at: "2026-07-22T08:00:03Z" }))).toBe(2000);
  });

  it("prefers released execution summaries and node_key over legacy child_key", () => {
    const detail: DAGTaskGroupDetail = {
      ...dagDetail,
      execution_nodes: [{
        node_key: "generate",
        dynamic: true,
        status: "FAILED",
        progress: 0.75,
        task_summary: { total: 2, success: 1, failed: 1 },
        attempt_count: 3,
        retry_count: 1,
        artifact_count: 2,
        representation_count: 1,
      }],
    };
    const model = buildDAGWorkbenchModel(detail, [task("expanded-1", "RUNNING", { node_key: "generate", child_key: "generate:1" })]);
    expect(model.nodes[1]).toMatchObject({ status: "FAILED", progress: 0.75, attemptCount: 3, retryCount: 1, artifactCount: 2, representationCount: 1 });
    expect(model.nodes[1].tasks).toHaveLength(1);
  });
});

describe("DAG run workbench task view", () => {
  beforeEach(() => listAttemptsMock.mockResolvedValue({ total: 0, items: [] }));
  afterEach(async () => setLanguagePreference("en-US"));
  it("renders the structured task table without requiring raw JSON", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={["/task-center/dags/dag-1?view=tasks"]}>
            <DAGRunWorkbench dag={dagDetail} tasks={[task("inspect", "SUCCESS"), task("generate", "RUNNING")]} />
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole("tab", { name: /task list|任务列表/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Inspect/ })).toBeInTheDocument();
    const generateRow = screen.getByRole("button", { name: /Generate/ });
    fireEvent.focus(generateRow);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("asset.generate");
  });

  it("restores a failed node into the log inspector without overriding explicit URL state", async () => {
    const failedDetail: DAGTaskGroupDetail = {
      ...dagDetail,
      status: "FAILED",
      execution_nodes: [{ node_key: "generate", dynamic: false, status: "FAILED", progress: 1, task_summary: { total: 1, failed: 1 }, attempt_count: 1, retry_count: 0, artifact_count: 0, representation_count: 0 }],
    };
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={["/task-center/dags/dag-1"]}>
            <DAGRunWorkbench dag={failedDetail} tasks={[task("generate", "FAILED")]} />
            <LocationSearch />
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>,
    );
    await waitFor(() => expect(screen.getByTestId("location-search")).toHaveTextContent("node=generate"));
    expect(screen.getByTestId("location-search")).toHaveTextContent("tab=logs");
  });

  it("uses the API localized name in the DAG task table", async () => {
    await setLanguagePreference("zh-CN");
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={queryClient}>
        <TooltipProvider>
          <MemoryRouter initialEntries={["/task-center/dags/dag-1?view=tasks"]}>
            <DAGRunWorkbench dag={dagDetail} tasks={[task("generate", "RUNNING", { name: "Generate", name_i18n: { "zh-CN": "生成素材", "en-US": "Generate" } })]} />
          </MemoryRouter>
        </TooltipProvider>
      </QueryClientProvider>,
    );

    expect(screen.getByRole("button", { name: /生成素材/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /^Generate/ })).not.toBeInTheDocument();
  });
});

describe("DAG execution step list", () => {
  afterEach(async () => setLanguagePreference("en-US"));

  it("renders canonical execution summaries instead of local task aggregation", async () => {
    const detail: DAGTaskGroupDetail = {
      ...dagDetail,
      nodes: [dag.nodes[1]],
      edges: [],
      execution_nodes: [{
        node_key: "generate",
        dynamic: false,
        status: "FAILED",
        progress: 0.75,
        task_summary: { total: 1, failed: 1 },
        attempt_count: 3,
        retry_count: 2,
        duration_ms: 4200,
        latest_error: { message: "provider rejected prompt" },
        artifact_count: 0,
        representation_count: 0,
      }],
    };

    const { container } = render(<TooltipProvider><DAGExecutionStepList dag={detail} tasks={[task("generate", "RUNNING", { progress: 0.25 })]} /></TooltipProvider>);
    const list = container.querySelector(".dag-execution-step-list");

    expect(list).toHaveTextContent("Failed");
    expect(list).toHaveTextContent("75%");
    expect(list).toHaveTextContent("4.2 s");
    const executionRow = container.querySelector<HTMLElement>(".dag-execution-step-row");
    expect(executionRow).not.toBeNull();
    fireEvent.focus(executionRow!);
    expect(await screen.findByRole("tooltip")).toHaveTextContent("provider rejected prompt");
    expect(list).toHaveTextContent("3");
    expect(list).toHaveTextContent("2");
  });
});

function LocationSearch() { return <output data-testid="location-search">{useLocation().search}</output>; }

function task(childKey: string, status: AtomicTaskStatus, overrides: Partial<AtomicTask> = {}): AtomicTask {
  return {
    key: childKey,
    function_ref: `function.${childKey}`,
    id: `${childKey}-${status.toLocaleLowerCase()}`,
    name: childKey,
    child_key: childKey,
    status,
    progress: status === "SUCCESS" ? 1 : 0,
    resource_version: 1,
    project_id: "project-1",
    namespace: "default",
    created_at: "2026-07-22T08:00:00Z",
    updated_at: "2026-07-22T08:00:01Z",
    ...overrides,
  };
}
