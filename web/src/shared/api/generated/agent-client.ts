/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/agent/openapi.yaml.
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

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  messages: { "zh-CN": string; "en-US": string; };
  retryable: boolean;
  detail?: string;
  data?: Record<string, unknown>;
}

export interface ActionReason {
  reason?: string;
}

export interface AgentSummary {
  id: string;
  name: string;
  kind: "platform" | "coding";
  provider: "hermes" | "opencode";
  status: AgentStatus;
}

export interface WorkspaceSummary {
  id: string;
  workspace_type: "agent" | "studio";
  name: string;
  status: string;
  current_revision?: number | null;
}

export interface RuntimeProviderSummary {
  id: string;
  name: string;
  provider_type: "docker" | "kubernetes";
  status: "ACTIVE" | "DEGRADED" | "UNAVAILABLE" | "DISABLED";
}

export interface AgentRuntimeSummary {
  id: string;
  state: RuntimeState;
  activity_state: "IDLE" | "BUSY" | "UNKNOWN";
  generation: number;
  ready_at?: string | null;
}

export interface AtomicTaskSummary {
  id: string;
  status: string;
  progress: number;
  resource_version: number;
}

export const AgentStatusValues = ["CREATING","READY","STARTING","RUNNING","IDLE","SUSPENDED","ERROR","DISABLED","DELETING"] as const;
export type AgentStatus = typeof AgentStatusValues[number];

export const RuntimeStateValues = ["PENDING","CREATING","STARTING","RUNNING","SUSPENDING","SUSPENDED","STOPPING","FAILED","DELETING","DELETED"] as const;
export type RuntimeState = typeof RuntimeStateValues[number];

