/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/task-center/openapi.yaml.
// Do not edit manually.
import { apiClient, mergeHeaders, type RequestOptions } from "../client";

type QueryValue = string | number | boolean | undefined | null;
function pickQuery<T extends object>(params: T, keys: string[]): Record<string, QueryValue> {
  const values = params as Record<string, QueryValue>;
  return Object.fromEntries(keys.map((key) => [key, values[key]]));
}
function pickHeaders<T extends object>(params: T, keys: string[]): HeadersInit {
  const values = params as Record<string, QueryValue>;
  return Object.fromEntries(keys.filter((key) => values[key] !== undefined && values[key] !== null).map((key) => [key, String(values[key])]));
}
function toFormData(value: object): FormData {
  const form = new FormData();
  Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
    if (item === undefined || item === null) return;
    form.append(key, item instanceof Blob ? item : String(item));
  });
  return form;
}

export interface LocalizedName {
  "zh-CN": string;
  "en-US": string;
  [key: string]: unknown;
}

export interface SuccessResponse {
  success: boolean;
}

export interface ActionReason {
  reason?: string;
}

export const AtomicTaskStatusValues = ["PENDING","BLOCKED","READY","RUNNING","RETRYING","CANCEL_REQUESTED","SUCCESS","FAILED","CANCELED","TIMEOUT","SKIPPED"] as const;
export type AtomicTaskStatus = typeof AtomicTaskStatusValues[number];

export const GroupStatusValues = ["PENDING","RUNNING","CANCEL_REQUESTED","SUCCESS","FAILED","CANCELED","TIMEOUT"] as const;
export type GroupStatus = typeof GroupStatusValues[number];

export const TaskScheduleStatusValues = ["ACTIVE","PAUSED","COMPLETED","DELETED"] as const;
export type TaskScheduleStatus = typeof TaskScheduleStatusValues[number];

export const TaskScheduleExecutionModeValues = ["MATERIALIZED","RECONCILE"] as const;
export type TaskScheduleExecutionMode = typeof TaskScheduleExecutionModeValues[number];

export const TaskScheduleManagementModeValues = ["USER","SYSTEM"] as const;
export type TaskScheduleManagementMode = typeof TaskScheduleManagementModeValues[number];

export const ScheduleExecutionStatusValues = ["TRIGGERED","RUNNING","SUCCESS","FAILED","CANCELED","SKIPPED_OVERLAP","TRIGGER_FAILED"] as const;
export type ScheduleExecutionStatus = typeof ScheduleExecutionStatusValues[number];

export const ScheduleExecutionTriggerSourceValues = ["SCHEDULE","MANUAL"] as const;
export type ScheduleExecutionTriggerSource = typeof ScheduleExecutionTriggerSourceValues[number];

export interface RetryPolicy {
  max_attempts?: number;
  retry_delay_seconds?: number;
  backoff_type?: "FIXED" | "LINEAR" | "EXPONENTIAL";
  max_retry_delay_seconds?: number;
}

export interface TimeoutPolicy {
  per_attempt_timeout_seconds?: number;
  overall_timeout_seconds?: number;
}

export interface AtomicTaskTemplate {
  key: string;
  name?: string;
  name_i18n?: LocalizedName;
  function_ref: string;
  arguments?: Record<string, unknown>;
  required_capabilities?: string;
  retry_policy?: RetryPolicy;
  timeout_policy?: TimeoutPolicy;
}

export type AtomicTaskCreateRequest = AtomicTaskTemplate & { project_id: string; namespace: string; idempotency_scope?: string; idempotency_key?: string; application_run_id?: string; canvas_run_id?: string; canvas_node_run_id?: string; };

export interface TaskError {
  code?: string;
  message?: string;
  detail?: string;
  retryable?: boolean;
  occurred_at?: string;
}

export interface AtomicTaskSummary {
  id: string;
  name: string;
  name_i18n?: LocalizedName;
  status: AtomicTaskStatus;
  progress: number;
  function_ref?: string;
}

