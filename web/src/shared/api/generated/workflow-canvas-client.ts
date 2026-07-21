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

export interface ResponseMeta {
  request_id: string;
}

export interface EmptyResponse {
  code: number;
  message: string;
  data: Record<string, unknown> | null;
  meta: ResponseMeta;
}

export interface Graph {
  nodes: CanvasNode[];
  edges: CanvasEdge[];
}

export interface CanvasNode {
  node_key: string;
  node_type: "APPLICATION" | "FUNCTION" | "DYNAMIC_FORK";
  config: Record<string, unknown>;
  input_bindings: Record<string, unknown>;
  position?: Record<string, unknown>;
  max_dynamic_tasks?: number | null;
}

export interface CanvasEdge {
  from_node_key: string;
  from_output: string;
  to_node_key: string;
  to_input: string;
}

export interface Canvas {
  canvas_id: string;
  name: string;
  description?: string;
  visibility: "PRIVATE" | "PROJECT";
  draft_graph: Graph;
  draft_revision: number;
  latest_version: number;
  project_id: string;
  namespace: string;
  created_by: string;
  created_at: string;
  updated_at: string;
}

export interface CreateCanvasRequest {
  name: string;
  description?: string;
  visibility: "PRIVATE" | "PROJECT";
  draft_graph?: Graph;
}

export interface UpdateCanvasRequest {
  expected_draft_revision: number;
  name?: string;
  description?: string;
  visibility?: "PRIVATE" | "PROJECT";
  draft_graph?: Graph;
}

export interface CanvasVersion {
  canvas_version_id: string;
  canvas_id: string;
  canvas?: CanvasSummary | null;
  version: number;
  graph_snapshot: Graph;
  input_schema?: Record<string, unknown>;
  output_schema?: Record<string, unknown>;
  content_digest: string;
  compiled_definition_name: string;
  compiled_definition_version: number;
  published_by: string;
  published_at: string;
}

export const CanvasRunStatusValues = ["PENDING","RUNNING","SUCCESS","FAILED","CANCELED","TIMEOUT"] as const;
export type CanvasRunStatus = typeof CanvasRunStatusValues[number];

export interface CanvasSummary {
  canvas_id: string;
  name: string;
  visibility: "PRIVATE" | "PROJECT";
}

export interface CanvasVersionSummary {
  canvas_version_id: string;
  version: number;
  content_digest: string;
  published_at: string;
}

export interface CanvasRunSummary {
  canvas_run_id: string;
  status: CanvasRunStatus;
  progress: number;
  created_at: string;
}

export interface DAGTaskGroupRefSummary {
  id: string;
  name: string;
  status: string;
  progress: number;
}

export interface AtomicTaskRefSummary {
  id: string;
  name: string;
  status: string;
  progress: number;
  function_ref?: string;
}

export const NodeRunStatusValues = ["PENDING","BLOCKED","READY","RUNNING","RETRYING","SUCCESS","FAILED","CANCELED","TIMEOUT","SKIPPED"] as const;
export type NodeRunStatus = typeof NodeRunStatusValues[number];

export interface CanvasRun {
  canvas_run_id: string;
  canvas_id: string;
  canvas?: CanvasSummary | null;
  canvas_version_id: string;
  canvas_version?: CanvasVersionSummary | null;
  idempotency_key: string;
  input_snapshot: Record<string, unknown>;
  dag_task_group_id?: string | null;
  dag_task_group?: DAGTaskGroupRefSummary | null;
  task_creation_status: "PENDING" | "CREATED" | "FAILED";
  status: CanvasRunStatus;
  progress: number;
  summary: Record<string, unknown>;
  output: Record<string, unknown>;
  last_error?: Record<string, unknown>;
  task_resource_version: number;
  retry_of_canvas_run_id?: string | null;
  retry_of_canvas_run?: CanvasRunSummary | null;
  project_id: string;
  namespace: string;
  created_by: string;
  created_at: string;
  updated_at: string;
  finished_at?: string | null;
}

export interface CanvasNodeRun {
  canvas_node_run_id: string;
  canvas_run_id: string;
  node_key: string;
  node_type: "APPLICATION" | "FUNCTION" | "DYNAMIC_FORK";
  atomic_task_id?: string | null;
  atomic_task?: AtomicTaskRefSummary | null;
  status: NodeRunStatus;
  progress: number;
  output: Record<string, unknown>;
  last_error?: Record<string, unknown>;
  task_resource_version: number;
  created_at: string;
  updated_at: string;
  finished_at?: string | null;
}

export interface CreateCanvasRunRequest {
  canvas_version_id: string;
  idempotency_key: string;
  input: Record<string, unknown>;
}

export type CanvasResponse = CanvasEnvelope;

export type CanvasVersionResponse = CanvasVersionEnvelope;

export type CanvasRunResponse = CanvasRunEnvelope;

export interface CanvasEnvelope {
  code: number;
  message: string;
  data: Canvas;
  meta: ResponseMeta;
}

export interface CanvasVersionEnvelope {
  code: number;
  message: string;
  data: CanvasVersion;
  meta: ResponseMeta;
}

export interface CanvasRunEnvelope {
  code: number;
  message: string;
  data: CanvasRun;
  meta: ResponseMeta;
}

