import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

type TaskRunStatus = "PENDING" | "READY" | "CLAIMED" | "RUNNING" | "RETRYING" | "CANCEL_REQUESTED" | "PAUSED" | "SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT" | "LOST";
type TaskDefinitionType = "ATOMIC" | "TASK_GROUP" | "DAG_FLOW";

interface TaskRun {
  id: string;
  name: string;
  description?: string;
  definition_type: TaskDefinitionType;
  definition_id: string;
  status: TaskRunStatus;
  current_attempt: number;
  max_attempts: number;
  progress: number;
  input?: Record<string, unknown>;
  output?: Record<string, unknown>;
  last_error?: Record<string, unknown>;
  created_at: string;
  started_at?: string;
  completed_at?: string;
  canceled_at?: string;
  created_by?: string;
  project_id?: string;
  namespace?: string;
  tags?: string;
}

const now = Date.now();
const definitions = [
  { id: "def-asset-index", name: "素材入库分析", definition_type: "ATOMIC", function_ref: "asset.analyze", created_at: iso(-120), updated_at: iso(-90) },
  { id: "def-comfy-batch", name: "ComfyUI 批量生图", definition_type: "TASK_GROUP", group_type: "PARALLEL", children: [], created_at: iso(-200), updated_at: iso(-80) },
  { id: "def-canvas-dag", name: "画布 DAG 执行", definition_type: "DAG_FLOW", nodes: [], edges: [], created_at: iso(-260), updated_at: iso(-70) }
];

const runs: TaskRun[] = [
  {
    id: "run_1001",
    name: "批量素材标签生成",
    definition_type: "ATOMIC",
    definition_id: "def-asset-index",
    status: "RUNNING",
    current_attempt: 1,
    max_attempts: 3,
    progress: 0.62,
    input: { asset_count: 48, source: "asset-library" },
    output: { processed: 30 },
    created_at: iso(-45),
    started_at: iso(-42),
    created_by: "demo-user",
    project_id: "default",
    namespace: "asset",
    tags: "asset,tagging"
  },
  {
    id: "run_1002",
    name: "小说分镜提示词生成",
    definition_type: "TASK_GROUP",
    definition_id: "def-comfy-batch",
    status: "FAILED",
    current_attempt: 2,
    max_attempts: 3,
    progress: 0.48,
    input: { chapter: 12, style: "cinematic" },
    last_error: {
      code: "ERR_TASK_WORKER_NOT_AVAILABLE",
      message: "Worker 不存在、不可用或能力不匹配。",
      failure_type: "WORKER_LOST",
      retryable: true,
      occurred_at: iso(-20)
    },
    created_at: iso(-90),
    started_at: iso(-88),
    completed_at: iso(-20),
    created_by: "demo-user",
    project_id: "default",
    namespace: "application",
    tags: "llm,prompt"
  },
  {
    id: "run_1003",
    name: "画布节点 DAG 执行",
    definition_type: "DAG_FLOW",
    definition_id: "def-canvas-dag",
    status: "SUCCESS",
    current_attempt: 1,
    max_attempts: 2,
    progress: 1,
    input: { canvas_id: "canvas_demo", nodes: 8 },
    output: { asset_ids: ["asset_101", "asset_102"], duration_ms: 184000 },
    created_at: iso(-180),
    started_at: iso(-176),
    completed_at: iso(-8),
    created_by: "demo-user",
    project_id: "default",
    namespace: "canvas",
    tags: "canvas,dag"
  },
  {
    id: "run_1004",
    name: "长文本 TTS 合成",
    definition_type: "ATOMIC",
    definition_id: "def-tts-long",
    status: "CANCEL_REQUESTED",
    current_attempt: 1,
    max_attempts: 1,
    progress: 0.76,
    input: { chars: 24000, voice: "narrator" },
    created_at: iso(-32),
    started_at: iso(-31),
    canceled_at: iso(-3),
    created_by: "demo-user",
    project_id: "default",
    namespace: "media",
    tags: "tts"
  }
];

