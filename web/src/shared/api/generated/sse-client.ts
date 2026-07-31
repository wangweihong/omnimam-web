/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/sse/openapi.yaml.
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

export const UserEventTypeValues = ["atomic_task.created","atomic_task.blocked","atomic_task.ready","atomic_task.started","atomic_task.progressed","atomic_task.retrying","atomic_task.cancel_requested","atomic_task.succeeded","atomic_task.failed","atomic_task.canceled","atomic_task.timed_out","atomic_task.skipped","task_attempt.created","task_attempt.started","task_attempt.succeeded","task_attempt.failed","task_attempt.canceled","task_attempt.timed_out","task_group.created","task_group.started","task_group.progressed","task_group.succeeded","task_group.failed","task_group.canceled","dag_task_group.created","dag_task_group.started","dag_task_group.progressed","dag_task_group.succeeded","dag_task_group.failed","dag_task_group.canceled","artifact.created","artifact.transferring","artifact.processing","artifact.preview_ready","artifact.ready","artifact.processing_failed","artifact.registration_succeeded","artifact.registration_failed","artifact.deleted","asset_version.processing_started","asset_version.processing_progressed","asset_version.ready","asset_version.ready_with_warnings","asset_version.processing_failed","canvas.run.created","canvas.run.started","canvas.run.progressed","canvas.run.succeeded","canvas.run.failed","canvas.run.cancelled","canvas.node.ready","canvas.node.queued","canvas.node.started","canvas.node.progressed","canvas.node.output_available","canvas.node.succeeded","canvas.node.failed","canvas.node.skipped","canvas.node.cancelled","notification.created","notification.updated","notification.deleted","notification.unread_count_changed"] as const;
export type UserEventType = typeof UserEventTypeValues[number];

export interface UserEventEnvelope {
  event_id: number;
  event_type: UserEventType;
  event_version: number;
  occurred_at: string;
  aggregate_type: string;
  aggregate_id: string;
  aggregate_version: number;
  correlation_id?: string | null;
  causation_id?: string | null;
  application_run_id?: string | null;
  task_group_id?: string | null;
  dag_task_group_id?: string | null;
  atomic_task_id?: string | null;
  task_attempt_id?: string | null;
  artifact_id?: string | null;
  asset_id?: string | null;
  asset_version_id?: string | null;
  canvas_run_id?: string | null;
  canvas_node_run_id?: string | null;
  notification_id?: string | null;
  payload: unknown;
}

export interface AtomicTaskEventPayload {
  from_status?: string | null;
  status?: "PENDING" | "BLOCKED" | "READY" | "RUNNING" | "RETRYING" | "CANCEL_REQUESTED" | "SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT" | "SKIPPED";
  progress?: number | null;
  phase?: string | null;
  current?: number | null;
  total?: number | null;
  message_code?: string | null;
  current_attempt?: number | null;
  retry_at?: string | null;
  error_code?: string | null;
  retryable?: boolean | null;
  output_summary?: Record<string, unknown>;
}

