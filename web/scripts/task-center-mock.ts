import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";

const now = Date.now();
const localizedTaskNames = {
  canvasDAG: { "zh-CN": "画布图像生成", "en-US": "Canvas image generation" },
  submit: { "zh-CN": "提交 ComfyUI 作业", "en-US": "Submit ComfyUI job" },
  poll: { "zh-CN": "轮询 ComfyUI 作业", "en-US": "Poll ComfyUI job" },
  download: { "zh-CN": "下载画布制品", "en-US": "Download canvas artifact" },
  engineHealth: { "zh-CN": "引擎健康巡检", "en-US": "Engine health check" },
  engineCheck: { "zh-CN": "检测 EngineInstance", "en-US": "Check EngineInstance" },
};
const notifications: any[] = [
  notificationFixture({ id: "notification-atomic-failed", category: "task", notification_topic: "task.atomic_task.failed", severity: "warning", title: "素材缩略图生成失败", content: "任务已在最终重试后失败，需要检查输入素材或执行日志。", attention_status: "action_required", source_type: "atomic_task", source_id: "atomic_1002", action_path: "/task-center/atomic/atomic_1002", occurrence_count: 3, ageMinutes: 2 }),
  notificationFixture({ id: "notification-canvas-failed", category: "canvas", notification_topic: "canvas.run.failed", severity: "error", title: "画布运行失败", content: "“夏季新品主视觉”运行失败，未生成可用输出。", attention_status: "action_required", source_type: "canvas_run", source_id: "canvasrun_2002", action_path: "/canvases/canvas_2002?run=canvasrun_2002", occurrence_count: 1, ageMinutes: 18 }),
  notificationFixture({ id: "notification-canvas-succeeded", category: "canvas", notification_topic: "canvas.run.succeeded", severity: "success", title: "画布运行完成", content: "“Campaign Visuals”已成功完成，所有节点均已生成输出。", attention_status: "informational", source_type: "canvas_run", source_id: "canvasrun_1003", action_path: "/canvases/canvas_1003?run=canvasrun_1003", occurrence_count: 1, ageMinutes: 10 }),
  notificationFixture({ id: "notification-canvas-partial", category: "canvas", notification_topic: "canvas.run.partially_succeeded", severity: "warning", title: "画布运行部分完成", content: "画布已有可用结果，部分节点未成功执行；问题已在后续运行中解决。", attention_status: "resolved", source_type: "canvas_run", source_id: "canvasrun_1004", action_path: "/canvases/canvas_1004?run=canvasrun_1004", occurrence_count: 2, ageMinutes: 34 }),
  notificationFixture({ id: "notification-atomic-timeout", category: "task", notification_topic: "task.atomic_task.timed_out", severity: "error", title: "批量索引任务已超时", content: "任务超过运行时限后停止，后续执行已确认恢复。", attention_status: "resolved", source_type: "atomic_task", source_id: "atomic_1008", action_path: "/task-center/atomic/atomic_1008", occurrence_count: 1, ageMinutes: 68 }),
  notificationFixture({ id: "notification-canvas-recovered", category: "canvas", notification_topic: "canvas.run.succeeded", severity: "info", title: "画布运行已恢复", content: "此前失败的画布运行已通过新的运行成功完成。", attention_status: "resolved", source_type: "canvas_run", source_id: "canvasrun_1006", action_path: "/canvases/canvas_1006?run=canvasrun_1006", occurrence_count: 1, ageMinutes: 180 }),
];
const atomicTasks: any[] = [
  { id: "atomic_1001", key: "thumbnail", name: "生成素材缩略图", function_ref: "thumbnail.generate", arguments: { asset_id: "asset_101", profile_version: "v2" }, retry_policy: { max_attempts: 3, backoff_type: "EXPONENTIAL" }, status: "RUNNING", progress: 0.62, resource_version: 4, current_attempt: 1, output: { processed: true }, project_id: "default", namespace: "asset", created_by: "demo-user", created_at: iso(-45), updated_at: iso(-1), started_at: iso(-42) },
  { id: "atomic_1002", key: "comfy-poll", name: "轮询 ComfyUI 作业", function_ref: "comfyui.poll", arguments: { application_run_id: "apprun_1002" }, retry_policy: { max_attempts: 3 }, status: "FAILED", progress: 0.48, resource_version: 8, current_attempt: 2, last_error: { code: "ERR_WORKFLOW_RUNTIME_REJECTED", message: "工作流运行时拒绝请求。", retryable: true, occurred_at: iso(-20) }, project_id: "default", namespace: "application", created_by: "demo-user", created_at: iso(-90), updated_at: iso(-20), started_at: iso(-88), completed_at: iso(-20) },
  { id: "atomic_1003", key: "canvas-output", name: "Download canvas artifact", name_i18n: localizedTaskNames.download, function_ref: "comfyui.download_artifact", arguments: { canvas_run_id: "canvasrun_1003" }, status: "SUCCESS", progress: 1, resource_version: 3, current_attempt: 1, output: { artifact_refs: [{ artifact_id: "artifact_1003", output_key: "image", sequence: 0, artifact: { id: "artifact_1003", output_key: "image", artifact_type: "image", media_type: "image", processing_status: "ready", registration_status: "registered", preview_available: true, asset_id: "asset_102", asset: { id: "asset_102", display_name: "画布输出图像", media_type: "image", status: "active", thumbnail_status: "ready" } } }] }, owner_type: "DAG_TASK_GROUP", owner_id: "dag_1001", owner: { type: "DAG_TASK_GROUP", id: "dag_1001", name: "Canvas image generation", name_i18n: localizedTaskNames.canvasDAG, status: "SUCCESS", progress: 1 }, child_key: "download", node_key: "download", project_id: "default", namespace: "canvas", created_by: "demo-user", created_at: iso(-180), updated_at: iso(-8), started_at: iso(-176), completed_at: iso(-8) },
  { id: "atomic_1005", key: "submit", name: "Submit ComfyUI job", name_i18n: localizedTaskNames.submit, function_ref: "comfyui.submit", arguments: { canvas_run_id: "canvasrun_1003" }, status: "SUCCESS", progress: 1, resource_version: 2, current_attempt: 1, owner_type: "DAG_TASK_GROUP", owner_id: "dag_1001", child_key: "submit", node_key: "submit", project_id: "default", namespace: "canvas", created_by: "demo-user", created_at: iso(-180), updated_at: iso(-170), started_at: iso(-179), completed_at: iso(-170) },
  { id: "atomic_1006", key: "poll", name: "Poll ComfyUI job", name_i18n: localizedTaskNames.poll, function_ref: "comfyui.poll", arguments: { canvas_run_id: "canvasrun_1003" }, status: "SUCCESS", progress: 1, resource_version: 5, current_attempt: 2, owner_type: "DAG_TASK_GROUP", owner_id: "dag_1001", child_key: "poll", node_key: "poll", project_id: "default", namespace: "canvas", created_by: "demo-user", created_at: iso(-170), updated_at: iso(-12), started_at: iso(-168), completed_at: iso(-12) },
  { id: "atomic_1004", key: "health-engine", name: "Check EngineInstance", name_i18n: localizedTaskNames.engineCheck, function_ref: "application.engine.health_check", arguments: { engine_instance_id: "engine_modelark_demo" }, status: "BLOCKED", progress: 0, resource_version: 1, current_attempt: 0, owner_type: "DAG_TASK_GROUP", owner_id: "dag_1002", child_key: "engine_modelark_demo", schedule_source: { schedule_id: "schedule_1001", schedule_name: "Engine health check", schedule_name_i18n: localizedTaskNames.engineHealth, schedule_execution_id: "schedule_exec_1001", scheduled_at: iso(-1) }, project_id: "default", namespace: "system", created_by: "task-center", created_at: iso(-8), updated_at: iso(-8) }
];

const atomicAttempts: Record<string, any[]> = {
  atomic_1001: [{ id: "attempt_1001_1", atomic_task_id: "atomic_1001", attempt_no: 1, runtime_task_id: "runtime_task_1", status: "RUNNING", external_job_id: "thumb_101", logs_ref: "logs/atomic/1001/1", started_at: iso(-42), created_at: iso(-43) }],
  atomic_1002: [
    { id: "attempt_1002_1", atomic_task_id: "atomic_1002", attempt_no: 1, runtime_task_id: "runtime_task_2a", status: "FAILED", external_job_id: "prompt_2201", logs_ref: "logs/atomic/1002/1", started_at: iso(-88), completed_at: iso(-64), duration_ms: 1440000, created_at: iso(-89) },
    { id: "attempt_1002_2", atomic_task_id: "atomic_1002", attempt_no: 2, runtime_task_id: "runtime_task_2b", status: "FAILED", external_job_id: "prompt_2201", logs_ref: "logs/atomic/1002/2", started_at: iso(-42), completed_at: iso(-20), duration_ms: 1320000, error: atomicTasks[1].last_error, created_at: iso(-43) }
  ],
  atomic_1003: [{ id: "attempt_1003_1", atomic_task_id: "atomic_1003", attempt_no: 1, runtime_task_id: "runtime_task_3", status: "SUCCESS", logs_ref: "task-attempt-log:attempt_1003_1", executor: { type: "WORKER", display_name: "Canvas worker" }, started_at: iso(-176), completed_at: iso(-8), duration_ms: 10080000, retryable: false, resource_version: 2, created_at: iso(-177), updated_at: iso(-8) }],
  atomic_1005: [{ id: "attempt_1005_1", atomic_task_id: "atomic_1005", attempt_no: 1, runtime_task_id: "runtime_task_5", status: "SUCCESS", logs_ref: "task-attempt-log:attempt_1005_1", executor: { type: "WORKER", display_name: "Canvas worker" }, started_at: iso(-179), completed_at: iso(-170), duration_ms: 540000, retryable: false, resource_version: 2, created_at: iso(-180), updated_at: iso(-170) }],
  atomic_1006: [{ id: "attempt_1006_1", atomic_task_id: "atomic_1006", attempt_no: 1, runtime_task_id: "runtime_task_6a", status: "FAILED", logs_ref: "task-attempt-log:attempt_1006_1", executor: { type: "WORKER", display_name: "Comfy poll worker" }, started_at: iso(-168), completed_at: iso(-120), duration_ms: 2880000, retryable: true, resource_version: 2, created_at: iso(-169), updated_at: iso(-120) }, { id: "attempt_1006_2", atomic_task_id: "atomic_1006", attempt_no: 2, runtime_task_id: "runtime_task_6b", status: "SUCCESS", logs_ref: "task-attempt-log:attempt_1006_2", executor: { type: "WORKER", display_name: "Comfy poll worker" }, started_at: iso(-116), completed_at: iso(-12), duration_ms: 6240000, retryable: false, resource_version: 3, created_at: iso(-118), updated_at: iso(-12) }],
  atomic_1004: []
};

const attemptLogs: Record<string, any[]> = {
  attempt_1003_1: [{ sequence: 1, source: "LIFECYCLE", level: "INFO", message: "Attempt started", occurred_at: iso(-176) }, { sequence: 2, source: "WORKER", level: "INFO", message: "Artifact content downloaded and registered", occurred_at: iso(-8) }],
  attempt_1005_1: [{ sequence: 1, source: "LIFECYCLE", level: "INFO", message: "Attempt started", occurred_at: iso(-179) }, { sequence: 2, source: "WORKER", level: "INFO", message: "ComfyUI prompt submitted", occurred_at: iso(-170) }],
  attempt_1006_1: [{ sequence: 1, source: "LIFECYCLE", level: "INFO", message: "Attempt started", occurred_at: iso(-168) }, { sequence: 2, source: "WORKER", level: "WARN", message: "Remote job is still pending", occurred_at: iso(-120) }],
  attempt_1006_2: [{ sequence: 1, source: "LIFECYCLE", level: "INFO", message: "Retry attempt started", occurred_at: iso(-116) }, { sequence: 2, source: "WORKER", level: "INFO", message: "Remote job completed successfully", occurred_at: iso(-12) }],
};

const taskGroups: any[] = [
  { id: "group_1001", name: "批量生成预览图", description: "并行处理素材", mode: "PARALLEL", tasks: [{ key: "preview-a", function_ref: "thumbnail.generate" }, { key: "preview-b", function_ref: "thumbnail.generate" }], strategy: { fail_fast: true, cancel_on_failure: false, max_parallelism: 2 }, project_id: "default", namespace: "asset", status: "RUNNING", progress: 0.5, summary: { total: 2, pending: 0, blocked: 0, running: 1, success: 1, failed: 0, canceled: 0, skipped: 0 }, result: { "preview-a": { asset_id: "asset_101" } }, resource_version: 3, created_at: iso(-35), updated_at: iso(-2) },
  { id: "group_1002", name: "串行转码任务", mode: "SERIAL", tasks: [{ key: "probe", function_ref: "media.probe" }, { key: "transcode", function_ref: "media.transcode" }], strategy: { fail_fast: true, max_parallelism: 1 }, project_id: "default", namespace: "media", status: "FAILED", progress: 0.5, summary: { total: 2, pending: 0, blocked: 0, running: 0, success: 1, failed: 1, canceled: 0, skipped: 0 }, resource_version: 5, created_at: iso(-110), updated_at: iso(-70) }
];

