/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/appstudio/openapi.yaml.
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

export interface StudioApplication {
  id: string;
  name: string;
  description?: string;
  status: "CREATING" | "READY" | "ARCHIVED" | "ERROR";
  current_version_id?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudioApplicationCreateRequest {
  name: string;
  description?: string;
  initial_requirement: string;
  application_type?: "STATIC_WEB" | "WEB_WITH_LIGHT_BACKEND";
  backend_required?: boolean;
  coding_agent_profile?: string;
  coding_model_selection: StudioCodingModelSelection;
  attachments?: StudioAgentAttachment[];
  idempotency_key: string;
}

export interface StudioApplicationCreateResponse {
  application: StudioApplication;
  dag_task_group_id: string;
}

export interface StudioApplicationInitializationRetryRequest {
  idempotency_key: string;
}

export interface StudioApplicationInitialization {
  studio_application_id: string;
  dag_task_group_id: string;
  status: StudioApplicationInitializationStatus;
  progress: number;
  stages: StudioApplicationInitializationStage[];
  updated_at: string;
}

export const StudioApplicationInitializationStatusValues = ["PENDING","RUNNING","SUCCESS","ERROR"] as const;
export type StudioApplicationInitializationStatus = typeof StudioApplicationInitializationStatusValues[number];

export interface StudioApplicationInitializationStage {
  stage: "GITLAB_PROJECT" | "GITLAB_WEBHOOK" | "APPLICATION_INITIALIZATION" | "FIRST_CODING_INVOCATION";
  status: StudioApplicationInitializationStatus;
  attempt_count: number;
  failed_at?: string | null;
  latest_error?: StudioApplicationInitializationSafeError | null;
  updated_at: string;
}

export interface StudioApplicationInitializationSafeError {
  code: string;
  message: string;
  messages: { "zh-CN": string; "en-US": string; };
  occurred_at: string;
}

export interface GitLabWebhookPayload {
  project: { id: number; };
  ref?: string | null;
  checkout_sha?: string | null;
  object_attributes?: Record<string, unknown> | null;
  [key: string]: unknown;
}

export interface GitLabWebhookAccepted {
  accepted: true;
  duplicate: boolean;
  dag_task_group_id?: string | null;
}

export interface StudioCodingModelSelection {
  source_type: "USER_DEFAULT_MODEL" | "USER_PROVIDER_MODEL" | "PLATFORM_MODEL";
  source_ref: string;
}

export interface StudioApplicationUpdateRequest {
  name?: string;
  description?: string;
  resource_version?: number;
}

export interface StudioAgentStatus {
  studio_application_id: string;
  agent_id: string;
  session_id: string;
  generation: number;
  status: "CREATING" | "READY" | "STARTING" | "RUNNING" | "IDLE" | "SUSPENDED" | "ERROR" | "DISABLED" | "DELETING";
  current_invocation_id?: string | null;
}

export interface StudioAgentRuntime {
  runtime_id: string;
  agent_id: string;
  generation: number;
  state: "CREATING" | "STARTING" | "READY" | "RUNNING" | "STOPPING" | "STOPPED" | "FAILED" | "DELETED";
  activity_state: "IDLE" | "ACTIVE";
  health_status: "HEALTHY" | "UNHEALTHY" | "UNKNOWN";
  started_at?: string | null;
  stopped_at?: string | null;
  last_health_at?: string | null;
  uptime_seconds: number;
  idle_timeout_seconds: 1800;
  maximum_lifetime_seconds: 28800;
  current_task?: StudioAgentRuntimeCurrentTask;
}

export type StudioAgentRuntimeHistoryItem = StudioAgentRuntime & { is_current: boolean; };

export interface StudioAgentRuntimeCurrentTask {
  id: string;
  type: "CHAT" | "CODING" | "TOOL_OPERATION" | "BACKGROUND_OPERATION";
  status: "QUEUED" | "STARTING" | "RUNNING" | "WAITING_FOR_TOOL" | "WAITING_FOR_USER" | "CANCELING";
  started_at?: string | null;
}

export interface StudioAgentRuntimeListResponse {
  total: number;
  items: StudioAgentRuntimeHistoryItem[];
}

export interface StudioAgentRuntimeLogEntry {
  occurred_at: string;
  level: "INFO" | "WARN" | "ERROR";
  message: string;
}

export interface StudioAgentRuntimeLogListResponse {
  total: number;
  items: StudioAgentRuntimeLogEntry[];
}

export interface StudioAgentRuntimeHealth {
  status: "HEALTHY" | "UNHEALTHY" | "UNKNOWN";
  source: "PROJECTION" | "LIVE";
  checked_at: string;
  reason?: "NO_HEALTH_OBSERVATION" | "RUNTIME_NOT_PROVISIONED" | "RUNTIME_NOT_RUNNING" | "RUNTIME_SERVICE_UNREACHABLE" | "RUNTIME_SERVICE_UNHEALTHY" | "INFRASTRUCTURE_UNAVAILABLE" | "PROBE_INDETERMINATE" | null;
}

export interface StudioAgentMessageRequest {
  instruction: string;
  idempotency_key: string;
  attachments?: StudioAgentAttachment[];
}

export interface StudioAgentAttachment {
  type: "ASSET" | "ARTIFACT" | "SOURCE_FILE" | "BUILD_LOG" | "PREVIEW_LOG";
  reference_id: string;
}

export interface StudioAgentMessage {
  id: string;
  invocation_id: string | null;
  role: "USER" | "ASSISTANT" | "SYSTEM" | "TOOL";
  content: string;
  attachments: StudioAgentAttachment[];
  created_at: string;
}

export interface StudioAgentMessageListResponse {
  total: number;
  items: StudioAgentMessage[];
}

export interface StudioAgentInvocation {
  id: string;
  agent_id: string;
  session_id: string;
  generation: number;
  type: "CODING";
  status: "QUEUED" | "STARTING" | "RUNNING" | "WAITING_FOR_TOOL" | "WAITING_FOR_USER" | "SUCCEEDED" | "FAILED" | "CANCELING" | "CANCELED";
  user_message_id: string;
  assistant_message_id: string;
  atomic_task_id?: string | null;
  runtime_binding_id?: string | null;
  runtime_session_ref?: string | null;
  runtime_invocation_ref?: string | null;
  last_event_sequence?: number;
  resulting_change_set_id?: string | null;
  resulting_source_revision?: number | null;
  failure_code?: string | null;
  failure_message?: string | null;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface StudioAgentInvocationListResponse {
  total: number;
  items: StudioAgentInvocation[];
}

export type StudioAgentInvocationEventEnvelope = StudioAgentInvocationStartedEvent | StudioAgentMessageDeltaEvent | StudioAgentMessageCompletedEvent | StudioAgentToolRequestedEvent | StudioAgentToolStartedEvent | StudioAgentToolProgressEvent | StudioAgentToolCompletedEvent | StudioAgentToolFailedEvent | StudioAgentUserInputRequiredEvent | StudioAgentInvocationCompletedEvent | StudioAgentInvocationFailedEvent | StudioAgentInvocationCanceledEvent;

export interface StudioAgentInvocationEventBase {
  invocation_id: string;
  sequence_no: number;
  occurred_at: string;
}

export type StudioAgentInvocationStartedEvent = StudioAgentInvocationEventBase & { event: "invocation.started"; payload: StudioAgentInvocationStartedPayload; };

export type StudioAgentMessageDeltaEvent = StudioAgentInvocationEventBase & { event: "message.delta"; payload: StudioAgentMessageDeltaPayload; };

export type StudioAgentMessageCompletedEvent = StudioAgentInvocationEventBase & { event: "message.completed"; payload: StudioAgentMessageCompletedPayload; };

export type StudioAgentToolRequestedEvent = StudioAgentInvocationEventBase & { event: "tool.requested"; payload: StudioAgentToolRequestedPayload; };

export type StudioAgentToolStartedEvent = StudioAgentInvocationEventBase & { event: "tool.started"; payload: StudioAgentToolStartedPayload; };

export type StudioAgentToolProgressEvent = StudioAgentInvocationEventBase & { event: "tool.progress"; payload: StudioAgentToolProgressPayload; };

export type StudioAgentToolCompletedEvent = StudioAgentInvocationEventBase & { event: "tool.completed"; payload: StudioAgentToolCompletedPayload; };

export type StudioAgentToolFailedEvent = StudioAgentInvocationEventBase & { event: "tool.failed"; payload: StudioAgentToolFailedPayload; };

export type StudioAgentUserInputRequiredEvent = StudioAgentInvocationEventBase & { event: "user.input_required"; payload: StudioAgentUserInputRequiredPayload; };

export type StudioAgentInvocationCompletedEvent = StudioAgentInvocationEventBase & { event: "invocation.completed"; payload: StudioAgentInvocationCompletedPayload; };

export type StudioAgentInvocationFailedEvent = StudioAgentInvocationEventBase & { event: "invocation.failed"; payload: StudioAgentInvocationFailedPayload; };

export type StudioAgentInvocationCanceledEvent = StudioAgentInvocationEventBase & { event: "invocation.canceled"; payload: StudioAgentInvocationCanceledPayload; };

export interface StudioAgentInvocationStartedPayload {
  status: "RUNNING";
}

export interface StudioAgentMessageDeltaPayload {
  message_id: string;
  delta: string;
}

export interface StudioAgentMessageCompletedPayload {
  message_id: string;
  role: "ASSISTANT";
  content: string;
  attachments: StudioAgentAttachment[];
  created_at: string;
}

export interface StudioAgentToolRequestedPayload {
  tool_call_id: string;
  tool_name: string;
  input_summary?: string;
}

export interface StudioAgentToolStartedPayload {
  tool_call_id: string;
  tool_name: string;
}

export interface StudioAgentToolProgressPayload {
  tool_call_id: string;
  tool_name: string;
  progress_message: string;
  progress_percent?: number;
}

export interface StudioAgentToolCompletedPayload {
  tool_call_id: string;
  tool_name: string;
  output_summary?: string;
}

export interface StudioAgentToolFailedPayload {
  tool_call_id: string;
  tool_name: string;
  failure_code: string;
  failure_message: string;
}

export interface StudioAgentUserInputRequiredPayload {
  request_id: string;
  prompt: string;
}

export interface StudioAgentInvocationCompletedPayload {
  status: "SUCCEEDED";
  assistant_message_id: string;
}

export interface StudioAgentInvocationFailedPayload {
  status: "FAILED";
  failure_code: string;
  failure_message: string;
}

export interface StudioAgentInvocationCanceledPayload {
  status: "CANCELED";
  reason?: string;
}

export interface StudioAgentReplaceRequest {
  idempotency_key: string;
  coding_agent_profile?: string;
  coding_model_selection?: string;
}

export interface StudioSourceState {
  studio_application_id: string;
  current_revision: number;
  status: "INITIALIZING" | "READY" | "ARCHIVED" | "ERROR";
  updated_at: string;
}

export interface SourceFile {
  path: string;
  content_digest: string;
  size_bytes: number;
  deleted: boolean;
  protected?: boolean;
}

export interface SourceFileListResponse {
  total: number;
  items: SourceFile[];
}

export interface FileContent {
  path: string;
  content: string;
  truncated: boolean;
  source_revision?: number;
}

export interface ChangeSetRequest {
  base_revision: number;
  idempotency_key: string;
  operations: ChangeOperation[];
  summary?: string;
}

export interface ChangeOperation {
  operation: "create" | "update" | "delete" | "move";
  path: string;
  content?: string | null;
  target_path?: string | null;
}

export interface ChangeSet {
  id: string;
  studio_application_id: string;
  base_revision: number;
  target_revision?: number | null;
  status: "PENDING" | "APPLIED" | "REJECTED" | "FAILED";
  idempotency_key?: string;
  created_at: string;
}

export interface SnapshotRequest {
  source_revision: number;
  idempotency_key?: string;
}

export interface StudioSourceSnapshot {
  id: string;
  studio_application_id: string;
  source_revision: number;
  commit_sha?: string;
  git_ref?: string;
  status: "PENDING" | "READY" | "FAILED";
  content_digest: string | null;
  manifest_digest: string | null;
  created_at: string;
}

export interface StudioApplicationVersion {
  id: string;
  studio_application_id: string;
  source_snapshot_id: string;
  version: string;
  status: "DRAFT" | "PUBLISHED" | "RETIRED";
  published_at?: string | null;
}

export interface StudioApplicationVersionCreateRequest {
  source_snapshot_id: string;
  version: string;
  idempotency_key: string;
}

export interface StudioBuild {
  id: string;
  owner_user_id: string;
  name: string;
  studio_application_id: string;
  source_snapshot_id: string;
  atomic_task_id?: string | null;
  pipeline_id?: number | null;
  pipeline_url?: string | null;
  commit_sha?: string;
  artifact_id?: string | null;
  artifact_digest?: string | null;
  status: "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELED";
  diagnostics_summary?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface StudioBuildBatchSummaryRequest {
  items: StudioBuildBatchSummaryRequestItem[];
}

export interface StudioBuildBatchSummaryRequestItem {
  id: string;
}

export interface StudioBuildProducerProjection {
  id: string;
  owner_user_id: string;
  name: string;
  status: "PENDING" | "RUNNING" | "SUCCEEDED" | "FAILED" | "CANCELED";
}

export interface StudioBuildBatchSummaryItem {
  id: string;
  studio_build: StudioBuildProducerProjection | null;
}

export interface StudioBuildBatchSummaryResponse {
  total: number;
  items: StudioBuildBatchSummaryItem[];
}

export interface BuildRequest {
  source_snapshot_id: string;
  idempotency_key: string;
  studio_application_version_id?: string | null;
}

export interface StudioPreviewRuntime {
  id: string;
  studio_application_id: string;
  source_revision: number;
  status: "PENDING" | "RUNNING" | "STOPPED" | "FAILED" | "EXPIRED";
  diagnostics_summary?: Record<string, unknown>;
  endpoint_summary?: EndpointSummary;
  created_at: string;
  updated_at: string;
}

export interface PreviewRequest {
  source_revision?: number;
  idempotency_key?: string;
}

export interface RestoreRevisionRequest {
  source_revision: number;
  base_revision: number;
  idempotency_key: string;
}

export interface SourceSearchResponse {
  total: number;
  items: SourceSearchHit[];
}

export interface SourceSearchHit {
  path: string;
  line_number: number;
  snippet: string;
  source_revision?: number;
}

export interface RuntimeLogListResponse {
  total: number;
  items: RuntimeLogEntry[];
}

export interface RuntimeLogEntry {
  occurred_at: string;
  level: "INFO" | "WARN" | "ERROR";
  message: string;
  source?: string;
}

export interface RuntimeConfig {
  id: string;
  studio_application_version_id: string;
  environment: "preview" | "production";
  resource_version: number;
  public_config?: Record<string, unknown>;
  secret_references: string[];
  integration_references: string[];
  validation_status?: "VALID" | "INVALID" | "UNAVAILABLE";
}

export interface RuntimeConfigRequest {
  public_config?: Record<string, unknown>;
  secret_references?: string[];
  integration_references?: string[];
  resource_version?: number;
}

export interface ReleaseRequest {
  studio_build_id: string;
  studio_application_version_id: string;
  environment: "preview" | "production";
  runtime_config_id: string;
  idempotency_key: string;
}

export interface StudioRelease {
  id: string;
  studio_application_id: string;
  studio_application_version_id: string;
  studio_build_id: string;
  runtime_config_id: string;
  environment: "preview" | "production";
  artifact_id: string;
  artifact_digest: string;
  status: "PENDING" | "DEPLOYING" | "READY" | "FAILED" | "SUPERSEDED";
  runtime_instance_id?: string | null;
  rollback_of_release_id?: string | null;
  created_at: string;
}

export interface StudioRuntimeInstance {
  id: string;
  studio_release_id: string;
  environment: "preview" | "production";
  atomic_task_id?: string | null;
  infra_runtime_id?: string | null;
  status: "CREATING" | "READY" | "DEGRADED" | "STOPPED" | "FAILED";
  health_status: "UNKNOWN" | "HEALTHY" | "UNHEALTHY";
  is_current: boolean;
  endpoint_summary?: EndpointSummary;
  created_at: string;
  updated_at: string;
}

export interface EndpointSummary {
  display_ref?: string | null;
  visibility: "INTERNAL" | "USER_ACCESSIBLE" | "PUBLIC";
  status: "PENDING" | "READY" | "EXPIRED" | "REVOKED";
  expires_at?: string | null;
}

export interface ActionRequest {
  reason?: string;
  request_id?: string;
  resource_version?: number;
}

export interface StudioApplicationListResponse {
  total: number;
  items: StudioApplication[];
}

export interface StudioBuildListResponse {
  total: number;
  items: StudioBuild[];
}

export interface StudioReleaseListResponse {
  total: number;
  items: StudioRelease[];
}

export interface StudioApplicationVersionListResponse {
  total: number;
  items: StudioApplicationVersion[];
}

export interface StudioRuntimeInstanceListResponse {
  total: number;
  items: StudioRuntimeInstance[];
}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  retryable?: boolean;
  data?: Record<string, unknown>;
}

export interface ReceiveAppstudioGitlabWebhookParams {
  "X-Gitlab-Token": string;
  "X-Gitlab-Event": "Push Hook" | "Pipeline Hook";
  "X-Gitlab-Event-UUID"?: string;
}

export interface ListStudioApplicationsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
}

export interface GetStudioApplicationParams {
  studio_application_id: string;
}

export interface UpdateStudioApplicationParams {
  studio_application_id: string;
}

export interface GetStudioApplicationInitializationParams {
  studio_application_id: string;
}

export interface RetryStudioApplicationInitializationParams {
  studio_application_id: string;
}

export interface ArchiveStudioApplicationParams {
  studio_application_id: string;
}

export interface GetStudioAgentStatusParams {
  studio_application_id: string;
}

export interface GetStudioAgentRuntimeParams {
  studio_application_id: string;
}

export interface ListStudioAgentRuntimesParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ListStudioAgentRuntimeLogsParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface GetStudioAgentRuntimeHealthParams {
  studio_application_id: string;
  probe?: boolean;
}

export interface ListStudioAgentMessagesParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface SendStudioAgentMessageParams {
  studio_application_id: string;
}

export interface ListStudioAgentInvocationsParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface GetStudioAgentInvocationParams {
  studio_application_id: string;
  agent_invocation_id: string;
}

export interface CancelStudioAgentInvocationParams {
  studio_application_id: string;
  agent_invocation_id: string;
}

export interface SuspendStudioAgentParams {
  studio_application_id: string;
}

export interface ResumeStudioAgentParams {
  studio_application_id: string;
}

export interface ReplaceStudioAgentParams {
  studio_application_id: string;
}

export interface GetStudioSourceStateParams {
  studio_application_id: string;
}

export interface ListStudioSourceFilesParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
  source_revision?: number;
  prefix?: string;
}