export interface TaskOwnerSummary {
  type: "TASK_GROUP" | "DAG_TASK_GROUP" | "TASK_SCHEDULE";
  id: string;
  name: string;
  name_i18n?: LocalizedName;
  status: string;
  progress?: number;
}

export interface TaskScheduleSummary {
  id: string;
  name: string;
  name_i18n?: LocalizedName;
  status: TaskScheduleStatus;
}

export type AtomicTask = AtomicTaskTemplate & { id: string; status: AtomicTaskStatus; progress: number; resource_version: number; current_attempt?: number; output?: TaskOutput; last_error?: TaskError; retry_of_task_id?: string; retry_of_task?: AtomicTaskSummary | null; root_task_id?: string; root_task?: AtomicTaskSummary | null; owner_type?: "" | "TASK_GROUP" | "DAG_TASK_GROUP" | "TASK_SCHEDULE"; owner_id?: string; owner?: TaskOwnerSummary | null; child_key?: string; node_key?: string; runtime_execution_id?: string; runtime_task_id?: string; project_id: string; namespace: string; created_by?: string; created_at: string; updated_at: string; started_at?: string; completed_at?: string; schedule_source?: ScheduleSourceSummary; };

export interface AtomicTaskListResponse {
  total: number;
  items: AtomicTask[];
}

export interface ArtifactRef {
  artifact_id: string;
  artifact?: TaskArtifactSummary | null;
  output_key: string;
  sequence: number;
}

export interface TaskArtifactSummary {
  id: string;
  output_key: string;
  artifact_type: string;
  media_type: "image" | "video" | "audio" | "text" | "document" | "model_3d" | "prompt" | "prompt_template" | "pdf" | "other";
  processing_status: "created" | "transferring" | "processing" | "ready" | "failed" | "deleted";
  registration_status: "pending" | "registered" | "failed";
  preview_available: boolean;
  asset_id?: string | null;
  asset?: TaskArtifactAssetSummary | null;
}

export interface TaskArtifactAssetSummary {
  id: string;
  display_name: string;
  media_type: "image" | "video" | "audio" | "text" | "document" | "model_3d" | "prompt" | "prompt_template" | "pdf" | "other";
  status: "active" | "archived" | "deleted";
  thumbnail_status: "none" | "pending" | "ready" | "failed";
  current_version_id?: string | null;
}

export interface RepresentationRef {
  asset_version_id: string;
  representation_id: string;
  blob_id?: string | null;
  representation_type: string;
  profile?: string;
  profile_version: string;
}

export interface TaskOutput {
  artifact_refs?: ArtifactRef[];
  representation_refs?: RepresentationRef[];
  result?: Record<string, unknown>;
}