export interface Agent {
  id: string;
  name: string;
  description: string;
  owner_user_id: string;
  kind: "platform" | "coding";
  provider: "hermes" | "opencode";
  workspace_type: "agent" | "studio";
  workspace_id: string;
  workspace: WorkspaceSummary;
  status: AgentStatus;
  status_reason_code?: string | null;
  disabled: boolean;
  current_runtime_id?: string | null;
  current_runtime?: AgentRuntimeSummary | null;
  runtime_profile_id?: string | null;
  preferred_runtime_provider_id?: string | null;
  preferred_runtime_provider?: RuntimeProviderSummary | null;
  system_prompt?: string;
  permission_profile_id?: string | null;
  last_started_at?: string | null;
  last_active_at?: string | null;
  last_suspended_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface AgentCreateRequest {
  name: string;
  description?: string;
  kind: "platform" | "coding";
  provider: "hermes" | "opencode";
  agent_workspace_id?: string;
  studio_workspace_id?: string;
  runtime_profile_id?: string;
  preferred_runtime_provider_id?: string;
  provider_config?: Record<string, unknown>;
  system_prompt?: string;
  permission_profile_id?: string;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  preferred_runtime_provider_id?: string;
  provider_config?: Record<string, unknown>;
  system_prompt?: string;
  permission_profile_id?: string;
  resource_version?: number;
}

export interface AgentListResponse {
  total: number;
  items: Agent[];
}

export interface AgentSession {
  id: string;
  name: string;
  agent_id: string;
  agent: AgentSummary;
  owner_user_id: string;
  title: string;
  status: "CREATING" | "ACTIVE" | "PROCESSING" | "IDLE" | "SUSPENDED" | "CLOSED" | "ERROR";
  status_reason_code?: string | null;
  current_runtime_id?: string | null;
  current_runtime?: AgentRuntimeSummary | null;
  context_version: number;
  summary: string;
  last_message_at?: string | null;
  last_invocation_at?: string | null;
  last_compacted_at?: string | null;
  closed_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface AgentSessionCreateRequest {
  title?: string;
  idempotency_key?: string;
}

export interface AgentSessionListResponse {
  total: number;
  items: AgentSession[];
}

export interface AgentMessage {
  id: string;
  session_id: string;
  invocation_id?: string | null;
  role: "user" | "assistant" | "system" | "tool";
  message_type: "text" | "tool_call" | "tool_result" | "code_diff" | "artifact" | "approval_request" | "error" | "status";
  content: string;
  structured_content?: Record<string, unknown>;
  sequence_no: number;
  parent_message_id?: string | null;
  token_count?: number;
  created_at: string;
}

export interface AgentInvocation {
  id: string;
  name: string;
  agent_id: string;
  agent: AgentSummary;
  session_id: string;
  owner_user_id: string;
  runtime_id?: string | null;
  runtime?: AgentRuntimeSummary | null;
  atomic_task_id: string;
  atomic_task?: AtomicTaskSummary | null;
  sequence_no: number;
  parent_invocation_id?: string | null;
  input_message_id?: string | null;
  status: "QUEUED" | "WAITING_RUNTIME" | "RESTORING_CONTEXT" | "RUNNING" | "WAITING_USER" | "SUCCEEDED" | "FAILED" | "CANCELED" | "TIMEOUT" | "LOST";
  started_at?: string | null;
  heartbeat_at?: string | null;
  completed_at?: string | null;
  output_summary?: string;
  result?: Record<string, unknown>;
  error_code?: string | null;
  error_message?: string | null;
  messages: AgentMessage[];
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface AgentInvocationCreateRequest {
  content: string;
  structured_content?: Record<string, unknown>;
  parent_invocation_id?: string;
  idempotency_key: string;
}

export interface AgentInvocationListResponse {
  total: number;
  items: AgentInvocation[];
}

export interface AgentRuntime {
  id: string;
  name: string;
  agent_id: string;
  agent: AgentSummary;
  runtime_provider_id: string;
  runtime_provider: RuntimeProviderSummary;
  agent_provider: "hermes" | "opencode";
  state: RuntimeState;
  activity_state: "IDLE" | "BUSY" | "UNKNOWN";
  workspace_type: "agent" | "studio";
  workspace_id: string;
  workspace?: WorkspaceSummary;
  image_digest?: string;
  generation: number;
  heartbeat_at?: string | null;
  ready_at?: string | null;
  idle_since?: string | null;
  stopped_at?: string | null;
  error_code?: string | null;
  error_message?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface NullableAgentRuntimeResponse {
  data: AgentRuntime | null;
}

export interface RuntimeActionRequest {
  idempotency_key: string;
  runtime_provider_id?: string;
  reason?: string;
}

export interface RuntimeLogItem {
  sequence_no: number;
  occurred_at: string;
  level: "DEBUG" | "INFO" | "WARN" | "ERROR";
  message: string;
}

export interface RuntimeLogListResponse {
  total: number;
  items: RuntimeLogItem[];
}

export interface AgentWorkspace {
  id: string;
  name: string;
  description: string;
  owner_type: "agent" | "user" | "system";
  owner_id: string;
  owner_agent?: AgentSummary | null;
  status: "CREATING" | "READY" | "MOUNTED" | "ERROR" | "DELETING" | "DELETED";
  storage_type: "local_directory" | "docker_volume" | "nfs" | "pvc";
  size_bytes: number;
  quota_bytes: number;
  current_snapshot_id?: string | null;
  current_snapshot?: AgentWorkspaceSnapshotSummary | null;
  status_reason_code?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface AgentWorkspaceCreateRequest {
  name: string;
  description?: string;
  storage_type?: "local_directory" | "docker_volume" | "nfs" | "pvc";
  quota_bytes?: number;
}

export interface AgentWorkspaceListResponse {
  total: number;
  items: AgentWorkspace[];
}

export interface AgentWorkspaceSnapshotSummary {
  id: string;
  name: string;
  status: string;
  size_bytes: number;
  created_at: string;
}

export type AgentWorkspaceSnapshot = AgentWorkspaceSnapshotSummary & { workspace_id: string; content_digest?: string | null; error_code?: string | null; completed_at?: string | null; resource_version: number; updated_at: string; };

export interface AgentWorkspaceSnapshotListResponse {
  total: number;
  items: AgentWorkspaceSnapshot[];
}

export interface SnapshotCreateRequest {
  name?: string;
  description?: string;
  idempotency_key?: string;
}

export interface WorkspaceRestoreRequest {
  snapshot_id: string;
  idempotency_key: string;
  reason?: string;
}

export interface RuntimeProvider {
  id: string;
  name: string;
  description: string;
  provider_type: "docker" | "kubernetes";
  status: "ACTIVE" | "DEGRADED" | "UNAVAILABLE" | "DISABLED";
  enabled: boolean;
  is_default: boolean;
  capabilities?: Record<string, unknown>;
  capacity_summary: Record<string, unknown>;
  status_reason_code?: string | null;
  last_health_check_at?: string | null;
  last_reconciled_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface RuntimeProviderListResponse {
  total: number;
  items: RuntimeProvider[];
}

export interface ReconcileRequest {
  idempotency_key: string;
  repair?: boolean;
  reason?: string;
}

export interface TaskReference {
  atomic_task_id: string;
  atomic_task: AtomicTaskSummary;
}

export interface ListAgentsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  kinds?: string;
  statuses?: string;
}

export interface GetAgentParams {
  agent_id: string;
}

export interface UpdateAgentParams {
  agent_id: string;
}

export interface DeleteAgentParams {
  agent_id: string;
}

export interface DisableAgentParams {
  agent_id: string;
}

export interface EnableAgentParams {
  agent_id: string;
}

export interface SuspendAgentParams {
  agent_id: string;
}

export interface ListAgentSessionsParams {
  agent_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  statuses?: string;
}

export interface CreateAgentSessionParams {
  agent_id: string;
}

export interface GetAgentSessionParams {
  session_id: string;
}

export interface CloseAgentSessionParams {
  session_id: string;
}

export interface ListAgentInvocationsParams {
  session_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  statuses?: string;
}

export interface CreateAgentInvocationParams {
  session_id: string;
}

export interface GetAgentInvocationParams {
  invocation_id: string;
}

export interface CancelAgentInvocationParams {
  invocation_id: string;
}

export interface StreamAgentInvocationEventsParams {
  invocation_id: string;
  "Last-Event-ID"?: string;
}

export interface GetAgentRuntimeParams {
  agent_id: string;
}

export interface StartAgentRuntimeParams {
  agent_id: string;
}

export interface SuspendAgentRuntimeParams {
  agent_id: string;
}

export interface RebuildAgentRuntimeParams {
  agent_id: string;
}

export interface ListAgentRuntimeLogsParams {
  runtime_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: "occurred_at";
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
}

export interface ListAgentWorkspacesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  statuses?: string;
}

export interface GetAgentWorkspaceParams {
  workspace_id: string;
}

export interface DeleteAgentWorkspaceParams {
  workspace_id: string;
}

export interface ListAgentWorkspaceSnapshotsParams {
  workspace_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
}

export interface CreateAgentWorkspaceSnapshotParams {
  workspace_id: string;
}

export interface RestoreAgentWorkspaceParams {
  workspace_id: string;
}

export interface ListAgentRuntimeProvidersParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  statuses?: string;
}

export interface ReconcileAgentRuntimeProviderParams {
  runtime_provider_id: string;
}

export async function list_agents(params: ListAgentsParams = {}, options: RequestOptions = {}): Promise<AgentListResponse | ErrorResponse> {
  return apiClient.get<AgentListResponse | ErrorResponse>("/agents", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","kinds","statuses"]) });
}

export async function create_agent(body: AgentCreateRequest, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.post<Agent | ErrorResponse>("/agents", body, { ...options });
}

export async function get_agent(params: GetAgentParams, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.get<Agent | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id), { ...options });
}

export async function update_agent(params: UpdateAgentParams, body: AgentUpdateRequest, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.patch<Agent | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id), body, { ...options });
}