const dagTaskGroups: any[] = [
  { id: "dag_1001", name: "Canvas image generation", name_i18n: localizedTaskNames.canvasDAG, description: "提交、轮询与制品下载", nodes: [{ key: "submit", task: { key: "submit", name: "Submit ComfyUI job", name_i18n: localizedTaskNames.submit, function_ref: "comfyui.submit" } }, { key: "poll", task: { key: "poll", name: "Poll ComfyUI job", name_i18n: localizedTaskNames.poll, function_ref: "comfyui.poll" } }, { key: "download", task: { key: "download", name: "Download canvas artifact", name_i18n: localizedTaskNames.download, function_ref: "comfyui.download_artifact" } }], edges: [{ from_node: "submit", to_node: "poll" }, { from_node: "poll", to_node: "download" }], input: { prompt: "cinematic portrait" }, output_mapping: { asset: "download.asset_id" }, canvas_version_id: "canvas_version_12", project_id: "default", namespace: "canvas", status: "SUCCESS", progress: 1, summary: { total: 3, pending: 0, blocked: 0, running: 0, success: 3, failed: 0, canceled: 0, skipped: 0 }, result: { asset_id: "asset_102" }, started_at: iso(-179), completed_at: iso(-8), trigger_summary: { type: "CANVAS", source_id: "canvas_version_12", source_name: "夏季新品主视觉", triggered_at: iso(-180) }, execution_nodes: [{ node_key: "submit", dynamic: false, status: "SUCCESS", progress: 1, task_summary: { total: 1, success: 1 }, primary_atomic_task_id: "atomic_1005", primary_atomic_task: { id: "atomic_1005", name: "Submit ComfyUI job", name_i18n: localizedTaskNames.submit, status: "SUCCESS", progress: 1, function_ref: "comfyui.submit" }, attempt_count: 1, retry_count: 0, started_at: iso(-179), completed_at: iso(-170), duration_ms: 540000, artifact_count: 0, representation_count: 0 }, { node_key: "poll", dynamic: false, status: "SUCCESS", progress: 1, task_summary: { total: 1, success: 1 }, primary_atomic_task_id: "atomic_1006", primary_atomic_task: { id: "atomic_1006", name: "Poll ComfyUI job", name_i18n: localizedTaskNames.poll, status: "SUCCESS", progress: 1, function_ref: "comfyui.poll" }, attempt_count: 2, retry_count: 1, started_at: iso(-168), completed_at: iso(-12), duration_ms: 9360000, artifact_count: 0, representation_count: 0 }, { node_key: "download", dynamic: false, status: "SUCCESS", progress: 1, task_summary: { total: 1, success: 1 }, primary_atomic_task_id: "atomic_1003", primary_atomic_task: { id: "atomic_1003", name: "Download canvas artifact", name_i18n: localizedTaskNames.download, status: "SUCCESS", progress: 1, function_ref: "comfyui.download_artifact" }, attempt_count: 1, retry_count: 0, started_at: iso(-176), completed_at: iso(-8), duration_ms: 10080000, artifact_count: 1, representation_count: 0 }], runtime_definition_name: "canvas-12-d34db33f", runtime_definition_version: 1, runtime_definition_hash: "d34db33f", resource_version: 9, created_at: iso(-180), updated_at: iso(-8) }
];

const dagEvents: Record<string, any[]> = {
  dag_1001: [
    { id: "event_1001", event_type: "NODE_CREATED", node_key: "submit", atomic_task_id: "atomic_1005", occurred_at: iso(-180) },
    { id: "event_1002", event_type: "ATTEMPT_STARTED", node_key: "submit", atomic_task_id: "atomic_1005", task_attempt_id: "attempt_1005_1", attempt_no: 1, status: "RUNNING", occurred_at: iso(-179) },
    { id: "event_1003", event_type: "NODE_SUCCEEDED", node_key: "submit", atomic_task_id: "atomic_1005", status: "SUCCESS", progress: 1, occurred_at: iso(-170) },
    { id: "event_1004", event_type: "RETRY_SCHEDULED", node_key: "poll", atomic_task_id: "atomic_1006", task_attempt_id: "attempt_1006_1", attempt_no: 1, message: "远端作业暂未完成，等待下一次轮询", occurred_at: iso(-118) },
    { id: "event_1005", event_type: "NODE_SUCCEEDED", node_key: "poll", atomic_task_id: "atomic_1006", status: "SUCCESS", progress: 1, occurred_at: iso(-12) },
    { id: "event_1006", event_type: "OUTPUT_AVAILABLE", node_key: "download", atomic_task_id: "atomic_1003", output_count: 1, occurred_at: iso(-8) },
  ],
};

const dagTimelines: Record<string, any[]> = {
  dag_1001: [
    { node_key: "submit", atomic_task_id: "atomic_1005", atomic_task_name: "Submit ComfyUI job", atomic_task_name_i18n: localizedTaskNames.submit, status: "SUCCESS", complete: true, segments: [{ phase: "QUEUE_WAIT", started_at: iso(-180), completed_at: iso(-179), complete: true }, { phase: "RUNNING", attempt_no: 1, started_at: iso(-179), completed_at: iso(-170), complete: true }] },
    { node_key: "poll", atomic_task_id: "atomic_1006", atomic_task_name: "Poll ComfyUI job", atomic_task_name_i18n: localizedTaskNames.poll, status: "SUCCESS", complete: true, segments: [{ phase: "DEPENDENCY_WAIT", started_at: iso(-180), completed_at: iso(-170), complete: true }, { phase: "QUEUE_WAIT", started_at: iso(-170), completed_at: iso(-168), complete: true }, { phase: "RUNNING", attempt_no: 1, started_at: iso(-168), completed_at: iso(-120), complete: true }, { phase: "RETRY_WAIT", started_at: iso(-120), completed_at: iso(-116), complete: true }, { phase: "RUNNING", attempt_no: 2, started_at: iso(-116), completed_at: iso(-12), complete: true }] },
    { node_key: "download", atomic_task_id: "atomic_1003", atomic_task_name: "Download canvas artifact", atomic_task_name_i18n: localizedTaskNames.download, status: "SUCCESS", complete: true, segments: [{ phase: "DEPENDENCY_WAIT", started_at: iso(-180), completed_at: iso(-12), complete: true }, { phase: "RUNNING", attempt_no: 1, started_at: iso(-12), completed_at: iso(-8), complete: true }] },
  ],
};

const taskSchedules: any[] = [
  { id: "schedule_1001", name: "Engine health check", name_i18n: localizedTaskNames.engineHealth, description: "检测到期且启用的 EngineInstance", execution_mode: "RECONCILE", management_mode: "SYSTEM", system_key: "application-platform.engine-health", trigger_type: "CRON", cron_expression: "*/30 * * * * *", time_zone: "UTC", reconcile_spec: { reconcile_ref: "application-platform.engine-health", display_name: "Engine health check", config: {}, max_parallelism: 16, max_items_per_run: 1000, per_item_timeout_seconds: 4, overall_timeout_seconds: 5 }, history_retention: { success_count: 4, failure_count: 20, failure_duration_seconds: 604800, skipped_count: 4, runtime_retention_seconds: 86400 }, project_id: "default", namespace: "system", created_by: "task-center", status: "ACTIVE", summary: { total_triggered: 128, running: 1, success: 123, failed: 2, canceled: 0, skipped_overlap: 2 }, next_trigger_at: iso(0.5), resource_version: 12, created_at: iso(-600), updated_at: iso(-1) },
  { id: "schedule_1002", name: "一次性素材索引", execution_mode: "MATERIALIZED", management_mode: "USER", trigger_type: "RUN_AT", run_at: iso(120), time_zone: "UTC", target: { type: "ATOMIC_TASK", template: { key: "reindex", function_ref: "asset.reindex" } }, target_summary: { type: "ATOMIC_TASK", name: "一次性素材索引", function_ref: "asset.reindex" }, history_retention: { success_count: 4, failure_count: 20, failure_duration_seconds: 604800, skipped_count: 4, runtime_retention_seconds: 86400 }, project_id: "default", namespace: "asset", created_by: "demo-user", status: "PAUSED", summary: { total_triggered: 0, running: 0, success: 0, failed: 0, canceled: 0, skipped_overlap: 0 }, resource_version: 2, created_at: iso(-20), updated_at: iso(-5) }
];

const scheduleExecutions: Record<string, any[]> = {
  schedule_1001: [
    { id: "schedule_exec_1001", schedule_id: "schedule_1001", schedule: { id: "schedule_1001", name: "Engine health check", name_i18n: localizedTaskNames.engineHealth, status: "ACTIVE" }, execution_mode: "RECONCILE", trigger_source: "SCHEDULE", triggered_by: "task-center", scheduled_at: iso(-1), triggered_at: iso(-1), reconcile_summary: { scanned: 120, findings: 2, actions_created: 0, deferred: 0, duration_ms: 3800, checkpoint_advanced: true, cycle_completed: true }, runtime_execution_id: "runtime_health_128", status: "RUNNING", created_at: iso(-1) },
    { id: "schedule_exec_1000", schedule_id: "schedule_1001", schedule: { id: "schedule_1001", name: "Engine health check", name_i18n: localizedTaskNames.engineHealth, status: "ACTIVE" }, execution_mode: "RECONCILE", trigger_source: "SCHEDULE", triggered_by: "task-center", scheduled_at: iso(-1.5), triggered_at: iso(-1.5), status: "SKIPPED_OVERLAP", reason: "上一轮仍在运行", completed_at: iso(-1.5), created_at: iso(-1.5) }
  ],
  schedule_1002: []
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
  { id: "apprun_1001", owner_user_id: "demo-user", application_id: "app_gpt_image", atomic_task_id: "atomic_1003", run_mode: "test", requested_engine_id: "engine_openai_primary", resolved_engine_id: "engine_openai_primary", adapter_key: "openai", operation_key: "gpt-image-2.generate", operation_version: "v1", input_snapshot: { prompt: "poster" }, rendered_payload_snapshot: { prompt: "poster", size: "1024x1024" }, output_mapping_snapshot: appOutputMappings, task_status_projection: "SUCCESS", task_resource_version: 3, output_values: [{ output_key: "images", data_type: "image", asset_id: "asset_101", media_type: "image/png", metadata: { width: 1024, height: 1024 } }], created_at: iso(-40), updated_at: iso(-8) }
];

const newProviderCapabilities: any[] = [
  {
    schema_version: "0.8.0",
    id: "seedance-official",
    name: "ByteDance Seedance 2.0 on BytePlus ModelArk",
    description: "字节 Seedance 2.0 系列经 BytePlus ModelArk 提供的只读视频生成能力清单。",
    kind: "catalog",
    origin: "directory",
    binding_policy: "manual",
    application_engine_type_id: "byteplus_modelark",
    revision: "2026-07-15",
    enabled: true,
    provider: { code: "bytedance_seedance", name: "ByteDance Seedance", model_owner: "ByteDance Seed", serving_platform: "BytePlus ModelArk", official_website: "https://seed.bytedance.com/zh/seedance2_0" },
    sources: [{ type: "model_owner", title: "ByteDance Seedance 2.0", checked_at: "2026-07-15", url: "https://seed.bytedance.com/zh/seedance2_0" }],
    models: [
      { id: "seedance-2.0", provider_model_id: "dreamina-seedance-2-0-260128", display_name: "Dreamina Seedance 2.0", family: "seedance-2.0", variant: "standard", lifecycle: { status: "active" }, limits: { output_resolutions: ["480p", "720p", "1080p", "4k"] } },
      { id: "seedance-2.0-fast", provider_model_id: "dreamina-seedance-2-0-fast-260128", display_name: "Dreamina Seedance 2.0 Fast", family: "seedance-2.0", variant: "fast", lifecycle: { status: "active" }, limits: { output_resolutions: ["480p", "720p"] } }
    ],
    operations: [{ id: "text-to-video", capability_definition_id: "video.text_to_video", execution_mode: "asynchronous", input_media_types: ["text"], output_media_types: ["video", "image", "json"], description: "文生视频" }],
    variants: [
      {
        id: "standard-text-to-video",
        model_id: "seedance-2.0",
        operation_id: "text-to-video",
        lifecycle: { status: "active" },
        input_schema: {
          type: "object",
          required: ["prompt"],
          properties: {
            prompt: { type: "string", minLength: 1, maxLength: 10000, "x-provider-parameter": "content.text" },
            duration: { type: "integer", enum: [-1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], default: 5 },
            resolution: { type: "string", enum: ["480p", "720p", "1080p", "4k"], default: "720p" },
            ratio: { type: "string", enum: ["16:9", "4:3", "1:1", "3:4", "9:16", "21:9", "adaptive"], default: "adaptive" },
            generate_audio: { type: "boolean", default: true },
            watermark: { type: "boolean", default: false },
            callback_url: { type: "string", format: "uri" },
            priority: { type: "integer", minimum: 0, maximum: 9, default: 0 }
          },
          "x-omnimam-constraints": ["duration=-1 表示由模型在 4 到 15 秒之间选择整数时长。", "4k 输出仅适用于 standard 模型，并使用 H.265 10-bit 编码。"]
        },
        output_schema: {
          type: "object",
          required: ["task_id", "video_url"],
          properties: {
            task_id: { type: "string" },
            video_url: { type: "string", format: "uri" },
            resolution: { type: "string" },
            duration: { type: "integer" },
            usage: { type: "object" }
          }
        },
        unsupported_parameters: ["seed", "camera_fixed", "draft"]
      },
      {
        id: "fast-text-to-video",
        model_id: "seedance-2.0-fast",
        operation_id: "text-to-video",
        lifecycle: { status: "active" },
        input_schema: {
          type: "object",
          required: ["prompt"],
          properties: {
            prompt: { type: "string", minLength: 1, maxLength: 10000, "x-provider-parameter": "content.text" },
            duration: { type: "integer", enum: [-1, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], default: 5 },
            resolution: { type: "string", enum: ["480p", "720p"], default: "720p" },
            generate_audio: { type: "boolean", default: true }
          },
          "x-omnimam-constraints": ["Seedance 2.0 Fast 不支持 1080p 或 4k 输出。"]
        },
        output_schema: { type: "object", required: ["task_id", "video_url"], properties: { task_id: { type: "string" }, video_url: { type: "string", format: "uri" } } },
        unsupported_parameters: ["seed", "camera_fixed", "draft"]
      }
    ],
    labels: {},
    notes: ["Seedance 2.0 Mini 尚无稳定 API model ID，未注册为可执行模型。", "API 路径、鉴权、轮询由 byteplus_modelark 适配器实现。"],
    availability: "available",
    loaded_at: iso(-20)
  },
  {
    schema_version: "1.0",
    id: "comfyui-workflow-runtime",
    name: "ComfyUI Workflow Runtime",
    description: "ComfyUI 实例的系统内置绑定能力",
    kind: "engine_binding",
    origin: "builtin",
    binding_policy: "required_immutable",
    application_engine_type_id: "comfyui",
    revision: "2026-07-24.1",
    enabled: true,
    provider: { code: "comfyui", name: "ComfyUI" },
    sources: [{ type: "api_reference", checked_at: "2026-07-24" }],
    models: [],
    operations: [],
    variants: [],
    labels: {},
    notes: [],
    availability: "available",
    loaded_at: iso(-20)
  },
  {
    schema_version: "0.8.0",
    id: "broken-provider",
    name: "不可用能力示例",
    kind: "catalog",
    origin: "directory",
    binding_policy: "manual",
    application_engine_type_id: "byteplus_modelark",
    revision: "2026-07-14",
    enabled: true,
    provider: {},
    sources: [],
    models: [],
    operations: [],
    variants: [],
    availability: "unavailable",
    unavailable_code: "ERR_AIAPP_PROVIDER_CAPABILITY_EXECUTOR_MISSING",
    unavailable_summary: "缺少 OperationExecutor",
    loaded_at: iso(-18)
  }
];