export interface TaskAttempt {
  id: string;
  atomic_task_id: string;
  atomic_task?: AtomicTaskSummary | null;
  attempt_no: number;
  runtime_task_id?: string;
  status: "SCHEDULED" | "RUNNING" | "SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT";
  error?: TaskError;
  external_job_id?: string;
  logs_ref?: string;
  executor?: TaskExecutorSummary | null;
  started_at?: string;
  completed_at?: string;
  duration_ms?: number;
  retryable: boolean;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface TaskExecutorSummary {
  type: "WORKER" | "APPLICATION_EXECUTOR" | "SYSTEM";
  display_name: string;
}

export interface TaskAttemptListResponse {
  total: number;
  items: TaskAttempt[];
}

export interface TaskAttemptLog {
  sequence: number;
  source: "LIFECYCLE" | "WORKER";
  level: "INFO" | "WARN" | "ERROR";
  message: string;
  occurred_at: string;
}

export interface TaskAttemptLogListResponse {
  total: number;
  items: TaskAttemptLog[];
  next_cursor?: string | null;
  previous_cursor?: string | null;
}

export interface GroupStrategy {
  fail_fast?: boolean;
  cancel_on_failure?: boolean;
  max_parallelism?: number;
}

export interface TaskSummary {
  total?: number;
  pending?: number;
  blocked?: number;
  ready?: number;
  running?: number;
  retrying?: number;
  cancel_requested?: number;
  success?: number;
  failed?: number;
  canceled?: number;
  timeout?: number;
  skipped?: number;
}

export interface TaskGroupCreateRequest {
  name: string;
  name_i18n?: LocalizedName;
  description?: string;
  mode: "SERIAL" | "PARALLEL";
  tasks: AtomicTaskTemplate[];
  strategy?: GroupStrategy;
  project_id: string;
  namespace: string;
  idempotency_scope?: string;
  idempotency_key?: string;
}

export type TaskGroup = TaskGroupCreateRequest & { id: string; status: GroupStatus; progress: number; summary: TaskSummary; result?: Record<string, unknown>; retry_of_id?: string; retry_of?: TaskOwnerSummary | null; runtime_execution_id?: string; schedule_source?: ScheduleSourceSummary; resource_version: number; created_at: string; updated_at: string; };

export interface TaskGroupListResponse {
  total: number;
  items: TaskGroup[];
}

export interface DAGNode {
  key: string;
  task: AtomicTaskTemplate;
  input_mapping?: Record<string, unknown>;
  dynamic_fork?: boolean;
  max_dynamic_tasks?: number;
}

export interface DAGEdge {
  from_node: string;
  to_node: string;
  data_mapping?: Record<string, unknown>;
}

export interface DAGTaskGroupCreateRequest {
  name: string;
  name_i18n?: LocalizedName;
  description?: string;
  nodes: DAGNode[];
  edges: DAGEdge[];
  input?: Record<string, unknown>;
  output_mapping?: Record<string, unknown>;
  canvas_version_id?: string;
  project_id: string;
  namespace: string;
  idempotency_scope?: string;
  idempotency_key?: string;
}

export type DAGTaskGroup = DAGTaskGroupCreateRequest & { id: string; status: GroupStatus; progress: number; summary: TaskSummary; result?: Record<string, unknown>; retry_of_id?: string; retry_of?: TaskOwnerSummary | null; runtime_execution_id?: string; runtime_definition_name: string; runtime_definition_version: number; runtime_definition_hash?: string; schedule_source?: ScheduleSourceSummary; resource_version: number; created_at: string; updated_at: string; };

export interface DAGTriggerSummary {
  type: "API" | "SCHEDULE" | "CANVAS" | "DOMAIN_EVENT" | "RETRY";
  source_id?: string | null;
  source_name?: string | null;
  triggered_at: string;
}

export interface DAGNodeExecutionSummary {
  node_key: string;
  dynamic: boolean;
  status: AtomicTaskStatus;
  progress: number;
  task_summary: TaskSummary;
  primary_atomic_task_id?: string | null;
  primary_atomic_task?: AtomicTaskSummary | null;
  attempt_count: number;
  retry_count: number;
  started_at?: string | null;
  completed_at?: string | null;
  duration_ms?: number;
  latest_error?: TaskError | null;
  artifact_count: number;
  representation_count: number;
}

export type DAGTaskGroupDetail = DAGTaskGroup & { started_at?: string | null; completed_at?: string | null; trigger_summary: DAGTriggerSummary; execution_nodes: DAGNodeExecutionSummary[]; };

export const DAGExecutionEventTypeValues = ["NODE_CREATED","NODE_BLOCKED","NODE_READY","ATTEMPT_SCHEDULED","ATTEMPT_STARTED","PROGRESS_UPDATED","RETRY_SCHEDULED","OUTPUT_AVAILABLE","NODE_SUCCEEDED","NODE_FAILED","NODE_CANCELED","NODE_TIMED_OUT","NODE_SKIPPED"] as const;
export type DAGExecutionEventType = typeof DAGExecutionEventTypeValues[number];

export interface DAGExecutionEvent {
  id: string;
  event_type: DAGExecutionEventType;
  node_key: string;
  atomic_task_id?: string | null;
  task_attempt_id?: string | null;
  attempt_no?: number | null;
  status?: AtomicTaskStatus | null;
  progress?: number | null;
  error?: TaskError | null;
  output_count?: number | null;
  message?: string | null;
  occurred_at: string;
}

export interface DAGExecutionEventListResponse {
  total: number;
  items: DAGExecutionEvent[];
}

export interface DAGTimelineSegment {
  phase: "DEPENDENCY_WAIT" | "QUEUE_WAIT" | "RUNNING" | "RETRY_WAIT";
  attempt_no?: number | null;
  started_at: string;
  completed_at?: string | null;
  complete: boolean;
}

export interface DAGTimelineRow {
  node_key: string;
  atomic_task_id: string;
  atomic_task_name: string;
  atomic_task_name_i18n?: LocalizedName;
  status: AtomicTaskStatus;
  complete: boolean;
  segments: DAGTimelineSegment[];
}

export interface DAGTimelineListResponse {
  total: number;
  items: DAGTimelineRow[];
}

export interface DAGTaskGroupListResponse {
  total: number;
  items: DAGTaskGroup[];
}

export interface ScheduleTarget {
  type: "ATOMIC_TASK" | "TASK_GROUP" | "DAG_TASK_GROUP";
  template: Record<string, unknown>;
}

export interface TaskTargetSummary {
  type: "ATOMIC_TASK" | "TASK_GROUP" | "DAG_TASK_GROUP";
  id?: string;
  name: string;
  name_i18n?: LocalizedName;
  status?: string;
  progress?: number;
  function_ref?: string;
  task_count?: number;
  application_run_id?: string;
  canvas_run_id?: string;
  canvas_node_run_id?: string;
}

export interface ScheduleSourceSummary {
  schedule_id: string;
  schedule_name: string;
  schedule_name_i18n?: LocalizedName;
  schedule_execution_id: string;
  scheduled_at: string;
}

export interface ReconcileSpec {
  reconcile_ref: string;
  display_name?: string;
  config?: Record<string, unknown>;
  max_parallelism: number;
  max_items_per_run: number;
  per_item_timeout_seconds: number;
  overall_timeout_seconds: number;
}

export interface HistoryRetention {
  success_count: number;
  failure_count: number;
  failure_duration_seconds: number;
  skipped_count: number;
  runtime_retention_seconds: number;
}

export interface ReconcileSpecUpdate {
  config?: Record<string, unknown>;
  max_parallelism?: number;
  max_items_per_run?: number;
  per_item_timeout_seconds?: number;
  overall_timeout_seconds?: number;
}

export interface TaskScheduleCreateRequest {
  name: string;
  description?: string;
  execution_mode?: "MATERIALIZED";
  trigger_type: "CRON" | "RUN_AT";
  cron_expression?: string;
  run_at?: string;
  time_zone?: string;
  target: ScheduleTarget;
  project_id: string;
  namespace: string;
}

export interface TaskScheduleUpdateRequest {
  name?: string;
  description?: string;
  cron_expression?: string;
  run_at?: string;
  time_zone?: string;
  target?: ScheduleTarget;
  reconcile_spec?: ReconcileSpecUpdate;
}

export interface ScheduleSummary {
  total_triggered?: number;
  running?: number;
  success?: number;
  failed?: number;
  canceled?: number;
  skipped_overlap?: number;
}

export interface TaskSchedule {
  id: string;
  name: string;
  name_i18n?: LocalizedName;
  description?: string;
  execution_mode: TaskScheduleExecutionMode;
  management_mode: TaskScheduleManagementMode;
  system_key?: string;
  trigger_type: "CRON" | "RUN_AT";
  cron_expression?: string;
  run_at?: string;
  time_zone: string;
  target?: ScheduleTarget;
  target_summary?: TaskTargetSummary;
  reconcile_spec?: ReconcileSpec;
  history_retention: HistoryRetention;
  status: TaskScheduleStatus;
  summary: ScheduleSummary;
  last_execution?: ScheduleExecution;
  next_trigger_at?: string;
  runtime_schedule_name?: string;
  project_id: string;
  namespace: string;
  created_by?: string;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface TaskScheduleListResponse {
  total: number;
  items: TaskSchedule[];
}

export interface TaskScheduleRunRequest {
  idempotency_key: string;
}

export interface ScheduleExecution {
  id: string;
  schedule_id: string;
  schedule?: TaskScheduleSummary | null;
  execution_mode: TaskScheduleExecutionMode;
  trigger_source: ScheduleExecutionTriggerSource;
  triggered_by: string;
  idempotency_key?: string | null;
  scheduled_at: string;
  triggered_at?: string;
  target_type?: "ATOMIC_TASK" | "TASK_GROUP" | "DAG_TASK_GROUP";
  target_id?: string;
  target_summary?: TaskTargetSummary;
  reconcile_summary?: ReconcileSummary;
  runtime_execution_id?: string;
  status: ScheduleExecutionStatus;
  reason?: string;
  completed_at?: string;
  created_at: string;
}

export interface ReconcileSummary {
  scanned: number;
  findings: number;
  actions_created: number;
  deferred: number;
  irreparable?: number;
  repaired?: number;
  duration_ms: number;
  checkpoint_advanced: boolean;
  cycle_completed: boolean;
  summary?: Record<string, unknown>;
}

export interface ScheduleReconcileState {
  schedule_id: string;
  last_started_at?: string;
  last_completed_at?: string;
  last_summary?: ReconcileSummary;
  checkpoint_age_seconds?: number;
  consecutive_failures: number;
  total_runs: number;
  total_scanned: number;
  total_findings: number;
  total_actions_created: number;
  resource_version: number;
  updated_at: string;
}

export interface ScheduleExecutionListResponse {
  total: number;
  items: ScheduleExecution[];
}

export interface ListAtomicTasksParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  status?: AtomicTaskStatus;
  root_task_id?: string;
  owner_id?: string;
  created_after?: string;
  created_before?: string;
}

export interface GetAtomicTaskParams {
  atomic_task_id: string;
}

export interface ListAtomicTaskAttemptsParams {
  atomic_task_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ListTaskAttemptLogsParams {
  atomic_task_id: string;
  task_attempt_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  levels?: string;
  sources?: string;
  cursor?: string;
  direction?: "forward" | "backward";
  sort_order?: "asc" | "desc";
}

export interface DownloadTaskAttemptLogsParams {
  atomic_task_id: string;
  task_attempt_id: string;
  keyword?: string;
  levels?: string;
  sources?: string;
  sort_order?: "asc" | "desc";
}

export interface CancelAtomicTaskParams {
  atomic_task_id: string;
}

export interface RetryAtomicTaskParams {
  atomic_task_id: string;
}

export interface ListTaskGroupsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  status?: AtomicTaskStatus;
  created_after?: string;
  created_before?: string;
}

export interface GetTaskGroupParams {
  task_group_id: string;
}

export interface ListTaskGroupTasksParams {
  task_group_id: string;
  page_num?: number;
  page_size?: number;
  status?: AtomicTaskStatus;
}

export interface CancelTaskGroupParams {
  task_group_id: string;
}

export interface RetryTaskGroupParams {
  task_group_id: string;
}

export interface ListDagTaskGroupsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  status?: AtomicTaskStatus;
}