export async function delete_agent(params: DeleteAgentParams, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.delete<Agent | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id), { ...options });
}

export async function disable_agent(params: DisableAgentParams, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.post<Agent | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/disable", undefined, { ...options });
}

export async function enable_agent(params: EnableAgentParams, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.post<Agent | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/enable", undefined, { ...options });
}

export async function suspend_agent(params: SuspendAgentParams, options: RequestOptions = {}): Promise<Agent | ErrorResponse> {
  return apiClient.post<Agent | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/suspend", undefined, { ...options });
}

export async function list_agent_sessions(params: ListAgentSessionsParams, options: RequestOptions = {}): Promise<AgentSessionListResponse | ErrorResponse> {
  return apiClient.get<AgentSessionListResponse | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/sessions", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function create_agent_session(params: CreateAgentSessionParams, body: AgentSessionCreateRequest, options: RequestOptions = {}): Promise<AgentSession | ErrorResponse> {
  return apiClient.post<AgentSession | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/sessions", body, { ...options });
}

export async function get_agent_session(params: GetAgentSessionParams, options: RequestOptions = {}): Promise<AgentSession | ErrorResponse> {
  return apiClient.get<AgentSession | ErrorResponse>("/agent-sessions/" + encodeURIComponent(params.session_id), { ...options });
}