const newEngineTypes: any[] = [
  { id: "byteplus_modelark", name: "BytePlus ModelArk", enabled: true, engine_adapter_id: "byteplus-modelark", operation_executors: { "video.image_to_video": "byteplus_image_to_video", "video.text_to_video": "byteplus_text_to_video", "video.video_edit": "byteplus_reference_to_video" }, capability_definitions: { "zh-CN": ["图生视频", "文生视频", "视频编辑"], "en-US": ["Image to Video", "Text to Video", "Video Editing"] }, authentication_types: ["api_key", "ak_sk"] },
  { id: "comfyui", name: "ComfyUI", enabled: true, engine_adapter_id: "comfyui", operation_executors: { "image.edit": "comfyui_workflow", "image.text_to_image": "comfyui_workflow", "image.upscale": "comfyui_workflow", "video.image_to_video": "comfyui_workflow", "video.text_to_video": "comfyui_workflow", "video.video_edit": "comfyui_workflow" }, capability_definitions: { "zh-CN": ["图像编辑", "文生图", "图像放大", "图生视频", "文生视频", "视频编辑"], "en-US": ["Image Editing", "Text to Image", "Image Upscaling", "Image to Video", "Text to Video", "Video Editing"] }, authentication_types: ["none", "api_key", "bearer_token"] }
];

const newEngineInstances: any[] = [
  { id: "engine_modelark_demo", name: "ModelArk 演示实例", description: "mock", application_engine_type_id: "byteplus_modelark", base_url: "https://ark.cn-beijing.volces.com", auth_type: "api_key", auth_config: { api_key: "mock" }, enabled: true, health_status: "online", last_health_check_at: iso(-5), unhealthy_reason: "", object_info_available: false, object_info_refreshed_at: null, object_info_stale: false, region: "cn-beijing", max_concurrency: 4, request_timeout_seconds: 60, task_timeout_seconds: 3600, created_at: iso(-120), updated_at: iso(-5), resource_version: 1 },
  { id: "engine_comfyui_demo", name: "本地 ComfyUI", description: "mock", application_engine_type_id: "comfyui", base_url: "http://127.0.0.1:8188", auth_type: "none", auth_config: {}, enabled: true, health_status: "online", last_health_check_at: iso(-4), unhealthy_reason: "", object_info_available: true, object_info_refreshed_at: iso(-60), object_info_stale: false, region: "local", max_concurrency: 2, request_timeout_seconds: 30, task_timeout_seconds: 3600, created_at: iso(-100), updated_at: iso(-4), resource_version: 1 }
];

function getComfyEngineDisabledReasonMock(engine: any) {
	if (!engine) return "not found";
  if (engine.application_engine_type_id !== "comfyui") return "not comfyui";
  if (!engine.enabled || engine.health_status !== "online" || !engine.object_info_available || engine.object_info_stale) return "object_info unavailable";
  return undefined;
}

const newEngineBindings: any[] = [
  { id: "binding_seedance_demo", name: "Seedance 默认绑定", engine_instance_id: "engine_modelark_demo", provider_capability_id: "seedance-official", provider_capability_revision: "2026-07-15", enabled: true, effective_status: "available", restrictions: {}, system_managed: false, created_at: iso(-80), updated_at: iso(-6), resource_version: 1 },
  { id: "binding_comfyui_system_demo", name: "ComfyUI 系统运行时", engine_instance_id: "engine_comfyui_demo", provider_capability_id: "comfyui-workflow-runtime", provider_capability_revision: "2026-07-24.1", enabled: true, effective_status: "available", restrictions: {}, system_managed: true, created_at: iso(-100), updated_at: iso(-6), resource_version: 1 }
];

const newTemplates: any[] = [
  { id: "tmpl_seedance", name: "Seedance 文生视频模板", description: "mock", capability_definition_id: "video.text_to_video", capability_source_type: "provider_capability", current_version_id: "tmplver_seedance_1", created_at: iso(-70), updated_at: iso(-50), resource_version: 1 },
  { id: "tmpl_comfyui", name: "ComfyUI 头像工作流模板", description: "mock", capability_definition_id: "image.generation", capability_source_type: "comfyui_workflow", current_version_id: "tmplver_comfyui_1", created_at: iso(-65), updated_at: iso(-45), resource_version: 1 }
];

const newTemplateVersions: any[] = [
  { id: "tmplver_seedance_1", application_template_id: "tmpl_seedance", version: 1, status: "published", capability_source_type: "provider_capability", source_revision: "2026-07-15", provider_capability_id: "seedance-official", provider_capability_revision: "2026-07-15", provider_operation_id: "video.text_to_video", template_contract: { fields: ["prompt", "duration"] }, published_at: iso(-50), created_at: iso(-60), updated_at: iso(-50), resource_version: 1 },
  { id: "tmplver_comfyui_1", application_template_id: "tmpl_comfyui", version: 1, status: "published", capability_source_type: "comfyui_workflow", source_revision: "workflow-rev-1", workflow_contract_revision: `sha256:${"f".repeat(64)}`, template_contract: { fields: ["prompt"] }, comfyui_api_workflow: {}, published_at: iso(-45), created_at: iso(-55), updated_at: iso(-45), resource_version: 1 }
];

const newApplications: any[] = [
  { id: "app_seedance_demo", name: "Seedance 视频生成", description: "mock", owner_user_id: "demo-user", capability_definition_id: "video.text_to_video", visibility: "global", run_enabled: true, canvas_enabled: true, copy_enabled: false, preset_enabled: false, current_version_id: "appver_seedance_1", created_at: iso(-40), updated_at: iso(-10), resource_version: 1 }
];

const newApplicationVersions: any[] = [
  { id: "appver_seedance_1", application_id: "app_seedance_demo", semantic_version: "1.0.0", application_template_version_id: "tmplver_seedance_1", status: "published", input_schema: { type: "object" }, output_schema: { type: "object" }, parameter_policies: {}, published_at: iso(-35), created_at: iso(-38), updated_at: iso(-35), resource_version: 1 }
];

const newApplicationRuns: any[] = [];

const newComfyUIWorkflows: any[] = [
  {
    id: "workflow_portrait_v1",
    name: "电商人像精修工作流",
    description: "SDXL 人像生成、细节修复与高清放大",
    owner_user_id: "demo-user",
    source_type: "visual_workflow",
    api_conversion_status: "ready",
    source_checksum: `sha256:${"a".repeat(64)}`,
    api_workflow_checksum: `sha256:${"b".repeat(64)}`,
    api_workflow: { "3": { class_type: "KSampler", inputs: { seed: 42, steps: 24 } }, "9": { class_type: "SaveImage", inputs: { filename_prefix: "portrait" } } },
    visual_workflow: { nodes: [], links: [] },
    created_at: iso(-150), updated_at: iso(-12), resource_version: 3
  },
  {
    id: "workflow_video_experiment",
    name: "产品短视频实验工作流",
    description: "包含待补充的自定义节点",
    owner_user_id: "demo-user",
    source_type: "api_workflow",
    api_conversion_status: "ready",
    source_checksum: `sha256:${"c".repeat(64)}`,
    api_workflow_checksum: `sha256:${"d".repeat(64)}`,
    api_workflow: {}, visual_workflow: null,
    created_at: iso(-210), updated_at: iso(-8), resource_version: 2
  }
];

const newWorkflowNodes: any[] = [
  { node_id: "3", class_type: "KSampler", title: "KSampler", display_name: "采样器", inputs: [{ name: "seed" }, { name: "steps" }], outputs: [{ name: "LATENT" }], parse_status: "fully_supported", errors: [], warnings: [] },
  { node_id: "6", class_type: "CLIPTextEncode", title: "Positive Prompt", display_name: "正向提示词", inputs: [{ name: "text" }], outputs: [{ name: "CONDITIONING" }], parse_status: "fully_supported", errors: [], warnings: [] },
  { node_id: "9", class_type: "SaveImage", title: "Save Image", display_name: "保存图像", inputs: [{ name: "images" }], outputs: [{ name: "IMAGE" }], parse_status: "fully_supported", errors: [], warnings: [] }
];

const newWorkflowInputs: any[] = [
  { node_id: "6", input_name: "text", classification: "exposable", data_type: "STRING", current_value: "studio portrait", required: true, options: [] },
  { node_id: "3", input_name: "seed", classification: "exposable", data_type: "INT", current_value: 42, required: false, minimum: 0, maximum: 4294967295, step: 1, options: [] },
  { node_id: "3", input_name: "steps", classification: "fixed_only", data_type: "INT", current_value: 24, required: true, minimum: 1, maximum: 100, step: 1, options: [] }
];

const newWorkflowOutputs: any[] = [
  { node_id: "9", output_index: 0, output_name: "image", data_type: "IMAGE", extractable: true, media_type: "image" }
];

const newWorkflowDependencies: Record<string, any[]> = {
  workflow_portrait_v1: [
    { dependency_type: "model", identifier: "sdxl_base_1.0.safetensors", display_name: "SDXL Base 1.0", required: true, source_node_ids: ["4"] },
    { dependency_type: "custom_node", identifier: "comfyui-impact-pack", display_name: "Impact Pack", required: true, source_node_ids: ["11"] }
  ],
  workflow_video_experiment: [
    { dependency_type: "custom_node", identifier: "video-helper-suite", display_name: "Video Helper Suite", required: true, source_node_ids: ["17"] }
  ]
};

const newComfyUIObjectInfo = {
  KSampler: { display_name: "KSampler", input: { required: { seed: ["INT"], steps: ["INT"] } }, output: ["LATENT"] },
  CLIPTextEncode: { display_name: "CLIP Text Encode", input: { required: { text: ["STRING"] } }, output: ["CONDITIONING"] },
  SaveImage: { display_name: "Save Image", input: { required: { images: ["IMAGE"] } }, output: [] }
};

const newWorkflowTestRuns: any[] = [];
const newWorkflowConversionResults = new Map<string, { workflowID: string; result: any }>();

const newWorkflowValidations: any[] = [
  { id: "validation_portrait_local", workflow_id: "workflow_portrait_v1", owner_user_id: "demo-user", engine_instance_id: "engine_comfyui_demo", status: "compatible", comfyui_version: "0.3.44", node_summary: { total: 12, compatible: 12 }, dependency_summary: { required: 2, satisfied: 2 }, errors: [], warnings: [], validated_at: iso(-15), created_at: iso(-15), updated_at: iso(-15), resource_version: 1 }
];

const workflowNodeDefinitions: any[] = [
  {
    node_type: "text.input", definition_version: "1.0.0", title: "文本输入", description: "为下游节点提供文本或提示词。", category: "输入", node_kind: "data",
    ports: [{ key: "text", label: "文本", direction: "output", data_type: "string", required: true, cardinality: "single", connection_type: "data", required_for_completion: true }],
    config_schema: { type: "object", required: ["text"], properties: { text: { type: "string", title: "文本", description: "运行时传递给下游节点的文本。", default: "电影感产品摄影，柔和轮廓光" } } },
    execution_binding: { mode: "passive", binding_version: "1.0.0" }, renderer: { renderer_key: "generic.form", renderer_version: "1.0.0", supports_client_generated_output: false },
    cache_allowed: true, reuse_ttl_seconds: 86400, availability_scope: "SYSTEM", project_id: null, namespace: null, deprecated: false, created_at: iso(-300)
  },
  {
    node_type: "image.generate", definition_version: "1.0.0", title: "图像生成", description: "根据提示词生成图像 Artifact。", category: "生成", node_kind: "generator",
    ports: [
      { key: "prompt", label: "提示词", direction: "input", data_type: "string", required: true, cardinality: "single", connection_type: "data", allows_literal: true },
      { key: "image", label: "图像", direction: "output", data_type: "image", required: true, cardinality: "multiple", connection_type: "data", required_for_completion: true, artifact_ready_timeout_seconds: 300 }
    ],
    config_schema: { type: "object", required: ["model", "count"], properties: { model: { type: "string", title: "模型", enum: ["gpt-image-2", "flux-2"], default: "gpt-image-2" }, count: { type: "integer", title: "数量", minimum: 1, maximum: 8, default: 2 }, aspect_ratio: { type: "string", title: "画幅", enum: ["1:1", "4:3", "16:9", "9:16"], default: "1:1" } } },
    execution_binding: { mode: "atomic", binding_version: "1.0.0", function_ref: "media.image.generate" }, renderer: { renderer_key: "media.generator", renderer_version: "1.0.0", supports_client_generated_output: false },
    cache_allowed: true, reuse_ttl_seconds: 86400, availability_scope: "SYSTEM", project_id: null, namespace: null, deprecated: false, created_at: iso(-260)
  },
  {
    node_type: "image.upscale", definition_version: "1.0.0", title: "图像放大", description: "放大上游图像并保留 Artifact 追溯。", category: "处理", node_kind: "processor",
    ports: [
      { key: "image", label: "输入图像", direction: "input", data_type: "image", required: true, cardinality: "single", connection_type: "data" },
      { key: "image", label: "放大图像", direction: "output", data_type: "image", required: true, cardinality: "single", connection_type: "data", required_for_completion: true, artifact_ready_timeout_seconds: 300 }
    ],
    config_schema: { type: "object", required: ["scale"], properties: { scale: { type: "integer", title: "放大倍数", enum: [2, 4], default: 2 }, sharpen: { type: "boolean", title: "锐化", default: true } } },
    execution_binding: { mode: "atomic", binding_version: "1.0.0", function_ref: "media.image.upscale" }, renderer: { renderer_key: "generic.form", renderer_version: "1.0.0" },
    cache_allowed: true, reuse_ttl_seconds: 86400, availability_scope: "SYSTEM", project_id: null, namespace: null, deprecated: false, created_at: iso(-220)
  },
  {
    node_type: "image.viewer", definition_version: "1.0.0", title: "图像预览", description: "预览上游图像，不创建任务。", category: "输出", node_kind: "viewer",
    ports: [{ key: "image", label: "图像", direction: "input", data_type: "image", required: true, cardinality: "multiple", connection_type: "data" }],
    config_schema: { type: "object", properties: { fit: { type: "string", title: "适配方式", enum: ["contain", "cover"], default: "contain" } } },
    execution_binding: { mode: "passive", binding_version: "1.0.0" }, renderer: { renderer_key: "media.image.viewer", renderer_version: "1.0.0" },
    cache_allowed: false, reuse_ttl_seconds: null, availability_scope: "SYSTEM", project_id: null, namespace: null, deprecated: false, created_at: iso(-180)
  }
];