export interface GetDagTaskGroupParams {
  dag_task_group_id: string;
}

export interface ListDagTaskGroupTasksParams {
  dag_task_group_id: string;
  page_num?: number;
  page_size?: number;
  status?: AtomicTaskStatus;
  node_key?: string;
}

export interface ListDagTaskGroupEventsParams {
  dag_task_group_id: string;
  page_num?: number;
  page_size?: number;
  node_key?: string;
  atomic_task_id?: string;
  task_attempt_id?: string;
  attempt_no?: number;
  event_types?: string;
  occurred_after?: string;
  occurred_before?: string;
  sort_order?: "asc" | "desc";
}

export interface ListDagTaskGroupTimelineParams {
  dag_task_group_id: string;
  page_num?: number;
  page_size?: number;
  node_key?: string;
}

export interface CancelDagTaskGroupParams {
  dag_task_group_id: string;
}

export interface RetryDagTaskGroupParams {
  dag_task_group_id: string;
}

export interface ListTaskSchedulesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  status?: TaskScheduleStatus;
  execution_mode?: TaskScheduleExecutionMode;
}

export interface GetTaskScheduleParams {
  task_schedule_id: string;
}

export interface UpdateTaskScheduleParams {
  task_schedule_id: string;
}

export interface DeleteTaskScheduleParams {
  task_schedule_id: string;
}