export async function close_agent_session(params: CloseAgentSessionParams, options: RequestOptions = {}): Promise<AgentSession | ErrorResponse> {
  return apiClient.post<AgentSession | ErrorResponse>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/close", undefined, { ...options });
}

export async function list_agent_invocations(params: ListAgentInvocationsParams, options: RequestOptions = {}): Promise<AgentInvocationListResponse | ErrorResponse> {
  return apiClient.get<AgentInvocationListResponse | ErrorResponse>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/invocations", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function create_agent_invocation(params: CreateAgentInvocationParams, body: AgentInvocationCreateRequest, options: RequestOptions = {}): Promise<AgentInvocation | ErrorResponse> {
  return apiClient.post<AgentInvocation | ErrorResponse>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/invocations", body, { ...options });
}

export async function get_agent_invocation(params: GetAgentInvocationParams, options: RequestOptions = {}): Promise<AgentInvocation | ErrorResponse> {
  return apiClient.get<AgentInvocation | ErrorResponse>("/agent-invocations/" + encodeURIComponent(params.invocation_id), { ...options });
}

export async function cancel_agent_invocation(params: CancelAgentInvocationParams, options: RequestOptions = {}): Promise<AgentInvocation | ErrorResponse> {
  return apiClient.post<AgentInvocation | ErrorResponse>("/agent-invocations/" + encodeURIComponent(params.invocation_id) + "/cancel", undefined, { ...options });
}

export async function stream_agent_invocation_events(params: StreamAgentInvocationEventsParams, options: RequestOptions = {}): Promise<string> {
  return apiClient.get<string>("/agent-invocations/" + encodeURIComponent(params.invocation_id) + "/events", { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["Last-Event-ID"])) });
}

export async function get_agent_runtime(params: GetAgentRuntimeParams, options: RequestOptions = {}): Promise<NullableAgentRuntimeResponse | ErrorResponse> {
  return apiClient.get<NullableAgentRuntimeResponse | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime", { ...options });
}

export async function start_agent_runtime(params: StartAgentRuntimeParams, body: RuntimeActionRequest, options: RequestOptions = {}): Promise<AgentRuntime | ErrorResponse> {
  return apiClient.post<AgentRuntime | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/start", body, { ...options });
}

export async function suspend_agent_runtime(params: SuspendAgentRuntimeParams, options: RequestOptions = {}): Promise<AgentRuntime | ErrorResponse> {
  return apiClient.post<AgentRuntime | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/suspend", undefined, { ...options });
}