const attempts: Record<string, unknown[]> = {
  run_1001: [
    { id: "attempt_1001_1", run_id: "run_1001", attempt_no: 1, worker_id: "worker-gpu-01", lease_id: "lease_1001", status: "RUNNING", started_at: iso(-42), heartbeat_at: iso(-1), progress_at: iso(-1), retryable: true }
  ],
  run_1002: [
    { id: "attempt_1002_1", run_id: "run_1002", attempt_no: 1, worker_id: "worker-llm-02", lease_id: "lease_1002_1", status: "WORKER_LOST", started_at: iso(-88), completed_at: iso(-64), failure_type: "WORKER_LOST", retryable: true, logs_ref: "logs/task/run_1002/1", external_job_id: "ext_2201", error: runs[1].last_error },
    { id: "attempt_1002_2", run_id: "run_1002", attempt_no: 2, worker_id: "worker-llm-03", lease_id: "lease_1002_2", status: "FAILED", started_at: iso(-42), completed_at: iso(-20), failure_type: "EXTERNAL_EXECUTOR_ERROR", retryable: true, logs_ref: "logs/task/run_1002/2", external_job_id: "ext_2202", error: { code: "ERR_TASK_ATTEMPT_UPDATE_REJECTED", message: "当前执行尝试不允许更新任务结果。", failure_type: "EXTERNAL_EXECUTOR_ERROR", retryable: true, occurred_at: iso(-20) } }
  ],
  run_1003: [
    { id: "attempt_1003_1", run_id: "run_1003", attempt_no: 1, worker_id: "worker-canvas-01", lease_id: "lease_1003", status: "SUCCESS", started_at: iso(-176), completed_at: iso(-8), duration_ms: 184000, retryable: false, output_snapshot: { asset_ids: ["asset_101", "asset_102"] } }
  ],
  run_1004: [
    { id: "attempt_1004_1", run_id: "run_1004", attempt_no: 1, worker_id: "worker-audio-01", lease_id: "lease_1004", status: "RUNNING", started_at: iso(-31), heartbeat_at: iso(-1), progress_at: iso(-2), retryable: false, external_job_id: "tts_7788" }
  ]
};

export function taskCenterMockPlugin(): Plugin {
  return {
    name: "omnimam-task-center-mock",
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const method = req.method || "GET";
        const url = new URL(req.url || "/", "http://localhost");
        if (!url.pathname.startsWith("/api/v1")) {
          next();
          return;
        }

        const handled = await handleMock(method, url, req, res);
        if (!handled) next();
      });
    }
  };
}