export interface TaskAttemptEventPayload {
  attempt_no: number;
  from_status?: string | null;
  status: "SCHEDULED" | "RUNNING" | "SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT";
  error_code?: string | null;
  retryable?: boolean | null;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface TaskGroupEventPayload {
  group_type: "TASK_GROUP" | "DAG_TASK_GROUP";
  from_status?: string | null;
  status: "PENDING" | "RUNNING" | "CANCEL_REQUESTED" | "SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT";
  progress?: number;
  total?: number;
  pending?: number;
  blocked?: number;
  running?: number;
  success?: number;
  failed?: number;
  canceled?: number;
  skipped?: number;
}

export interface ArtifactEventPayload {
  output_key?: string;
  media_type?: string;
  processing_status: "created" | "transferring" | "processing" | "ready" | "failed" | "deleted";
  processing_progress?: number | null;
  processing_phase?: string | null;
  preview_available?: boolean;
  preview_ref?: string | null;
  thumbnail_ref?: string | null;
  size_bytes?: number | null;
  processing_error_code?: string | null;
  processing_retryable?: boolean | null;
  registration_status: "pending" | "registered" | "failed";
  asset_id?: string | null;
  registration_error_code?: string | null;
  registration_retryable?: boolean | null;
  ready_at?: string | null;
}

export interface AssetVersionEventPayload {
  asset_id: string;
  asset_version_id: string;
  status: "processing" | "ready" | "ready_with_warnings" | "failed";
  expected_count: number;
  completed_count: number;
  failed_count: number;
  task_group_id?: string | null;
  atomic_task_id?: string | null;
  error_code?: string | null;
}

export interface CanvasRunEventPayload {
  canvas_run_id: string;
  canvas_id?: string | null;
  canvas_version_id?: string | null;
  from_status?: string | null;
  status: "PENDING" | "RUNNING" | "SUCCESS" | "PARTIAL_SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT";
  progress: number;
  task_creation_status?: "PENDING" | "CREATED" | "RETRYABLE_FAILED" | null;
  summary?: Record<string, unknown>;
  changed_flow_summaries?: Record<string, unknown>[];
  warnings?: Record<string, unknown>[];
  error_code?: string | null;
}

export interface CanvasNodeEventPayload {
  canvas_run_id: string;
  canvas_node_run_id: string;
  node_id: string;
  execution_key: string;
  from_status?: string | null;
  status?: "PENDING" | "BLOCKED" | "READY" | "RUNNING" | "RETRYING" | "SUCCESS" | "PARTIAL_SUCCESS" | "FAILED" | "CANCELED" | "TIMEOUT" | "SKIPPED" | "REUSED" | null;
  status_reason?: string | null;
  result_mode?: "executed" | "reused" | "passive" | "client_generated" | null;
  progress?: number | null;
  port_key?: string | null;
  shard_key?: string | null;
  shard_index?: number | null;
  atomic_task_id?: string | null;
  artifact_id?: string | null;
  artifact_summary?: Record<string, unknown> | null;
  warnings?: Record<string, unknown>[];
  error_code?: string | null;
}

export interface NotificationEventPayload {
  notification_id: string;
  notification_topic?: string | null;
  category?: "system" | "task" | "asset" | "application" | "provider" | "storage" | "security" | "agent" | "canvas" | null;
  severity?: "info" | "success" | "warning" | "error" | "critical" | null;
  inbox_status?: "unread" | "read" | "archived" | null;
  attention_status?: "informational" | "action_required" | "resolved" | null;
  occurrence_count?: number | null;
  navigation_available?: boolean | null;
  changed_fields?: string[];
  deleted_at?: string | null;
}

export interface NotificationUnreadCountEventPayload {
  unread_count: number;
  critical_count: number;
  action_required_count: number;
}

export interface UserEventListResponse {
  total: number;
  items: UserEventEnvelope[];
}

export interface EventSyncState {
  latest_event_id: number;
  earliest_available_event_id: number;
  retention_seconds: number;
  server_time: string;
}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  messages: { "zh-CN": string; "en-US": string; };
  detail?: string;
  retryable: boolean;
  data?: Record<string, unknown>;
}

export interface ListCurrentUserEventsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: "event_id" | "occurred_at";
  sort_order?: "asc" | "desc";
  after_event_id?: number;
  event_types?: string;
  aggregate_type?: string;
  aggregate_id?: string;
  created_after?: string;
  created_before?: string;
}

export async function list_current_user_events(params: ListCurrentUserEventsParams = {}, options: RequestOptions = {}): Promise<UserEventListResponse | ErrorResponse> {
  return apiClient.get<UserEventListResponse | ErrorResponse>("/events", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","after_event_id","event_types","aggregate_type","aggregate_id","created_after","created_before"]) });
}

export async function get_current_user_event_sync_state(options: RequestOptions = {}): Promise<EventSyncState | ErrorResponse> {
  return apiClient.get<EventSyncState | ErrorResponse>("/events/sync-state", { ...options });
}