export async function rebuild_agent_runtime(params: RebuildAgentRuntimeParams, body: RuntimeActionRequest, options: RequestOptions = {}): Promise<AgentRuntime | ErrorResponse> {
  return apiClient.post<AgentRuntime | ErrorResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/rebuild", body, { ...options });
}

export async function list_agent_runtime_logs(params: ListAgentRuntimeLogsParams, options: RequestOptions = {}): Promise<RuntimeLogListResponse | ErrorResponse> {
  return apiClient.get<RuntimeLogListResponse | ErrorResponse>("/agent-runtimes/" + encodeURIComponent(params.runtime_id) + "/logs", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before"]) });
}

export async function list_agent_workspaces(params: ListAgentWorkspacesParams = {}, options: RequestOptions = {}): Promise<AgentWorkspaceListResponse | ErrorResponse> {
  return apiClient.get<AgentWorkspaceListResponse | ErrorResponse>("/agent-workspaces", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function create_agent_workspace(body: AgentWorkspaceCreateRequest, options: RequestOptions = {}): Promise<AgentWorkspace | ErrorResponse> {
  return apiClient.post<AgentWorkspace | ErrorResponse>("/agent-workspaces", body, { ...options });
}

export async function get_agent_workspace(params: GetAgentWorkspaceParams, options: RequestOptions = {}): Promise<AgentWorkspace | ErrorResponse> {
  return apiClient.get<AgentWorkspace | ErrorResponse>("/agent-workspaces/" + encodeURIComponent(params.workspace_id), { ...options });
}

export async function delete_agent_workspace(params: DeleteAgentWorkspaceParams, options: RequestOptions = {}): Promise<AgentWorkspace | ErrorResponse> {
  return apiClient.delete<AgentWorkspace | ErrorResponse>("/agent-workspaces/" + encodeURIComponent(params.workspace_id), { ...options });
}

export async function list_agent_workspace_snapshots(params: ListAgentWorkspaceSnapshotsParams, options: RequestOptions = {}): Promise<AgentWorkspaceSnapshotListResponse | ErrorResponse> {
  return apiClient.get<AgentWorkspaceSnapshotListResponse | ErrorResponse>("/agent-workspaces/" + encodeURIComponent(params.workspace_id) + "/snapshots", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before"]) });
}

export async function create_agent_workspace_snapshot(params: CreateAgentWorkspaceSnapshotParams, body: SnapshotCreateRequest, options: RequestOptions = {}): Promise<AgentWorkspaceSnapshot | ErrorResponse> {
  return apiClient.post<AgentWorkspaceSnapshot | ErrorResponse>("/agent-workspaces/" + encodeURIComponent(params.workspace_id) + "/snapshots", body, { ...options });
}

export async function restore_agent_workspace(params: RestoreAgentWorkspaceParams, body: WorkspaceRestoreRequest, options: RequestOptions = {}): Promise<AgentWorkspace | ErrorResponse> {
  return apiClient.post<AgentWorkspace | ErrorResponse>("/agent-workspaces/" + encodeURIComponent(params.workspace_id) + "/restore", body, { ...options });
}

export async function list_agent_runtime_providers(params: ListAgentRuntimeProvidersParams = {}, options: RequestOptions = {}): Promise<RuntimeProviderListResponse | ErrorResponse> {
  return apiClient.get<RuntimeProviderListResponse | ErrorResponse>("/agent-runtime-providers", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function reconcile_agent_runtime_provider(params: ReconcileAgentRuntimeProviderParams, body: ReconcileRequest, options: RequestOptions = {}): Promise<TaskReference | ErrorResponse> {
  return apiClient.post<TaskReference | ErrorResponse>("/agent-runtime-providers/" + encodeURIComponent(params.runtime_provider_id) + "/reconcile", body, { ...options });
}
