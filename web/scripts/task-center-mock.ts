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

const appSuccess = { code: 0, value: "success", message: "success" };
const providerAdapters = [
  { adapter_key: "bytedance-seedance", name: "Seedance", platform_type: "bytedance_seedance", version: "v0.5", operation_keys: ["seedance-2.text-to-video", "seedance-2.image-to-video"], enabled: true },
  { adapter_key: "openai", name: "OpenAI", platform_type: "openai", version: "v0.5", operation_keys: ["gpt-image-2.generate", "gpt-image-2.edit"], enabled: true },
  { adapter_key: "comfyui", name: "ComfyUI", platform_type: "comfyui", version: "v0.5", operation_keys: ["comfyui.workflow.run"], enabled: true }
];
const providerOperations = [
  { adapter_key: "bytedance-seedance", operation_key: "seedance-2.text-to-video", operation_version: "v1", name: "Seedance 2 文生视频", capability_type: "video_generation", source_mode: "direct", execution_mode: "asynchronous", input_schema: { ports: ["prompt", "duration", "aspect_ratio"] }, output_schema: { ports: ["video", "thumbnail"] }, progress_supported: true, cancel_supported: true, idempotency_supported: true },
  { adapter_key: "bytedance-seedance", operation_key: "seedance-2.image-to-video", operation_version: "v1", name: "Seedance 2 图生视频", capability_type: "video_generation", source_mode: "direct", execution_mode: "asynchronous", input_schema: { ports: ["prompt", "input_images"] }, output_schema: { ports: ["video", "thumbnail"] }, progress_supported: true, cancel_supported: true, idempotency_supported: true },
  { adapter_key: "openai", operation_key: "gpt-image-2.generate", operation_version: "v1", name: "GPT Image 2 生成", capability_type: "image_generation", source_mode: "direct", execution_mode: "synchronous", input_schema: { ports: ["prompt", "size", "quality"] }, output_schema: { ports: ["images"] }, progress_supported: false, cancel_supported: false, idempotency_supported: true },
  { adapter_key: "openai", operation_key: "gpt-image-2.edit", operation_version: "v1", name: "GPT Image 2 编辑", capability_type: "image_editing", source_mode: "direct", execution_mode: "synchronous", input_schema: { ports: ["prompt", "input_images", "mask"] }, output_schema: { ports: ["images"] }, progress_supported: false, cancel_supported: false, idempotency_supported: true },
  { adapter_key: "comfyui", operation_key: "comfyui.workflow.run", operation_version: "v1", name: "ComfyUI 工作流执行", capability_type: "image_generation", source_mode: "workflow", execution_mode: "asynchronous", input_schema: { ports: ["prompt", "seed"] }, output_schema: { ports: ["image"] }, progress_supported: true, cancel_supported: true, idempotency_supported: false }
];
const demoGraph = {
  nodes: [
    {
      node_key: "prompt",
      node_type: "TextInput",
      name: "提示词",
      input_ports: [{ port_key: "prompt", node_key: "prompt", direction: "input", data_type: "text", required: true, cardinality: "single", source_path: "prompt", semantic_role: "prompt", candidate: false }],
      output_ports: [],
      resolution_status: "resolved"
    },
    {
      node_key: "image",
      node_type: "ImageOutput",
      name: "图像输出",
      input_ports: [],
      output_ports: [{ port_key: "image", node_key: "image", direction: "output", data_type: "image", required: true, cardinality: "multiple", source_path: "images", semantic_role: "primary_output", candidate: false }],
      resolution_status: "resolved"
    }
  ],
  edges: [],
  graph_version: "v1",
  unresolved_node_count: 0
};
const appTemplates: any[] = [
  { id: "tpl_comfy_portrait", owner_user_id: "demo-user", name: "ComfyUI 头像工作流", description: "演示模板", source_kind: "comfyui_workflow", adapter_key: "comfyui", operation_key: "comfyui.workflow.run", operation_version: "v1", raw_config: { workflow: {} }, capability_graph: demoGraph, required_node_types: ["TextInput", "ImageOutput"], required_model_refs: ["sdxl"], reference_application_count: 1, created_at: iso(-240), updated_at: iso(-120) }
];
const appInputMappings = [{ id: "im_prompt", application_id: "app_gpt_image", input_key: "prompt", input_label: "提示词", source_port_key: "prompt", source_path: "prompt", data_type: "text", required: true, sort_order: 0 }];
const appOutputMappings = [{ id: "om_images", application_id: "app_gpt_image", output_key: "images", output_label: "图片", source_port_key: "images", source_path: "images", data_type: "image", cardinality: "multiple", primary: true, materialization: "asset", sort_order: 0 }];
const applications: any[] = [
  { id: "app_gpt_image", owner_user_id: "demo-user", name: "GPT Image 2 海报生成", description: "Direct operation demo", source_type: "provider_operation", adapter_key: "openai", operation_key: "gpt-image-2.generate", operation_version: "v1", capability_type: "image_generation", input_mappings: appInputMappings, output_mappings: appOutputMappings, fixed_parameters: { size: "1024x1024", quality: "high" }, latest_test_status: "passed", last_tested_at: iso(-30), reference_run_count: 1, created_at: iso(-180), updated_at: iso(-20) },
  { id: "app_comfy_portrait", owner_user_id: "demo-user", name: "头像工作流应用", description: "Template demo", source_type: "template", template_id: "tpl_comfy_portrait", adapter_key: "comfyui", operation_key: "comfyui.workflow.run", operation_version: "v1", capability_type: "image_generation", input_mappings: appInputMappings.map((item) => ({ ...item, application_id: "app_comfy_portrait" })), output_mappings: appOutputMappings.map((item) => ({ ...item, application_id: "app_comfy_portrait" })), fixed_parameters: { steps: 24 }, latest_test_status: "untested", reference_run_count: 0, created_at: iso(-160), updated_at: iso(-60) }
];
const appEngines: any[] = [
  { id: "engine_openai_primary", owner_user_id: "demo-user", name: "OpenAI 主引擎", description: "dev", adapter_key: "openai", endpoint: "https://api.openai.com/v1", auth_type: "api_key", auth_config: { api_key: "sk-demo" }, status: "active", health_status: "healthy", runtime_version: "2026-07", supported_operations: [{ operation_key: "gpt-image-2.generate", min_version: "v1", max_version: "v1" }, { operation_key: "gpt-image-2.edit", min_version: "v1", max_version: "v1" }], node_types: [], model_refs: [], priority: 10, max_concurrency: 4, current_inflight: 1, last_health_check_at: iso(-5), created_at: iso(-200), updated_at: iso(-5) },
  { id: "engine_comfy_local", owner_user_id: "demo-user", name: "本地 ComfyUI", adapter_key: "comfyui", endpoint: "http://127.0.0.1:8188", auth_type: "none", status: "active", health_status: "healthy", runtime_version: "0.3", supported_operations: [{ operation_key: "comfyui.workflow.run", min_version: "v1", max_version: "v1" }], node_types: ["TextInput", "ImageOutput"], model_refs: ["sdxl"], priority: 20, max_concurrency: 2, current_inflight: 0, last_health_check_at: iso(-8), created_at: iso(-220), updated_at: iso(-8) }
];
const applicationRuns: any[] = [
  { id: "apprun_1001", owner_user_id: "demo-user", application_id: "app_gpt_image", task_run_id: "run_1003", run_mode: "test", requested_engine_id: "engine_openai_primary", resolved_engine_id: "engine_openai_primary", adapter_key: "openai", operation_key: "gpt-image-2.generate", operation_version: "v1", input_snapshot: { prompt: "poster" }, rendered_payload_snapshot: { prompt: "poster", size: "1024x1024" }, output_mapping_snapshot: appOutputMappings, task_status_projection: "SUCCESS", task_resource_version: 3, output_values: [{ output_key: "images", data_type: "image", asset_id: "asset_101", media_type: "image/png", metadata: { width: 1024, height: 1024 } }], created_at: iso(-40), updated_at: iso(-8) }
];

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
        "aiapp.adapter.read",
        "aiapp.template.manage_own",
        "aiapp.application.manage_own",
        "aiapp.engine.manage_own",
        "aiapp.engine.use",
        "aiapp.run.operate_own",
        "aiapp.admin.manage_all",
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

  if (method === "GET" && path === "/api/v1/provider-adapters") {
    const platformType = url.searchParams.get("platform_type");
    const capabilityType = url.searchParams.get("capability_type");
    const items = providerAdapters.filter((adapter) => {
      const adapterOps = providerOperations.filter((operation) => operation.adapter_key === adapter.adapter_key);
      return (!platformType || adapter.platform_type.includes(platformType)) &&
        (!capabilityType || adapterOps.some((operation) => operation.capability_type.includes(capabilityType)));
    });
    sendJSON(res, appList(items));
    return true;
  }

  const operationMatch = path.match(/^\/api\/v1\/provider-adapters\/([^/]+)\/operations$/);
  if (method === "GET" && operationMatch) {
    const adapterKey = decodeURIComponent(operationMatch[1]);
    const sourceMode = url.searchParams.get("source_mode");
    const capabilityType = url.searchParams.get("capability_type");
    const items = providerOperations.filter((operation) => operation.adapter_key === adapterKey &&
      (!sourceMode || operation.source_mode === sourceMode) &&
      (!capabilityType || operation.capability_type.includes(capabilityType)));
    sendJSON(res, { ...appSuccess, items });
    return true;
  }

  if (path === "/api/v1/app-templates") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const sourceKind = url.searchParams.get("source_kind");
      const adapterKey = url.searchParams.get("adapter_key");
      const items = appTemplates.filter((template) => (!keyword || `${template.id} ${template.name}`.toLowerCase().includes(keyword)) &&
        (!sourceKind || template.source_kind === sourceKind) &&
        (!adapterKey || template.adapter_key === adapterKey));
      sendJSON(res, appList(items));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      if (!body.raw_config || typeof body.raw_config !== "object") {
        sendJSON(res, appError(130210, "工作流模板解析失败。"));
        return true;
      }
      const template = {
        id: `tpl_${Math.random().toString(36).slice(2, 8)}`,
        owner_user_id: "demo-user",
        name: body.name,
        description: body.description,
        source_kind: body.source_kind,
        adapter_key: body.adapter_key,
        operation_key: body.operation_key,
        operation_version: body.operation_version,
        raw_config: body.raw_config,
        capability_graph: demoGraph,
        required_node_types: [],
        required_model_refs: [],
        reference_application_count: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      };
      appTemplates.unshift(template);
      sendJSON(res, appData(template));
      return true;
    }
  }

  const templateMatch = path.match(/^\/api\/v1\/app-templates\/([^/]+)(?:\/([^/]+))?$/);
  if (templateMatch) {
    const template = appTemplates.find((item) => item.id === decodeURIComponent(templateMatch[1]));
    if (!template) {
      sendJSON(res, appError(130213, "模板不存在或不可见。"), 404);
      return true;
    }
    const action = templateMatch[2];
    if (method === "GET" && !action) {
      sendJSON(res, appData(template));
      return true;
    }
    if (method === "DELETE" && !action) {
      if (template.reference_application_count > 0) sendJSON(res, appError(130213, "模板存在应用引用，禁止删除。"));
      else {
        appTemplates.splice(appTemplates.indexOf(template), 1);
        sendJSON(res, { ...appSuccess });
      }
      return true;
    }
    if (method === "GET" && action === "capability-graph") {
      sendJSON(res, appData(template.capability_graph));
      return true;
    }
    if (method === "GET" && action === "references") {
      sendJSON(res, appList(applications.filter((application) => application.template_id === template.id)));
      return true;
    }
    if (method === "POST" && action === "convert-to-application") {
      const body = await readJSON(req);
      const application = createApplication({
        ...body,
        source_type: "template",
        template_id: template.id,
        adapter_key: template.adapter_key,
        operation_key: template.operation_key,
        operation_version: template.operation_version,
        capability_type: "image_generation"
      });
      template.reference_application_count += 1;
      sendJSON(res, appData(application));
      return true;
    }
  }

  if (path === "/api/v1/applications") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const sourceType = url.searchParams.get("source_type");
      const capabilityType = url.searchParams.get("capability_type");
      const items = applications.filter((application) => (!keyword || `${application.id} ${application.name}`.toLowerCase().includes(keyword)) &&
        (!sourceType || application.source_type === sourceType) &&
        (!capabilityType || application.capability_type.includes(capabilityType)));
      sendJSON(res, appList(items));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      const operation = providerOperations.find((item) => item.adapter_key === body.adapter_key && item.operation_key === body.operation_key && item.operation_version === body.operation_version);
      const application = createApplication({ ...body, source_type: "provider_operation", capability_type: operation?.capability_type || "image_generation" });
      sendJSON(res, appData(application));
      return true;
    }
  }

  const applicationMatch = path.match(/^\/api\/v1\/applications\/([^/]+)(?:\/([^/]+))?$/);
  if (applicationMatch) {
    const application = applications.find((item) => item.id === decodeURIComponent(applicationMatch[1]));
    if (!application) {
      sendJSON(res, appError(130303, "应用不存在或不可见。"), 404);
      return true;
    }
    const action = applicationMatch[2];
    if (method === "GET" && !action) {
      sendJSON(res, appData(application));
      return true;
    }
    if (method === "PATCH" && !action) {
      const body = await readJSON(req);
      Object.assign(application, body, { updated_at: new Date().toISOString() });
      sendJSON(res, appData(application));
      return true;
    }
    if (method === "GET" && action === "input-mappings") {
      sendJSON(res, { ...appSuccess, items: application.input_mappings });
      return true;
    }
    if (method === "PUT" && action === "input-mappings") {
      const body = await readJSON(req);
      application.input_mappings = (body.items || []).map((item: any, index: number) => ({ ...item, id: `im_${index}`, application_id: application.id, required: true }));
      sendJSON(res, { ...appSuccess, items: application.input_mappings });
      return true;
    }
    if (method === "GET" && action === "output-mappings") {
      sendJSON(res, { ...appSuccess, items: application.output_mappings });
      return true;
    }
    if (method === "PUT" && action === "output-mappings") {
      const body = await readJSON(req);
      application.output_mappings = (body.items || []).map((item: any, index: number) => ({ ...item, id: `om_${index}`, application_id: application.id }));
      sendJSON(res, { ...appSuccess, items: application.output_mappings });
      return true;
    }
    if (method === "GET" && action === "available-engines") {
      const items = appEngines.filter((engine) => engine.adapter_key === application.adapter_key &&
        engine.status === "active" &&
        engine.health_status === "healthy" &&
        engine.current_inflight < engine.max_concurrency &&
        engine.supported_operations.some((operation: any) => operation.operation_key === application.operation_key))
        .map(({ auth_config, endpoint, owner_user_id, status, priority, node_types, model_refs, created_at, updated_at, description, last_health_check_at, unhealthy_reason, ...engine }) => ({
          ...engine,
          runtime_version: engine.runtime_version || "",
          capability_summary: { node_types: node_types?.length || 0, model_refs: model_refs?.length || 0 }
        }));
      sendJSON(res, { ...appSuccess, items });
      return true;
    }
    if (method === "POST" && (action === "runs" || action === "test-runs")) {
      const body = await readJSON(req);
      const appRun = createApplicationRun(application, action === "test-runs" ? "test" : "normal", body);
      application.reference_run_count += 1;
      sendJSON(res, appData(appRun));
      return true;
    }
  }

  if (method === "GET" && path === "/api/v1/application-runs") {
    const applicationId = url.searchParams.get("application_id");
    const runMode = url.searchParams.get("run_mode");
    const taskStatus = url.searchParams.get("task_status");
    const items = applicationRuns.filter((run) => (!applicationId || run.application_id === applicationId) &&
      (!runMode || run.run_mode === runMode) &&
      (!taskStatus || run.task_status_projection === taskStatus));
    sendJSON(res, appList(items));
    return true;
  }

  const applicationRunMatch = path.match(/^\/api\/v1\/application-runs\/([^/]+)$/);
  if (method === "GET" && applicationRunMatch) {
    const appRun = applicationRuns.find((item) => item.id === decodeURIComponent(applicationRunMatch[1]));
    sendJSON(res, appRun ? appData(appRun) : appError(130503, "运行不存在或不可见。"), appRun ? 200 : 404);
    return true;
  }

  if (path === "/api/v1/app-engines") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const adapter = url.searchParams.get("adapter_key");
      const health = url.searchParams.get("health_status");
      const items = appEngines.filter((engine) => (!keyword || `${engine.id} ${engine.name}`.toLowerCase().includes(keyword)) &&
        (!adapter || engine.adapter_key === adapter) &&
        (!health || engine.health_status === health));
      sendJSON(res, appList(items));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      const engine = {
        id: `engine_${Math.random().toString(36).slice(2, 8)}`,
        owner_user_id: "demo-user",
        status: "active",
        health_status: "unknown",
        current_inflight: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        node_types: [],
        model_refs: [],
        priority: 100,
        ...body
      };
      appEngines.unshift(engine);
      sendJSON(res, appData(engine));
      return true;
    }
  }

  const engineMatch = path.match(/^\/api\/v1\/app-engines\/([^/]+)(?:\/([^/]+))?$/);
  if (engineMatch) {
    const engine = appEngines.find((item) => item.id === decodeURIComponent(engineMatch[1]));
    if (!engine) {
      sendJSON(res, appError(130403, "引擎不存在或不可见。"), 404);
      return true;
    }
    const action = engineMatch[2];
    if (method === "GET" && !action) {
      sendJSON(res, appData(engine));
      return true;
    }
    if (method === "PATCH" && !action) {
      const body = await readJSON(req);
      Object.assign(engine, body, { updated_at: new Date().toISOString() });
      sendJSON(res, appData(engine));
      return true;
    }
    if (method === "DELETE" && !action) {
      appEngines.splice(appEngines.indexOf(engine), 1);
      sendJSON(res, { ...appSuccess });
      return true;
    }
    if (method === "POST" && action === "health-check") {
      engine.health_status = "healthy";
      engine.last_health_check_at = new Date().toISOString();
      sendJSON(res, appData({ health_status: "healthy", checked_at: engine.last_health_check_at, latency_ms: 42, capability_summary: { operations: engine.supported_operations.length } }));
      return true;
    }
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

function appList(items: any[]) {
  return { ...appSuccess, items, page: { page_num: 0, page_size: 20, total: items.length } };
}

function appData(data: any) {
  return { ...appSuccess, data };
}

function appError(code: number, message: string) {
  return { code, value: "error", message, detail: message };
}

function createApplication(body: any) {
  const application = {
    id: `app_${Math.random().toString(36).slice(2, 8)}`,
    owner_user_id: "demo-user",
    name: body.name,
    description: body.description,
    source_type: body.source_type,
    template_id: body.template_id,
    adapter_key: body.adapter_key,
    operation_key: body.operation_key,
    operation_version: body.operation_version,
    capability_type: body.capability_type,
    input_mappings: (body.input_mappings?.items || []).map((item: any, index: number) => ({ ...item, id: `im_${index}`, application_id: "pending", required: true })),
    output_mappings: (body.output_mappings?.items || []).map((item: any, index: number) => ({ ...item, id: `om_${index}`, application_id: "pending" })),
    fixed_parameters: body.fixed_parameters || {},
    latest_test_status: "untested",
    reference_run_count: 0,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  application.input_mappings = application.input_mappings.map((item: any) => ({ ...item, application_id: application.id }));
  application.output_mappings = application.output_mappings.map((item: any) => ({ ...item, application_id: application.id }));
  applications.unshift(application);
  return application;
}

function createApplicationRun(application: any, runMode: "test" | "normal", body: any) {
  const engine = body.app_engine_id ? appEngines.find((item) => item.id === body.app_engine_id) : appEngines.find((item) => item.adapter_key === application.adapter_key);
  const runId = `run_${Math.random().toString(36).slice(2, 8)}`;
  const taskRun: TaskRun = {
    id: runId,
    name: `${application.name} ${runMode}`,
    definition_type: "ATOMIC",
    definition_id: `app.${application.id}`,
    status: "READY",
    current_attempt: 0,
    max_attempts: 1,
    progress: 0,
    adapter_key: application.adapter_key,
    operation_key: application.operation_key,
    operation_version: application.operation_version,
    requested_engine_id: body.app_engine_id,
    resolved_engine_id: engine?.id,
    input: body.input || {},
    created_at: new Date().toISOString(),
    created_by: "demo-user",
    project_id: "default",
    namespace: "application"
  } as TaskRun;
  runs.unshift(taskRun);
  attempts[runId] = [];
  const appRun = {
    id: `apprun_${Math.random().toString(36).slice(2, 8)}`,
    owner_user_id: "demo-user",
    application_id: application.id,
    task_run_id: runId,
    run_mode: runMode,
    requested_engine_id: body.app_engine_id,
    resolved_engine_id: engine?.id,
    adapter_key: application.adapter_key,
    operation_key: application.operation_key,
    operation_version: application.operation_version,
    input_snapshot: body.input || {},
    rendered_payload_snapshot: { ...(application.fixed_parameters || {}), ...(body.input || {}) },
    output_mapping_snapshot: application.output_mappings.map(({ id, application_id, ...item }: any) => item),
    task_status_projection: "READY",
    task_resource_version: 0,
    output_values: [],
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  };
  applicationRuns.unshift(appRun);
  return appRun;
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
