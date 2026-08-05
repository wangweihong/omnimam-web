/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/asset-library/openapi.yaml.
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

export const StorageBackendTypeValues = ["local","s3","minio","oss","cos","azure_blob"] as const;
export type StorageBackendType = typeof StorageBackendTypeValues[number];

export interface AssetBlobDetail {
  id: string;
  name: string;
  description: string;
  extend: Record<string, unknown>;
  storage_backend_id: string;
  object_key: string;
  sha256: string;
  size_bytes: number;
  mime_type: string;
  status: "pending" | "available" | "corrupted" | "missing" | "deleting" | "deleted";
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StorageBackend {
  id: string;
  name: string;
  description: string;
  extend: Record<string, unknown>;
  type: StorageBackendType;
  root: string;
  config: Record<string, unknown>;
  enabled: boolean;
  readonly: boolean;
  quota: number;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface StorageBackendListResponse {
  total: number;
  items: StorageBackend[];
  backends: StorageBackend[];
}

export interface CreateStorageBackendRequest {
  name: string;
  type: StorageBackendType;
  root?: string;
  config?: Record<string, unknown>;
  enabled?: boolean;
  readonly?: boolean;
  quota?: number;
}

export interface UpdateStorageBackendRequest {
  name?: string;
  type?: StorageBackendType;
  root?: string;
  config?: Record<string, unknown>;
  enabled?: boolean;
  readonly?: boolean;
  quota?: number;
}

export const MediaTypeValues = ["image","video","audio","text","document","model_3d","prompt","prompt_template","pdf","other"] as const;
export type MediaType = typeof MediaTypeValues[number];

export const SourceTypeValues = ["upload","canvas_output","application_output"] as const;
export type SourceType = typeof SourceTypeValues[number];

export const LabelSourceValues = ["manual","auto"] as const;
export type LabelSource = typeof LabelSourceValues[number];

export const QueryRequestedModeValues = ["filters_only","selector","keyword","combined","natural_language"] as const;
export type QueryRequestedMode = typeof QueryRequestedModeValues[number];

export const QueryAppliedModeValues = ["filters_only","selector","keyword","combined","keyword_fallback"] as const;
export type QueryAppliedMode = typeof QueryAppliedModeValues[number];

export interface QueryResolution {
  requested_mode: QueryRequestedMode;
  applied_mode: QueryAppliedMode;
  resolved_selector?: string | null;
}

export interface UserAsset {
  id: string;
  owner_user_id: string;
  display_name: string;
  original_name?: string;
  description?: string;
  media_type: MediaType;
  format?: string;
  size_bytes: number;
  width?: number;
  height?: number;
  duration_seconds?: number;
  source_type: SourceType;
  status: "active" | "archived" | "deleted";
  current_version_id?: string | null;
  current_version?: AssetVersionSummary | null;
  thumbnail_status: "none" | "pending" | "ready" | "failed";
  preview_status?: "none" | "pending" | "ready" | "failed";
  sha256?: string | null;
  reference_count?: number;
  labels: Labels;
  tags: Tags;
  label_sources: LabelSources;
  tag_sources: TagSources;
  resource_version: number;
  created_at: string;
  updated_at: string;
  deleted_at?: string | null;
}

export type ArtifactRegistrationRequest = RegisterArtifactRequest & { artifact_id: string; };

export interface RegisterArtifactRequest {
  mode: "create_asset" | "append_version";
  asset_id?: string | null;
  name?: string;
  version_note?: string;
  profile_version?: string;
}

export interface ArtifactRegistrationResponse {
  artifact_id: string;
  registration_result: "created" | "already_registered";
  asset: UserAsset;
  asset_version: AssetVersion;
}

export const ArtifactProducerTypeValues = ["application_run","canvas_run","atomic_task","studio_build"] as const;
export type ArtifactProducerType = typeof ArtifactProducerTypeValues[number];

export interface CreateArtifactRequest {
  producer_type: ArtifactProducerType;
  producer_id: string;
  producer_idempotency_key: string;
  atomic_task_id?: string | null;
  task_attempt_id?: string | null;
  application_run_id?: string | null;
  canvas_run_id?: string | null;
  node_run_id?: string | null;
  node_id?: string | null;
  output_key: string;
  sequence: number;
  artifact_type: string;
  media_type: MediaType;
  save_policy: "transient" | "manual_save" | "auto_save";
  processing_profile_version: string;
  expires_at?: string | null;
  metadata?: Record<string, unknown>;
}

export interface CompleteArtifactRequest {
  sha256: string;
  size_bytes: number;
  mime_type: string;
  processing_profile_version: string;
  metadata?: Record<string, unknown>;
}

export interface Artifact {
  id: string;
  owner_user_id: string;
  producer_type: ArtifactProducerType;
  producer_id: string;
  producer?: RelatedResourceSummary | null;
  producer_idempotency_key: string;
  atomic_task_id?: string | null;
  atomic_task?: RelatedResourceSummary | null;
  task_attempt_id?: string | null;
  application_run_id?: string | null;
  application_run?: RelatedResourceSummary | null;
  canvas_run_id?: string | null;
  canvas_run?: RelatedResourceSummary | null;
  node_run_id?: string | null;
  node_id?: string | null;
  output_key: string;
  sequence: number;
  artifact_type: string;
  media_type: MediaType;
  processing_status: "created" | "transferring" | "processing" | "ready" | "failed" | "deleted";
  registration_status: "pending" | "registered" | "failed";
  save_policy: "transient" | "manual_save" | "auto_save";
  processing_profile_version: string;
  preview_available: boolean;
  preview_ref?: string | null;
  thumbnail_ref?: string | null;
  asset_id?: string | null;
  asset?: UserAssetSummary | null;
  asset_version_id?: string | null;
  asset_version?: AssetVersionSummary | null;
  processing_error_code?: string | null;
  registration_error_code?: string | null;
  expires_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface ArtifactReadableSummary {
  id: string;
  output_key: string;
  artifact_type: string;
  media_type: MediaType;
  processing_status: "created" | "transferring" | "processing" | "ready" | "failed" | "deleted";
  registration_status: "pending" | "registered" | "failed";
  preview_available: boolean;
  asset_id?: string | null;
  asset?: UserAssetSummary | null;
}

export interface BatchArtifactSummaryItem {
  id: string;
}

export interface BatchArtifactSummaryRequest {
  items: BatchArtifactSummaryItem[];
}

export interface BatchArtifactSummaryResult {
  id: string;
  artifact?: ArtifactReadableSummary | null;
}

export interface BatchArtifactSummaryResponse {
  total: number;
  items: BatchArtifactSummaryResult[];
}

export interface ArtifactListResponse {
  total: number;
  items: Artifact[];
}

export interface AssetVersion {
  id: string;
  asset_id: string;
  owner_user_id: string;
  version_no: number;
  status: "uploading" | "processing" | "ready" | "ready_with_warnings" | "failed";
  source_type: "upload" | "artifact" | "asset_edit" | "asset_conversion" | "external_import";
  source_ref_id?: string | null;
  content?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  version_note?: string;
  profile_version: string;
  expected_count: number;
  completed_count: number;
  failed_count: number;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface AssetVersionSummary {
  id: string;
  asset_id: string;
  version_no: number;
  status: "uploading" | "processing" | "ready" | "ready_with_warnings" | "failed";
  source_type: "upload" | "artifact" | "asset_edit" | "asset_conversion" | "external_import";
}

export interface UserAssetSummary {
  id: string;
  display_name: string;
  media_type: MediaType;
  status: "active" | "archived" | "deleted";
  thumbnail_status: "none" | "pending" | "ready" | "failed";
  current_version_id?: string | null;
}

export interface RelatedResourceSummary {
  type: ArtifactProducerType;
  id: string;
  name: string;
  status: string;
}

export interface AssetRepresentation {
  id: string;
  asset_version_id: string;
  representation_type: "original" | "canonical" | "thumbnail" | "preview" | "playback" | "package" | "manifest";
  profile: string;
  profile_version: string;
  blob_id?: string | null;
  format?: string;
  mime_type?: string;
  metadata?: Record<string, unknown>;
  status: "pending" | "processing" | "ready" | "failed" | "irreparable" | "deleted";
  required: boolean;
  retry_count: number;
  error_code?: string | null;
  error_detail?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface RegisterRepresentationRequest {
  representation_type: "original" | "canonical" | "thumbnail" | "preview" | "playback" | "package" | "manifest";
  profile: string;
  profile_version: string;
  blob_id?: string | null;
  content?: Record<string, unknown>;
  metadata?: Record<string, unknown>;
  status: "ready" | "failed" | "irreparable";
  required: boolean;
  error_code?: string | null;
  error_detail?: string | null;
}

export interface AssetVersionListResponse {
  total: number;
  items: AssetVersion[];
}

export interface AssetRepresentationListResponse {
  total: number;
  items: AssetRepresentation[];
}

export interface Labels {
  [key: string]: unknown;
}

export type Tags = string[];

export interface LabelSources {
  [key: string]: unknown;
}

export interface TagSources {
  [key: string]: unknown;
}

export interface AssetListResponse {
  total: number;
  items: UserAsset[];
  query_resolution: QueryResolution;
}

export interface BatchAssetItem {
  id: string;
}

export interface BatchDeleteAssetsRequest {
  items: BatchAssetItem[];
  hard_delete?: boolean;
}

export interface BatchLabelRequest {
  items: BatchAssetItem[];
  labels_to_upsert?: Labels;
  tags_to_add?: Tags;
  tags_to_remove?: Tags;
}

export interface BatchLabelData {
  id: string;
  labels: Labels;
  tags: Tags;
  label_sources: LabelSources;
  tag_sources: TagSources;
  resource_version: number;
}

export interface CreateCanonicalAssetRequest {
  display_name: string;
  description?: string;
  media_type: "text" | "prompt" | "prompt_template";
  canonical_content: Record<string, unknown>;
  labels?: Labels;
  tags?: Tags;
  profile_version?: string;
}

export interface UpdateAssetRequest {
  display_name?: string;
  description?: string;
  status?: "active" | "archived";
  resource_version?: number;
}

export interface AssetDetail {
  asset: UserAsset;
  current_version?: AssetVersion | null;
  versions: AssetVersion[];
  representations: AssetRepresentation[];
  collections: Collection[];
  reference_summary: ReferenceSummary;
}

export interface DeleteResult {
  id: string;
  deleted: boolean;
}

export interface PermanentDeleteResult {
  asset_id: string;
  deleted: boolean;
  deleted_blob_ids: string[];
  retained_blob_ids: string[];
}

export interface BatchDeleteAssetResult {
  id: string;
  success: boolean;
  hard_delete: boolean;
  asset?: UserAsset | null;
  permanent_delete?: PermanentDeleteResult | null;
  error?: BusinessError | null;
}

export interface BatchDeleteAssetsResponse {
  total: number;
  success: number;
  fail: number;
  results: BatchDeleteAssetResult[];
}

export interface CreateCanonicalVersionRequest {
  canonical_content: Record<string, unknown>;
  version_note?: string;
  profile_version: string;
}

export interface AssetVersionDetail {
  version: AssetVersion;
  representations: AssetRepresentation[];
}

export interface AssetUploadItemRequest {
  client_upload_key: string;
  file_name: string;
  display_name?: string;
  size_bytes: number;
  sha256: string;
  mime_type: string;
  target_asset_id?: string | null;
  version_note?: string;
  labels?: Labels;
  tags?: Tags;
  profile_version?: string;
}

export interface CreateAssetUploadsRequest {
  items: AssetUploadItemRequest[];
}

export interface UploadedPart {
  part_number: number;
  size_bytes: number;
  sha256: string;
}

export interface AssetUploadSession {
  id: string;
  client_upload_key: string;
  file_name: string;
  size_bytes: number;
  sha256: string;
  mime_type: string;
  target_asset_id?: string | null;
  upload_mode: "single" | "chunked";
  chunk_size_bytes: number;
  uploaded_parts: UploadedPart[];
  status: "initialized" | "uploading" | "completed" | "cancelled" | "failed";
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface AssetUploadInitResult {
  client_upload_key: string;
  deduplicated: boolean;
  upload?: AssetUploadSession;
  existing_asset?: UserAsset;
  error?: BusinessError;
}

export interface CreateAssetUploadsResponse {
  total: number;
  success: number;
  fail: number;
  results: AssetUploadInitResult[];
}

export interface CompleteAssetUploadRequest {
  sha256: string;
  parts?: UploadedPart[];
}

export interface CompleteAssetUploadResponse {
  upload: AssetUploadSession;
  asset: UserAsset;
  asset_version: AssetVersion;
  original_representation: AssetRepresentation;
  deduplicated: boolean;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  parent_collection_id?: string | null;
  parent_collection?: CollectionSummary | null;
  color: string;
  sort_order: number;
  depth: number;
  item_count: number;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface CollectionSummary {
  id: string;
  name: string;
  color: string;
  depth: number;
  item_count: number;
}

export interface CollectionItem {
  id: string;
  collection_id: string;
  asset_id: string;
  pinned_version_id?: string | null;
  pinned_version?: AssetVersionSummary | null;
  role: string;
  sort_order: number;
  metadata: Record<string, unknown>;
  asset?: UserAsset;
  created_at: string;
  updated_at: string;
}

export interface CollectionListResponse {
  total: number;
  items: Collection[];
}

export interface CollectionDetail {
  collection: Collection;
  total: number;
  items: CollectionItem[];
}

export interface CreateCollectionRequest {
  name: string;
  description?: string;
  parent_collection_id?: string | null;
  color?: string;
  sort_order?: number;
}

export interface UpdateCollectionRequest {
  name?: string;
  description?: string;
  parent_collection_id?: string | null;
  color?: string;
  sort_order?: number;
  resource_version?: number;
}

export interface AddCollectionItem {
  asset_id: string;
  pinned_version_id?: string | null;
  role?: string;
  sort_order?: number;
  metadata?: Record<string, unknown>;
}

export interface AddCollectionItemsRequest {
  items: AddCollectionItem[];
}

export interface UpdateCollectionItemRequest {
  pinned_version_id?: string | null;
  role?: string;
  sort_order?: number;
  metadata?: Record<string, unknown>;
}

export interface CollectionItemResult {
  asset_id: string;
  success: boolean;
  data?: CollectionItem;
  error?: BusinessError;
}

export interface CollectionItemBatchResponse {
  total: number;
  success: number;
  fail: number;
  results: CollectionItemResult[];
}

export interface ReplaceLabelsRequest {
  labels: Labels;
}

export interface AddTagsRequest {
  tags: Tags;
}

export interface RepresentationAccess {
  representation_id: string;
  access_url: string;
  expires_at: string;
}

export interface AssetRelation {
  id: string;
  source_asset_id: string;
  source_asset?: UserAssetSummary | null;
  source_version_id?: string | null;
  relation_type: "derived_from" | "generated_from" | "edited_from" | "upscaled_from" | "extracted_from" | "converted_from" | "uses_reference" | "paired_with" | "caption_of" | "audio_of" | "subtitle_of" | "transcript_of";
  target_asset_id: string;
  target_asset?: UserAssetSummary | null;
  target_version_id?: string | null;
  atomic_task_id?: string | null;
  task_attempt_id?: string | null;
  application_run_id?: string | null;
  canvas_run_id?: string | null;
  metadata?: Record<string, unknown>;
  created_at: string;
}

export interface AssetRelationListResponse {
  total: number;
  items: AssetRelation[];
}

export interface AssetLineage {
  asset_id: string;
  nodes: UserAsset[];
  edges: AssetRelation[];
}

export interface AssetReference {
  id: string;
  asset_id: string;
  asset_version_id?: string | null;
  source_type: "canvas" | "application" | "atomic_task" | "application_run" | "canvas_run" | "collection" | "asset_relation";
  source_id: string;
  source_label?: string;
  version_policy: "latest" | "pinned";
  created_at: string;
}

export interface AssetReferenceListResponse {
  total: number;
  items: AssetReference[];
}

export interface AssetUsage {
  source_type: string;
  source_id: string;
  source_label: string;
  location?: Record<string, unknown>;
}

export interface AssetUsageListResponse {
  total: number;
  items: AssetUsage[];
}

export interface ReferenceSummary {
  reference_count: number;
  sources: AssetReference[];
}

export interface BusinessError {
  code: string;
  value: number;
  message: string;
  messages: { "zh-CN": string; "en-US": string; };
  detail?: string;
  retryable: boolean;
  data?: Record<string, unknown>;
}

export interface BatchLabelResult {
  id: string;
  success: boolean;
  data?: BatchLabelData;
  error?: BusinessError;
}

export interface BatchLabelResponse {
  total: number;
  success: number;
  fail: number;
  results: BatchLabelResult[];
}

export interface ListAssetsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  selector?: string;
  natural_language_query?: string;
  created_after?: string;
  created_before?: string;
  media_type?: MediaType;
  format?: string;
  source_type?: SourceType;
  status?: "active" | "archived" | "deleted";
  width?: number;
  height?: number;
  sort_field?: "display_name" | "size_bytes" | "media_type" | "format" | "created_at" | "updated_at";
  sort_order?: "asc" | "desc";
}

export interface GetAssetParams {
  asset_id: string;
}

export interface UpdateAssetParams {
  asset_id: string;
}

export interface DeleteAssetParams {
  asset_id: string;
  hard_delete?: boolean;
}

export interface RestoreAssetParams {
  asset_id: string;
}

export interface PermanentlyDeleteAssetParams {
  asset_id: string;
}

export interface UploadAssetContentParams {
  upload_id: string;
  part_number?: number;
  part_sha256?: string;
  content_range?: string;
}

export interface CompleteAssetUploadParams {
  upload_id: string;
}

export interface CancelAssetUploadParams {
  upload_id: string;
}

export interface GetAssetBlobParams {
  blob_id: string;
}

export interface ListStorageBackendsParams {
  page_num?: number;
  page_size?: number;
  type?: StorageBackendType;
  enabled?: boolean;
}

export interface GetStorageBackendParams {
  backend_id: string;
}

export interface UpdateStorageBackendParams {
  backend_id: string;
}

export interface ListCollectionsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  created_after?: string;
  created_before?: string;
  parent_collection_id?: string;
  sort_field?: "name" | "sort_order" | "created_at" | "updated_at";
  sort_order?: "asc" | "desc";
}

export interface GetCollectionParams {
  collection_id: string;
  page_num?: number;
  page_size?: number;
}

export interface UpdateCollectionParams {
  collection_id: string;
}

export interface DeleteCollectionParams {
  collection_id: string;
}

export interface AddCollectionItemsParams {
  collection_id: string;
}

export interface UpdateCollectionItemParams {
  collection_id: string;
  item_id: string;
}

export interface DeleteCollectionItemParams {
  collection_id: string;
  item_id: string;
}

export interface ReplaceAssetLabelsParams {
  asset_id: string;
}

export interface DeleteAssetLabelParams {
  asset_id: string;
  label_id: string;
}

export interface AddAssetTagsParams {
  asset_id: string;
}

export interface DeleteAssetTagParams {
  asset_id: string;
  tag_id: string;
}

export interface ListArtifactsParams {
  page_num?: number;
  page_size?: number;
  created_after?: string;
  created_before?: string;
  processing_status?: "created" | "transferring" | "processing" | "ready" | "failed" | "deleted";
  registration_status?: "pending" | "registered" | "failed";
  producer_type?: ArtifactProducerType;
}

export interface GetArtifactParams {
  artifact_id: string;
}

export interface DeleteArtifactParams {
  artifact_id: string;
}

export interface UploadArtifactContentParams {
  artifact_id: string;
}

export interface CompleteArtifactParams {
  artifact_id: string;
}

export interface RegisterArtifactParams {
  artifact_id: string;
}

export interface ListAssetVersionsParams {
  asset_id: string;
}

export interface CreateAssetVersionParams {
  asset_id: string;
}

export interface GetAssetVersionParams {
  version_id: string;
}

export interface SetCurrentAssetVersionParams {
  asset_id: string;
  version_id: string;
}

export interface ListAssetRepresentationsParams {
  asset_version_id: string;
}

export interface RegisterAssetRepresentationParams {
  asset_version_id: string;
}

export interface GetAssetRepresentationParams {
  representation_id: string;
}

export interface ReadAssetRepresentationContentParams {
  representation_id: string;
  disposition?: "inline" | "attachment";
}

export interface GetAssetRepresentationAccessUrlParams {
  representation_id: string;
  disposition?: "inline" | "attachment";
}

export interface ListAssetRelationsParams {
  asset_id: string;
  page_num?: number;
  page_size?: number;
}

export interface GetAssetLineageParams {
  asset_id: string;
}

export interface ListAssetReferencesParams {
  asset_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ListAssetUsagesParams {
  asset_id: string;
  page_num?: number;
  page_size?: number;
}

export async function list_assets(params: ListAssetsParams = {}, options: RequestOptions = {}): Promise<AssetListResponse | BusinessError> {
  return apiClient.get<AssetListResponse | BusinessError>("/assets", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","selector","natural_language_query","created_after","created_before","media_type","format","source_type","status","width","height","sort_field","sort_order"]) });
}

export async function create_asset(body: CreateCanonicalAssetRequest, options: RequestOptions = {}): Promise<AssetDetail | BusinessError> {
  return apiClient.post<AssetDetail | BusinessError>("/assets", body, { ...options });
}

export async function get_asset(params: GetAssetParams, options: RequestOptions = {}): Promise<AssetDetail | BusinessError> {
  return apiClient.get<AssetDetail | BusinessError>("/assets/" + encodeURIComponent(params.asset_id), { ...options });
}

export async function update_asset(params: UpdateAssetParams, body: UpdateAssetRequest, options: RequestOptions = {}): Promise<UserAsset | BusinessError> {
  return apiClient.patch<UserAsset | BusinessError>("/assets/" + encodeURIComponent(params.asset_id), body, { ...options });
}

export async function delete_asset(params: DeleteAssetParams, options: RequestOptions = {}): Promise<UserAsset | PermanentDeleteResult | BusinessError> {
  return apiClient.delete<UserAsset | PermanentDeleteResult | BusinessError>("/assets/" + encodeURIComponent(params.asset_id), { ...options, query: pickQuery(params, ["hard_delete"]) });
}

export async function restore_asset(params: RestoreAssetParams, options: RequestOptions = {}): Promise<UserAsset | BusinessError> {
  return apiClient.post<UserAsset | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/restore", undefined, { ...options });
}

export async function permanently_delete_asset(params: PermanentlyDeleteAssetParams, options: RequestOptions = {}): Promise<PermanentDeleteResult | BusinessError> {
  return apiClient.delete<PermanentDeleteResult | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/permanent", { ...options });
}

export async function batch_delete_assets(body: BatchDeleteAssetsRequest, options: RequestOptions = {}): Promise<BatchDeleteAssetsResponse | BusinessError> {
  return apiClient.post<BatchDeleteAssetsResponse | BusinessError>("/assets/batch-delete", body, { ...options });
}

export async function empty_asset_trash(options: RequestOptions = {}): Promise<BatchDeleteAssetsResponse | BusinessError> {
  return apiClient.post<BatchDeleteAssetsResponse | BusinessError>("/assets/trash/empty", undefined, { ...options });
}

export async function batch_apply_asset_labels(body: BatchLabelRequest, options: RequestOptions = {}): Promise<BatchLabelResponse | BusinessError> {
  return apiClient.post<BatchLabelResponse | BusinessError>("/assets/batch-labels", body, { ...options });
}

export async function create_asset_uploads(body: CreateAssetUploadsRequest, options: RequestOptions = {}): Promise<CreateAssetUploadsResponse | BusinessError> {
  return apiClient.post<CreateAssetUploadsResponse | BusinessError>("/asset-uploads", body, { ...options });
}

export async function upload_asset_content(params: UploadAssetContentParams, body: Blob, options: RequestOptions = {}): Promise<AssetUploadSession | BusinessError> {
  return apiClient.post<AssetUploadSession | BusinessError>("/asset-uploads/" + encodeURIComponent(params.upload_id) + "/content", body, { ...options, query: pickQuery(params, ["part_number"]), headers: mergeHeaders(options.headers, pickHeaders(params, ["part_sha256","content_range"]), { "Content-Type": "application/octet-stream" }) });
}

export async function complete_asset_upload(params: CompleteAssetUploadParams, body: CompleteAssetUploadRequest, options: RequestOptions = {}): Promise<CompleteAssetUploadResponse | BusinessError> {
  return apiClient.post<CompleteAssetUploadResponse | BusinessError>("/asset-uploads/" + encodeURIComponent(params.upload_id) + "/complete", body, { ...options });
}

export async function cancel_asset_upload(params: CancelAssetUploadParams, options: RequestOptions = {}): Promise<AssetUploadSession | BusinessError> {
  return apiClient.delete<AssetUploadSession | BusinessError>("/asset-uploads/" + encodeURIComponent(params.upload_id), { ...options });
}

export async function get_asset_blob(params: GetAssetBlobParams, options: RequestOptions = {}): Promise<AssetBlobDetail | BusinessError> {
  return apiClient.get<AssetBlobDetail | BusinessError>("/blobs/" + encodeURIComponent(params.blob_id), { ...options });
}

export async function list_storage_backends(params: ListStorageBackendsParams = {}, options: RequestOptions = {}): Promise<StorageBackendListResponse | BusinessError> {
  return apiClient.get<StorageBackendListResponse | BusinessError>("/storage-backends", { ...options, query: pickQuery(params, ["page_num","page_size","type","enabled"]) });
}

export async function create_storage_backend(body: CreateStorageBackendRequest, options: RequestOptions = {}): Promise<StorageBackend | BusinessError> {
  return apiClient.post<StorageBackend | BusinessError>("/storage-backends", body, { ...options });
}

export async function get_storage_backend(params: GetStorageBackendParams, options: RequestOptions = {}): Promise<StorageBackend | BusinessError> {
  return apiClient.get<StorageBackend | BusinessError>("/storage-backends/" + encodeURIComponent(params.backend_id), { ...options });
}

export async function update_storage_backend(params: UpdateStorageBackendParams, body: UpdateStorageBackendRequest, options: RequestOptions = {}): Promise<StorageBackend | BusinessError> {
  return apiClient.patch<StorageBackend | BusinessError>("/storage-backends/" + encodeURIComponent(params.backend_id), body, { ...options });
}

export async function list_collections(params: ListCollectionsParams = {}, options: RequestOptions = {}): Promise<CollectionListResponse | BusinessError> {
  return apiClient.get<CollectionListResponse | BusinessError>("/collections", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","created_after","created_before","parent_collection_id","sort_field","sort_order"]) });
}

export async function create_collection(body: CreateCollectionRequest, options: RequestOptions = {}): Promise<Collection | BusinessError> {
  return apiClient.post<Collection | BusinessError>("/collections", body, { ...options });
}

export async function get_collection(params: GetCollectionParams, options: RequestOptions = {}): Promise<CollectionDetail | BusinessError> {
  return apiClient.get<CollectionDetail | BusinessError>("/collections/" + encodeURIComponent(params.collection_id), { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function update_collection(params: UpdateCollectionParams, body: UpdateCollectionRequest, options: RequestOptions = {}): Promise<Collection | BusinessError> {
  return apiClient.patch<Collection | BusinessError>("/collections/" + encodeURIComponent(params.collection_id), body, { ...options });
}

export async function delete_collection(params: DeleteCollectionParams, options: RequestOptions = {}): Promise<DeleteResult | BusinessError> {
  return apiClient.delete<DeleteResult | BusinessError>("/collections/" + encodeURIComponent(params.collection_id), { ...options });
}

export async function add_collection_items(params: AddCollectionItemsParams, body: AddCollectionItemsRequest, options: RequestOptions = {}): Promise<CollectionItemBatchResponse | BusinessError> {
  return apiClient.post<CollectionItemBatchResponse | BusinessError>("/collections/" + encodeURIComponent(params.collection_id) + "/items", body, { ...options });
}

export async function update_collection_item(params: UpdateCollectionItemParams, body: UpdateCollectionItemRequest, options: RequestOptions = {}): Promise<CollectionItem | BusinessError> {
  return apiClient.patch<CollectionItem | BusinessError>("/collections/" + encodeURIComponent(params.collection_id) + "/items/" + encodeURIComponent(params.item_id), body, { ...options });
}

export async function delete_collection_item(params: DeleteCollectionItemParams, options: RequestOptions = {}): Promise<DeleteResult | BusinessError> {
  return apiClient.delete<DeleteResult | BusinessError>("/collections/" + encodeURIComponent(params.collection_id) + "/items/" + encodeURIComponent(params.item_id), { ...options });
}

export async function replace_asset_labels(params: ReplaceAssetLabelsParams, body: ReplaceLabelsRequest, options: RequestOptions = {}): Promise<BatchLabelData | BusinessError> {
  return apiClient.put<BatchLabelData | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/labels", body, { ...options });
}

export async function delete_asset_label(params: DeleteAssetLabelParams, options: RequestOptions = {}): Promise<BatchLabelData | BusinessError> {
  return apiClient.delete<BatchLabelData | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/labels/" + encodeURIComponent(params.label_id), { ...options });
}

export async function add_asset_tags(params: AddAssetTagsParams, body: AddTagsRequest, options: RequestOptions = {}): Promise<BatchLabelData | BusinessError> {
  return apiClient.post<BatchLabelData | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/tags", body, { ...options });
}

export async function delete_asset_tag(params: DeleteAssetTagParams, options: RequestOptions = {}): Promise<BatchLabelData | BusinessError> {
  return apiClient.delete<BatchLabelData | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/tags/" + encodeURIComponent(params.tag_id), { ...options });
}

export async function list_artifacts(params: ListArtifactsParams = {}, options: RequestOptions = {}): Promise<ArtifactListResponse | BusinessError> {
  return apiClient.get<ArtifactListResponse | BusinessError>("/artifacts", { ...options, query: pickQuery(params, ["page_num","page_size","created_after","created_before","processing_status","registration_status","producer_type"]) });
}

export async function create_artifact(body: CreateArtifactRequest, options: RequestOptions = {}): Promise<Artifact | BusinessError> {
  return apiClient.post<Artifact | BusinessError>("/artifacts", body, { ...options });
}

export async function batch_resolve_artifact_summaries(body: BatchArtifactSummaryRequest, options: RequestOptions = {}): Promise<BatchArtifactSummaryResponse> {
  return apiClient.post<BatchArtifactSummaryResponse>("/artifacts/batch-summaries", body, { ...options });
}

export async function get_artifact(params: GetArtifactParams, options: RequestOptions = {}): Promise<Artifact | BusinessError> {
  return apiClient.get<Artifact | BusinessError>("/artifacts/" + encodeURIComponent(params.artifact_id), { ...options });
}

export async function delete_artifact(params: DeleteArtifactParams, options: RequestOptions = {}): Promise<Artifact | BusinessError> {
  return apiClient.delete<Artifact | BusinessError>("/artifacts/" + encodeURIComponent(params.artifact_id), { ...options });
}

export async function upload_artifact_content(params: UploadArtifactContentParams, body: Blob, options: RequestOptions = {}): Promise<Artifact | BusinessError> {
  return apiClient.post<Artifact | BusinessError>("/artifacts/" + encodeURIComponent(params.artifact_id) + "/content", body, { ...options, headers: mergeHeaders(options.headers, { "Content-Type": "application/octet-stream" }) });
}

export async function complete_artifact(params: CompleteArtifactParams, body: CompleteArtifactRequest, options: RequestOptions = {}): Promise<Artifact | BusinessError> {
  return apiClient.post<Artifact | BusinessError>("/artifacts/" + encodeURIComponent(params.artifact_id) + "/complete", body, { ...options });
}

export async function register_artifact(params: RegisterArtifactParams, body: RegisterArtifactRequest, options: RequestOptions = {}): Promise<ArtifactRegistrationResponse | BusinessError> {
  return apiClient.post<ArtifactRegistrationResponse | BusinessError>("/artifacts/" + encodeURIComponent(params.artifact_id) + "/register", body, { ...options });
}

export async function register_artifact_compat(body: ArtifactRegistrationRequest, options: RequestOptions = {}): Promise<ArtifactRegistrationResponse | BusinessError> {
  return apiClient.post<ArtifactRegistrationResponse | BusinessError>("/artifact-registrations", body, { ...options });
}

export async function list_asset_versions(params: ListAssetVersionsParams, options: RequestOptions = {}): Promise<AssetVersionListResponse | BusinessError> {
  return apiClient.get<AssetVersionListResponse | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/versions", { ...options });
}

export async function create_asset_version(params: CreateAssetVersionParams, body: CreateCanonicalVersionRequest, options: RequestOptions = {}): Promise<AssetVersion | BusinessError> {
  return apiClient.post<AssetVersion | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/versions", body, { ...options });
}

export async function get_asset_version(params: GetAssetVersionParams, options: RequestOptions = {}): Promise<AssetVersionDetail | BusinessError> {
  return apiClient.get<AssetVersionDetail | BusinessError>("/asset-versions/" + encodeURIComponent(params.version_id), { ...options });
}

export async function set_current_asset_version(params: SetCurrentAssetVersionParams, options: RequestOptions = {}): Promise<UserAsset | BusinessError> {
  return apiClient.post<UserAsset | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/versions/" + encodeURIComponent(params.version_id) + "/set-current", undefined, { ...options });
}

export async function list_asset_representations(params: ListAssetRepresentationsParams, options: RequestOptions = {}): Promise<AssetRepresentationListResponse | BusinessError> {
  return apiClient.get<AssetRepresentationListResponse | BusinessError>("/asset-versions/" + encodeURIComponent(params.asset_version_id) + "/representations", { ...options });
}

export async function register_asset_representation(params: RegisterAssetRepresentationParams, body: RegisterRepresentationRequest, options: RequestOptions = {}): Promise<AssetRepresentation | BusinessError> {
  return apiClient.post<AssetRepresentation | BusinessError>("/asset-versions/" + encodeURIComponent(params.asset_version_id) + "/representations", body, { ...options });
}

export async function get_asset_representation(params: GetAssetRepresentationParams, options: RequestOptions = {}): Promise<AssetRepresentation | BusinessError> {
  return apiClient.get<AssetRepresentation | BusinessError>("/asset-representations/" + encodeURIComponent(params.representation_id), { ...options });
}

export async function read_asset_representation_content(params: ReadAssetRepresentationContentParams, options: RequestOptions = {}): Promise<Blob> {
  return apiClient.requestBlob("/asset-representations/" + encodeURIComponent(params.representation_id) + "/content", { ...{ ...options, query: pickQuery(params, ["disposition"]) }, method: "GET" });
}

export async function get_asset_representation_access_url(params: GetAssetRepresentationAccessUrlParams, options: RequestOptions = {}): Promise<RepresentationAccess | BusinessError> {
  return apiClient.get<RepresentationAccess | BusinessError>("/asset-representations/" + encodeURIComponent(params.representation_id) + "/access-url", { ...options, query: pickQuery(params, ["disposition"]) });
}

export async function list_asset_relations(params: ListAssetRelationsParams, options: RequestOptions = {}): Promise<AssetRelationListResponse | BusinessError> {
  return apiClient.get<AssetRelationListResponse | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/relations", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function get_asset_lineage(params: GetAssetLineageParams, options: RequestOptions = {}): Promise<AssetLineage | BusinessError> {
  return apiClient.get<AssetLineage | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/lineage", { ...options });
}

export async function list_asset_references(params: ListAssetReferencesParams, options: RequestOptions = {}): Promise<AssetReferenceListResponse | BusinessError> {
  return apiClient.get<AssetReferenceListResponse | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/references", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function list_asset_usages(params: ListAssetUsagesParams, options: RequestOptions = {}): Promise<AssetUsageListResponse | BusinessError> {
  return apiClient.get<AssetUsageListResponse | BusinessError>("/assets/" + encodeURIComponent(params.asset_id) + "/usages", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}