export interface GetStudioFileContentParams {
  studio_application_id: string;
  path: string;
  source_revision?: number;
}

export interface ApplyStudioChangeSetParams {
  studio_application_id: string;
}

export interface CreateStudioSourceSnapshotParams {
  studio_application_id: string;
}

export interface GetStudioSourceSnapshotParams {
  studio_application_id: string;
  source_snapshot_id: string;
}

export interface ListStudioBuildsParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface CreateStudioBuildParams {
  studio_application_id: string;
}

export interface GetStudioBuildParams {
  studio_build_id: string;
}

export interface CancelStudioBuildParams {
  studio_build_id: string;
}

export interface GetStudioPreviewRuntimeParams {
  studio_application_id: string;
}

export interface RefreshStudioPreviewParams {
  studio_application_id: string;
}

export interface StopStudioPreviewRuntimeParams {
  studio_application_id: string;
}

export interface GetRuntimeConfigParams {
  studio_application_version_id: string;
  environment: string;
}

export interface ReplaceRuntimeConfigParams {
  studio_application_version_id: string;
  environment: string;
}

export interface ListStudioReleasesParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface CreateStudioReleaseParams {
  studio_application_id: string;
}

export interface GetStudioReleaseParams {
  studio_release_id: string;
}

export interface RollbackStudioReleaseParams {
  studio_release_id: string;
}

