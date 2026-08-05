/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/infrastructure/openapi.yaml.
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

export interface CreateRuntimeRequest {
  request_id: string;
  requesting_service: "task-center";
  owner_domain: "agent" | "appstudio" | "task-center" | "asset-library";
  owner_reference: string;
  request_user_id?: string;
  runtime_mode: "JOB" | "SERVICE";
  runtime_profile_id: string;
  runtime_profile_revision: string;
  source_ref?: string;
  mounts?: RuntimeMountInput[];
  configuration_bindings?: RuntimeConfigBindingInput[];
  endpoint_request?: RuntimeEndpointRequest | null;
  output_declarations?: RuntimeOutputDeclaration[];
  resource_requirement?: ResourceRequirement;
  timeout_policy?: TimeoutPolicy;
}

export interface RuntimeEndpointRequest {
  endpoint_name: string;
}

export interface RuntimeOutputDeclaration {
  output_key: string;
  relative_path: string;
  media_type: string;
}

export interface RuntimeMountInput {
  source_ref: string;
  target_path: string;
  read_only: boolean;
  mount_kind: "AGENT_WORKSPACE" | "STUDIO_WORKSPACE_REVISION" | "STUDIO_SNAPSHOT" | "ARTIFACT" | "TEMPORARY";
}

export interface RuntimeConfigBindingInput {
  name: string;
  binding_type: "PLAIN_CONFIG" | "MODEL_ACCESS" | "SECRET_REF" | "INTEGRATION_REF";
  reference: string;
}

export interface ResourceRequirement {
  cpu_cores?: number;
  memory_mb?: number;
  disk_mb?: number;
  gpu_count?: number;
  gpu_memory_mb?: number;
}

export interface TimeoutPolicy {
  startup_timeout_seconds?: number;
  execution_timeout_seconds?: number;
  idle_timeout_seconds?: number;
  maximum_lifetime_seconds?: number;
  expires_at?: string | null;
}