const demoWorkflowGraph: any = {
  nodes: [
    { node_id: "prompt", node_type: "text.input", definition_version: "1.0.0", position: { x: 80, y: 160 }, config: { text: "电影感产品摄影，柔和轮廓光" }, literal_inputs: {}, ui_state: {} },
    { node_id: "generate", node_type: "image.generate", definition_version: "1.0.0", position: { x: 470, y: 100 }, config: { model: "gpt-image-2", count: 2, aspect_ratio: "1:1" }, literal_inputs: {}, ui_state: {} },
    { node_id: "upscale", node_type: "image.upscale", definition_version: "1.0.0", position: { x: 870, y: 80 }, config: { scale: 2, sharpen: true }, literal_inputs: {}, ui_state: {} },
    { node_id: "preview", node_type: "image.viewer", definition_version: "1.0.0", position: { x: 1260, y: 100 }, config: { fit: "contain" }, literal_inputs: {}, ui_state: {} }
  ],
  edges: [
    { edge_id: "edge-prompt-generate", source_node_id: "prompt", source_port_key: "text", target_node_id: "generate", target_port_key: "prompt", connection_type: "data", order: null, enabled: true },
    { edge_id: "edge-generate-upscale", source_node_id: "generate", source_port_key: "image", target_node_id: "upscale", target_port_key: "image", connection_type: "data", order: 0, enabled: true },
    { edge_id: "edge-upscale-preview", source_node_id: "upscale", source_port_key: "image", target_node_id: "preview", target_port_key: "image", connection_type: "data", order: 0, enabled: true }
  ],
  flows: [{ flow_id: "hero-image", name: "主图生成", entry_node_ids: ["prompt"], output_node_ids: ["preview"], run_policy: {} }],
  groups: [], viewport: { x: 40, y: 120, zoom: 0.78 }
};

const workflowCanvases: any[] = [{
  canvas_id: "canvas-campaign-hero", name: "夏季新品主视觉", description: "生成、放大并预览电商主视觉。", visibility: "PROJECT", draft_graph: structuredClone(demoWorkflowGraph), draft_revision: 7, latest_version: 1, latest_published_version_id: "canvas-version-hero-v1",
  project_id: "default", namespace: "creative", created_by: "demo-user", resource_version: 7, created_at: iso(-240), updated_at: iso(-12)
}];

const workflowCanvasVersions: any[] = [{
  canvas_version_id: "canvas-version-hero-v1", canvas_id: "canvas-campaign-hero", canvas: { canvas_id: "canvas-campaign-hero", name: "夏季新品主视觉", visibility: "PROJECT" }, version: 1,
  graph_snapshot: structuredClone(demoWorkflowGraph), definition_snapshots: structuredClone(workflowNodeDefinitions), input_schema: {}, output_schema: {}, content_digest: "sha256:canvas-hero-v1", execution_template_digest: "sha256:execution-hero-v1",
  workflow_definition_name: "canvas-hero", workflow_definition_version: "1", node_count: 4, edge_count: 3, published_by: "demo-user", published_at: iso(-60)
}];

const workflowCanvasRuns: any[] = [];
const workflowCanvasNodeRuns: Record<string, any[]> = {};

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
        "asset.update",
        "asset.delete",
        "workflow.canvas.read",
        "workflow.canvas.edit",
        "workflow.canvas.publish",
        "workflow.canvas.delete",
        "workflow.run.create",
        "workflow.run.read",
        "workflow.run.cancel",
        "workflow.run.retry",
        "provider.manage",
        "aiapp.provider_capability.read",
        "aiapp.provider_capability.read_diagnostics",
        "aiapp.engine_instance.read",
        "aiapp.engine_instance.manage",
        "aiapp.engine_binding.manage",
        "aiapp.comfyui_workflow.read",
        "aiapp.comfyui_workflow.manage",
        "aiapp.comfyui_workflow.validate",
        "aiapp.comfyui_workflow.convert",
        "aiapp.comfyui_workflow.test",
        "aiapp.application.read",
        "aiapp.application.manage",
        "aiapp.application.run",
        "task.atomic.operate",
        "task.group.operate",
        "task.schedule.manage",
        "task.operation.admin",
        "notification.inbox.read",
        "notification.inbox.manage",
        "notification.preference.read",
        "notification.preference.manage"
      ],
      feature_flags: { ai_chat_system: true, task_dag_workbench: true }
    });
    return true;
  }

  const handledNotifications = await handleNotificationCenterMock(method, url, req, res);
  if (handledNotifications) return true;

  const handledWorkflowCanvas = await handleWorkflowCanvasV17Mock(method, url, req, res);
  if (handledWorkflowCanvas) return true;

  const handledApplicationPlatform = await handleApplicationPlatformV08Mock(method, url, req, res);
  if (handledApplicationPlatform) return true;

  if (path === "/api/v1/atomic-tasks") {
    if (method === "GET") { sendJSON(res, taskList(atomicTasks, url)); return true; }
    if (method === "POST") {
      const body = await readJSON(req); const timestamp = new Date().toISOString();
      const task = { ...body, id: `atomic_${Math.random().toString(36).slice(2, 8)}`, status: "PENDING", progress: 0, current_attempt: 0, resource_version: 1, created_by: "demo-user", created_at: timestamp, updated_at: timestamp };
      atomicTasks.unshift(task); atomicAttempts[task.id] = []; sendJSON(res, task); return true;
    }
  }

  const attemptLogsMatch = path.match(/^\/api\/v1\/atomic-tasks\/([^/]+)\/attempts\/([^/]+)\/logs(?:\/(download))?$/);
  if (method === "GET" && attemptLogsMatch) {
    const taskID = decodeURIComponent(attemptLogsMatch[1]);
    const attemptID = decodeURIComponent(attemptLogsMatch[2]);
    const attempt = (atomicAttempts[taskID] || []).find((item) => item.id === attemptID);
    if (!attempt) { sendJSON(res, taskError("ERR_TASK_ATTEMPT_NOT_FOUND", 140407, "TaskAttempt 不存在或不属于当前 AtomicTask。")); return true; }
    const logs = filterAttemptLogs(attemptLogs[attemptID] || [], url);
    if (attemptLogsMatch[3] === "download") { sendText(res, logs.map((item) => `${item.occurred_at} ${item.level} ${item.source} ${item.message}`).join("\n")); return true; }
    sendJSON(res, { total: logs.length, items: logs, next_cursor: null, previous_cursor: null });
    return true;
  }

  const atomicMatch = path.match(/^\/api\/v1\/atomic-tasks\/([^/]+)(?:\/([^/]+))?$/);
  if (atomicMatch) {
    const task = atomicTasks.find((item) => item.id === decodeURIComponent(atomicMatch[1]));
    if (!task) { sendJSON(res, taskError("ERR_ATOMIC_TASK_NOT_FOUND", 140405, "AtomicTask 不存在或当前调用方不可见。")); return true; }
    const action = atomicMatch[2];
    if (method === "GET" && !action) { sendJSON(res, task); return true; }
    if (method === "GET" && action === "attempts") { sendJSON(res, taskList(atomicAttempts[task.id] || [], url)); return true; }
    if (method === "POST" && action === "cancel") { task.status = "CANCEL_REQUESTED"; task.updated_at = new Date().toISOString(); task.resource_version += 1; sendJSON(res, task); return true; }
    if (method === "POST" && action === "retry") { const retried = retryResource(task, "atomic"); atomicTasks.unshift(retried); atomicAttempts[retried.id] = []; sendJSON(res, retried); return true; }
  }

  if (path === "/api/v1/task-groups") {
    if (method === "GET") { sendJSON(res, taskList(taskGroups, url)); return true; }
    if (method === "POST") { const body = await readJSON(req); const group = createGroupResource(body, "group"); taskGroups.unshift(group); sendJSON(res, group); return true; }
  }
  const groupMatch = path.match(/^\/api\/v1\/task-groups\/([^/]+)(?:\/([^/]+))?$/);
  if (groupMatch) {
    const group = taskGroups.find((item) => item.id === decodeURIComponent(groupMatch[1]));
    if (!group) { sendJSON(res, taskError("ERR_TASK_GROUP_NOT_FOUND", 140408, "TaskGroup 不存在或当前调用方不可见。")); return true; }
    const action = groupMatch[2];
    if (method === "GET" && !action) { sendJSON(res, group); return true; }
    if (method === "GET" && action === "tasks") { sendJSON(res, taskList(groupChildren(group), url)); return true; }
    if (method === "POST" && action === "cancel") { group.status = "CANCEL_REQUESTED"; group.updated_at = new Date().toISOString(); sendJSON(res, group); return true; }
    if (method === "POST" && action === "retry") { const retried = retryResource(group, "group"); taskGroups.unshift(retried); sendJSON(res, retried); return true; }
  }

  if (path === "/api/v1/dag-task-groups") {
    if (method === "GET") { sendJSON(res, taskList(dagTaskGroups, url)); return true; }
    if (method === "POST") { const body = await readJSON(req); const dag = createGroupResource(body, "dag"); dagTaskGroups.unshift(dag); sendJSON(res, dag); return true; }
  }
  const dagMatch = path.match(/^\/api\/v1\/dag-task-groups\/([^/]+)(?:\/([^/]+))?$/);
  if (dagMatch) {
    const dag = dagTaskGroups.find((item) => item.id === decodeURIComponent(dagMatch[1]));
    if (!dag) { sendJSON(res, taskError("ERR_DAG_TASK_GROUP_NOT_FOUND", 140409, "DAGTaskGroup 不存在或当前调用方不可见。")); return true; }
    const action = dagMatch[2];
    if (method === "GET" && !action) { sendJSON(res, dag); return true; }
    if (method === "GET" && action === "tasks") { sendJSON(res, taskList(groupChildren(dag), url)); return true; }
    if (method === "GET" && action === "events") { sendJSON(res, taskList(filterDAGEvents(dagEvents[dag.id] || [], url), url)); return true; }
    if (method === "GET" && action === "timeline") { sendJSON(res, taskList(filterDAGTimeline(dagTimelines[dag.id] || [], url), url)); return true; }
    if (method === "POST" && action === "cancel") { dag.status = "CANCEL_REQUESTED"; dag.updated_at = new Date().toISOString(); sendJSON(res, dag); return true; }
    if (method === "POST" && action === "retry") { const retried = retryResource(dag, "dag"); dagTaskGroups.unshift(retried); sendJSON(res, retried); return true; }
  }

  if (path === "/api/v1/task-schedules") {
    if (method === "GET") { sendJSON(res, taskList(taskSchedules, url)); return true; }
    if (method === "POST") { const body = await readJSON(req); const timestamp = new Date().toISOString(); const schedule = { ...body, id: `schedule_${Math.random().toString(36).slice(2, 8)}`, status: "ACTIVE", summary: { total_triggered: 0, running: 0, success: 0, failed: 0, canceled: 0, skipped_overlap: 0 }, resource_version: 1, created_at: timestamp, updated_at: timestamp }; taskSchedules.unshift(schedule); scheduleExecutions[schedule.id] = []; sendJSON(res, schedule); return true; }
  }
  const scheduleMatch = path.match(/^\/api\/v1\/task-schedules\/([^/]+)(?:\/([^/]+))?$/);
  if (scheduleMatch) {
    const schedule = taskSchedules.find((item) => item.id === decodeURIComponent(scheduleMatch[1]));
    if (!schedule) { sendJSON(res, taskError("ERR_TASK_SCHEDULE_NOT_FOUND", 141401, "TaskSchedule 不存在或当前调用方不可见。")); return true; }
    const action = scheduleMatch[2];
    if (method === "GET" && !action) { sendJSON(res, schedule); return true; }
    if (method === "PATCH" && !action) { Object.assign(schedule, await readJSON(req), { updated_at: new Date().toISOString(), resource_version: schedule.resource_version + 1 }); sendJSON(res, schedule); return true; }
    if (method === "DELETE" && !action) { schedule.status = "DELETED"; schedule.updated_at = new Date().toISOString(); schedule.resource_version += 1; sendJSON(res, { success: true }); return true; }
    if (method === "GET" && action === "executions") { sendJSON(res, taskList(scheduleExecutions[schedule.id] || [], url)); return true; }
    if (method === "GET" && action === "reconcile-state" && schedule.execution_mode === "RECONCILE") {
      const executions = scheduleExecutions[schedule.id] || [];
      const latest = executions[0];
      const latestSummary = latest?.reconcile_summary;
      const completedAt = latest?.completed_at || latest?.triggered_at || schedule.updated_at;
      sendJSON(res, {
        schedule_id: schedule.id,
        last_started_at: latest?.triggered_at,
        last_completed_at: latest?.completed_at,
        last_summary: latestSummary,
        checkpoint_age_seconds: Math.max(0, Math.floor((Date.now() - Date.parse(completedAt)) / 1000)),
        consecutive_failures: latest?.status === "FAILED" || latest?.status === "TRIGGER_FAILED" ? 1 : 0,
        total_runs: schedule.summary?.total_triggered || executions.length,
        total_scanned: executions.reduce((total, execution) => total + (execution.reconcile_summary?.scanned || 0), 0),
        total_findings: executions.reduce((total, execution) => total + (execution.reconcile_summary?.findings || 0), 0),
        total_actions_created: executions.reduce((total, execution) => total + (execution.reconcile_summary?.actions_created || 0), 0),
        resource_version: schedule.resource_version,
        updated_at: schedule.updated_at
      });
      return true;
    }
    if (method === "POST" && action === "pause") { schedule.status = "PAUSED"; schedule.updated_at = new Date().toISOString(); schedule.resource_version += 1; sendJSON(res, schedule); return true; }
    if (method === "POST" && action === "resume") { schedule.status = "ACTIVE"; schedule.updated_at = new Date().toISOString(); schedule.resource_version += 1; sendJSON(res, schedule); return true; }
    if (method === "POST" && action === "run" && (schedule.status === "ACTIVE" || schedule.status === "PAUSED")) {
      const body = await readJSON(req);
      const executions = scheduleExecutions[schedule.id] || (scheduleExecutions[schedule.id] = []);
      const existing = executions.find((execution) => execution.trigger_source === "MANUAL" && execution.idempotency_key === body.idempotency_key);
      if (existing) { sendJSON(res, existing); return true; }
      const timestamp = new Date().toISOString();
      const active = executions.some((execution) => execution.status === "TRIGGERED" || execution.status === "RUNNING");
      const execution = {
        id: `schedule_exec_${Math.random().toString(36).slice(2, 8)}`,
        schedule_id: schedule.id,
        schedule: { id: schedule.id, name: schedule.name, name_i18n: schedule.name_i18n, status: schedule.status },
        execution_mode: schedule.execution_mode,
        trigger_source: "MANUAL",
        triggered_by: "demo-user",
        idempotency_key: body.idempotency_key,
        scheduled_at: timestamp,
        triggered_at: timestamp,
        target_type: schedule.target?.type,
        target_summary: schedule.target_summary,
        status: active ? "SKIPPED_OVERLAP" : "TRIGGERED",
        reason: active ? "previous schedule execution is still active" : undefined,
        completed_at: active ? timestamp : undefined,
        created_at: timestamp
      };
      executions.unshift(execution);
      schedule.summary.total_triggered += 1;
      if (active) schedule.summary.skipped_overlap += 1;
      else schedule.summary.running += 1;
      schedule.last_execution = execution;
      sendJSON(res, execution);
      return true;
    }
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

  return false;
}