export interface PauseTaskScheduleParams {
  task_schedule_id: string;
}

export interface ResumeTaskScheduleParams {
  task_schedule_id: string;
}

export interface RunTaskScheduleParams {
  task_schedule_id: string;
}

export interface ListTaskScheduleExecutionsParams {
  task_schedule_id: string;
  page_num?: number;
  page_size?: number;
  status?: ScheduleExecutionStatus;
  created_after?: string;
  created_before?: string;
}

export interface GetTaskScheduleReconcileStateParams {
  task_schedule_id: string;
}

export async function list_atomic_tasks(params: ListAtomicTasksParams = {}, options: RequestOptions = {}): Promise<AtomicTaskListResponse> {
  return apiClient.get<AtomicTaskListResponse>("/atomic-tasks", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","status","root_task_id","owner_id","created_after","created_before"]) });
}

export async function create_atomic_task(body: AtomicTaskCreateRequest, options: RequestOptions = {}): Promise<AtomicTask> {
  return apiClient.post<AtomicTask>("/atomic-tasks", body, { ...options });
}

export async function get_atomic_task(params: GetAtomicTaskParams, options: RequestOptions = {}): Promise<AtomicTask> {
  return apiClient.get<AtomicTask>("/atomic-tasks/" + encodeURIComponent(params.atomic_task_id), { ...options });
}

export async function list_atomic_task_attempts(params: ListAtomicTaskAttemptsParams, options: RequestOptions = {}): Promise<TaskAttemptListResponse> {
  return apiClient.get<TaskAttemptListResponse>("/atomic-tasks/" + encodeURIComponent(params.atomic_task_id) + "/attempts", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function list_task_attempt_logs(params: ListTaskAttemptLogsParams, options: RequestOptions = {}): Promise<TaskAttemptLogListResponse> {
  return apiClient.get<TaskAttemptLogListResponse>("/atomic-tasks/" + encodeURIComponent(params.atomic_task_id) + "/attempts/" + encodeURIComponent(params.task_attempt_id) + "/logs", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","levels","sources","cursor","direction","sort_order"]) });
}

export async function download_task_attempt_logs(params: DownloadTaskAttemptLogsParams, options: RequestOptions = {}): Promise<string> {
  return apiClient.requestText("/atomic-tasks/" + encodeURIComponent(params.atomic_task_id) + "/attempts/" + encodeURIComponent(params.task_attempt_id) + "/logs/download", { ...{ ...options, query: pickQuery(params, ["keyword","levels","sources","sort_order"]) }, method: "GET" });
}

export async function cancel_atomic_task(params: CancelAtomicTaskParams, body: ActionReason, options: RequestOptions = {}): Promise<AtomicTask> {
  return apiClient.post<AtomicTask>("/atomic-tasks/" + encodeURIComponent(params.atomic_task_id) + "/cancel", body, { ...options });
}

export async function retry_atomic_task(params: RetryAtomicTaskParams, body: ActionReason, options: RequestOptions = {}): Promise<AtomicTask> {
  return apiClient.post<AtomicTask>("/atomic-tasks/" + encodeURIComponent(params.atomic_task_id) + "/retry", body, { ...options });
}

export async function list_task_groups(params: ListTaskGroupsParams = {}, options: RequestOptions = {}): Promise<TaskGroupListResponse> {
  return apiClient.get<TaskGroupListResponse>("/task-groups", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","status","created_after","created_before"]) });
}

export async function create_task_group(body: TaskGroupCreateRequest, options: RequestOptions = {}): Promise<TaskGroup> {
  return apiClient.post<TaskGroup>("/task-groups", body, { ...options });
}

export async function get_task_group(params: GetTaskGroupParams, options: RequestOptions = {}): Promise<TaskGroup> {
  return apiClient.get<TaskGroup>("/task-groups/" + encodeURIComponent(params.task_group_id), { ...options });
}

export async function list_task_group_tasks(params: ListTaskGroupTasksParams, options: RequestOptions = {}): Promise<AtomicTaskListResponse> {
  return apiClient.get<AtomicTaskListResponse>("/task-groups/" + encodeURIComponent(params.task_group_id) + "/tasks", { ...options, query: pickQuery(params, ["page_num","page_size","status"]) });
}

export async function cancel_task_group(params: CancelTaskGroupParams, options: RequestOptions = {}): Promise<TaskGroup> {
  return apiClient.post<TaskGroup>("/task-groups/" + encodeURIComponent(params.task_group_id) + "/cancel", undefined, { ...options });
}

export async function retry_task_group(params: RetryTaskGroupParams, options: RequestOptions = {}): Promise<TaskGroup> {
  return apiClient.post<TaskGroup>("/task-groups/" + encodeURIComponent(params.task_group_id) + "/retry", undefined, { ...options });
}

export async function list_dag_task_groups(params: ListDagTaskGroupsParams = {}, options: RequestOptions = {}): Promise<DAGTaskGroupListResponse> {
  return apiClient.get<DAGTaskGroupListResponse>("/dag-task-groups", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","status"]) });
}

export async function create_dag_task_group(body: DAGTaskGroupCreateRequest, options: RequestOptions = {}): Promise<DAGTaskGroup> {
  return apiClient.post<DAGTaskGroup>("/dag-task-groups", body, { ...options });
}

export async function get_dag_task_group(params: GetDagTaskGroupParams, options: RequestOptions = {}): Promise<DAGTaskGroupDetail> {
  return apiClient.get<DAGTaskGroupDetail>("/dag-task-groups/" + encodeURIComponent(params.dag_task_group_id), { ...options });
}

export async function list_dag_task_group_tasks(params: ListDagTaskGroupTasksParams, options: RequestOptions = {}): Promise<AtomicTaskListResponse> {
  return apiClient.get<AtomicTaskListResponse>("/dag-task-groups/" + encodeURIComponent(params.dag_task_group_id) + "/tasks", { ...options, query: pickQuery(params, ["page_num","page_size","status","node_key"]) });
}

export async function list_dag_task_group_events(params: ListDagTaskGroupEventsParams, options: RequestOptions = {}): Promise<DAGExecutionEventListResponse> {
  return apiClient.get<DAGExecutionEventListResponse>("/dag-task-groups/" + encodeURIComponent(params.dag_task_group_id) + "/events", { ...options, query: pickQuery(params, ["page_num","page_size","node_key","atomic_task_id","task_attempt_id","attempt_no","event_types","occurred_after","occurred_before","sort_order"]) });
}

export async function list_dag_task_group_timeline(params: ListDagTaskGroupTimelineParams, options: RequestOptions = {}): Promise<DAGTimelineListResponse> {
  return apiClient.get<DAGTimelineListResponse>("/dag-task-groups/" + encodeURIComponent(params.dag_task_group_id) + "/timeline", { ...options, query: pickQuery(params, ["page_num","page_size","node_key"]) });
}

export async function cancel_dag_task_group(params: CancelDagTaskGroupParams, options: RequestOptions = {}): Promise<DAGTaskGroup> {
  return apiClient.post<DAGTaskGroup>("/dag-task-groups/" + encodeURIComponent(params.dag_task_group_id) + "/cancel", undefined, { ...options });
}

export async function retry_dag_task_group(params: RetryDagTaskGroupParams, options: RequestOptions = {}): Promise<DAGTaskGroup> {
  return apiClient.post<DAGTaskGroup>("/dag-task-groups/" + encodeURIComponent(params.dag_task_group_id) + "/retry", undefined, { ...options });
}

export async function list_task_schedules(params: ListTaskSchedulesParams = {}, options: RequestOptions = {}): Promise<TaskScheduleListResponse> {
  return apiClient.get<TaskScheduleListResponse>("/task-schedules", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","status","execution_mode"]) });
}

export async function create_task_schedule(body: TaskScheduleCreateRequest, options: RequestOptions = {}): Promise<TaskSchedule> {
  return apiClient.post<TaskSchedule>("/task-schedules", body, { ...options });
}

export async function get_task_schedule(params: GetTaskScheduleParams, options: RequestOptions = {}): Promise<TaskSchedule> {
  return apiClient.get<TaskSchedule>("/task-schedules/" + encodeURIComponent(params.task_schedule_id), { ...options });
}

export async function update_task_schedule(params: UpdateTaskScheduleParams, body: TaskScheduleUpdateRequest, options: RequestOptions = {}): Promise<TaskSchedule> {
  return apiClient.patch<TaskSchedule>("/task-schedules/" + encodeURIComponent(params.task_schedule_id), body, { ...options });
}

export async function delete_task_schedule(params: DeleteTaskScheduleParams, options: RequestOptions = {}): Promise<SuccessResponse> {
  return apiClient.delete<SuccessResponse>("/task-schedules/" + encodeURIComponent(params.task_schedule_id), { ...options });
}

export async function pause_task_schedule(params: PauseTaskScheduleParams, options: RequestOptions = {}): Promise<TaskSchedule> {
  return apiClient.post<TaskSchedule>("/task-schedules/" + encodeURIComponent(params.task_schedule_id) + "/pause", undefined, { ...options });
}

export async function resume_task_schedule(params: ResumeTaskScheduleParams, options: RequestOptions = {}): Promise<TaskSchedule> {
  return apiClient.post<TaskSchedule>("/task-schedules/" + encodeURIComponent(params.task_schedule_id) + "/resume", undefined, { ...options });
}

export async function run_task_schedule(params: RunTaskScheduleParams, body: TaskScheduleRunRequest, options: RequestOptions = {}): Promise<ScheduleExecution> {
  return apiClient.post<ScheduleExecution>("/task-schedules/" + encodeURIComponent(params.task_schedule_id) + "/run", body, { ...options });
}

export async function list_task_schedule_executions(params: ListTaskScheduleExecutionsParams, options: RequestOptions = {}): Promise<ScheduleExecutionListResponse> {
  return apiClient.get<ScheduleExecutionListResponse>("/task-schedules/" + encodeURIComponent(params.task_schedule_id) + "/executions", { ...options, query: pickQuery(params, ["page_num","page_size","status","created_after","created_before"]) });
}

export async function get_task_schedule_reconcile_state(params: GetTaskScheduleReconcileStateParams, options: RequestOptions = {}): Promise<ScheduleReconcileState> {
  return apiClient.get<ScheduleReconcileState>("/task-schedules/" + encodeURIComponent(params.task_schedule_id) + "/reconcile-state", { ...options });
}
