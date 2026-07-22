/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/workflow-canvas/openapi.yaml.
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
  detail?: string | null;
  retryable: boolean;
  causes?: ValidationIssue[];
  data?: Record<string, unknown> | null;
}

export interface ActionResult {
  success: boolean;
}

export const VisibilityValues = ["PRIVATE","PROJECT"] as const;
export type Visibility = typeof VisibilityValues[number];

export const NodeKindValues = ["data","processor","generator","controller","orchestrator","viewer"] as const;
export type NodeKind = typeof NodeKindValues[number];

export const ExecutionModeValues = ["passive","atomic","expanded"] as const;
export type ExecutionMode = typeof ExecutionModeValues[number];

export const PortDirectionValues = ["input","output"] as const;
export type PortDirection = typeof PortDirectionValues[number];

export const PortCardinalityValues = ["single","multiple"] as const;
export type PortCardinality = typeof PortCardinalityValues[number];

export const ConnectionTypeValues = ["data","control"] as const;
export type ConnectionType = typeof ConnectionTypeValues[number];

export const CanvasRunStatusValues = ["PENDING","RUNNING","SUCCESS","PARTIAL_SUCCESS","FAILED","CANCELED","TIMEOUT"] as const;
export type CanvasRunStatus = typeof CanvasRunStatusValues[number];

export const NodeRunStatusValues = ["PENDING","BLOCKED","READY","RUNNING","RETRYING","SUCCESS","PARTIAL_SUCCESS","FAILED","CANCELED","TIMEOUT","SKIPPED","REUSED"] as const;
export type NodeRunStatus = typeof NodeRunStatusValues[number];

export const TaskCreationStatusValues = ["PENDING","CREATED","RETRYABLE_FAILED"] as const;
export type TaskCreationStatus = typeof TaskCreationStatusValues[number];

export const ReusePolicyValues = ["rerun_all","reuse_valid_outputs","reuse_required"] as const;
export type ReusePolicy = typeof ReusePolicyValues[number];

export const RunFailurePolicyValues = ["continue_independent_flows","fail_fast"] as const;
export type RunFailurePolicy = typeof RunFailurePolicyValues[number];

export const RunScopeModeValues = ["all","flows","only_nodes","until_nodes","from_nodes"] as const;
export type RunScopeMode = typeof RunScopeModeValues[number];

export const ResultModeValues = ["executed","reused","passive","client_generated"] as const;
export type ResultMode = typeof ResultModeValues[number];

export type JsonValue = unknown | null;

export interface PortDefinition {
  key: string;
  label: string;
  direction: PortDirection;
  data_type: string;
  required: boolean;
  cardinality: PortCardinality;
  connection_type: ConnectionType;
  allows_literal?: boolean;
  default_value?: JsonValue;
  required_for_completion?: boolean;
  artifact_ready_timeout_seconds?: number | null;
}

export interface ExecutionBinding {
  mode: ExecutionMode;
  binding_version: string;
  function_ref?: string | null;
  application_version_id?: string | null;
  max_dynamic_tasks?: number | null;
}

export interface RendererCapability {
  renderer_key: string;
  renderer_version: string;
  supports_client_generated_output?: boolean;
}

export interface NodeDefinition {
  node_type: string;
  definition_version: string;
  title: string;
  description?: string;
  category: string;
  node_kind: NodeKind;
  ports: PortDefinition[];
  config_schema: Record<string, unknown>;
  controller_state_schema?: Record<string, unknown> | null;
  controller_schema_version?: string | null;
  execution_binding: ExecutionBinding;
  renderer?: RendererCapability;
  cache_allowed?: boolean;
  reuse_ttl_seconds?: number | null;
  availability_scope: "SYSTEM" | "PROJECT";
  project_id?: string | null;
  namespace?: string | null;
  deprecated: boolean;
  created_at: string;
}