async function handleWorkflowCanvasV17Mock(method: string, url: URL, req: IncomingMessage, res: ServerResponse) {
  const path = url.pathname;
  if (method === "GET" && path === "/api/v1/node-definitions") {
    const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
    const items = workflowNodeDefinitions.filter((definition) => !keyword || `${definition.title} ${definition.node_type} ${definition.category}`.toLowerCase().includes(keyword)).map((definition) => ({
      node_type: definition.node_type, definition_version: definition.definition_version, title: definition.title, description: definition.description, category: definition.category, node_kind: definition.node_kind,
      execution_mode: definition.execution_binding.mode, renderer_key: definition.renderer?.renderer_key || null, availability_scope: definition.availability_scope, deprecated: definition.deprecated, created_at: definition.created_at
    }));
    sendJSON(res, { total: items.length, items }); return true;
  }
  const definitionMatch = path.match(/^\/api\/v1\/node-definitions\/([^/]+)\/versions\/([^/]+)$/);
  if (method === "GET" && definitionMatch) {
    const definition = workflowNodeDefinitions.find((item) => item.node_type === decodeURIComponent(definitionMatch[1]) && item.definition_version === decodeURIComponent(definitionMatch[2]));
    sendJSON(res, definition || newError("ERR_CANVAS_NODE_DEFINITION_NOT_FOUND", 160101, "节点定义不存在或不可见。"), definition ? 200 : 404); return true;
  }
  if (path === "/api/v1/canvases") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const visibility = url.searchParams.get("visibility");
      const pageNum = Number(url.searchParams.get("page_num") || 0); const pageSize = Number(url.searchParams.get("page_size") || 20);
      const filtered = workflowCanvases.filter((canvas) => (!keyword || `${canvas.name} ${canvas.description}`.toLowerCase().includes(keyword)) && (!visibility || canvas.visibility === visibility));
      const items = filtered.slice(pageNum * pageSize, (pageNum + 1) * pageSize).map(({ draft_graph, resource_version, ...item }) => item);
      sendJSON(res, { total: filtered.length, items }); return true;
    }
    if (method === "POST") {
      const body = await readJSON(req); const timestamp = new Date().toISOString();
      const canvas = { canvas_id: `canvas-${Math.random().toString(36).slice(2, 9)}`, name: body.name, description: body.description || "", visibility: body.visibility, draft_graph: body.draft_graph || { nodes: [], edges: [], flows: [], groups: [], viewport: {} }, draft_revision: 1, latest_version: 0, latest_published_version_id: null, project_id: "default", namespace: "creative", created_by: "demo-user", resource_version: 1, created_at: timestamp, updated_at: timestamp };
      workflowCanvases.unshift(canvas); sendJSON(res, canvas); return true;
    }
  }
  const canvasMatch = path.match(/^\/api\/v1\/canvases\/([^/]+)(?:\/(validate|publish|versions))?$/);
  if (canvasMatch) {
    const canvas = workflowCanvases.find((item) => item.canvas_id === decodeURIComponent(canvasMatch[1]));
    if (!canvas) { sendJSON(res, newError("ERR_CANVAS_NOT_FOUND", 160201, "Canvas 不存在或不可见。"), 404); return true; }
    const action = canvasMatch[2];
    if (method === "GET" && !action) { sendJSON(res, canvas); return true; }
    if (method === "PATCH" && !action) {
      const body = await readJSON(req);
      if (body.expected_draft_revision !== canvas.draft_revision) { sendJSON(res, { ...newError("ERR_CANVAS_DRAFT_REVISION_CONFLICT", 160203, "草稿 revision 已推进。"), data: { current_revision: canvas.draft_revision } }, 409); return true; }
      if (body.draft_graph) canvas.draft_graph = body.draft_graph;
      if (body.name !== undefined) canvas.name = body.name;
      if (body.description !== undefined) canvas.description = body.description;
      if (body.visibility !== undefined) canvas.visibility = body.visibility;
      canvas.draft_revision += 1; canvas.resource_version += 1; canvas.updated_at = new Date().toISOString(); sendJSON(res, canvas); return true;
    }
    if (method === "DELETE" && !action) { workflowCanvases.splice(workflowCanvases.indexOf(canvas), 1); sendJSON(res, { success: true }); return true; }
    if (method === "POST" && action === "validate") {
      const body = await readJSON(req); const issues = body.expected_draft_revision === canvas.draft_revision ? [] : [{ code: "CANVAS_DRAFT_REVISION_CONFLICT", severity: "error", message: "草稿 revision 已推进。" }];
      sendJSON(res, { valid: issues.length === 0, issues, node_count: canvas.draft_graph.nodes.length, edge_count: canvas.draft_graph.edges.length, content_digest: `sha256:draft-${canvas.draft_revision}` }); return true;
    }
    if (method === "POST" && action === "publish") {
      const body = await readJSON(req);
      if (body.expected_draft_revision !== canvas.draft_revision) { sendJSON(res, newError("ERR_CANVAS_DRAFT_REVISION_CONFLICT", 160203, "草稿 revision 已推进。"), 409); return true; }
      const versionNo = canvas.latest_version + 1; const publishedAt = new Date().toISOString();
      const version = { canvas_version_id: `canvas-version-${canvas.canvas_id}-${versionNo}`, canvas_id: canvas.canvas_id, canvas: { canvas_id: canvas.canvas_id, name: canvas.name, visibility: canvas.visibility }, version: versionNo, graph_snapshot: structuredClone(canvas.draft_graph), definition_snapshots: structuredClone(workflowNodeDefinitions), input_schema: {}, output_schema: {}, content_digest: `sha256:${canvas.canvas_id}-${versionNo}`, execution_template_digest: `sha256:execution-${canvas.canvas_id}-${versionNo}`, workflow_definition_name: `canvas-${canvas.canvas_id}`, workflow_definition_version: String(versionNo), node_count: canvas.draft_graph.nodes.length, edge_count: canvas.draft_graph.edges.length, published_by: "demo-user", published_at: publishedAt };
      workflowCanvasVersions.unshift(version); canvas.latest_version = versionNo; canvas.latest_published_version_id = version.canvas_version_id; canvas.updated_at = publishedAt; sendJSON(res, version); return true;
    }
    if (method === "GET" && action === "versions") {
      const items = workflowCanvasVersions.filter((version) => version.canvas_id === canvas.canvas_id).map(({ graph_snapshot, definition_snapshots, input_schema, output_schema, workflow_definition_name, workflow_definition_version, ...item }) => item);
      sendJSON(res, { total: items.length, items }); return true;
    }
  }
  const versionMatch = path.match(/^\/api\/v1\/canvas-versions\/([^/]+)(?:\/(validate-run))?$/);
  if (versionMatch) {
    const version = workflowCanvasVersions.find((item) => item.canvas_version_id === decodeURIComponent(versionMatch[1]));
    if (!version) { sendJSON(res, newError("ERR_CANVAS_VERSION_NOT_FOUND", 160301, "CanvasVersion 不存在或不可见。"), 404); return true; }
    if (method === "GET" && !versionMatch[2]) { sendJSON(res, version); return true; }
    if (method === "POST" && versionMatch[2] === "validate-run") {
      const body = await readJSON(req); const selected = body.scope?.mode === "all" ? version.node_count : Math.max(1, (body.scope?.node_ids || body.scope?.flow_ids || []).length);
      sendJSON(res, { valid: true, issues: [], node_count: version.node_count, edge_count: version.edge_count, selected_node_count: selected, executable_task_count: Math.max(1, selected - 1), reused_node_count: 0, flow_count: body.scope?.mode === "flows" ? body.scope.flow_ids.length : version.graph_snapshot.flows.length, execution_plan_digest: `sha256:plan-${Date.now()}` }); return true;
    }
  }
  if (path === "/api/v1/canvas-runs") {
    if (method === "GET") {
      const canvasId = url.searchParams.get("canvas_id"); const items = workflowCanvasRuns.filter((run) => !canvasId || run.canvas_id === canvasId);
      sendJSON(res, { total: items.length, items }); return true;
    }
    if (method === "POST") {
      const body = await readJSON(req); const version = workflowCanvasVersions.find((item) => item.canvas_version_id === body.canvas_version_id);
      if (!version) { sendJSON(res, newError("ERR_CANVAS_VERSION_NOT_FOUND", 160301, "CanvasVersion 不存在或不可见。"), 404); return true; }
      const timestamp = new Date().toISOString(); const runId = `canvas-run-${Math.random().toString(36).slice(2, 9)}`;
      const selectedFlows = body.scope.mode === "flows" ? version.graph_snapshot.flows.filter((flow: any) => body.scope.flow_ids.includes(flow.flow_id)) : version.graph_snapshot.flows;
      const flowRuns = selectedFlows.map((flow: any) => ({ canvas_flow_run_id: `${runId}-${flow.flow_id}`, canvas_run_id: runId, flow_id: flow.flow_id, name: flow.name, execution_keys: version.graph_snapshot.nodes.map((node: any) => node.node_id), status: "RUNNING", progress: .18, summary: { progress: .18, total: version.node_count, completed: 1, success: 1, failed: 0, canceled: 0, skipped: 0, running: 1, warnings: 0 }, result_summary: {}, warnings: [], aggregate_version: 2, created_at: timestamp, updated_at: timestamp, finished_at: null }));
      const run = { canvas_run_id: runId, canvas_id: version.canvas_id, canvas: version.canvas, canvas_version_id: version.canvas_version_id, canvas_version: { canvas_version_id: version.canvas_version_id, canvas_id: version.canvas_id, version: version.version, content_digest: version.content_digest, published_at: version.published_at }, idempotency_key: body.idempotency_key, request_digest: `sha256:${body.idempotency_key}`, input_snapshot: body.runtime_inputs, scope: body.scope, run_policy: body.run_policy, execution_plan_digest: `sha256:plan-${runId}`, dag_task_group_id: `dag-${runId}`, dag_task_group: { dag_task_group_id: `dag-${runId}`, name: version.canvas.name, status: "RUNNING", progress: .18 }, task_creation_status: "CREATED", task_creation_attempts: 1, status: "RUNNING", progress: .18, summary: { progress: .18, total: version.node_count, completed: 1, success: 1, failed: 0, canceled: 0, skipped: 0, running: 1, warnings: 0 }, result_summary: {}, warnings: [], last_error: null, flow_runs: flowRuns, retry_of_canvas_run_id: null, retry_of_canvas_run: null, retry_intent: null, aggregate_version: 2, project_id: "default", namespace: "creative", created_by: "demo-user", created_at: timestamp, updated_at: timestamp, started_at: timestamp, finished_at: null };
      const runNodes = version.graph_snapshot.nodes.map((node: any, index: number) => ({ canvas_node_run_id: `${runId}-${node.node_id}`, canvas_run_id: runId, node_id: node.node_id, execution_key: node.node_id, node_type: node.node_type, definition_version: node.definition_version, flow_ids: selectedFlows.map((flow: any) => flow.flow_id), execution_fingerprint: `sha256:${runId}-${node.node_id}`, result_mode: index === 0 || node.node_type.includes("viewer") ? "passive" : "executed", status: index === 0 ? "SUCCESS" : index === 1 ? "RUNNING" : "BLOCKED", status_reason: index > 1 ? "waiting_dependencies" : null, progress: index === 0 ? 1 : index === 1 ? .42 : 0, output_count: index === 0 ? 1 : 0, task_count: index === 0 || node.node_type.includes("viewer") ? 0 : 1, warnings: [], last_error: null, reuse_source: null, aggregate_version: index === 0 ? 2 : 1, created_at: timestamp, updated_at: timestamp, started_at: index < 2 ? timestamp : null, finished_at: index === 0 ? timestamp : null }));
      workflowCanvasRuns.unshift(run); workflowCanvasNodeRuns[runId] = runNodes; sendJSON(res, run); return true;
    }
  }
  const runMatch = path.match(/^\/api\/v1\/canvas-runs\/([^/]+)(?:\/(flows|nodes|cancel|retry))?$/);
  if (runMatch) {
    const run = workflowCanvasRuns.find((item) => item.canvas_run_id === decodeURIComponent(runMatch[1]));
    if (!run) { sendJSON(res, newError("ERR_CANVAS_RUN_NOT_FOUND", 160401, "CanvasRun 不存在或不可见。"), 404); return true; }
    const action = runMatch[2];
    if (method === "GET" && !action) { sendJSON(res, run); return true; }
    if (method === "GET" && action === "flows") { sendJSON(res, { total: run.flow_runs.length, items: run.flow_runs }); return true; }
    if (method === "GET" && action === "nodes") { const items = workflowCanvasNodeRuns[run.canvas_run_id] || []; sendJSON(res, { total: items.length, items }); return true; }
    if (method === "POST" && action === "cancel") { run.status = "CANCELED"; run.dag_task_group.status = "CANCELED"; run.updated_at = new Date().toISOString(); run.finished_at = run.updated_at; run.aggregate_version += 1; (workflowCanvasNodeRuns[run.canvas_run_id] || []).forEach((node) => { if (!["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"].includes(node.status)) node.status = "CANCELED"; }); sendJSON(res, run); return true; }
  }
  const nodeRunMatch = path.match(/^\/api\/v1\/canvas-node-runs\/([^/]+)$/);
  if (method === "GET" && nodeRunMatch) {
    const nodeRun = Object.values(workflowCanvasNodeRuns).flat().find((item) => item.canvas_node_run_id === decodeURIComponent(nodeRunMatch[1]));
    if (!nodeRun) { sendJSON(res, newError("ERR_CANVAS_NODE_RUN_NOT_FOUND", 160501, "CanvasNodeRun 不存在或不可见。"), 404); return true; }
    sendJSON(res, { ...nodeRun, task_bindings: nodeRun.task_count ? [{ binding_id: `binding-${nodeRun.canvas_node_run_id}`, dag_task_group_id: `dag-${nodeRun.canvas_run_id}`, atomic_task_id: `task-${nodeRun.canvas_node_run_id}`, atomic_task: { atomic_task_id: `task-${nodeRun.canvas_node_run_id}`, name: nodeRun.node_type, status: nodeRun.status, progress: nodeRun.progress, function_ref: `mock.${nodeRun.node_type}`, resource_version: 1 }, task_child_key: nodeRun.execution_key, binding_role: "primary", shard_key: null, shard_index: null, task_resource_version: 1 }] : [], output_bindings: [] }); return true;
  }
  return false;
}