export interface CanvasListResponse {
  code: number;
  message: string;
  data: { total: number; items: Canvas[]; };
  meta: ResponseMeta;
}

export interface CanvasVersionListResponse {
  code: number;
  message: string;
  data: { total: number; items: CanvasVersion[]; };
  meta: ResponseMeta;
}

export interface CanvasRunListResponse {
  code: number;
  message: string;
  data: { total: number; items: CanvasRun[]; };
  meta: ResponseMeta;
}

export interface CanvasNodeRunListResponse {
  code: number;
  message: string;
  data: { total: number; items: CanvasNodeRun[]; };
  meta: ResponseMeta;
}

export interface ListCanvasesParams {
  page_num?: number;
  page_size?: number;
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

export interface PublishCanvasParams {
  canvas_id: string;
}

export interface ListCanvasVersionsParams {
  canvas_id: string;
  page_num?: number;
  page_size?: number;
}

export interface GetCanvasVersionParams {
  canvas_version_id: string;
}

export interface ListCanvasRunsParams {
  canvas_id?: string;
  canvas_version_id?: string;
  status?: CanvasRunStatus;
  page_num?: number;
  page_size?: number;
}

export interface GetCanvasRunParams {
  canvas_run_id: string;
}

export interface ListCanvasNodeRunsParams {
  canvas_run_id: string;
  status?: NodeRunStatus;
  page_num?: number;
  page_size?: number;
}

export interface CancelCanvasRunParams {
  canvas_run_id: string;
}

export interface RetryCanvasRunParams {
  canvas_run_id: string;
}

export async function list_canvases(params: ListCanvasesParams = {}, options: RequestOptions = {}): Promise<CanvasListResponse> {
  return apiClient.get<CanvasListResponse>("/canvases", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_canvas(body: CreateCanvasRequest, options: RequestOptions = {}): Promise<CanvasResponse> {
  return apiClient.post<CanvasResponse>("/canvases", body, { ...options });
}

export async function get_canvas(params: GetCanvasParams, options: RequestOptions = {}): Promise<CanvasResponse> {
  return apiClient.get<CanvasResponse>("/canvases/" + encodeURIComponent(params.canvas_id), { ...options });
}

export async function update_canvas_draft(params: UpdateCanvasDraftParams, body: UpdateCanvasRequest, options: RequestOptions = {}): Promise<CanvasResponse> {
  return apiClient.patch<CanvasResponse>("/canvases/" + encodeURIComponent(params.canvas_id), body, { ...options });
}

export async function delete_canvas(params: DeleteCanvasParams, options: RequestOptions = {}): Promise<unknown> {
  return apiClient.delete<unknown>("/canvases/" + encodeURIComponent(params.canvas_id), { ...options });
}

export async function publish_canvas(params: PublishCanvasParams, body: { draft_revision: number; }, options: RequestOptions = {}): Promise<CanvasVersionResponse> {
  return apiClient.post<CanvasVersionResponse>("/canvases/" + encodeURIComponent(params.canvas_id) + "/publish", body, { ...options });
}

export async function list_canvas_versions(params: ListCanvasVersionsParams, options: RequestOptions = {}): Promise<CanvasVersionListResponse> {
  return apiClient.get<CanvasVersionListResponse>("/canvases/" + encodeURIComponent(params.canvas_id) + "/versions", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function get_canvasVersion(params: GetCanvasVersionParams, options: RequestOptions = {}): Promise<CanvasVersionResponse> {
  return apiClient.get<CanvasVersionResponse>("/canvas-versions/" + encodeURIComponent(params.canvas_version_id), { ...options });
}

export async function list_canvas_runs(params: ListCanvasRunsParams = {}, options: RequestOptions = {}): Promise<CanvasRunListResponse> {
  return apiClient.get<CanvasRunListResponse>("/canvas-runs", { ...options, query: pickQuery(params, ["canvas_id","canvas_version_id","status","page_num","page_size"]) });
}

export async function create_canvasRun(body: CreateCanvasRunRequest, options: RequestOptions = {}): Promise<CanvasRunResponse> {
  return apiClient.post<CanvasRunResponse>("/canvas-runs", body, { ...options });
}

export async function get_canvasRun(params: GetCanvasRunParams, options: RequestOptions = {}): Promise<CanvasRunResponse> {
  return apiClient.get<CanvasRunResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id), { ...options });
}

export async function list_canvas_node_runs(params: ListCanvasNodeRunsParams, options: RequestOptions = {}): Promise<CanvasNodeRunListResponse> {
  return apiClient.get<CanvasNodeRunListResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/nodes", { ...options, query: pickQuery(params, ["status","page_num","page_size"]) });
}

export async function cancel_canvas_run(params: CancelCanvasRunParams, options: RequestOptions = {}): Promise<CanvasRunResponse> {
  return apiClient.post<CanvasRunResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/cancel", undefined, { ...options });
}

export async function retry_canvas_run(params: RetryCanvasRunParams, body: { idempotency_key: string; }, options: RequestOptions = {}): Promise<CanvasRunResponse> {
  return apiClient.post<CanvasRunResponse>("/canvas-runs/" + encodeURIComponent(params.canvas_run_id) + "/retry", body, { ...options });
}