export interface NodeDefinitionListItem {
  node_type: string;
  definition_version: string;
  title: string;
  description?: string;
  category: string;
  node_kind: NodeKind;
  execution_mode: ExecutionMode;
  renderer_key?: string | null;
  availability_scope: "SYSTEM" | "PROJECT";
  deprecated: boolean;
  created_at: string;
}

export interface NodeDefinitionList {
  total: number;
  items: NodeDefinitionListItem[];
}

export interface RegisterNodeDefinitionRequest {
  node_type: string;
  definition_version: string;
  title: string;
  description?: string;
  category: string;
  node_kind: NodeKind;
  ports: PortDefinition[];
  config_schema: Record<string, unknown>;
  controller_state_schema?: Record<string, unknown> | null;
  controller_schema_version?: string | null;
  execution_binding: ExecutionBinding;
  renderer?: RendererCapability;
  cache_allowed?: boolean;
  reuse_ttl_seconds?: number | null;
  availability_scope: "SYSTEM" | "PROJECT";
  project_id?: string | null;
  namespace?: string | null;
}

export interface DeprecateNodeDefinitionRequest {
  reason?: string;
}

export interface CanvasNodeInstance {
  node_id: string;
  node_type: string;
  definition_version: string;
  position: CanvasPosition;
  size?: CanvasSize;
  config: Record<string, unknown>;
  controller_state?: Record<string, unknown> | null;
  literal_inputs?: Record<string, unknown>;
  ui_state?: Record<string, unknown>;
}

export interface CanvasPosition {
  x: number;
  y: number;
}

export interface CanvasSize {
  width: number;
  height: number;
}

export interface CanvasEdge {
  edge_id: string;
  source_node_id: string;
  source_port_key: string;
  target_node_id: string;
  target_port_key: string;
  connection_type: ConnectionType;
  order?: number | null;
  enabled: boolean;
  display?: Record<string, unknown>;
}

export interface CanvasFlowDefinition {
  flow_id: string;
  name: string;
  entry_node_ids: string[];
  output_node_ids: string[];
  run_policy?: Record<string, unknown>;
}

export interface CanvasGraph {
  nodes: CanvasNodeInstance[];
  edges: CanvasEdge[];
  flows: CanvasFlowDefinition[];
  groups?: Record<string, unknown>[];
  viewport?: Record<string, unknown>;
}

export interface CanvasSummary {
  canvas_id: string;
  name: string;
  visibility: Visibility;
}