async function handleApplicationPlatformV08Mock(method: string, url: URL, req: IncomingMessage, res: ServerResponse) {
  const path = url.pathname;

  if (method === "GET" && path === "/api/v1/provider-capabilities") {
    const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
    const engineType = url.searchParams.get("application_engine_type_id");
    const availability = url.searchParams.get("availability");
    const items = newProviderCapabilities.filter((item) =>
      (!keyword || `${item.id} ${item.name}`.toLowerCase().includes(keyword)) &&
      (!engineType || item.application_engine_type_id === engineType) &&
      (!availability || item.availability === availability)
    );
    sendJSON(res, newList(items, { registry_status: "ready" }));
    return true;
  }

  const providerCapabilityMatch = path.match(/^\/api\/v1\/provider-capabilities\/([^/]+)$/);
  if (method === "GET" && providerCapabilityMatch) {
    const capability = newProviderCapabilities.find((item) => item.id === decodeURIComponent(providerCapabilityMatch[1]));
    sendJSON(res, capability || newError("ERR_AIAPP_PROVIDER_CAPABILITY_NOT_FOUND", 130230, "ProviderCapability 不存在或不可见。"));
    return true;
  }

  if (method === "GET" && path === "/api/v1/application-engine-types") {
    sendJSON(res, newList(newEngineTypes));
    return true;
  }

  if (path === "/api/v1/comfyui-workflows") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const items = newComfyUIWorkflows.filter((item) =>
        (!keyword || `${item.id} ${item.name}`.toLowerCase().includes(keyword))
      );
      sendJSON(res, newList(items));
      return true;
    }
    if (method === "POST") {
      const now = new Date().toISOString();
      const workflow = { ...newComfyUIWorkflows[0], id: `workflow_${Math.random().toString(36).slice(2, 8)}`, name: "新导入工作流", source_type: "api_workflow", api_conversion_status: "ready", created_at: now, updated_at: now, resource_version: 1 };
      newComfyUIWorkflows.unshift(workflow);
      sendJSON(res, { workflow, duplicate_content: false, duplicate_workflow_ids: [] });
      return true;
    }
  }

  const workflowValidationDetailMatch = path.match(/^\/api\/v1\/comfyui-workflow-validations\/([^/]+)$/);
  if (method === "GET" && workflowValidationDetailMatch) {
    const validation = newWorkflowValidations.find((item) => item.id === decodeURIComponent(workflowValidationDetailMatch[1]));
    sendJSON(res, validation || newError("ERR_AIAPP_COMFYUI_VALIDATION_NOT_FOUND", 131227, "兼容性校验记录不存在。"));
    return true;
  }

  const workflowTestRunMatch = path.match(/^\/api\/v1\/comfyui-workflow-test-runs\/([^/]+)(?:\/(cancel))?$/);
  if (workflowTestRunMatch) {
    const run = newWorkflowTestRuns.find((item) => item.id === decodeURIComponent(workflowTestRunMatch[1]));
    if (!run) {
      sendJSON(res, newError("ERR_AIAPP_COMFYUI_TEST_RUN_NOT_FOUND", 131229, "试运行记录不存在。"));
      return true;
    }
    if (method === "GET" && !workflowTestRunMatch[2]) { sendJSON(res, run); return true; }
    if (method === "POST" && workflowTestRunMatch[2] === "cancel") {
      run.status = "CANCELED"; run.current_step = null; run.updated_at = new Date().toISOString(); run.resource_version += 1;
      sendJSON(res, run); return true;
    }
  }

  const workflowMatch = path.match(/^\/api\/v1\/comfyui-workflows\/([^/]+)(?:\/([^/]+))?$/);
  if (workflowMatch) {
    const workflow = newComfyUIWorkflows.find((item) => item.id === decodeURIComponent(workflowMatch[1]));
    if (!workflow) {
      sendJSON(res, newError("ERR_AIAPP_COMFYUI_WORKFLOW_NOT_FOUND", 131225, "ComfyUI 工作流不存在或不可见。"));
      return true;
    }
    const action = workflowMatch[2];
    if (method === "GET" && !action) { sendJSON(res, workflow); return true; }
    if (method === "PATCH" && !action) {
      const body = await readJSON(req);
      Object.assign(workflow, body, { updated_at: new Date().toISOString(), resource_version: workflow.resource_version + 1 });
      sendJSON(res, workflow);
      return true;
    }
    if (method === "GET" && ["nodes", "input-candidates", "output-candidates", "dependencies"].includes(action || "")) {
      const engineID = url.searchParams.get("engine_instance_id");
      const engine = newEngineInstances.find((item) => item.id === engineID);
      if (!engineID || !engine || engine.application_engine_type_id !== "comfyui" || !engine.object_info_available || engine.object_info_stale) {
        sendJSON(res, newError("ERR_AIAPP_COMFYUI_OBJECT_INFO_UNAVAILABLE", 131222, "指定 ComfyUI 实例不存在可用的当前 object_info，或目录已超过 48 小时。"));
        return true;
      }
      if (action === "nodes") sendJSON(res, newList(newWorkflowNodes));
      if (action === "input-candidates") sendJSON(res, newList(newWorkflowInputs));
      if (action === "output-candidates") sendJSON(res, newList(newWorkflowOutputs));
      if (action === "dependencies") sendJSON(res, newList(newWorkflowDependencies[workflow.id] || []));
      return true;
    }
    if (method === "POST" && action === "convert-to-api-workflow") {
      const body = await readJSON(req);
      const engine = newEngineInstances.find((item) => item.id === body.engine_instance_id);
      if (!engine || getComfyEngineDisabledReasonMock(engine)) {
        sendJSON(res, newError("ERR_AIAPP_COMFYUI_OBJECT_INFO_UNAVAILABLE", 131222, "指定 ComfyUI 实例不存在可用的当前 object_info，或目录已超过 48 小时。"));
        return true;
      }
      workflow.api_conversion_status = "ready";
      workflow.api_workflow = { "3": { class_type: "KSampler", inputs: { seed: 42 } } };
      workflow.api_workflow_checksum = `sha256:${"b".repeat(64)}`;
      workflow.updated_at = new Date().toISOString();
      workflow.resource_version += 1;
      sendJSON(res, workflow);
      return true;
    }
    if (action === "test-runs") {
      if (method === "GET") {
        const detail = url.searchParams.get("detail") === "true";
        const items = newWorkflowTestRuns.filter((item) => item.workflow_id === workflow.id).map((item) => detail ? item : { ...item, parameter_snapshot: null, output_snapshot: null, steps: null, outputs: null });
        sendJSON(res, newList(items)); return true;
      }
      if (method === "POST") {
        const body = await readJSON(req); const now = new Date().toISOString();
        const existing = newWorkflowTestRuns.find((item) => item.idempotency_key === body.idempotency_key);
        if (existing) { sendJSON(res, existing); return true; }
        const engine = newEngineInstances.find((item) => item.id === body.engine_instance_id);
        const run = {
          id: `workflow_test_${Math.random().toString(36).slice(2, 8)}`,
          name: `${workflow.name} 试运行`, workflow_id: workflow.id, owner_user_id: "demo-user",
          engine_instance_id: body.engine_instance_id, workflow_validation_id: "validation_portrait_local",
          engine_instance_snapshot: { id: body.engine_instance_id, name: engine?.name || body.engine_instance_id, region: engine?.region || null },
          parameter_override_count: body.parameters.length, parameter_snapshot: body.parameters,
          output_snapshot: body.outputs,
          dag_task_group_id: `dag_${Math.random().toString(36).slice(2, 8)}`, external_job_id: null,
          idempotency_key: body.idempotency_key, task_creation_status: "created", task_creation_failure: null,
          status: "PENDING", progress: 0, current_step: "submit", failure_summary: null,
          steps: [
            { key: "submit", label: "提交工作流", status: "PENDING", progress: 0, queue_position: null },
            { key: "poll", label: "等待执行", status: "BLOCKED", progress: 0, queue_position: null },
            { key: "collect_preview", label: "收集预览", status: "BLOCKED", progress: 0, queue_position: null }
          ],
          outputs: [], created_at: now, updated_at: now, resource_version: 1
        };
        newWorkflowTestRuns.unshift(run); sendJSON(res, run); return true;
      }
    }
    if (action === "validations") {
      if (method === "GET") { sendJSON(res, newList(newWorkflowValidations.filter((item) => item.workflow_id === workflow.id))); return true; }
      if (method === "POST") {
        const body = await readJSON(req); const now = new Date().toISOString();
        const validation = { ...newWorkflowValidations[0], id: `validation_${Math.random().toString(36).slice(2, 8)}`, workflow_id: workflow.id, engine_instance_id: body.engine_instance_id, validated_at: now, created_at: now, updated_at: now };
        newWorkflowValidations.unshift(validation); workflow.updated_at = now;
        sendJSON(res, validation); return true;
      }
    }
    if (method === "POST" && action === "convert-to-application-template") {
      const body = await readJSON(req); const now = new Date().toISOString();
      const existing = newWorkflowConversionResults.get(body.idempotency_key);
      if (existing) {
        if (existing.workflowID !== workflow.id) { sendJSON(res, newError("ERR_AIAPP_COMFYUI_CONVERSION_IDEMPOTENCY_CONFLICT", 131231, "转换幂等键已被其他工作流使用。")); return true; }
        sendJSON(res, existing.result); return true;
      }
      const engine = newEngineInstances.find((item) => item.id === body.engine_instance_id);
      if (getComfyEngineDisabledReasonMock(engine)) { sendJSON(res, newError("ERR_AIAPP_COMFYUI_OBJECT_INFO_UNAVAILABLE", 131222, "所选 ComfyUI 引擎不可用于转换。")); return true; }
      if (!(body.capability_definition_id in newEngineTypes.find((item) => item.id === "comfyui").operation_executors)) { sendJSON(res, newError("ERR_AIAPP_COMFYUI_TEMPLATE_CONTRACT_INVALID", 131229, "能力不属于 ComfyUI 引擎。")); return true; }
      const template = { id: `tmpl_${Math.random().toString(36).slice(2, 8)}`, name: body.name, description: body.description, capability_definition_id: body.capability_definition_id, capability_source_type: "comfyui_workflow", current_version_id: null, created_at: now, updated_at: now, resource_version: 1 };
      const version = { id: `tmplver_${Math.random().toString(36).slice(2, 8)}`, application_template_id: template.id, version: 1, status: "draft", capability_source_type: "comfyui_workflow", source_revision: workflow.source_checksum, workflow_contract_revision: `sha256:${"f".repeat(64)}`, source_comfyui_workflow_id: workflow.id, template_contract: body.template_contract, comfyui_api_workflow: workflow.api_workflow, created_at: now, updated_at: now, resource_version: 1 };
      template.current_version_id = version.id; newTemplates.unshift(template); newTemplateVersions.unshift(version);
      const result = { workflow_id: workflow.id, application_template: template, application_template_version: version, workflow_contract_revision: version.workflow_contract_revision };
      newWorkflowConversionResults.set(body.idempotency_key, { workflowID: workflow.id, result });
      sendJSON(res, result);
      return true;
    }
  }

  if (path === "/api/v1/engine-instances") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const engineType = url.searchParams.get("application_engine_type_id");
      const health = url.searchParams.get("health_status");
      const items = newEngineInstances.filter((item) =>
        (!keyword || `${item.id} ${item.name}`.toLowerCase().includes(keyword)) &&
        (!engineType || item.application_engine_type_id === engineType) &&
        (!health || item.health_status === health)
      );
      sendJSON(res, newList(items));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      const now = new Date().toISOString();
      const isComfyUI = body.application_engine_type_id === "comfyui";
      const engine = { id: `engine_${Math.random().toString(36).slice(2, 8)}`, health_status: "unknown", unhealthy_reason: "", object_info_available: false, object_info_refreshed_at: null, object_info_stale: isComfyUI, created_at: now, updated_at: now, resource_version: 1, ...body };
      newEngineInstances.unshift(engine);
      if (isComfyUI) {
        newEngineBindings.unshift({
          id: `binding_${Math.random().toString(36).slice(2, 8)}`,
          name: "ComfyUI 系统运行时",
          engine_instance_id: engine.id,
          provider_capability_id: "comfyui-workflow-runtime",
          provider_capability_revision: "2026-07-24.1",
          enabled: true,
          effective_status: "available",
          restrictions: {},
          system_managed: true,
          created_at: now,
          updated_at: now,
          resource_version: 1
        });
      }
      sendJSON(res, engine);
      return true;
    }
  }

  const objectInfoMatch = path.match(/^\/api\/v1\/engine-instances\/([^/]+)\/object-info(?:\/(refresh))?$/);
  if (objectInfoMatch) {
    const engine = newEngineInstances.find((item) => item.id === decodeURIComponent(objectInfoMatch[1]));
    if (!engine) {
      sendJSON(res, newError("ERR_AIAPP_ENGINE_INSTANCE_NOT_FOUND", 130420, "引擎实例不存在或不可见。"));
      return true;
    }
    if (engine.application_engine_type_id !== "comfyui") {
      sendJSON(res, newError("ERR_AIAPP_COMFYUI_ENGINE_TYPE_INVALID", 131221, "指定 EngineInstance 不是 ComfyUI 类型。"));
      return true;
    }
    if (method === "GET" && !objectInfoMatch[2]) {
      if (!engine.object_info_available) {
        sendJSON(res, newError("ERR_AIAPP_COMFYUI_OBJECT_INFO_UNAVAILABLE", 131222, "指定 ComfyUI 实例不存在当前 object_info。"));
      } else {
        sendJSON(res, { engine_instance_id: engine.id, available: true, stale: engine.object_info_stale, comfyui_version: "0.3.44", refreshed_at: engine.object_info_refreshed_at, object_info: newComfyUIObjectInfo });
      }
      return true;
    }
    if (method === "POST" && objectInfoMatch[2] === "refresh") {
      if (!engine.enabled || engine.health_status !== "online") {
        sendJSON(res, newError("ERR_AIAPP_COMFYUI_OBJECT_INFO_REFRESH_NOT_ALLOWED", 131243, "只有已启用且健康在线的 ComfyUI 实例可以刷新 object_info。"));
      } else {
        engine.object_info_available = true;
        engine.object_info_stale = false;
        engine.object_info_refreshed_at = new Date().toISOString();
        sendJSON(res, { engine_instance_id: engine.id, available: true, stale: false, comfyui_version: "0.3.44", refreshed_at: engine.object_info_refreshed_at });
      }
      return true;
    }
  }

  const engineMatch = path.match(/^\/api\/v1\/engine-instances\/([^/]+)(?:\/([^/]+))?$/);
  if (engineMatch) {
    const engine = newEngineInstances.find((item) => item.id === decodeURIComponent(engineMatch[1]));
    if (!engine) {
      sendJSON(res, newError("ERR_AIAPP_ENGINE_INSTANCE_NOT_FOUND", 130420, "引擎实例不存在或不可见。"));
      return true;
    }
    const action = engineMatch[2];
    if (method === "GET" && !action) {
      sendJSON(res, engine);
      return true;
    }
    if (method === "PATCH" && !action) {
      const body = await readJSON(req);
      Object.assign(engine, body, { updated_at: new Date().toISOString(), resource_version: engine.resource_version + 1 });
      sendJSON(res, engine);
      return true;
    }
    if (method === "DELETE" && !action) {
      newEngineInstances.splice(newEngineInstances.indexOf(engine), 1);
      for (let index = newEngineBindings.length - 1; index >= 0; index -= 1) {
        if (newEngineBindings[index].engine_instance_id === engine.id) newEngineBindings.splice(index, 1);
      }
      sendJSON(res, { deleted: true });
      return true;
    }
    if (method === "POST" && action === "health-check") {
      engine.health_status = "online";
      engine.last_health_check_at = new Date().toISOString();
      engine.updated_at = engine.last_health_check_at;
      sendJSON(res, { engine_instance_id: engine.id, health_status: engine.health_status, checked_at: engine.last_health_check_at });
      return true;
    }
  }

  if (path === "/api/v1/engine-capability-bindings") {
    if (method === "GET") {
      const engineID = url.searchParams.get("engine_instance_id");
      sendJSON(res, newList(newEngineBindings.filter((item) => !engineID || item.engine_instance_id === engineID)));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      const capability = newProviderCapabilities.find((item) => item.id === body.provider_capability_id);
      if (!capability || capability.availability !== "available") {
        sendJSON(res, newError("ERR_AIAPP_PROVIDER_CAPABILITY_UNAVAILABLE", 130229, "ProviderCapability 当前不可用，不能用于绑定。"));
        return true;
      }
      if (capability.binding_policy === "required_immutable") {
        sendJSON(res, newError("ERR_AIAPP_SYSTEM_ENGINE_BINDING_IMMUTABLE", 130427, "系统维护的能力绑定不能手动创建。"));
        return true;
      }
      const now = new Date().toISOString();
      const binding = { id: `binding_${Math.random().toString(36).slice(2, 8)}`, provider_capability_revision: capability.revision, effective_status: body.enabled ? "available" : "disabled", system_managed: false, created_at: now, updated_at: now, resource_version: 1, ...body };
      newEngineBindings.unshift(binding);
      sendJSON(res, binding);
      return true;
    }
  }

  const bindingMatch = path.match(/^\/api\/v1\/engine-capability-bindings\/([^/]+)$/);
  if (bindingMatch) {
    const binding = newEngineBindings.find((item) => item.id === decodeURIComponent(bindingMatch[1]));
    if (!binding) {
      sendJSON(res, newError("ERR_AIAPP_ENGINE_BINDING_NOT_FOUND", 130426, "能力绑定不存在或不可见。"));
      return true;
    }
    if (method === "PATCH") {
      if (binding.system_managed) {
        sendJSON(res, newError("ERR_AIAPP_SYSTEM_ENGINE_BINDING_IMMUTABLE", 130427, "系统维护的能力绑定不能修改。"));
        return true;
      }
      const body = await readJSON(req);
      Object.assign(binding, body, { effective_status: body.enabled === false ? "disabled" : "available", updated_at: new Date().toISOString(), resource_version: binding.resource_version + 1 });
      sendJSON(res, binding);
      return true;
    }
    if (method === "DELETE") {
      if (binding.system_managed) {
        sendJSON(res, newError("ERR_AIAPP_SYSTEM_ENGINE_BINDING_IMMUTABLE", 130427, "系统维护的能力绑定不能删除。"));
        return true;
      }
      newEngineBindings.splice(newEngineBindings.indexOf(binding), 1);
      sendJSON(res, { deleted: true });
      return true;
    }
  }

  if (path === "/api/v1/application-templates") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      sendJSON(res, newList(newTemplates.filter((item) => !keyword || `${item.id} ${item.name}`.toLowerCase().includes(keyword))));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      const now = new Date().toISOString();
      const template = { id: `tmpl_${Math.random().toString(36).slice(2, 8)}`, current_version_id: null, created_at: now, updated_at: now, resource_version: 1, ...body };
      newTemplates.unshift(template);
      const version = createTemplateVersion(template, body);
      newTemplateVersions.unshift(version);
      sendJSON(res, template);
      return true;
    }
  }

  const templateMatch = path.match(/^\/api\/v1\/application-templates\/([^/]+)(?:\/versions)?$/);
  if (templateMatch) {
    const template = newTemplates.find((item) => item.id === decodeURIComponent(templateMatch[1]));
    if (!template) {
      sendJSON(res, newError("ERR_AIAPP_TEMPLATE_NOT_FOUND", 130640, "模板不存在或不可见。"));
      return true;
    }
    if (method === "GET" && !path.endsWith("/versions")) {
      sendJSON(res, template);
      return true;
    }
    if (path.endsWith("/versions")) {
      if (method === "GET") {
        sendJSON(res, newList(newTemplateVersions.filter((item) => item.application_template_id === template.id)));
        return true;
      }
      if (method === "POST") {
        const body = await readJSON(req);
        const version = createTemplateVersion(template, body);
        newTemplateVersions.unshift(version);
        sendJSON(res, version);
        return true;
      }
    }
  }

  const templateVersionPublishMatch = path.match(/^\/api\/v1\/application-template-versions\/([^/]+)\/publish$/);
  if (method === "POST" && templateVersionPublishMatch) {
    const version = newTemplateVersions.find((item) => item.id === decodeURIComponent(templateVersionPublishMatch[1]));
    if (!version) {
      sendJSON(res, newError("ERR_AIAPP_TEMPLATE_VERSION_NOT_FOUND", 130641, "模板版本不存在或不可见。"));
      return true;
    }
    version.status = "published";
    version.published_at = new Date().toISOString();
    version.updated_at = version.published_at;
    const template = newTemplates.find((item) => item.id === version.application_template_id);
    if (template) template.current_version_id = version.id;
    sendJSON(res, version);
    return true;
  }

  if (path === "/api/v1/applications") {
    if (method === "GET") {
      const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
      const visibility = url.searchParams.get("visibility");
      const runEnabled = url.searchParams.get("run_enabled");
      const items = newApplications.filter((item) =>
        (!keyword || `${item.id} ${item.name}`.toLowerCase().includes(keyword)) &&
        (!visibility || item.visibility === visibility) &&
        (!runEnabled || String(item.run_enabled) === runEnabled)
      );
      sendJSON(res, newList(items));
      return true;
    }
    if (method === "POST") {
      const body = await readJSON(req);
      const now = new Date().toISOString();
      const application = { id: `app_${Math.random().toString(36).slice(2, 8)}`, owner_user_id: "demo-user", current_version_id: null, created_at: now, updated_at: now, resource_version: 1, visibility: "private", run_enabled: true, canvas_enabled: true, copy_enabled: false, preset_enabled: false, ...body };
      newApplications.unshift(application);
      sendJSON(res, application);
      return true;
    }
  }

  const newApplicationMatch = path.match(/^\/api\/v1\/applications\/([^/]+)(?:\/([^/]+))?$/);
  if (newApplicationMatch) {
    const application = newApplications.find((item) => item.id === decodeURIComponent(newApplicationMatch[1]));
    if (!application) {
      sendJSON(res, newError("ERR_AIAPP_APPLICATION_NOT_FOUND", 130642, "应用不存在或不可见。"));
      return true;
    }
    const action = newApplicationMatch[2];
    if (method === "GET" && !action) {
      sendJSON(res, application);
      return true;
    }
    if (method === "PATCH" && !action) {
      const body = await readJSON(req);
      Object.assign(application, body, { updated_at: new Date().toISOString(), resource_version: application.resource_version + 1 });
      sendJSON(res, application);
      return true;
    }
    if (action === "versions") {
      if (method === "GET") {
        sendJSON(res, newList(newApplicationVersions.filter((item) => item.application_id === application.id)));
        return true;
      }
      if (method === "POST") {
        const body = await readJSON(req);
        const now = new Date().toISOString();
        const version = { id: `appver_${Math.random().toString(36).slice(2, 8)}`, application_id: application.id, status: "draft", created_at: now, updated_at: now, resource_version: 1, ...body };
        newApplicationVersions.unshift(version);
        sendJSON(res, version);
        return true;
      }
    }
    if (method === "POST" && action === "runtime-form") {
      const body = await readJSON(req);
      sendJSON(res, {
        application_version_id: body.application_version_id,
        capability_source_type: "provider_capability",
        source_revision: "2026-07-15",
        provider_capability_id: "seedance-official",
        provider_capability_revision: "2026-07-15",
        compatible_engine_instance_ids: ["engine_modelark_demo"],
        fields: [
          { name: "prompt", type: "string", required: true, value: body.current_values?.prompt || "", options: [], connectable: false, dynamic: false, ui: { label: "提示词" } },
          { name: "duration", type: "number", required: true, value: body.current_values?.duration || 5, options: [5, 10], connectable: false, dynamic: true, ui: { label: "时长" } }
        ],
        changes: [],
        violations: body.current_values?.prompt === "" ? [{ field: "prompt", code: "required", message: "请输入提示词" }] : [],
        resolved_at: new Date().toISOString()
      });
      return true;
    }
    if (method === "POST" && action === "runs") {
      const body = await readJSON(req);
      const version = newApplicationVersions.find((item) => item.id === body.application_version_id);
      const now = new Date().toISOString();
      const run = { id: `apprun_${Math.random().toString(36).slice(2, 8)}`, application_id: application.id, application_version_id: body.application_version_id, application_template_version_id: version?.application_template_version_id || "unknown", atomic_task_id: `atomic_${Math.random().toString(36).slice(2, 8)}`, engine_instance_id: body.engine_instance_id || "engine_modelark_demo", capability_source_type: "provider_capability", source_revision: "2026-07-15", provider_capability_id: "seedance-official", provider_capability_revision: "2026-07-15", provider_operation_id: "video.text_to_video", input_snapshot: body.inputs || {}, execution_snapshot: {}, output_mapping_snapshot: {}, task_creation_status: "created", task_status_projection: "READY", task_resource_version: 1, output_values: [], artifacts: [], created_at: now, updated_at: now, resource_version: 1 };
      newApplicationRuns.unshift(run);
      sendJSON(res, run);
      return true;
    }
  }

  const appVersionPublishMatch = path.match(/^\/api\/v1\/application-versions\/([^/]+)\/publish$/);
  if (method === "POST" && appVersionPublishMatch) {
    const version = newApplicationVersions.find((item) => item.id === decodeURIComponent(appVersionPublishMatch[1]));
    if (!version) {
      sendJSON(res, newError("ERR_AIAPP_APPLICATION_VERSION_NOT_FOUND", 130643, "应用版本不存在或不可见。"));
      return true;
    }
    version.status = "published";
    version.published_at = new Date().toISOString();
    version.updated_at = version.published_at;
    const application = newApplications.find((item) => item.id === version.application_id);
    if (application) application.current_version_id = version.id;
    sendJSON(res, version);
    return true;
  }

  const appRunMatch = path.match(/^\/api\/v1\/application-runs\/([^/]+)$/);
  if (method === "GET" && appRunMatch) {
    const run = newApplicationRuns.find((item) => item.id === decodeURIComponent(appRunMatch[1]));
    sendJSON(res, run || newError("ERR_AIAPP_APPLICATION_RUN_NOT_FOUND", 130644, "应用运行不存在或不可见。"));
    return true;
  }

  return false;
}

