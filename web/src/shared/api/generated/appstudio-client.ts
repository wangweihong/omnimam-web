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

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  messages: { "zh-CN": string; "en-US": string; };
  retryable: boolean;
  detail?: string;
  data?: Record<string, unknown>;
}

export type RevisionConflictError = ErrorResponse & { code?: "ERR_APPSTUDIO_WORKSPACE_REVISION_CONFLICT"; value?: 210403; data?: { workspace_id: string; base_revision: number; current_revision: number; current_revision_summary?: WorkspaceRevision; }; };

export interface ActionReason {
  reason?: string;
}

export interface EndpointSummary {
  url?: string;
  hostname?: string;
}

export interface StudioApplicationSummary {
  id: string;
  name: string;
  status: "CREATING" | "READY" | "ERROR" | "ARCHIVED";
  runtime_profile: string;
}

export interface StudioWorkspaceSummary {
  id: string;
  name: string;
  status: "initializing" | "ready" | "modifying" | "previewing" | "conflicted" | "locked" | "archived";
  current_revision: number;
}

export interface StudioReleaseSummary {
  id: string;
  environment: "preview" | "production";
  status: "pending" | "deploying" | "ready" | "failed" | "superseded";
  artifact_digest: string;
  endpoint?: EndpointSummary | null;
}