export interface Canvas {
  canvas_id: string;
  name: string;
  description: string;
  visibility: Visibility;
  draft_graph: CanvasGraph;
  draft_revision: number;
  latest_version: number;
  latest_published_version_id?: string | null;
  project_id: string;
  namespace: string;
  created_by: string;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface CanvasListItem {
  canvas_id: string;
  name: string;
  description: string;
  visibility: Visibility;
  draft_revision: number;
  latest_version: number;
  latest_published_version_id?: string | null;
  project_id: string;
  namespace: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CanvasList {
  total: number;
  items: CanvasListItem[];
}

export interface CreateCanvasRequest {
  name: string;
  description?: string;
  visibility: Visibility;
  draft_graph?: CanvasGraph;
}

export interface UpdateCanvasDraftRequest {
  expected_draft_revision: number;
  name?: string;
  description?: string;
  visibility?: Visibility;
  draft_graph?: CanvasGraph;
}

export interface ValidateDraftRequest {
  expected_draft_revision: number;
}

export interface PublishCanvasRequest {
  expected_draft_revision: number;
}

export interface ValidationIssue {
  code: string;
  severity: "error" | "warning";
  message: string;
  node_id?: string | null;
  edge_id?: string | null;
  port_key?: string | null;
  flow_id?: string | null;
  data?: Record<string, unknown>;
}

export interface ValidationResult {
  valid: boolean;
  issues: ValidationIssue[];
  node_count: number;
  edge_count: number;
  content_digest?: string | null;
}

export interface CanvasVersionSummary {
  canvas_version_id: string;
  canvas_id: string;
  version: number;
  content_digest: string;
  published_at: string;
}

export interface CanvasVersion {
  canvas_version_id: string;
  canvas_id: string;
  canvas?: CanvasSummary | null;
  version: number;
  graph_snapshot: CanvasGraph;
  definition_snapshots: NodeDefinition[];
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  content_digest: string;
  execution_template_digest: string;
  workflow_definition_name?: string;
  workflow_definition_version?: string;
  node_count: number;
  edge_count: number;
  published_by: string;
  published_at: string;
}

export interface CanvasVersionListItem {
  canvas_version_id: string;
  canvas_id: string;
  canvas?: CanvasSummary | null;
  version: number;
  content_digest: string;
  execution_template_digest: string;
  node_count: number;
  edge_count: number;
  published_by: string;
  published_at: string;
}

export interface CanvasVersionList {
  total: number;
  items: CanvasVersionListItem[];
}

export interface RunScope {
  mode: RunScopeMode;
  flow_ids?: string[];
  node_ids?: string[];
}

export interface RunPolicy {
  reuse_policy: ReusePolicy;
  failure_policy: RunFailurePolicy;
}

export interface ValidateRunRequest {
  scope: RunScope;
  run_policy: RunPolicy;
  runtime_inputs: Record<string, unknown>;
}

export type CreateCanvasRunRequest = ValidateRunRequest & { canvas_version_id: string; idempotency_key: string; };

export type RunValidationResult = ValidationResult & { selected_node_count: number; executable_task_count: number; reused_node_count: number; flow_count: number; execution_plan_digest?: string | null; };

export interface CancelCanvasRunRequest {
  reason?: string;
}

export const RetryIntentValues = ["retry_failed","retry_node","retry_from_node","retry_flow","rerun_all"] as const;
export type RetryIntent = typeof RetryIntentValues[number];

export interface RetryCanvasRunRequest {
  idempotency_key: string;
  intent: RetryIntent;
  node_ids?: string[];
  flow_ids?: string[];
  reuse_policy?: ReusePolicy;
}

export interface ProgressSummary {
  progress: number;
  total: number;
  completed: number;
  success: number;
  failed: number;
  canceled: number;
  skipped: number;
  running?: number;
  warnings?: number;
}

export interface DAGTaskGroupSummary {
  dag_task_group_id: string;
  name: string;
  status: string;
  progress: number;
}

export interface AtomicTaskSummary {
  atomic_task_id: string;
  name: string;
  status: string;
  progress: number;
  function_ref?: string | null;
  resource_version: number;
}

export interface CanvasRunSummary {
  canvas_run_id: string;
  status: CanvasRunStatus;
  created_at: string;
}

export interface CanvasFlowRun {
  canvas_flow_run_id: string;
  canvas_run_id: string;
  flow_id: string;
  name: string;
  execution_keys: string[];
  status: CanvasRunStatus;
  progress: number;
  summary: ProgressSummary;
  result_summary?: Record<string, unknown>;
  warnings?: RunWarning[];
  aggregate_version: number;
  created_at: string;
  updated_at: string;
  finished_at?: string | null;
}

export interface CanvasFlowRunList {
  total: number;
  items: CanvasFlowRun[];
}

export interface RunWarning {
  code: string;
  message: string;
  node_id?: string | null;
  port_key?: string | null;
  artifact_id?: string | null;
}

export interface CanvasRun {
  canvas_run_id: string;
  canvas_id: string;
  canvas?: CanvasSummary | null;
  canvas_version_id: string;
  canvas_version?: CanvasVersionSummary | null;
  idempotency_key: string;
  request_digest: string;
  input_snapshot: Record<string, unknown>;
  scope: RunScope;
  run_policy: RunPolicy;
  execution_plan_digest: string;
  dag_task_group_id?: string | null;
  dag_task_group?: DAGTaskGroupSummary | null;
  task_creation_status: TaskCreationStatus;
  task_creation_attempts?: number;
  status: CanvasRunStatus;
  progress: number;
  summary: ProgressSummary;
  result_summary?: Record<string, unknown>;
  warnings?: RunWarning[];
  last_error?: ErrorSnapshot;
  flow_runs: CanvasFlowRun[];
  retry_of_canvas_run_id?: string | null;
  retry_of_canvas_run?: CanvasRunSummary | null;
  retry_intent?: RetryIntent | null;
  aggregate_version: number;
  project_id: string;
  namespace: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface CanvasRunListItem {
  canvas_run_id: string;
  canvas_id: string;
  canvas?: CanvasSummary | null;
  canvas_version_id: string;
  canvas_version?: CanvasVersionSummary | null;
  dag_task_group_id?: string | null;
  dag_task_group?: DAGTaskGroupSummary | null;
  task_creation_status: TaskCreationStatus;
  status: CanvasRunStatus;
  progress: number;
  summary: ProgressSummary;
  warnings?: RunWarning[];
  retry_of_canvas_run_id?: string | null;
  retry_of_canvas_run?: CanvasRunSummary | null;
  retry_intent?: RetryIntent | null;
  aggregate_version: number;
  project_id: string;
  namespace: string;
  created_by: string;
  created_at: string;
  finished_at?: string | null;
}

export interface CanvasRunList {
  total: number;
  items: CanvasRunListItem[];
}

export interface ErrorSnapshot {
  code?: string;
  value?: number;
  message?: string;
  detail?: string | null;
}

export interface ReuseSourceSummary {
  source_canvas_run_id: string;
  source_canvas_node_run_id: string;
  execution_fingerprint: string;
}

export interface CanvasNodeRun {
  canvas_node_run_id: string;
  canvas_run_id: string;
  node_id: string;
  execution_key: string;
  node_type: string;
  definition_version: string;
  flow_ids: string[];
  execution_fingerprint: string;
  result_mode: ResultMode;
  status: NodeRunStatus;
  status_reason?: string | null;
  progress: number;
  output_count: number;
  task_count?: number;
  warnings?: RunWarning[];
  last_error?: ErrorSnapshot;
  reuse_source?: ReuseSourceSummary | null;
  aggregate_version: number;
  created_at: string;
  updated_at: string;
  started_at?: string | null;
  finished_at?: string | null;
}

export interface CanvasNodeRunList {
  total: number;
  items: CanvasNodeRun[];
}

export interface TaskBinding {
  binding_id: string;
  dag_task_group_id: string;
  atomic_task_id: string;
  atomic_task?: AtomicTaskSummary | null;
  task_child_key: string;
  binding_role: "primary" | "worker" | "dependency" | "join";
  shard_key?: string | null;
  shard_index?: number | null;
  task_resource_version: number;
}

export interface ArtifactSummary {
  artifact_id: string;
  name?: string | null;
  artifact_type: string;
  media_type?: string | null;
  processing_status: string;
  preview_available: boolean;
  preview_ref?: string | null;
  resource_version: number;
}

export interface OutputBinding {
  output_binding_id: string;
  port_key: string;
  required: boolean;
  shard_key?: string | null;
  shard_index?: number | null;
  producer_key: string;
  atomic_task_id?: string | null;
  artifact_id?: string | null;
  artifact?: ArtifactSummary | null;
  structured_value?: JsonValue;
  availability_status: "PENDING" | "READY" | "FAILED";
  warning?: RunWarning | null;
  aggregate_version: number;
  created_at: string;
  updated_at: string;
}

export type CanvasNodeRunDetail = CanvasNodeRun & { task_bindings: TaskBinding[]; output_bindings: OutputBinding[]; };

export interface ListNodeDefinitionsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  category?: string;
  node_kind?: NodeKind;
  execution_mode?: ExecutionMode;
  include_deprecated?: boolean;
}

export interface GetNodeDefinitionParams {
  node_type: string;
  definition_version: string;
}

export interface DeprecateNodeDefinitionParams {
  node_type: string;
  definition_version: string;
}

export interface ListCanvasesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  visibility?: Visibility;
  project_id?: string;
  namespace?: string;
}

export interface GetCanvasParams {
  canvas_id: string;
}

export interface UpdateCanvasDraftParams {
  canvas_id: string;
}

export interface DeleteCanvasParams {
  canvas_id: string;
}

export interface ValidateCanvasDraftParams {
  canvas_id: string;
}

export interface PublishCanvasParams {
  canvas_id: string;
}

export interface ListCanvasVersionsParams {
  canvas_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
}

export interface GetCanvasVersionParams {
  canvas_version_id: string;
}

export interface ValidateCanvasRunParams {
  canvas_version_id: string;
}

export interface ListCanvasRunsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  canvas_id?: string;
  canvas_version_id?: string;
  status?: CanvasRunStatus;
  retry_of_canvas_run_id?: string;
  project_id?: string;
  namespace?: string;
}