async function handleMock(method: string, url: URL, req: IncomingMessage, res: ServerResponse) {
  const path = url.pathname;
  if (method === "GET" && path === "/api/v1/me") {
    sendJSON(res, {
      user: { id: "demo-user", name: "Demo User" },
      roles: ["system_admin"],
      permissions: [
        "asset.read",
        "asset.create",
        "canvas.read",
        "provider.manage",
        "task.run.operate",
        "task.definition.manage",
        "task.operation.admin"
      ],
      feature_flags: { ai_chat_system: true }
    });
    return true;
  }

  if (method === "GET" && path === "/api/v1/task-center/health") {
    sendJSON(res, {
      scheduler_status: "ONLINE",
      worker_online_total: 3,
      worker_lost_total: 1,
      queue_ready_total: runs.filter((run) => run.status === "READY").length,
      task_running_total: runs.filter((run) => ["CLAIMED", "RUNNING", "CANCEL_REQUESTED"].includes(run.status)).length,
      task_retrying_total: runs.filter((run) => run.status === "RETRYING").length,
      lease_expired_total: 1,
      watchdog_status: "SCANNING"
    });
    return true;
  }

  if (method === "GET" && path === "/api/v1/task-definitions") {
    sendJSON(res, { total: definitions.length, items: definitions });
    return true;
  }

  if (method === "GET" && path === "/api/v1/task-runs") {
    const status = url.searchParams.get("status");
    const definitionType = url.searchParams.get("definition_type");
    const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
    const items = runs.filter((run) => (
      (!status || run.status === status) &&
      (!definitionType || run.definition_type === definitionType) &&
      (!keyword || `${run.id} ${run.name} ${run.tags || ""}`.toLowerCase().includes(keyword))
    ));
    sendJSON(res, { total: items.length, items });
    return true;
  }

  if (method === "POST" && path === "/api/v1/task-runs") {
    const body = await readJSON(req);
    const run: TaskRun = {
      id: `run_${Math.random().toString(36).slice(2, 8)}`,
      name: "手动创建任务",
      definition_type: body.definition_type || "ATOMIC",
      definition_id: body.definition_id || "def-asset-index",
      status: "READY",
      current_attempt: 0,
      max_attempts: body.retry_policy?.max_retries ? body.retry_policy.max_retries + 1 : 1,
      progress: 0,
      input: body.input || {},
      created_at: new Date().toISOString(),
      created_by: "demo-user",
      project_id: body.project_id || "default",
      namespace: body.namespace || "manual",
      tags: body.tags
    };
    runs.unshift(run);
    attempts[run.id] = [];
    sendJSON(res, run);
    return true;
  }

  const runMatch = path.match(/^\/api\/v1\/task-runs\/([^/]+)(?:\/([^/]+))?$/);
  if (runMatch) {
    const run = runs.find((item) => item.id === decodeURIComponent(runMatch[1]));
    if (!run) {
      sendJSON(res, taskError("ERR_TASK_RUN_NOT_FOUND", 140400, "任务运行不存在或当前用户不可见。"), 404);
      return true;
    }
    const action = runMatch[2];
    if (method === "GET" && !action) {
      sendJSON(res, run);
      return true;
    }
    if (method === "DELETE" && !action) {
      const index = runs.indexOf(run);
      if (["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "LOST"].includes(run.status)) {
        runs.splice(index, 1);
        sendJSON(res, { success: true });
      } else {
        sendJSON(res, taskError("ERR_TASK_RUN_STATE_BLOCKED", 140401, "任务当前状态不允许执行该操作。"), 409);
      }
      return true;
    }
    if (method === "GET" && action === "attempts") {
      sendJSON(res, { total: attempts[run.id]?.length || 0, items: attempts[run.id] || [] });
      return true;
    }
    if (method === "POST" && action === "cancel") {
      if (["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "LOST"].includes(run.status)) {
        sendJSON(res, taskError("ERR_TASK_RUN_STATE_BLOCKED", 140401, "任务当前状态不允许执行该操作。"), 409);
      } else {
        run.status = "CANCEL_REQUESTED";
        run.canceled_at = new Date().toISOString();
        sendJSON(res, run);
      }
      return true;
    }
    if (method === "POST" && action === "retry") {
      if (!["FAILED", "TIMEOUT", "LOST"].includes(run.status)) {
        sendJSON(res, taskError("ERR_TASK_RUN_STATE_BLOCKED", 140401, "任务当前状态不允许执行该操作。"), 409);
      } else {
        run.status = "RETRYING";
        run.progress = 0;
        run.current_attempt += 1;
        run.last_error = undefined;
        sendJSON(res, run);
      }
      return true;
    }
  }

  if (method === "POST" && path === "/api/v1/workers") {
    const body = await readJSON(req);
    sendJSON(res, {
      id: `worker_${Math.random().toString(36).slice(2, 8)}`,
      worker_type: body.worker_type || "mock",
      status: "ONLINE",
      capabilities: body.capabilities || "mock",
      labels: body.labels || "dev",
      max_concurrency: body.max_concurrency || 1,
      running_count: 0,
      heartbeat_at: new Date().toISOString(),
      registered_at: new Date().toISOString(),
      last_seen_at: new Date().toISOString()
    });
    return true;
  }

  return false;
}

function taskError(code: string, value: number, message: string) {
  return { code: value, message, detail: message, data: { business_code: code } };
}

function sendJSON(res: ServerResponse, body: unknown, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function readJSON(req: IncomingMessage): Promise<Record<string, any>> {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => { raw += chunk; });
    req.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        resolve({});
      }
    });
  });
}

function iso(minutesAgo: number) {
  return new Date(now + minutesAgo * 60_000).toISOString();
}