export interface StudioApplication {
  id: string;
  name: string;
  description: string;
  owner_user_id: string;
  status: "CREATING" | "READY" | "ERROR" | "ARCHIVED";
  status_reason_code?: string | null;
  technology_profile: string;
  runtime_profile: string;
  source_repository_id?: string;
  default_workspace_id: string;
  default_workspace: StudioWorkspaceSummary;
  current_production_release_id?: string | null;
  current_production_release?: StudioReleaseSummary | null;
  current_preview_release_id?: string | null;
  current_preview_release?: StudioReleaseSummary | null;
  archived_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StudioApplicationCreateRequest {
  name: string;
  description?: string;
  template_id: string;
  technology_profile?: string;
  runtime_profile?: string;
  idempotency_key: string;
}

export interface StudioApplicationUpdateRequest {
  name?: string;
  description?: string;
  resource_version?: number;
}

export interface StudioApplicationListResponse {
  total: number;
  items: StudioApplication[];
}

export interface StudioPreviewRuntimeSummary {
  id: string;
  workspace_revision: number;
  status: "starting" | "running" | "refreshing" | "failed" | "stopped" | "expired";
  endpoint?: EndpointSummary | null;
}

export interface StudioWorkspace {
  id: string;
  name: string;
  description: string;
  studio_application_id: string;
  studio_application: StudioApplicationSummary;
  source_repository_id: string;
  base_snapshot_id?: string | null;
  base_snapshot?: StudioSourceSnapshotSummary | null;
  current_revision: number;
  preview_runtime_id?: string | null;
  preview_runtime?: StudioPreviewRuntimeSummary | null;
  status: "initializing" | "ready" | "modifying" | "previewing" | "conflicted" | "locked" | "archived";
  status_reason_code?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StudioWorkspaceListResponse {
  total: number;
  items: StudioWorkspace[];
}

export interface StudioSourceFile {
  id: string;
  path: string;
  name: string;
  file_type: "file" | "directory";
  content_digest?: string | null;
  size_bytes: number;
  indexed_revision: number;
  protected: boolean;
  updated_at: string;
}

export interface StudioSourceFileListResponse {
  total: number;
  items: StudioSourceFile[];
}

export interface StudioFileContent {
  workspace_id: string;
  revision: number;
  path: string;
  content: string;
  content_digest: string;
  truncated?: boolean;
}

export interface StudioSearchResult {
  path: string;
  line_no: number;
  preview: string;
}

export interface StudioSearchResultListResponse {
  total: number;
  items: StudioSearchResult[];
  workspace_revision: number;
}

export interface AgentActorSummary {
  agent_id: string;
  agent_name: string;
  agent_session_id?: string | null;
  agent_invocation_id?: string | null;
}

export interface StudioChangeSet {
  id: string;
  name: string;
  workspace_id: string;
  agent_id?: string | null;
  agent_session_id?: string | null;
  agent_invocation_id?: string | null;
  actor?: AgentActorSummary | null;
  base_revision: number;
  target_revision?: number | null;
  files_added: number;
  files_modified: number;
  files_deleted: number;
  change_manifest?: ChangeSummaryItem[];
  summary: string;
  status: "validating" | "applied" | "rejected" | "conflict" | "failed";
  failure_code?: string | null;
  completed_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface ChangeSummaryItem {
  operation: "create" | "modify" | "delete";
  path: string;
  content_digest?: string | null;
}

export interface ChangeOperation {
  operation: "create" | "modify" | "delete";
  path: string;
  content?: string;
  patch?: string;
  expected_content_digest?: string;
}

export interface StudioChangeSetCreateRequest {
  base_revision: number;
  changes: ChangeOperation[];
  summary: string;
  agent_id?: string;
  agent_session_id?: string;
  agent_invocation_id?: string;
  idempotency_key: string;
}

export interface StudioChangeSetListResponse {
  total: number;
  items: StudioChangeSet[];
}

export interface WorkspaceRevision {
  id: string;
  workspace_id: string;
  revision: number;
  parent_revision?: number | null;
  source_revision?: number | null;
  change_set_id?: string | null;
  source_tree_digest: string;
  revision_reason: "initialize" | "change_set" | "restore";
  created_at: string;
}

export interface WorkspaceRestoreRequest {
  base_revision: number;
  source_revision: number;
  reason?: string;
  idempotency_key: string;
}

export interface StudioSourceSnapshotSummary {
  id: string;
  name: string;
  workspace_revision: number;
  status: "creating" | "ready" | "failed";
  content_digest: string | null;
  created_at: string;
}

export type StudioSourceSnapshot = StudioSourceSnapshotSummary & { studio_application_id: string; application?: StudioApplicationSummary; workspace_id: string; workspace?: StudioWorkspaceSummary; manifest_digest: string | null; size_bytes: number; created_by: string; error_code?: string | null; completed_at?: string | null; resource_version: number; updated_at: string; };

export interface StudioSourceSnapshotCreateRequest {
  name?: string;
  description?: string;
  workspace_revision: number;
  idempotency_key: string;
}

export interface StudioSourceSnapshotListResponse {
  total: number;
  items: StudioSourceSnapshot[];
}

export interface StudioApplicationVersionSummary {
  id: string;
  version: string;
  runtime_profile: string;
  status: "draft" | "ready" | "archived";
}

export interface StudioApplicationVersion {
  id: string;
  name: string;
  studio_application_id: string;
  application: StudioApplicationSummary;
  version: string;
  source_snapshot_id: string;
  source_snapshot: StudioSourceSnapshotSummary;
  blueprint_revision_id?: string | null;
  runtime_profile: string;
  status: "draft" | "ready" | "archived";
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StudioApplicationVersionCreateRequest {
  version: string;
  name?: string;
  description?: string;
  source_snapshot_id: string;
  blueprint_revision_id?: string;
  runtime_profile?: string;
}

export interface StudioApplicationVersionListResponse {
  total: number;
  items: StudioApplicationVersion[];
}

export interface TaskGroupSummary {
  id: string;
  status: string;
  progress: number;
  resource_version: number;
}

export interface ArtifactSummary {
  id: string;
  artifact_type: "studio_application_bundle";
  processing_status: string;
  content_digest: string;
  size_bytes: number;
}

export interface StudioBuild {
  id: string;
  name: string;
  studio_application_id: string;
  application: StudioApplicationSummary;
  studio_application_version_id?: string | null;
  application_version?: StudioApplicationVersionSummary | null;
  source_snapshot_id: string;
  source_snapshot: StudioSourceSnapshotSummary;
  task_group_id?: string | null;
  task_group?: TaskGroupSummary | null;
  atomic_task_id?: string | null;
  build_profile: string;
  status: "pending" | "validating" | "building" | "packaging" | "succeeded" | "failed" | "cancelled";
  artifact_id?: string | null;
  artifact?: ArtifactSummary | null;
  artifact_digest?: string | null;
  artifact_size_snapshot?: number | null;
  artifact_created_at_snapshot?: string | null;
  diagnostics_summary: Record<string, unknown>;
  error_code?: string | null;
  started_at?: string | null;
  completed_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StudioBuildCreateRequest {
  name?: string;
  source_snapshot_id: string;
  studio_application_version_id?: string;
  build_profile: string;
  idempotency_key: string;
}

export interface StudioBuildListResponse {
  total: number;
  items: StudioBuild[];
}

export interface StudioPreviewRuntime {
  id: string;
  name: string;
  studio_application_id: string;
  workspace_id: string;
  workspace?: StudioWorkspaceSummary;
  workspace_revision: number;
  status: "starting" | "running" | "refreshing" | "failed" | "stopped" | "expired";
  endpoint?: EndpointSummary | null;
  diagnostics_summary: Record<string, unknown>;
  last_active_at?: string | null;
  expires_at?: string | null;
  error_code?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface NullablePreviewRuntimeResponse {
  data: StudioPreviewRuntime | null;
}

export interface PreviewCheckRequest {
  workspace_revision: number;
  checks: string;
  idempotency_key: string;
}

export interface SecretReferenceSummary {
  reference: string;
  status: "valid" | "invalid" | "unavailable";
}

export interface IntegrationReferenceSummary {
  reference: string;
  status: "valid" | "invalid" | "unavailable";
}

export interface StudioRuntimeConfig {
  id: string;
  name: string;
  studio_application_id: string;
  studio_application_version_id: string;
  application_version?: StudioApplicationVersionSummary;
  environment: "preview" | "production";
  public_config: Record<string, unknown>;
  secret_references: SecretReferenceSummary[];
  integration_references: IntegrationReferenceSummary[];
  resource_profile: string;
  validation_status: "pending" | "valid" | "invalid";
  validation_error_code?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StudioRuntimeConfigReplaceRequest {
  public_config: Record<string, unknown>;
  secret_references: { reference: string; }[];
  integration_references: { reference: string; }[];
  resource_profile: string;
  resource_version?: number;
}

export interface StudioRuntimeInstanceSummary {
  id: string;
  status: "PENDING" | "STARTING" | "READY" | "UNHEALTHY" | "STOPPING" | "STOPPED" | "FAILED";
  health_status: "unknown" | "checking" | "healthy" | "unhealthy";
  endpoint?: EndpointSummary | null;
}

export interface StudioRelease {
  id: string;
  name: string;
  studio_application_id: string;
  application: StudioApplicationSummary;
  studio_application_version_id: string;
  application_version: StudioApplicationVersionSummary;
  studio_build_id: string;
  build: StudioBuildSummary;
  runtime_config_id?: string;
  artifact_id: string;
  artifact?: ArtifactSummary | null;
  artifact_digest: string;
  environment: "preview" | "production";
  deployment_provider_id: string;
  deployment_task_id?: string | null;
  studio_runtime_instance_id?: string | null;
  runtime_instance?: StudioRuntimeInstanceSummary | null;
  rollback_of_release_id?: string | null;
  rollback_of_release?: StudioReleaseSummary | null;
  hostname?: string | null;
  endpoint?: EndpointSummary | null;
  status: "pending" | "deploying" | "ready" | "failed" | "superseded";
  error_code?: string | null;
  released_at?: string | null;
  completed_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StudioBuildSummary {
  id: string;
  status: string;
  source_snapshot_id: string;
  artifact_digest: string;
}

export interface StudioReleaseCreateRequest {
  name?: string;
  studio_build_id: string;
  environment: "preview" | "production";
  runtime_config_id: string;
  deployment_provider_id: string;
  hostname?: string;
  idempotency_key: string;
}

export interface StudioReleaseListResponse {
  total: number;
  items: StudioRelease[];
}

export interface StudioRollbackRequest {
  runtime_config_id: string;
  deployment_provider_id: string;
  reason?: string;
  idempotency_key: string;
}

export interface StudioRuntimeInstance {
  id: string;
  name: string;
  studio_application_id: string;
  studio_release_id: string;
  release: StudioReleaseSummary;
  artifact_id: string;
  artifact?: ArtifactSummary | null;
  artifact_digest: string;
  deployment_provider_id: string;
  status: "PENDING" | "STARTING" | "READY" | "UNHEALTHY" | "STOPPING" | "STOPPED" | "FAILED";
  health_status: "unknown" | "checking" | "healthy" | "unhealthy";
  endpoint?: EndpointSummary | null;
  error_code?: string | null;
  heartbeat_at?: string | null;
  ready_at?: string | null;
  stopped_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface ListStudioApplicationsParams {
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

export interface GetStudioApplicationParams {
  studio_application_id: string;
}

export interface UpdateStudioApplicationParams {
  studio_application_id: string;
}

export interface ArchiveStudioApplicationParams {
  studio_application_id: string;
}

export interface ListStudioWorkspacesParams {
  studio_application_id: string;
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

export interface GetStudioWorkspaceParams {
  workspace_id: string;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface ListStudioWorkspaceFilesParams {
  workspace_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: "path" | "updated_at" | "size_bytes";
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  path_prefix?: string;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface ReadStudioWorkspaceFileParams {
  workspace_id: string;
  path: string;
  revision?: number;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface SearchStudioWorkspaceFilesParams {
  workspace_id: string;
  page_num?: number;
  page_size?: number;
  keyword: string;
  search_fields?: string;
  sort_field?: "path" | "line_no";
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  path_prefix?: string;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface ListStudioChangeSetsParams {
  workspace_id: string;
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

export interface ApplyStudioChangeSetParams {
  workspace_id: string;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface RestoreStudioWorkspaceRevisionParams {
  workspace_id: string;
}

export interface ListStudioSourceSnapshotsParams {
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

export interface CreateStudioSourceSnapshotParams {
  workspace_id: string;
}

export interface GetStudioSourceSnapshotParams {
  source_snapshot_id: string;
}

export interface ListStudioApplicationVersionsParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
}

export interface CreateStudioApplicationVersionParams {
  studio_application_id: string;
}

export interface ListStudioBuildsParams {
  studio_application_id: string;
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
  workspace_id: string;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface RunStudioPreviewCheckParams {
  workspace_id: string;
  "X-Workspace-Tool-Authorization"?: string;
}

export interface GetStudioRuntimeConfigParams {
  studio_application_version_id: string;
  environment: "preview" | "production";
}

export interface ReplaceStudioRuntimeConfigParams {
  studio_application_version_id: string;
  environment: "preview" | "production";
}

export interface ListStudioReleasesParams {
  studio_application_id: string;
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  environments?: string;
  statuses?: string;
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

export interface GetStudioRuntimeInstanceParams {
  studio_runtime_instance_id: string;
}

export async function list_studio_applications(params: ListStudioApplicationsParams = {}, options: RequestOptions = {}): Promise<StudioApplicationListResponse | ErrorResponse> {
  return apiClient.get<StudioApplicationListResponse | ErrorResponse>("/studio-applications", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function create_studio_application(body: StudioApplicationCreateRequest, options: RequestOptions = {}): Promise<StudioApplication | ErrorResponse> {
  return apiClient.post<StudioApplication | ErrorResponse>("/studio-applications", body, { ...options });
}

export async function get_studio_application(params: GetStudioApplicationParams, options: RequestOptions = {}): Promise<StudioApplication | ErrorResponse> {
  return apiClient.get<StudioApplication | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id), { ...options });
}

export async function update_studio_application(params: UpdateStudioApplicationParams, body: StudioApplicationUpdateRequest, options: RequestOptions = {}): Promise<StudioApplication | ErrorResponse> {
  return apiClient.patch<StudioApplication | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id), body, { ...options });
}

export async function archive_studio_application(params: ArchiveStudioApplicationParams, options: RequestOptions = {}): Promise<StudioApplication | ErrorResponse> {
  return apiClient.post<StudioApplication | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/archive", undefined, { ...options });
}

export async function list_studio_workspaces(params: ListStudioWorkspacesParams, options: RequestOptions = {}): Promise<StudioWorkspaceListResponse | ErrorResponse> {
  return apiClient.get<StudioWorkspaceListResponse | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/workspaces", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function get_studio_workspace(params: GetStudioWorkspaceParams, options: RequestOptions = {}): Promise<StudioWorkspace | ErrorResponse> {
  return apiClient.get<StudioWorkspace | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id), { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function list_studio_workspace_files(params: ListStudioWorkspaceFilesParams, options: RequestOptions = {}): Promise<StudioSourceFileListResponse | ErrorResponse> {
  return apiClient.get<StudioSourceFileListResponse | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/files", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","path_prefix"]), headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function read_studio_workspace_file(params: ReadStudioWorkspaceFileParams, options: RequestOptions = {}): Promise<StudioFileContent | ErrorResponse> {
  return apiClient.get<StudioFileContent | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/file-content", { ...options, query: pickQuery(params, ["path","revision"]), headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function search_studio_workspace_files(params: SearchStudioWorkspaceFilesParams, options: RequestOptions = {}): Promise<StudioSearchResultListResponse | ErrorResponse> {
  return apiClient.get<StudioSearchResultListResponse | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/search", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","path_prefix"]), headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function list_studio_change_sets(params: ListStudioChangeSetsParams, options: RequestOptions = {}): Promise<StudioChangeSetListResponse | ErrorResponse> {
  return apiClient.get<StudioChangeSetListResponse | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/change-sets", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function apply_studio_change_set(params: ApplyStudioChangeSetParams, body: StudioChangeSetCreateRequest, options: RequestOptions = {}): Promise<StudioChangeSet | RevisionConflictError> {
  return apiClient.post<StudioChangeSet | RevisionConflictError>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/change-sets", body, { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function restore_studio_workspace_revision(params: RestoreStudioWorkspaceRevisionParams, body: WorkspaceRestoreRequest, options: RequestOptions = {}): Promise<WorkspaceRevision | ErrorResponse> {
  return apiClient.post<WorkspaceRevision | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/restore", body, { ...options });
}

export async function list_studio_source_snapshots(params: ListStudioSourceSnapshotsParams, options: RequestOptions = {}): Promise<StudioSourceSnapshotListResponse | ErrorResponse> {
  return apiClient.get<StudioSourceSnapshotListResponse | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/source-snapshots", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before"]) });
}

export async function create_studio_source_snapshot(params: CreateStudioSourceSnapshotParams, body: StudioSourceSnapshotCreateRequest, options: RequestOptions = {}): Promise<StudioSourceSnapshot | ErrorResponse> {
  return apiClient.post<StudioSourceSnapshot | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/source-snapshots", body, { ...options });
}

export async function get_studio_source_snapshot(params: GetStudioSourceSnapshotParams, options: RequestOptions = {}): Promise<StudioSourceSnapshot | ErrorResponse> {
  return apiClient.get<StudioSourceSnapshot | ErrorResponse>("/studio-source-snapshots/" + encodeURIComponent(params.source_snapshot_id), { ...options });
}

export async function list_studio_application_versions(params: ListStudioApplicationVersionsParams, options: RequestOptions = {}): Promise<StudioApplicationVersionListResponse | ErrorResponse> {
  return apiClient.get<StudioApplicationVersionListResponse | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/versions", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before"]) });
}

export async function create_studio_application_version(params: CreateStudioApplicationVersionParams, body: StudioApplicationVersionCreateRequest, options: RequestOptions = {}): Promise<StudioApplicationVersion | ErrorResponse> {
  return apiClient.post<StudioApplicationVersion | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/versions", body, { ...options });
}

export async function list_studio_builds(params: ListStudioBuildsParams, options: RequestOptions = {}): Promise<StudioBuildListResponse | ErrorResponse> {
  return apiClient.get<StudioBuildListResponse | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/builds", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","statuses"]) });
}

export async function create_studio_build(params: CreateStudioBuildParams, body: StudioBuildCreateRequest, options: RequestOptions = {}): Promise<StudioBuild | ErrorResponse> {
  return apiClient.post<StudioBuild | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/builds", body, { ...options });
}

export async function get_studio_build(params: GetStudioBuildParams, options: RequestOptions = {}): Promise<StudioBuild | ErrorResponse> {
  return apiClient.get<StudioBuild | ErrorResponse>("/studio-builds/" + encodeURIComponent(params.studio_build_id), { ...options });
}

export async function cancel_studio_build(params: CancelStudioBuildParams, options: RequestOptions = {}): Promise<StudioBuild | ErrorResponse> {
  return apiClient.post<StudioBuild | ErrorResponse>("/studio-builds/" + encodeURIComponent(params.studio_build_id) + "/cancel", undefined, { ...options });
}

export async function get_studio_preview_runtime(params: GetStudioPreviewRuntimeParams, options: RequestOptions = {}): Promise<NullablePreviewRuntimeResponse | ErrorResponse> {
  return apiClient.get<NullablePreviewRuntimeResponse | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/preview-runtime", { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function run_studio_preview_check(params: RunStudioPreviewCheckParams, body: PreviewCheckRequest, options: RequestOptions = {}): Promise<StudioPreviewRuntime | ErrorResponse> {
  return apiClient.post<StudioPreviewRuntime | ErrorResponse>("/studio-workspaces/" + encodeURIComponent(params.workspace_id) + "/preview-checks", body, { ...options, headers: mergeHeaders(options.headers, pickHeaders(params, ["X-Workspace-Tool-Authorization"])) });
}

export async function get_studio_runtime_config(params: GetStudioRuntimeConfigParams, options: RequestOptions = {}): Promise<StudioRuntimeConfig | ErrorResponse> {
  return apiClient.get<StudioRuntimeConfig | ErrorResponse>("/studio-application-versions/" + encodeURIComponent(params.studio_application_version_id) + "/runtime-configs/" + encodeURIComponent(params.environment), { ...options });
}

export async function replace_studio_runtime_config(params: ReplaceStudioRuntimeConfigParams, body: StudioRuntimeConfigReplaceRequest, options: RequestOptions = {}): Promise<StudioRuntimeConfig | ErrorResponse> {
  return apiClient.put<StudioRuntimeConfig | ErrorResponse>("/studio-application-versions/" + encodeURIComponent(params.studio_application_version_id) + "/runtime-configs/" + encodeURIComponent(params.environment), body, { ...options });
}

export async function list_studio_releases(params: ListStudioReleasesParams, options: RequestOptions = {}): Promise<StudioReleaseListResponse | ErrorResponse> {
  return apiClient.get<StudioReleaseListResponse | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/releases", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","environments","statuses"]) });
}