export interface GetCanvasRunParams {
  canvas_run_id: string;
}

export interface ListCanvasFlowRunsParams {
  canvas_run_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  status?: CanvasRunStatus;
}

export interface ListCanvasNodeRunsParams {
  canvas_run_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  status?: NodeRunStatus;
  flow_id?: string;
  node_id?: string;
}

export interface CancelCanvasRunParams {
  canvas_run_id: string;
}

export interface RetryCanvasRunParams {
  canvas_run_id: string;
}

export interface GetCanvasNodeRunParams {
  canvas_node_run_id: string;
}

export async function list_node_definitions(params: ListNodeDefinitionsParams = {}, options: RequestOptions = {}): Promise<NodeDefinitionList | ErrorResponse> {
  return apiClient.get<NodeDefinitionList | ErrorResponse>("/node-definitions", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","category","node_kind","execution_mode","include_deprecated"]) });
}

export async function register_node_definition(body: RegisterNodeDefinitionRequest, options: RequestOptions = {}): Promise<NodeDefinition | ErrorResponse> {
  return apiClient.post<NodeDefinition | ErrorResponse>("/node-definitions", body, { ...options });
}

export async function get_node_definition(params: GetNodeDefinitionParams, options: RequestOptions = {}): Promise<NodeDefinition | ErrorResponse> {
  return apiClient.get<NodeDefinition | ErrorResponse>("/node-definitions/" + encodeURIComponent(params.node_type) + "/versions/" + encodeURIComponent(params.definition_version), { ...options });
}

export async function deprecate_node_definition(params: DeprecateNodeDefinitionParams, body: DeprecateNodeDefinitionRequest, options: RequestOptions = {}): Promise<NodeDefinition | ErrorResponse> {
  return apiClient.post<NodeDefinition | ErrorResponse>("/node-definitions/" + encodeURIComponent(params.node_type) + "/versions/" + encodeURIComponent(params.definition_version) + "/deprecate", body, { ...options });
}

export async function list_canvases(params: ListCanvasesParams = {}, options: RequestOptions = {}): Promise<CanvasList | ErrorResponse> {
  return apiClient.get<CanvasList | ErrorResponse>("/canvases", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","visibility","project_id","namespace"]) });
}

export async function create_canvas(body: CreateCanvasRequest, options: RequestOptions = {}): Promise<Canvas | ErrorResponse> {
  return apiClient.post<Canvas | ErrorResponse>("/canvases", body, { ...options });
}

export async function get_canvas(params: GetCanvasParams, options: RequestOptions = {}): Promise<Canvas | ErrorResponse> {
  return apiClient.get<Canvas | ErrorResponse>("/canvases/" + encodeURIComponent(params.canvas_id), { ...options });
}

export async function update_canvas_draft(params: UpdateCanvasDraftParams, body: UpdateCanvasDraftRequest, options: RequestOptions = {}): Promise<Canvas | ErrorResponse> {
  return apiClient.patch<Canvas | ErrorResponse>("/canvases/" + encodeURIComponent(params.canvas_id), body, { ...options });
}

export async function delete_canvas(params: DeleteCanvasParams, options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.delete<ActionResult | ErrorResponse>("/canvases/" + encodeURIComponent(params.canvas_id), { ...options });
}

export async function validate_canvas_draft(params: ValidateCanvasDraftParams, body: ValidateDraftRequest, options: RequestOptions = {}): Promise<ValidationResult | ErrorResponse> {
  return apiClient.post<ValidationResult | ErrorResponse>("/canvases/" + encodeURIComponent(params.canvas_id) + "/validate", body, { ...options });
}

export async function publish_canvas(params: PublishCanvasParams, body: PublishCanvasRequest, options: RequestOptions = {}): Promise<CanvasVersion | ErrorResponse> {
  return apiClient.post<CanvasVersion | ErrorResponse>("/canvases/" + encodeURIComponent(params.canvas_id) + "/publish", body, { ...options });
}

export async function list_canvas_versions(params: ListCanvasVersionsParams, options: RequestOptions = {}): Promise<CanvasVersionList | ErrorResponse> {
  return apiClient.get<CanvasVersionList | ErrorResponse>("/canvases/" + encodeURIComponent(params.canvas_id) + "/versions", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before"]) });
}

export async function get_canvas_version(params: GetCanvasVersionParams, options: RequestOptions = {}): Promise<CanvasVersion | ErrorResponse> {
  return apiClient.get<CanvasVersion | ErrorResponse>("/canvas-versions/" + encodeURIComponent(params.canvas_version_id), { ...options });
}

export async function validate_canvas_run(params: ValidateCanvasRunParams, body: ValidateRunRequest, options: RequestOptions = {}): Promise<RunValidationResult | ErrorResponse> {
  return apiClient.post<RunValidationResult | ErrorResponse>("/canvas-versions/" + encodeURIComponent(params.canvas_version_id) + "/validate-run", body, { ...options });
}

export async function list_canvas_runs(params: ListCanvasRunsParams = {}, options: RequestOptions = {}): Promise<CanvasRunList | ErrorResponse> {
  return apiClient.get<CanvasRunList | ErrorResponse>("/canvas-runs", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","canvas_id","canvas_version_id","status","retry_of_canvas_run_id","project_id","namespace"]) });
}

export async function create_canvas_run(body: CreateCanvasRunRequest, options: RequestOptions = {}): Promise<CanvasRun | ErrorResponse> {
  return apiClient.post<CanvasRun | ErrorResponse>("/canvas-runs", body, { ...options });
}

export async function get_canvas_run(params: GetCanvasRunParams, options: RequestOptions = {}): Promise<CanvasRun | ErrorResponse> {
  return apiClient.get<CanvasRun | ErrorResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id), { ...options });
}

export async function list_canvas_flow_runs(params: ListCanvasFlowRunsParams, options: RequestOptions = {}): Promise<CanvasFlowRunList | ErrorResponse> {
  return apiClient.get<CanvasFlowRunList | ErrorResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/flows", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","status"]) });
}

export async function list_canvas_node_runs(params: ListCanvasNodeRunsParams, options: RequestOptions = {}): Promise<CanvasNodeRunList | ErrorResponse> {
  return apiClient.get<CanvasNodeRunList | ErrorResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/nodes", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","status","flow_id","node_id"]) });
}

export async function cancel_canvas_run(params: CancelCanvasRunParams, body: CancelCanvasRunRequest, options: RequestOptions = {}): Promise<CanvasRun | ErrorResponse> {
  return apiClient.post<CanvasRun | ErrorResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/cancel", body, { ...options });
}

export async function retry_canvas_run(params: RetryCanvasRunParams, body: RetryCanvasRunRequest, options: RequestOptions = {}): Promise<CanvasRun | ErrorResponse> {
  return apiClient.post<CanvasRun | ErrorResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/retry", body, { ...options });
}

export async function get_canvas_node_run(params: GetCanvasNodeRunParams, options: RequestOptions = {}): Promise<CanvasNodeRunDetail | ErrorResponse> {
  return apiClient.get<CanvasNodeRunDetail | ErrorResponse>("/canvas-node-runs/" + encodeURIComponent(params.canvas_node_run_id), { ...options });
}