function newList(items: any[], extra: Record<string, unknown> = {}) {
  return { total: items.length, items, ...extra };
}

function newError(code: string, value: number, message: string) {
  return { code, value, message, messages: { "zh-CN": message, "en-US": message }, detail: message, retryable: false };
}

function createTemplateVersion(template: any, body: any) {
  const now = new Date().toISOString();
  const versionNo = newTemplateVersions.filter((item) => item.application_template_id === template.id).length + 1;
  const sourceRevision = body.capability_source_type === "provider_capability"
    ? newProviderCapabilities.find((item) => item.id === body.provider_capability_id)?.revision || "unknown"
    : `sha256:${"f".repeat(64)}`;
  return {
    id: `tmplver_${Math.random().toString(36).slice(2, 8)}`,
    application_template_id: template.id,
    version: versionNo,
    status: "draft",
    capability_source_type: body.capability_source_type,
    source_revision: sourceRevision,
    provider_capability_id: body.provider_capability_id || null,
    provider_capability_revision: body.provider_capability_id ? sourceRevision : null,
    provider_operation_id: body.provider_operation_id || null,
    workflow_contract_revision: body.capability_source_type === "comfyui_workflow" ? sourceRevision : null,
    template_contract: body.template_contract || {},
    comfyui_api_workflow: body.comfyui_api_workflow || null,
    published_at: null,
    created_at: now,
    updated_at: now,
    resource_version: 1
  };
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
  const atomicTaskId = `atomic_${Math.random().toString(36).slice(2, 8)}`;
  const timestamp = new Date().toISOString();
  const task = {
    id: atomicTaskId,
    key: `application-${application.id}`,
    name: `${application.name} ${runMode}`,
    function_ref: "application.execute",
    status: "READY",
    current_attempt: 0,
    progress: 0,
    resource_version: 1,
    arguments: { application_id: application.id, input: body.input || {}, requested_engine_id: body.app_engine_id, resolved_engine_id: engine?.id },
    created_at: timestamp,
    updated_at: timestamp,
    created_by: "demo-user",
    project_id: "default",
    namespace: "application"
  };
  atomicTasks.unshift(task);
  atomicAttempts[atomicTaskId] = [];
  const appRun = {
    id: `apprun_${Math.random().toString(36).slice(2, 8)}`,
    owner_user_id: "demo-user",
    application_id: application.id,
    atomic_task_id: atomicTaskId,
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

function taskList(items: any[], url: URL) {
  const status = url.searchParams.get("status");
  const nodeKey = url.searchParams.get("node_key");
  const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
  const pageNum = Math.max(0, Number(url.searchParams.get("page_num")) || 0);
  const pageSize = Math.max(1, Number(url.searchParams.get("page_size")) || 20);
  const filtered = items.filter((item) => (!status || item.status === status) && (!nodeKey || item.node_key === nodeKey || item.child_key === nodeKey) && (!keyword || `${item.id} ${item.name || ""} ${item.function_ref || ""}`.toLowerCase().includes(keyword)));
  return { total: filtered.length, items: filtered.slice(pageNum * pageSize, (pageNum + 1) * pageSize) };
}

function retryResource(resource: any, type: "atomic" | "group" | "dag") {
  const timestamp = new Date().toISOString();
  const id = `${type}_${Math.random().toString(36).slice(2, 8)}`;
  return {
    ...resource,
    id,
    status: "PENDING",
    progress: 0,
    current_attempt: type === "atomic" ? 0 : resource.current_attempt,
    last_error: undefined,
    retry_of_task_id: type === "atomic" ? resource.id : resource.retry_of_task_id,
    root_task_id: type === "atomic" ? resource.root_task_id || resource.id : resource.root_task_id,
    retry_of_id: type === "atomic" ? resource.retry_of_id : resource.id,
    resource_version: 1,
    created_at: timestamp,
    updated_at: timestamp,
    started_at: undefined,
    completed_at: undefined
  };
}

function createGroupResource(body: any, type: "group" | "dag") {
  const timestamp = new Date().toISOString();
  const total = type === "group" ? body.tasks?.length || 0 : body.nodes?.length || 0;
  const resource = {
    ...body,
    id: `${type}_${Math.random().toString(36).slice(2, 8)}`,
    status: "PENDING",
    progress: 0,
    summary: { total, pending: total, blocked: 0, running: 0, success: 0, failed: 0, canceled: 0, skipped: 0 },
    runtime_definition_name: type === "dag" ? `dag-${Math.random().toString(36).slice(2, 8)}` : undefined,
    runtime_definition_version: type === "dag" ? 1 : undefined,
    resource_version: 1,
    created_at: timestamp,
    updated_at: timestamp
  };
  if (type === "dag") Object.assign(resource, { started_at: null, completed_at: null, trigger_summary: { type: "API", triggered_at: timestamp }, execution_nodes: [] });
  return resource;
}

function groupChildren(group: any) {
  const projected = atomicTasks.filter((task) => task.owner_id === group.id);
  if (projected.length) return projected;
  const templates = group.tasks || group.nodes?.map((node: any) => ({ ...node.task, key: node.key })) || [];
  return templates.map((template: any, index: number) => ({
    ...template,
    id: `${group.id}_${template.key}`,
    name: template.name || template.key,
    status: index < (group.summary?.success || 0) ? "SUCCESS" : group.status === "FAILED" && index === (group.summary?.success || 0) ? "FAILED" : group.status === "SUCCESS" ? "SUCCESS" : "RUNNING",
    progress: index < (group.summary?.success || 0) ? 1 : group.progress || 0,
    current_attempt: 1,
    owner_type: group.id.startsWith("dag_") ? "DAG_TASK_GROUP" : "TASK_GROUP",
    owner_id: group.id,
    child_key: template.key,
    node_key: group.id.startsWith("dag_") ? template.key : undefined,
    project_id: group.project_id,
    namespace: group.namespace,
    resource_version: 1,
    created_at: group.created_at,
    updated_at: group.updated_at,
    started_at: group.created_at,
    completed_at: group.status === "SUCCESS" ? group.updated_at : undefined
  }));
}

function filterAttemptLogs(items: any[], url: URL) {
  const keyword = (url.searchParams.get("keyword") || "").toLowerCase();
  const levels = new Set((url.searchParams.get("levels") || "").split(",").filter(Boolean));
  const sources = new Set((url.searchParams.get("sources") || "").split(",").filter(Boolean));
  const order = url.searchParams.get("sort_order") === "desc" ? -1 : 1;
  return items.filter((item) => (!keyword || item.message.toLowerCase().includes(keyword)) && (!levels.size || levels.has(item.level)) && (!sources.size || sources.has(item.source))).sort((left, right) => order * (left.sequence - right.sequence));
}

function filterDAGEvents(items: any[], url: URL) {
  const nodeKey = url.searchParams.get("node_key");
  const taskID = url.searchParams.get("atomic_task_id");
  const attemptID = url.searchParams.get("task_attempt_id");
  const eventTypes = new Set((url.searchParams.get("event_types") || "").split(",").filter(Boolean));
  const order = url.searchParams.get("sort_order") === "desc" ? -1 : 1;
  return items.filter((item) => (!nodeKey || item.node_key === nodeKey) && (!taskID || item.atomic_task_id === taskID) && (!attemptID || item.task_attempt_id === attemptID) && (!eventTypes.size || eventTypes.has(item.event_type))).sort((left, right) => order * left.occurred_at.localeCompare(right.occurred_at));
}

function filterDAGTimeline(items: any[], url: URL) {
  const nodeKey = url.searchParams.get("node_key");
  return items.filter((item) => !nodeKey || item.node_key === nodeKey);
}

async function handleNotificationCenterMock(method: string, url: URL, req: IncomingMessage, res: ServerResponse) {
  const path = url.pathname;
  if (method === "GET" && path === "/api/v1/notifications") {
    sendJSON(res, notificationList(url));
    return true;
  }
  if (method === "GET" && path === "/api/v1/notifications/unread-count") {
    sendJSON(res, notificationCount());
    return true;
  }
  if (method === "POST" && path === "/api/v1/notifications/read") {
    const body = await readJSON(req);
    const items = Array.isArray(body.items) ? body.items : [];
    const ids = items.map((item: any) => item?.id).filter((id: unknown): id is string => typeof id === "string" && id.length > 0);
    if (ids.length < 1 || ids.length > 200 || new Set(ids).size !== ids.length) {
      sendJSON(res, notificationError("ERR_NOTIFICATION_BATCH_INVALID", 180202, "批量通知请求必须包含 1 至 200 个唯一通知标识。"));
      return true;
    }
    const results = ids.map((id) => {
      const notification = notifications.find((item) => item.id === id);
      if (!notification) return { id, success: false, error: notificationError("ERR_NOTIFICATION_NOT_VISIBLE", 180200, "通知不存在或不属于当前用户。") };
      if (notification.inbox_status === "archived") return { id, success: false, error: notificationError("ERR_NOTIFICATION_STATE_CONFLICT", 180201, "当前通知状态不允许执行该收件箱操作。") };
      updateNotificationInbox(notification, "read");
      return { id, success: true, data: notification };
    });
    sendJSON(res, { total: results.length, success: results.filter((item) => item.success).length, fail: results.filter((item) => !item.success).length, results, unread_count: notificationCount().unread_count });
    return true;
  }
  if (method === "POST" && path === "/api/v1/notifications/read-all") {
    const body = await readJSON(req);
    const matches = notifications.filter((item) => item.inbox_status === "unread" && (!body.category || item.category === body.category));
    matches.forEach((item) => updateNotificationInbox(item, "read"));
    sendJSON(res, { affected_count: matches.length, ...notificationCount() });
    return true;
  }

  const actionMatch = path.match(/^\/api\/v1\/notifications\/([^/]+)\/(read|unread|archive|unarchive)$/);
  if (method === "POST" && actionMatch) {
    const notification = notifications.find((item) => item.id === decodeURIComponent(actionMatch[1]));
    if (!notification) {
      sendJSON(res, notificationError("ERR_NOTIFICATION_NOT_VISIBLE", 180200, "通知不存在或不属于当前用户。"));
      return true;
    }
    const action = actionMatch[2];
    if ((action === "read" || action === "unread") && notification.inbox_status === "archived") {
      sendJSON(res, notificationError("ERR_NOTIFICATION_STATE_CONFLICT", 180201, "当前通知状态不允许执行该收件箱操作。"));
      return true;
    }
    if (action === "unarchive" && notification.inbox_status !== "archived") {
      sendJSON(res, notificationError("ERR_NOTIFICATION_STATE_CONFLICT", 180201, "当前通知状态不允许执行该收件箱操作。"));
      return true;
    }
    updateNotificationInbox(notification, action as "read" | "unread" | "archive" | "unarchive");
    sendJSON(res, notification);
    return true;
  }
  return false;
}

function notificationList(url: URL) {
  const statuses = csvSet(url.searchParams.get("inbox_statuses"));
  const categories = csvSet(url.searchParams.get("categories"));
  const severities = csvSet(url.searchParams.get("severities"));
  const attention = csvSet(url.searchParams.get("attention_statuses"));
  const topics = csvSet(url.searchParams.get("notification_topics"));
  const keyword = (url.searchParams.get("keyword") || "").trim().toLowerCase();
  const createdAfter = Date.parse(url.searchParams.get("created_after") || "");
  const createdBefore = Date.parse(url.searchParams.get("created_before") || "");
  const sortField = url.searchParams.get("sort_field") || "created_at";
  const sortOrder = url.searchParams.get("sort_order") === "asc" ? 1 : -1;
  const pageNum = Math.max(0, Number(url.searchParams.get("page_num")) || 0);
  const pageSize = Math.min(100, Math.max(1, Number(url.searchParams.get("page_size")) || 20));
  const severityOrder: Record<string, number> = { info: 0, success: 1, warning: 2, error: 3, critical: 4 };
  const filtered = notifications.filter((item) =>
    (!statuses.size || statuses.has(item.inbox_status)) &&
    (!categories.size || categories.has(item.category)) &&
    (!severities.size || severities.has(item.severity)) &&
    (!attention.size || attention.has(item.attention_status)) &&
    (!topics.size || topics.has(item.notification_topic)) &&
    (!keyword || `${item.title} ${item.content}`.toLowerCase().includes(keyword)) &&
    (!Number.isFinite(createdAfter) || Date.parse(item.created_at) >= createdAfter) &&
    (!Number.isFinite(createdBefore) || Date.parse(item.created_at) <= createdBefore)
  ).sort((left, right) => {
    if (sortField === "severity") return sortOrder * (severityOrder[left.severity] - severityOrder[right.severity]);
    return sortOrder * String(left[sortField] || left.created_at).localeCompare(String(right[sortField] || right.created_at));
  });
  return { total: filtered.length, items: filtered.slice(pageNum * pageSize, (pageNum + 1) * pageSize) };
}

function notificationCount() {
  const active = notifications.filter((item) => item.inbox_status !== "archived");
  return {
    unread_count: active.filter((item) => item.inbox_status === "unread").length,
    critical_count: active.filter((item) => item.inbox_status === "unread" && item.severity === "critical").length,
    action_required_count: active.filter((item) => item.attention_status === "action_required").length,
    resource_version: Math.max(0, ...notifications.map((item) => item.resource_version)),
    updated_at: new Date().toISOString(),
  };
}

function updateNotificationInbox(notification: any, action: "read" | "unread" | "archive" | "unarchive") {
  const timestamp = new Date().toISOString();
  if (action === "read") Object.assign(notification, { inbox_status: "read", read_at: timestamp });
  if (action === "unread") Object.assign(notification, { inbox_status: "unread", read_at: null });
  if (action === "archive") Object.assign(notification, { inbox_status: "archived", archived_at: timestamp });
  if (action === "unarchive") Object.assign(notification, { inbox_status: "read", read_at: notification.read_at || timestamp, archived_at: null });
  notification.resource_version += 1;
  notification.updated_at = timestamp;
}

function notificationFixture(input: any) {
  const occurredAt = iso(-input.ageMinutes);
  return {
    id: input.id,
    category: input.category,
    notification_topic: input.notification_topic,
    severity: input.severity,
    title: input.title,
    content: input.content,
    inbox_status: "unread",
    attention_status: input.attention_status,
    source_type: input.source_type,
    source_id: input.source_id,
    navigation_target: { type: "navigate", target_type: input.source_type, target_id: input.source_id, view: "detail", params: {} },
    action_path: input.action_path,
    occurrence_count: input.occurrence_count,
    first_occurred_at: occurredAt,
    last_occurred_at: occurredAt,
    read_at: null,
    archived_at: null,
    resolved_at: input.attention_status === "resolved" ? occurredAt : null,
    expires_at: null,
    resource_version: 1,
    created_at: occurredAt,
    updated_at: occurredAt,
  };
}

function csvSet(value: string | null) {
  return new Set((value || "").split(",").filter(Boolean));
}

function notificationError(code: string, value: number, message: string) {
  return { code, value, message, messages: { "zh-CN": message, "en-US": message }, detail: message, retryable: false };
}

function taskError(code: string, value: number, message: string) {
  return { code: value, message, detail: message, data: { business_code: code } };
}

function sendJSON(res: ServerResponse, body: unknown, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.end(JSON.stringify(body));
}

function sendText(res: ServerResponse, body: string, status = 200) {
  res.statusCode = status;
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Content-Disposition", "attachment; filename=task-attempt.log");
  res.end(body);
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