export interface SearchStudioSourceParams {
  studio_application_id: string;
  query: string;
  source_revision?: number;
  page_num?: number;
  page_size?: number;
}

export interface RestoreStudioSourceRevisionParams {
  studio_application_id: string;
}

export interface CreateStudioApplicationVersionParams {
  studio_application_id: string;
}

export interface ListStudioApplicationVersionsParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ListStudioRuntimeInstancesParams {
  studio_application_id: string;
  environment?: "preview" | "production";
  status?: string;
  page_num?: number;
  page_size?: number;
}

export interface GetStudioBuildLogsParams {
  studio_build_id: string;
  page_num?: number;
  page_size?: number;
}

export interface GetStudioRuntimeInstanceParams {
  studio_runtime_instance_id: string;
}

export interface StopStudioRuntimeInstanceParams {
  studio_runtime_instance_id: string;
}

export interface GetStudioRuntimeLogsParams {
  studio_runtime_instance_id: string;
  page_num?: number;
  page_size?: number;
}

export async function receive_appstudio_gitlab_webhook(params: ReceiveAppstudioGitlabWebhookParams, body: GitLabWebhookPayload, options: RequestOptions = {}): Promise<GitLabWebhookAccepted> {
  return apiClient.post<GitLabWebhookAccepted>("/appstudio/webhook", body, { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Gitlab-Token","X-Gitlab-Event","X-Gitlab-Event-UUID"])) });
}

export async function list_studio_applications(params: ListStudioApplicationsParams = {}, options: RequestOptions = {}): Promise<StudioApplicationListResponse> {
  return apiClient.get<StudioApplicationListResponse>("/studio-applications", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
}

export async function create_studio_application(body: StudioApplicationCreateRequest, options: RequestOptions = {}): Promise<StudioApplicationCreateResponse> {
  return apiClient.post<StudioApplicationCreateResponse>("/studio-applications", body, { ...options });
}

export async function get_studio_application(params: GetStudioApplicationParams, options: RequestOptions = {}): Promise<StudioApplication> {
  return apiClient.get<StudioApplication>("/studio-applications/" + encodeURIComponent(params.studio_application_id), { ...options });
}

export async function update_studio_application(params: UpdateStudioApplicationParams, body: StudioApplicationUpdateRequest, options: RequestOptions = {}): Promise<StudioApplication> {
  return apiClient.patch<StudioApplication>("/studio-applications/" + encodeURIComponent(params.studio_application_id), body, { ...options });
}

export async function get_studio_application_initialization(params: GetStudioApplicationInitializationParams, options: RequestOptions = {}): Promise<StudioApplicationInitialization> {
  return apiClient.get<StudioApplicationInitialization>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/initialization", { ...options });
}

export async function retry_studio_application_initialization(params: RetryStudioApplicationInitializationParams, body: StudioApplicationInitializationRetryRequest, options: RequestOptions = {}): Promise<StudioApplicationInitialization> {
  return apiClient.post<StudioApplicationInitialization>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/initialization/retry", body, { ...options });
}

export async function archive_studio_application(params: ArchiveStudioApplicationParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioApplication> {
  return apiClient.post<StudioApplication>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/archive", body, { ...options });
}

export async function get_studio_agent_status(params: GetStudioAgentStatusParams, options: RequestOptions = {}): Promise<StudioAgentStatus> {
  return apiClient.get<StudioAgentStatus>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent", { ...options });
}

export async function get_studio_agent_runtime(params: GetStudioAgentRuntimeParams, options: RequestOptions = {}): Promise<StudioAgentRuntime> {
  return apiClient.get<StudioAgentRuntime>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/runtime", { ...options });
}

export async function list_studio_agent_runtimes(params: ListStudioAgentRuntimesParams, options: RequestOptions = {}): Promise<StudioAgentRuntimeListResponse> {
  return apiClient.get<StudioAgentRuntimeListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/runtimes", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function list_studio_agent_runtime_logs(params: ListStudioAgentRuntimeLogsParams, options: RequestOptions = {}): Promise<StudioAgentRuntimeLogListResponse> {
  return apiClient.get<StudioAgentRuntimeLogListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/runtime/logs", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function get_studio_agent_runtime_health(params: GetStudioAgentRuntimeHealthParams, options: RequestOptions = {}): Promise<StudioAgentRuntimeHealth> {
  return apiClient.get<StudioAgentRuntimeHealth>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/runtime/health", { ...options, query: pickQuery(params, ["probe"]) });
}

export async function list_studio_agent_messages(params: ListStudioAgentMessagesParams, options: RequestOptions = {}): Promise<StudioAgentMessageListResponse> {
  return apiClient.get<StudioAgentMessageListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/messages", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function send_studio_agent_message(params: SendStudioAgentMessageParams, body: StudioAgentMessageRequest, options: RequestOptions = {}): Promise<StudioAgentInvocation> {
  return apiClient.post<StudioAgentInvocation>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/messages", body, { ...options });
}

export async function list_studio_agent_invocations(params: ListStudioAgentInvocationsParams, options: RequestOptions = {}): Promise<StudioAgentInvocationListResponse> {
  return apiClient.get<StudioAgentInvocationListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/invocations", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function get_studio_agent_invocation(params: GetStudioAgentInvocationParams, options: RequestOptions = {}): Promise<StudioAgentInvocation> {
  return apiClient.get<StudioAgentInvocation>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/invocations/" + encodeURIComponent(params.agent_invocation_id), { ...options });
}

export async function cancel_studio_agent_invocation(params: CancelStudioAgentInvocationParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioAgentInvocation> {
  return apiClient.post<StudioAgentInvocation>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/invocations/" + encodeURIComponent(params.agent_invocation_id) + "/cancel", body, { ...options });
}

export async function suspend_studio_agent(params: SuspendStudioAgentParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioAgentStatus> {
  return apiClient.post<StudioAgentStatus>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/suspend", body, { ...options });
}

export async function resume_studio_agent(params: ResumeStudioAgentParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioAgentStatus> {
  return apiClient.post<StudioAgentStatus>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/resume", body, { ...options });
}

export async function replace_studio_agent(params: ReplaceStudioAgentParams, body: StudioAgentReplaceRequest, options: RequestOptions = {}): Promise<StudioAgentStatus> {
  return apiClient.post<StudioAgentStatus>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/agent/replace", body, { ...options });
}

export async function get_studio_source_state(params: GetStudioSourceStateParams, options: RequestOptions = {}): Promise<StudioSourceState> {
  return apiClient.get<StudioSourceState>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source", { ...options });
}

export async function list_studio_source_files(params: ListStudioSourceFilesParams, options: RequestOptions = {}): Promise<SourceFileListResponse> {
  return apiClient.get<SourceFileListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source/files", { ...options, query: pickQuery(params, ["page_num","page_size","source_revision","prefix"]) });
}

export async function get_studio_file_content(params: GetStudioFileContentParams, options: RequestOptions = {}): Promise<FileContent> {
  return apiClient.get<FileContent>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source/file-content", { ...options, query: pickQuery(params, ["path","source_revision"]) });
}

export async function apply_studio_change_set(params: ApplyStudioChangeSetParams, body: ChangeSetRequest, options: RequestOptions = {}): Promise<ChangeSet> {
  return apiClient.post<ChangeSet>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source/change-sets", body, { ...options });
}

export async function create_studio_source_snapshot(params: CreateStudioSourceSnapshotParams, body: SnapshotRequest, options: RequestOptions = {}): Promise<StudioSourceSnapshot> {
  return apiClient.post<StudioSourceSnapshot>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source-snapshots", body, { ...options });
}

export async function get_studio_source_snapshot(params: GetStudioSourceSnapshotParams, options: RequestOptions = {}): Promise<StudioSourceSnapshot> {
  return apiClient.get<StudioSourceSnapshot>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source-snapshots/" + encodeURIComponent(params.source_snapshot_id), { ...options });
}

export async function list_studio_builds(params: ListStudioBuildsParams, options: RequestOptions = {}): Promise<StudioBuildListResponse> {
  return apiClient.get<StudioBuildListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/builds", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_studio_build(params: CreateStudioBuildParams, body: BuildRequest, options: RequestOptions = {}): Promise<StudioBuild> {
  return apiClient.post<StudioBuild>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/builds", body, { ...options });
}

export async function batch_get_studio_build_summaries(body: StudioBuildBatchSummaryRequest, options: RequestOptions = {}): Promise<StudioBuildBatchSummaryResponse> {
  return apiClient.post<StudioBuildBatchSummaryResponse>("/studio-builds/batch-summaries", body, { ...options });
}

export async function get_studio_build(params: GetStudioBuildParams, options: RequestOptions = {}): Promise<StudioBuild> {
  return apiClient.get<StudioBuild>("/studio-builds/" + encodeURIComponent(params.studio_build_id), { ...options });
}

export async function cancel_studio_build(params: CancelStudioBuildParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioBuild> {
  return apiClient.post<StudioBuild>("/studio-builds/" + encodeURIComponent(params.studio_build_id) + "/cancel", body, { ...options });
}

export async function get_studio_preview_runtime(params: GetStudioPreviewRuntimeParams, options: RequestOptions = {}): Promise<StudioPreviewRuntime> {
  return apiClient.get<StudioPreviewRuntime>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/preview-runtime", { ...options });
}

export async function refresh_studio_preview(params: RefreshStudioPreviewParams, body: PreviewRequest, options: RequestOptions = {}): Promise<StudioPreviewRuntime> {
  return apiClient.post<StudioPreviewRuntime>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/preview-checks", body, { ...options });
}

export async function stop_studio_preview_runtime(params: StopStudioPreviewRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioPreviewRuntime> {
  return apiClient.post<StudioPreviewRuntime>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/preview-runtime/stop", body, { ...options });
}

export async function get_runtime_config(params: GetRuntimeConfigParams, options: RequestOptions = {}): Promise<RuntimeConfig> {
  return apiClient.get<RuntimeConfig>("/studio-application-versions/" + encodeURIComponent(params.studio_application_version_id) + "/runtime-configs/" + encodeURIComponent(params.environment), { ...options });
}

export async function replace_runtime_config(params: ReplaceRuntimeConfigParams, body: RuntimeConfigRequest, options: RequestOptions = {}): Promise<RuntimeConfig> {
  return apiClient.put<RuntimeConfig>("/studio-application-versions/" + encodeURIComponent(params.studio_application_version_id) + "/runtime-configs/" + encodeURIComponent(params.environment), body, { ...options });
}

export async function list_studio_releases(params: ListStudioReleasesParams, options: RequestOptions = {}): Promise<StudioReleaseListResponse> {
  return apiClient.get<StudioReleaseListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/releases", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_studio_release(params: CreateStudioReleaseParams, body: ReleaseRequest, options: RequestOptions = {}): Promise<StudioRelease> {
  return apiClient.post<StudioRelease>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/releases", body, { ...options });
}

export async function get_studio_release(params: GetStudioReleaseParams, options: RequestOptions = {}): Promise<StudioRelease> {
  return apiClient.get<StudioRelease>("/studio-releases/" + encodeURIComponent(params.studio_release_id), { ...options });
}

export async function rollback_studio_release(params: RollbackStudioReleaseParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioRelease> {
  return apiClient.post<StudioRelease>("/studio-releases/" + encodeURIComponent(params.studio_release_id) + "/rollback", body, { ...options });
}

export async function search_studio_source(params: SearchStudioSourceParams, options: RequestOptions = {}): Promise<SourceSearchResponse> {
  return apiClient.get<SourceSearchResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source/search", { ...options, query: pickQuery(params, ["query","source_revision","page_num","page_size"]) });
}

export async function restore_studio_source_revision(params: RestoreStudioSourceRevisionParams, body: RestoreRevisionRequest, options: RequestOptions = {}): Promise<ChangeSet> {
  return apiClient.post<ChangeSet>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/source/restore", body, { ...options });
}

export async function create_studio_application_version(params: CreateStudioApplicationVersionParams, body: StudioApplicationVersionCreateRequest, options: RequestOptions = {}): Promise<StudioApplicationVersion> {
  return apiClient.post<StudioApplicationVersion>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/versions", body, { ...options });
}

export async function list_studio_application_versions(params: ListStudioApplicationVersionsParams, options: RequestOptions = {}): Promise<StudioApplicationVersionListResponse> {
  return apiClient.get<StudioApplicationVersionListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/versions", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function list_studio_runtime_instances(params: ListStudioRuntimeInstancesParams, options: RequestOptions = {}): Promise<StudioRuntimeInstanceListResponse> {
  return apiClient.get<StudioRuntimeInstanceListResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/runtime-instances", { ...options, query: pickQuery(params, ["environment","status","page_num","page_size"]) });
}

export async function get_studio_build_logs(params: GetStudioBuildLogsParams, options: RequestOptions = {}): Promise<RuntimeLogListResponse> {
  return apiClient.get<RuntimeLogListResponse>("/studio-builds/" + encodeURIComponent(params.studio_build_id) + "/logs", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function get_studio_runtime_instance(params: GetStudioRuntimeInstanceParams, options: RequestOptions = {}): Promise<StudioRuntimeInstance> {
  return apiClient.get<StudioRuntimeInstance>("/studio-runtime-instances/" + encodeURIComponent(params.studio_runtime_instance_id), { ...options });
}

export async function stop_studio_runtime_instance(params: StopStudioRuntimeInstanceParams, body: ActionRequest, options: RequestOptions = {}): Promise<StudioRuntimeInstance> {
  return apiClient.post<StudioRuntimeInstance>("/studio-runtime-instances/" + encodeURIComponent(params.studio_runtime_instance_id) + "/stop", body, { ...options });
}

export async function get_studio_runtime_logs(params: GetStudioRuntimeLogsParams, options: RequestOptions = {}): Promise<RuntimeLogListResponse> {
  return apiClient.get<RuntimeLogListResponse>("/studio-runtime-instances/" + encodeURIComponent(params.studio_runtime_instance_id) + "/logs", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}