export async function create_studio_release(params: CreateStudioReleaseParams, body: StudioReleaseCreateRequest, options: RequestOptions = {}): Promise<StudioRelease | ErrorResponse> {
  return apiClient.post<StudioRelease | ErrorResponse>("/studio-applications/" + encodeURIComponent(params.studio_application_id) + "/releases", body, { ...options });
}

export async function get_studio_release(params: GetStudioReleaseParams, options: RequestOptions = {}): Promise<StudioRelease | ErrorResponse> {
  return apiClient.get<StudioRelease | ErrorResponse>("/studio-releases/" + encodeURIComponent(params.studio_release_id), { ...options });
}

export async function rollback_studio_release(params: RollbackStudioReleaseParams, body: StudioRollbackRequest, options: RequestOptions = {}): Promise<StudioRelease | ErrorResponse> {
  return apiClient.post<StudioRelease | ErrorResponse>("/studio-releases/" + encodeURIComponent(params.studio_release_id) + "/rollback", body, { ...options });
}

export async function get_studio_runtime_instance(params: GetStudioRuntimeInstanceParams, options: RequestOptions = {}): Promise<StudioRuntimeInstance | ErrorResponse> {
  return apiClient.get<StudioRuntimeInstance | ErrorResponse>("/studio-runtime-instances/" + encodeURIComponent(params.studio_runtime_instance_id), { ...options });
}