export interface InfraRuntime {
  id: string;
  runtime_mode: "JOB" | "SERVICE";
  status: "ACCEPTED" | "VALIDATING" | "SCHEDULING" | "PREPARING" | "RUNNING" | "SUCCEEDED" | "DEGRADED" | "STOPPING" | "STOPPED" | "FAILED" | "CANCELED" | "EXPIRED" | "DELETING" | "DELETED";
  requesting_service: "task-center";
  owner_domain: string;
  owner_reference: string;
  request_user_id?: string | null;
  runtime_profile_id: string;
  runtime_profile_revision: string;
  provider_type: "docker";
  endpoint_ref?: string | null;
  request_id: string;
  failure_code?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RuntimeEndpoint {
  id: string;
  runtime_id: string;
  endpoint_name?: string;
  visibility: "INTERNAL" | "USER_ACCESSIBLE" | "PUBLIC";
  status: "PENDING" | "READY" | "EXPIRED" | "REVOKED";
  display_ref?: string | null;
  expires_at?: string | null;
}

export interface ResolveEndpointRequest {
  owner_reference: string;
  purpose: "AGENT_RUNTIME_ADAPTER";
  audit_correlation_id: string;
}

export interface ResolvedEndpoint {
  endpoint_ref: string;
  runtime_id: string;
  protocol: "http" | "https";
  base_url: string;
  resolved_at: string;
  valid_until: string;
}

export interface InfraNode {
  id: string;
  status: "ONLINE" | "DRAINING" | "OFFLINE" | "DISABLED";
  cpu_cores: number;
  memory_mb: number;
  gpu_count?: number;
  provider_type: "docker";
}

export interface RuntimeProfile {
  id: string;
  revision: string;
  status: "ACTIVE" | "DISABLED";
  runtime_mode: "JOB" | "SERVICE";
  provider_type: "docker";
  capabilities?: string[];
}

export interface RuntimeOutput {
  id: string;
  runtime_id: string;
  output_key: string;
  artifact_id?: string | null;
  status: "PENDING" | "COLLECTED" | "FAILED";
  media_type?: string | null;
  size_bytes?: number | null;
  content_digest?: string | null;
  content_ref?: string | null;
  collected_at?: string | null;
}

export interface AttachArtifactRequest {
  artifact_id: string;
  size_bytes: number;
  content_digest: string;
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

export interface ActionRequest {
  request_id?: string;
  reason?: string;
}

export interface RuntimeListResponse {
  total: number;
  items: InfraRuntime[];
}

export interface NodeListResponse {
  total: number;
  items: InfraNode[];
}

export interface RuntimeProfileListResponse {
  total: number;
  items: RuntimeProfile[];
}

export interface RuntimeOutputListResponse {
  total: number;
  items: RuntimeOutput[];
}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  retryable?: boolean;
  data?: Record<string, unknown>;
}

export interface ListInfraRuntimesParams {
  page_num?: number;
  page_size?: number;
  owner_domain?: string;
  owner_reference?: string;
  status?: string;
}

export interface GetInfraRuntimeParams {
  runtime_id: string;
}

export interface DeleteInfraRuntimeParams {
  runtime_id: string;
}

export interface StartInfraRuntimeParams {
  runtime_id: string;
}

export interface StopInfraRuntimeParams {
  runtime_id: string;
}

export interface CancelInfraJobParams {
  runtime_id: string;
}

export interface ReconcileInfraRuntimeParams {
  runtime_id: string;
}

export interface GetInfraRuntimeEndpointParams {
  runtime_id: string;
}

export interface ResolveInfraRuntimeEndpointParams {
  endpoint_id: string;
}

export interface GetInfraRuntimeLogsParams {
  runtime_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ListInfraNodesParams {
  page_num?: number;
  page_size?: number;
  status?: string;
}

export interface GetInfraNodeParams {
  node_id: string;
}

export interface GetInfraRuntimeProfileParams {
  profile_id: string;
}

export interface ListInfraRuntimeOutputsParams {
  runtime_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ReadInfraRuntimeOutputContentParams {
  output_id: string;
}

export interface AttachInfraRuntimeOutputArtifactParams {
  output_id: string;
}

export async function list_infra_runtimes(params: ListInfraRuntimesParams = {}, options: RequestOptions = {}): Promise<RuntimeListResponse> {
  return apiClient.get<RuntimeListResponse>("/infra/runtimes", { ...options, query: pickQuery(params, ["page_num","page_size","owner_domain","owner_reference","status"]) });
}

export async function create_infra_runtime(body: CreateRuntimeRequest, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.post<InfraRuntime>("/infra/runtimes", body, { ...options });
}

export async function get_infra_runtime(params: GetInfraRuntimeParams, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.get<InfraRuntime>("/infra/runtimes/" + encodeURIComponent(params.runtime_id), { ...options });
}

export async function delete_infra_runtime(params: DeleteInfraRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.request<InfraRuntime>("/infra/runtimes/" + encodeURIComponent(params.runtime_id), { ...{ ...options }, method: "DELETE", body: body });
}

export async function start_infra_runtime(params: StartInfraRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.post<InfraRuntime>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/start", body, { ...options });
}

export async function stop_infra_runtime(params: StopInfraRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.post<InfraRuntime>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/stop", body, { ...options });
}

export async function cancel_infra_job(params: CancelInfraJobParams, body: ActionRequest, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.post<InfraRuntime>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/cancel", body, { ...options });
}

export async function reconcile_infra_runtime(params: ReconcileInfraRuntimeParams, body: ActionRequest, options: RequestOptions = {}): Promise<InfraRuntime> {
  return apiClient.post<InfraRuntime>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/reconcile", body, { ...options });
}

export async function get_infra_runtime_endpoint(params: GetInfraRuntimeEndpointParams, options: RequestOptions = {}): Promise<RuntimeEndpoint> {
  return apiClient.get<RuntimeEndpoint>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/endpoint", { ...options });
}

export async function resolve_infra_runtime_endpoint(params: ResolveInfraRuntimeEndpointParams, body: ResolveEndpointRequest, options: RequestOptions = {}): Promise<ResolvedEndpoint | ErrorResponse> {
  return apiClient.post<ResolvedEndpoint | ErrorResponse>("/infra/endpoints/" + encodeURIComponent(params.endpoint_id) + "/resolve", body, { ...options });
}

export async function get_infra_runtime_logs(params: GetInfraRuntimeLogsParams, options: RequestOptions = {}): Promise<RuntimeLogListResponse> {
  return apiClient.get<RuntimeLogListResponse>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/logs", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function list_infra_nodes(params: ListInfraNodesParams = {}, options: RequestOptions = {}): Promise<NodeListResponse> {
  return apiClient.get<NodeListResponse>("/infra/nodes", { ...options, query: pickQuery(params, ["page_num","page_size","status"]) });
}

export async function get_infra_node(params: GetInfraNodeParams, options: RequestOptions = {}): Promise<InfraNode> {
  return apiClient.get<InfraNode>("/infra/nodes/" + encodeURIComponent(params.node_id), { ...options });
}

export async function list_infra_runtime_profiles(options: RequestOptions = {}): Promise<RuntimeProfileListResponse> {
  return apiClient.get<RuntimeProfileListResponse>("/infra/runtime-profiles", { ...options });
}

export async function get_infra_runtime_profile(params: GetInfraRuntimeProfileParams, options: RequestOptions = {}): Promise<RuntimeProfile> {
  return apiClient.get<RuntimeProfile>("/infra/runtime-profiles/" + encodeURIComponent(params.profile_id), { ...options });
}

export async function list_infra_runtime_outputs(params: ListInfraRuntimeOutputsParams, options: RequestOptions = {}): Promise<RuntimeOutputListResponse> {
  return apiClient.get<RuntimeOutputListResponse>("/infra/runtimes/" + encodeURIComponent(params.runtime_id) + "/outputs", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function read_infra_runtime_output_content(params: ReadInfraRuntimeOutputContentParams, options: RequestOptions = {}): Promise<Blob> {
  return apiClient.requestBlob("/infra/runtime-outputs/" + encodeURIComponent(params.output_id) + "/content", { ...{ ...options }, method: "GET" });
}

export async function attach_infra_runtime_output_artifact(params: AttachInfraRuntimeOutputArtifactParams, body: AttachArtifactRequest, options: RequestOptions = {}): Promise<RuntimeOutput | ErrorResponse> {
  return apiClient.post<RuntimeOutput | ErrorResponse>("/infra/runtime-outputs/" + encodeURIComponent(params.output_id) + "/attach-artifact", body, { ...options });
}
