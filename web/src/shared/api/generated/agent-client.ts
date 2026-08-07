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

export interface AgentProfile {
  id: string;
  name: string;
  revision: string;
  status: "ACTIVE" | "DISABLED";
  supported_agent_kinds: ("platform" | "coding")[];
  description?: string;
}

export interface Agent {
  id: string;
  name: string;
  description?: string;
  agent_profile_id: string;
  agent_profile_revision?: string;
  kind: "platform";
  status: "CREATING" | "READY" | "STARTING" | "RUNNING" | "IDLE" | "SUSPENDED" | "ERROR" | "DISABLED" | "DELETING";
  disabled: boolean;
  resource_version: number;
  created_at: string;
  updated_at: string;
  last_active_at?: string | null;
}

export interface AgentCreateRequest {
  name: string;
  description?: string;
  agent_profile_id: string;
  agent_profile_revision?: string;
  model_binding?: ModelBindingInput;
  runtime_policy?: Record<string, unknown>;
}

export interface AgentUpdateRequest {
  name?: string;
  description?: string;
  runtime_policy?: Record<string, unknown>;
  resource_version?: number;
}

export interface AgentSession {
  id: string;
  agent_id: string;
  title?: string;
  status: "OPEN" | "CLOSED" | "ARCHIVED";
  runtime_session_ref?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentSessionCreateRequest {
  title?: string;
}

export interface AgentSessionUpdateRequest {
  title?: string;
  resource_version?: number;
}

export interface AgentMessageRequest {
  content: string;
  attachments?: Reference[];
  idempotency_key?: string;
}

export interface AgentInvocation {
  id: string;
  agent_id: string;
  session_id: string;
  type: "CHAT" | "CODING" | "TOOL_OPERATION" | "BACKGROUND_OPERATION";
  status: "QUEUED" | "STARTING" | "RUNNING" | "WAITING_FOR_TOOL" | "WAITING_FOR_USER" | "SUCCEEDED" | "FAILED" | "CANCELING" | "CANCELED";
  user_message_id?: string | null;
  assistant_message_id?: string | null;
  atomic_task_id?: string | null;
  runtime_binding_id?: string | null;
  runtime_session_ref?: string | null;
  runtime_invocation_ref?: string | null;
  last_event_sequence?: number;
  failure_code?: string | null;
  failure_message?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentMessage {
  id: string;
  session_id: string;
  invocation_id?: string | null;
  role: "USER" | "ASSISTANT" | "SYSTEM" | "TOOL";
  content: string;
  attachments?: Reference[];
  created_at: string;
}

export interface AgentMemory {
  id: string;
  agent_id: string;
  session_id?: string | null;
  scope: "AGENT" | "SESSION";
  type: "FACT" | "PREFERENCE" | "SUMMARY" | "INSTRUCTION" | "CONTEXT";
  content: string;
  source_message_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface AgentMemoryCreateRequest {
  session_id?: string | null;
  scope: "AGENT" | "SESSION";
  type: "FACT" | "PREFERENCE" | "SUMMARY" | "INSTRUCTION" | "CONTEXT";
  content: string;
  source_message_id?: string | null;
}

export interface AgentMemoryUpdateRequest {
  content: string;
  resource_version?: number;
}

export interface AgentRuntime {
  id: string;
  agent_id: string;
  infra_runtime_id?: string | null;
  endpoint_ref?: string | null;
  runtime_profile_id: string;
  runtime_profile_revision: string;
  state: "CREATING" | "STARTING" | "READY" | "RUNNING" | "STOPPING" | "STOPPED" | "FAILED" | "DELETED";
  activity_state: "IDLE" | "ACTIVE" | "SUSPENDED";
  health_status?: "UNKNOWN" | "HEALTHY" | "UNHEALTHY";
  created_at: string;
  updated_at: string;
}

export interface RuntimeActionRequest {
  request_id?: string;
  resource_version?: number;
}

export interface ActionRequest {
  reason?: string;
  request_id?: string;
  resource_version?: number;
}

export interface ModelBindingInput {
  source_type: "USER_DEFAULT_MODEL" | "USER_PROVIDER_MODEL" | "PLATFORM_MODEL";
  source_ref: string;
  purpose: "CHAT" | "CODING" | "VISION" | "EMBEDDING";
}

export interface Reference {
  reference_type: string;
  reference_id: string;
}

export interface OperationResult {
  success: boolean;
}

export interface AgentProfileListResponse {
  total: number;
  items: AgentProfile[];
}

export interface AgentListResponse {
  total: number;
  items: Agent[];
}

export interface AgentSessionListResponse {
  total: number;
  items: AgentSession[];
}

export interface AgentMessageListResponse {
  total: number;
  items: AgentMessage[];
}

export interface AgentMemoryListResponse {
  total: number;
  items: AgentMemory[];
}

export interface AgentInvocationListResponse {
  total: number;
  items: AgentInvocation[];
}

export type ModelBinding = ModelBindingInput & { id?: string; status?: string; is_primary?: boolean; };

export interface SkillBinding {
  id: string;
  agent_id: string;
  skill_id: string;
  skill_version: string;
  enabled: boolean;
  configuration?: Record<string, unknown>;
}

export interface McpBinding {
  id: string;
  agent_id: string;
  name: string;
  server_type: "PLATFORM" | "REMOTE" | "RUNTIME_LOCAL";
  endpoint_ref: string;
  allowed_tools?: string[];
  enabled: boolean;
}

export interface McpBindingRequest {
  name: string;
  server_type: "PLATFORM" | "REMOTE" | "RUNTIME_LOCAL";
  endpoint_ref: string;
  credential_ref?: string | null;
  allowed_tools?: string[];
  configuration?: Record<string, unknown>;
}

export interface ModelBindingListResponse {
  total: number;
  items: ModelBinding[];
}

export interface SkillBindingListResponse {
  total: number;
  items: SkillBinding[];
}

export interface McpBindingListResponse {
  total: number;
  items: McpBinding[];
}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  retryable?: boolean;
  data?: Record<string, unknown>;
}

export interface ListAgentsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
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

export interface StartAgentRuntimeParams {
  agent_id: string;
}

export interface SuspendAgentRuntimeParams {
  agent_id: string;
}

export interface RecoverAgentRuntimeParams {
  agent_id: string;
}

export interface EnableAgentParams {
  agent_id: string;
}

export interface DisableAgentParams {
  agent_id: string;
}

export interface StopAgentRuntimeParams {
  agent_id: string;
}

export interface ListAgentSessionsParams {
  agent_id: string;
  page_num?: number;
  page_size?: number;
}

export interface CreateAgentSessionParams {
  agent_id: string;
}

export interface GetAgentSessionParams {
  session_id: string;
}

export interface UpdateAgentSessionParams {
  session_id: string;
}

export interface SendAgentMessageParams {
  session_id: string;
}

export interface ListAgentMessagesParams {
  session_id: string;
  page_num?: number;
  page_size?: number;
}

export interface CloseAgentSessionParams {
  session_id: string;
}

export interface ArchiveAgentSessionParams {
  session_id: string;
}

export interface ListAgentInvocationsParams {
  session_id: string;
  page_num?: number;
  page_size?: number;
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

export interface ListAgentMemoriesParams {
  agent_id: string;
  page_num?: number;
  page_size?: number;
  scope?: "AGENT" | "SESSION";
}

export interface CreateAgentMemoryParams {
  agent_id: string;
}

export interface GetAgentMemoryParams {
  memory_id: string;
}

export interface UpdateAgentMemoryParams {
  memory_id: string;
}

export interface DeleteAgentMemoryParams {
  memory_id: string;
}

export interface ListAgentModelBindingsParams {
  agent_id: string;
}

export interface ReplaceAgentModelBindingParams {
  agent_id: string;
}

export interface ListAgentSkillBindingsParams {
  agent_id: string;
}

export interface ListAgentMcpBindingsParams {
  agent_id: string;
}

export interface CreateAgentMcpBindingParams {
  agent_id: string;
}

export async function list_agent_profiles(options: RequestOptions = {}): Promise<AgentProfileListResponse> {
  return apiClient.get<AgentProfileListResponse>("/agent-profiles", { ...options });
}

export async function list_agents(params: ListAgentsParams = {}, options: RequestOptions = {}): Promise<AgentListResponse> {
  return apiClient.get<AgentListResponse>("/agents", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","statuses"]) });
}

export async function create_agent(body: AgentCreateRequest, options: RequestOptions = {}): Promise<Agent> {
  return apiClient.post<Agent>("/agents", body, { ...options });
}

export async function get_agent(params: GetAgentParams, options: RequestOptions = {}): Promise<Agent> {
  return apiClient.get<Agent>("/agents/" + encodeURIComponent(params.agent_id), { ...options });
}

export async function update_agent(params: UpdateAgentParams, body: AgentUpdateRequest, options: RequestOptions = {}): Promise<Agent> {
  return apiClient.patch<Agent>("/agents/" + encodeURIComponent(params.agent_id), body, { ...options });
}

export async function delete_agent(params: DeleteAgentParams, options: RequestOptions = {}): Promise<Agent> {
  return apiClient.delete<Agent>("/agents/" + encodeURIComponent(params.agent_id), { ...options });
}

export async function start_agent_runtime(params: StartAgentRuntimeParams, body: RuntimeActionRequest, options: RequestOptions = {}): Promise<AgentRuntime> {
  return apiClient.post<AgentRuntime>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/start", body, { ...options });
}

export async function suspend_agent_runtime(params: SuspendAgentRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<AgentRuntime> {
  return apiClient.post<AgentRuntime>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/suspend", body, { ...options });
}

export async function recover_agent_runtime(params: RecoverAgentRuntimeParams, body: RuntimeActionRequest, options: RequestOptions = {}): Promise<AgentRuntime> {
  return apiClient.post<AgentRuntime>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/recover", body, { ...options });
}

export async function enable_agent(params: EnableAgentParams, options: RequestOptions = {}): Promise<Agent> {
  return apiClient.post<Agent>("/agents/" + encodeURIComponent(params.agent_id) + "/enable", undefined, { ...options });
}

export async function disable_agent(params: DisableAgentParams, body: ActionRequest, options: RequestOptions = {}): Promise<Agent> {
  return apiClient.post<Agent>("/agents/" + encodeURIComponent(params.agent_id) + "/disable", body, { ...options });
}

export async function stop_agent_runtime(params: StopAgentRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<AgentRuntime> {
  return apiClient.post<AgentRuntime>("/agents/" + encodeURIComponent(params.agent_id) + "/runtime/stop", body, { ...options });
}

export async function list_agent_sessions(params: ListAgentSessionsParams, options: RequestOptions = {}): Promise<AgentSessionListResponse> {
  return apiClient.get<AgentSessionListResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/sessions", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_agent_session(params: CreateAgentSessionParams, body: AgentSessionCreateRequest, options: RequestOptions = {}): Promise<AgentSession> {
  return apiClient.post<AgentSession>("/agents/" + encodeURIComponent(params.agent_id) + "/sessions", body, { ...options });
}

export async function get_agent_session(params: GetAgentSessionParams, options: RequestOptions = {}): Promise<AgentSession> {
  return apiClient.get<AgentSession>("/agent-sessions/" + encodeURIComponent(params.session_id), { ...options });
}

export async function update_agent_session(params: UpdateAgentSessionParams, body: AgentSessionUpdateRequest, options: RequestOptions = {}): Promise<AgentSession> {
  return apiClient.patch<AgentSession>("/agent-sessions/" + encodeURIComponent(params.session_id), body, { ...options });
}

export async function send_agent_message(params: SendAgentMessageParams, body: AgentMessageRequest, options: RequestOptions = {}): Promise<AgentInvocation> {
  return apiClient.post<AgentInvocation>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/messages", body, { ...options });
}

export async function list_agent_messages(params: ListAgentMessagesParams, options: RequestOptions = {}): Promise<AgentMessageListResponse> {
  return apiClient.get<AgentMessageListResponse>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/messages", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function close_agent_session(params: CloseAgentSessionParams, body: ActionRequest, options: RequestOptions = {}): Promise<AgentSession> {
  return apiClient.post<AgentSession>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/close", body, { ...options });
}

export async function archive_agent_session(params: ArchiveAgentSessionParams, body: ActionRequest, options: RequestOptions = {}): Promise<AgentSession> {
  return apiClient.post<AgentSession>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/archive", body, { ...options });
}

export async function list_agent_invocations(params: ListAgentInvocationsParams, options: RequestOptions = {}): Promise<AgentInvocationListResponse> {
  return apiClient.get<AgentInvocationListResponse>("/agent-sessions/" + encodeURIComponent(params.session_id) + "/operations", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function get_agent_invocation(params: GetAgentInvocationParams, options: RequestOptions = {}): Promise<AgentInvocation> {
  return apiClient.get<AgentInvocation>("/agent-invocations/" + encodeURIComponent(params.invocation_id), { ...options });
}

export async function cancel_agent_invocation(params: CancelAgentInvocationParams, body: ActionRequest, options: RequestOptions = {}): Promise<AgentInvocation> {
  return apiClient.post<AgentInvocation>("/agent-invocations/" + encodeURIComponent(params.invocation_id) + "/cancel", body, { ...options });
}

export async function stream_agent_invocation_events(params: StreamAgentInvocationEventsParams, options: RequestOptions = {}): Promise<string> {
  return apiClient.get<string>("/agent-invocations/" + encodeURIComponent(params.invocation_id) + "/events", { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["Last-Event-ID"])) });
}

export async function list_agent_memories(params: ListAgentMemoriesParams, options: RequestOptions = {}): Promise<AgentMemoryListResponse> {
  return apiClient.get<AgentMemoryListResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/memories", { ...options, query: pickQuery(params, ["page_num","page_size","scope"]) });
}

export async function create_agent_memory(params: CreateAgentMemoryParams, body: AgentMemoryCreateRequest, options: RequestOptions = {}): Promise<AgentMemory> {
  return apiClient.post<AgentMemory>("/agents/" + encodeURIComponent(params.agent_id) + "/memories", body, { ...options });
}

export async function get_agent_memory(params: GetAgentMemoryParams, options: RequestOptions = {}): Promise<AgentMemory> {
  return apiClient.get<AgentMemory>("/agent-memories/" + encodeURIComponent(params.memory_id), { ...options });
}

export async function update_agent_memory(params: UpdateAgentMemoryParams, body: AgentMemoryUpdateRequest, options: RequestOptions = {}): Promise<AgentMemory> {
  return apiClient.patch<AgentMemory>("/agent-memories/" + encodeURIComponent(params.memory_id), body, { ...options });
}

export async function delete_agent_memory(params: DeleteAgentMemoryParams, options: RequestOptions = {}): Promise<OperationResult> {
  return apiClient.delete<OperationResult>("/agent-memories/" + encodeURIComponent(params.memory_id), { ...options });
}

export async function list_agent_model_bindings(params: ListAgentModelBindingsParams, options: RequestOptions = {}): Promise<ModelBindingListResponse> {
  return apiClient.get<ModelBindingListResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/model-bindings", { ...options });
}

export async function replace_agent_model_binding(params: ReplaceAgentModelBindingParams, body: ModelBindingInput, options: RequestOptions = {}): Promise<ModelBinding> {
  return apiClient.put<ModelBinding>("/agents/" + encodeURIComponent(params.agent_id) + "/model-bindings", body, { ...options });
}

export async function list_agent_skill_bindings(params: ListAgentSkillBindingsParams, options: RequestOptions = {}): Promise<SkillBindingListResponse> {
  return apiClient.get<SkillBindingListResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/skill-bindings", { ...options });
}

export async function list_agent_mcp_bindings(params: ListAgentMcpBindingsParams, options: RequestOptions = {}): Promise<McpBindingListResponse> {
  return apiClient.get<McpBindingListResponse>("/agents/" + encodeURIComponent(params.agent_id) + "/mcp-bindings", { ...options });
}

export async function create_agent_mcp_binding(params: CreateAgentMcpBindingParams, body: McpBindingRequest, options: RequestOptions = {}): Promise<McpBinding> {
  return apiClient.post<McpBinding>("/agents/" + encodeURIComponent(params.agent_id) + "/mcp-bindings", body, { ...options });
}
