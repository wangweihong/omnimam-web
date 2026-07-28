/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/application-platform/openapi.yaml.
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

export const ProviderCapabilityAvailabilityValues = ["available","disabled","unavailable"] as const;
export type ProviderCapabilityAvailability = typeof ProviderCapabilityAvailabilityValues[number];

export const RegistryStatusValues = ["ready","degraded"] as const;
export type RegistryStatus = typeof RegistryStatusValues[number];

export interface Lifecycle {
  status: "active" | "preview" | "deprecated" | "retired";
  available_since?: string;
  deprecated_at?: string;
  retired_at?: string;
  replacement_model_id?: string;
}

export interface ProviderModel {
  id: string;
  provider_model_id: string;
  display_name: string;
  family: string;
  variant: string;
  lifecycle: Lifecycle;
  context_window_tokens?: number;
  maximum_output_tokens?: number;
  limits?: Record<string, unknown>;
}

export interface ProviderOperation {
  id: string;
  capability_definition_id: string;
  execution_mode: "synchronous" | "asynchronous";
  input_media_types: string[];
  output_media_types: string[];
  description?: string;
}

export interface CapabilityVariant {
  id: string;
  model_id: string;
  operation_id: string;
  lifecycle: Lifecycle;
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  unsupported_parameters?: string[];
  notes?: string[];
}

export interface ProviderCapability {
  schema_version: string;
  id: string;
  name: string;
  description?: string;
  kind: "catalog" | "engine_binding";
  origin: "builtin" | "directory";
  binding_policy: "manual" | "required_immutable";
  application_engine_type_id: string;
  revision: string;
  enabled: boolean;
  provider: Record<string, unknown>;
  sources: Record<string, unknown>[];
  models: ProviderModel[];
  operations: ProviderOperation[];
  variants: CapabilityVariant[];
  labels?: Record<string, unknown>;
  notes?: string[];
  extensions?: Record<string, unknown>;
  availability: ProviderCapabilityAvailability;
  unavailable_code?: string;
  unavailable_summary?: string;
  loaded_at: string;
}

export interface ProviderCapabilityListResponse {
  total: number;
  registry_status: RegistryStatus;
  items: ProviderCapability[];
}

export interface ProviderCapabilityLoadResult {
  provider_capability_id?: string | null;
  source_file: string;
  result: "loaded" | "disabled" | "failed";
  error_code?: string;
  error_value?: number;
  failure_detail?: string;
  loaded_at: string;
}

export interface ProviderCapabilityLoadResultListResponse {
  total: number;
  registry_status: RegistryStatus;
  items: ProviderCapabilityLoadResult[];
}

export interface LocalizedCapabilityDefinitionNames {
  "zh-CN": string[];
  "en-US": string[];
}

export interface ApplicationEngineType {
  id: string;
  name: string;
  enabled: boolean;
  engine_adapter_id: string;
  operation_executors: Record<string, unknown>;
  capability_definitions: LocalizedCapabilityDefinitionNames;
  authentication_types?: ("none" | "api_key" | "bearer_token" | "ak_sk")[];
}

export interface ApplicationEngineTypeListResponse {
  total: number;
  items: ApplicationEngineType[];
}

export const EngineHealthStatusValues = ["unknown","online","offline","degraded"] as const;
export type EngineHealthStatus = typeof EngineHealthStatusValues[number];

export interface ApiKeyAuthConfig {
  api_key: string;
}

export interface BearerTokenAuthConfig {
  bearer_token: string;
}

export interface AkSkAuthConfig {
  access_key: string;
  secret_key: string;
}

export interface EngineInstance {
  id: string;
  name: string;
  description?: string;
  application_engine_type_id: string;
  base_url: string;
  auth_type: "none" | "api_key" | "bearer_token" | "ak_sk";
  auth_config?: ApiKeyAuthConfig | BearerTokenAuthConfig | AkSkAuthConfig;
  enabled: boolean;
  health_status: EngineHealthStatus;
  last_health_check_at?: string | null;
  unhealthy_reason?: string;
  region?: string;
  max_concurrency?: number;
  request_timeout_seconds?: number;
  task_timeout_seconds?: number;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface EngineInstanceCreateRequest {
  name: string;
  description?: string;
  application_engine_type_id: string;
  base_url: string;
  auth_type: "none" | "api_key" | "bearer_token" | "ak_sk";
  auth_config?: ApiKeyAuthConfig | BearerTokenAuthConfig | AkSkAuthConfig;
  enabled: boolean;
  region?: string;
  max_concurrency: number;
  request_timeout_seconds?: number;
  task_timeout_seconds?: number;
}

export interface EngineInstanceUpdateRequest {
  name?: string;
  description?: string;
  base_url?: string;
  auth_type?: "none" | "api_key" | "bearer_token" | "ak_sk";
  auth_config?: ApiKeyAuthConfig | BearerTokenAuthConfig | AkSkAuthConfig;
  enabled?: boolean;
  region?: string;
  max_concurrency?: number;
  request_timeout_seconds?: number;
  task_timeout_seconds?: number;
  resource_version?: number;
}

export interface EngineInstanceListResponse {
  total: number;
  items: EngineInstanceSummary[];
}

export interface EngineInstanceSummary {
  id: string;
  name: string;
  description?: string;
  application_engine_type_id: string;
  base_url: string;
  enabled: boolean;
  health_status: EngineHealthStatus;
  last_health_check_at?: string | null;
  unhealthy_reason: string;
  object_info_available: boolean;
  object_info_refreshed_at?: string | null;
  object_info_stale: boolean;
  region?: string;
}

export interface EngineHealthCheckResult {
  engine_instance_id: string;
  health_status: EngineHealthStatus;
  checked_at: string;
  failure_summary?: string;
}

export interface ComfyUIEngineObjectInfoStatus {
  engine_instance_id: string;
  available: boolean;
  stale: boolean;
  comfyui_version?: string | null;
  refreshed_at?: string | null;
}

export interface ComfyUIEngineObjectInfo {
  engine_instance_id: string;
  available: true;
  stale: boolean;
  comfyui_version?: string;
  refreshed_at?: string;
  object_info: Record<string, unknown>;
}

export interface EngineCapabilityBinding {
  id: string;
  name: string;
  description?: string;
  engine_instance_id: string;
  provider_capability_id: string;
  provider_capability_revision: string;
  enabled: boolean;
  effective_status: "available" | "disabled" | "unavailable";
  restrictions: Record<string, unknown>;
  system_managed: boolean;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface EngineCapabilityBindingCreateRequest {
  name: string;
  description?: string;
  engine_instance_id: string;
  provider_capability_id: string;
  enabled: boolean;
  restrictions: Record<string, unknown>;
}

export interface EngineCapabilityBindingUpdateRequest {
  name?: string;
  description?: string;
  enabled?: boolean;
  restrictions?: Record<string, unknown>;
  resource_version: number;
}

export interface EngineCapabilityBindingListResponse {
  total: number;
  items: EngineCapabilityBinding[];
}

export const ComfyUIWorkflowSourceTypeValues = ["visual_workflow","api_workflow"] as const;
export type ComfyUIWorkflowSourceType = typeof ComfyUIWorkflowSourceTypeValues[number];

export const ComfyUIAPIConversionStatusValues = ["pending","ready"] as const;
export type ComfyUIAPIConversionStatus = typeof ComfyUIAPIConversionStatusValues[number];

export const ComfyUIWorkflowParseStatusValues = ["fully_supported","partially_supported","manual_configuration_required","unsupported"] as const;
export type ComfyUIWorkflowParseStatus = typeof ComfyUIWorkflowParseStatusValues[number];

export const ComfyUIWorkflowValidationStatusValues = ["compatible","incompatible","failed"] as const;
export type ComfyUIWorkflowValidationStatus = typeof ComfyUIWorkflowValidationStatusValues[number];

export interface ComfyUIWorkflow {
  id: string;
  name: string;
  description?: string;
  owner_user_id: string;
  source_type: ComfyUIWorkflowSourceType;
  api_conversion_status: ComfyUIAPIConversionStatus;
  source_checksum: string;
  api_workflow_checksum?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export type ComfyUIWorkflowDetail = ComfyUIWorkflow & { api_workflow?: Record<string, unknown> | null; visual_workflow?: Record<string, unknown> | null; };

export interface ComfyUIWorkflowImportRequest {
  name: string;
  description?: string;
  workflow_file?: Blob;
  api_workflow_file?: Blob;
  visual_workflow_file?: Blob;
}

export interface ComfyUIWorkflowImportResult {
  workflow: ComfyUIWorkflow;
  duplicate_content: boolean;
  duplicate_workflow_ids: string[];
}

export interface ComfyUIWorkflowUpdateRequest {
  name?: string;
  description?: string;
  resource_version: number;
}

export interface ResourceVersionRequest {
  resource_version: number;
}

export interface ComfyUIWorkflowAPIConversionRequest {
  engine_instance_id: string;
  resource_version: number;
}

export interface ComfyUIWorkflowListResponse {
  total: number;
  items: ComfyUIWorkflow[];
}

export interface ComfyUIWorkflowParseSummary {
  total_nodes: number;
  supported_nodes: number;
  warning_nodes: number;
  unsupported_nodes: number;
}

export interface ComfyUIWorkflowNode {
  node_id: string;
  class_type: string;
  title?: string;
  display_name?: string;
  position?: Record<string, unknown>;
  inputs: Record<string, unknown>[];
  outputs: Record<string, unknown>[];
  parse_status: ComfyUIWorkflowParseStatus;
  errors?: ComfyUIWorkflowDiagnostic[];
  warnings?: ComfyUIWorkflowDiagnostic[];
}

export interface ComfyUIWorkflowNodeListResponse {
  total: number;
  items: ComfyUIWorkflowNode[];
}

export interface ComfyUIWorkflowInputCandidate {
  node_id: string;
  input_name: string;
  classification: "exposable" | "fixed_only" | "connection" | "hidden" | "unsupported";
  data_type: string;
  current_value: unknown;
  required?: boolean;
  options?: unknown[];
  minimum?: number;
  maximum?: number;
  step?: number;
  source_node_id?: string;
  source_output_index?: number;
}

export interface ComfyUIWorkflowInputCandidateListResponse {
  total: number;
  items: ComfyUIWorkflowInputCandidate[];
}

export interface ComfyUIWorkflowOutputCandidate {
  node_id: string;
  output_index: number;
  output_name?: string;
  data_type: string;
  extractable: boolean;
  media_type?: string;
}

export interface ComfyUIWorkflowOutputCandidateListResponse {
  total: number;
  items: ComfyUIWorkflowOutputCandidate[];
}

export interface ComfyUIWorkflowDependency {
  dependency_type: "model" | "lora" | "custom_node" | "file" | "other";
  identifier: string;
  display_name?: string;
  required: boolean;
  source_node_ids?: string[];
}

export interface ComfyUIWorkflowDependencyListResponse {
  total: number;
  items: ComfyUIWorkflowDependency[];
}

export interface ComfyUIWorkflowValidationCreateRequest {
  engine_instance_id: string;
}

export interface ComfyUIWorkflowDiagnostic {
  code: string;
  message: string;
  node_id?: string | null;
  field_name?: string | null;
  detail?: Record<string, unknown>;
}

export interface ComfyUIWorkflowValidation {
  id: string;
  name?: string;
  description?: string;
  workflow_id: string;
  owner_user_id: string;
  engine_instance_id: string;
  status: ComfyUIWorkflowValidationStatus;
  comfyui_version?: string;
  node_summary: Record<string, unknown>;
  dependency_summary: Record<string, unknown>;
  errors: ComfyUIWorkflowDiagnostic[];
  warnings: ComfyUIWorkflowDiagnostic[];
  validated_at: string;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface ComfyUIWorkflowValidationListResponse {
  total: number;
  items: ComfyUIWorkflowValidation[];
}

export interface ComfyUIWorkflowConvertRequest {
  name: string;
  description?: string;
  capability_definition_id: string;
  engine_instance_id: string;
  template_contract: ComfyUIWorkflowTemplateContract;
  idempotency_key: string;
}

export interface ComfyUIWorkflowTemplateContract {
  inputs: ComfyUITemplateInput[];
  fixed_parameters: ComfyUITemplateFixedParameter[];
  parameter_mappings: ComfyUITemplateParameterMapping[];
  outputs: ComfyUITemplateOutput[];
  engine_restrictions: ComfyUITemplateEngineRestrictions;
}

export interface ComfyUITemplateInput {
  key: string;
  label?: string;
  description?: string;
  data_type: string;
  required: boolean;
  connectable: boolean;
  default_value?: unknown;
  interaction?: Record<string, unknown>;
}

export interface ComfyUITemplateFixedParameter {
  node_id: string;
  input_name: string;
  value: unknown;
}

export interface ComfyUITemplateMappingTarget {
  node_id: string;
  input_name: string;
}

export interface ComfyUITemplateParameterMapping {
  input_key: string;
  conversion_type: "DIRECT" | "FIXED_VALUE" | "ENUM_MAP" | "MULTI_TARGET_MAP" | "ASPECT_RATIO_TO_SIZE" | "BOOLEAN_SWITCH" | "CONDITIONAL" | "RANGE_SCALE" | "CONCAT" | "TEMPLATE_STRING";
  targets: ComfyUITemplateMappingTarget[];
  config?: Record<string, unknown>;
}

export interface ComfyUITemplateOutput {
  key: string;
  label?: string;
  node_id: string;
  output_index: number;
  data_type: string;
  media_type?: "image" | "video" | "audio" | "text" | "pdf" | "other";
}

export interface ComfyUITemplateEngineRestrictions {
  allowed_engine_instance_ids?: string;
  allowed_regions?: string;
  require_enabled?: boolean;
  required_health_status?: "online" | "degraded";
}

export interface ComfyUIWorkflowConvertResult {
  workflow_id: string;
  application_template: ApplicationTemplate;
  application_template_version: ApplicationTemplateVersion;
  workflow_contract_revision: string;
}

export interface ComfyUIWorkflowTestParameter {
  node_id: string;
  input_name: string;
  value: RuntimeValue;
}

export interface ComfyUIWorkflowTestOutputSelection {
  node_id: string;
  output_index: number;
}

export interface ComfyUIWorkflowTestEngineSnapshot {
  id: string;
  name: string;
  region?: string | null;
}

export interface ComfyUIWorkflowTestRunCreateRequest {
  engine_instance_id: string;
  parameters: ComfyUIWorkflowTestParameter[];
  outputs: ComfyUIWorkflowTestOutputSelection[];
  idempotency_key: string;
}

export interface ComfyUIWorkflowTestStep {
  key: "submit" | "poll" | "collect_preview";
  label: string;
  atomic_task_id?: string | null;
  status: string;
  progress: number;
  external_job_id?: string | null;
  provider_state?: string | null;
  queue_position?: number | null;
  error?: string | null;
}

export interface ComfyUIWorkflowTestOutput {
  id: string;
  kind: "image" | "text";
  node_id: string;
  filename?: string | null;
  mime_type?: string | null;
  text?: string | null;
  content_url?: string | null;
}

export interface ComfyUIWorkflowTestRun {
  id: string;
  name: string;
  workflow_id: string;
  owner_user_id: string;
  engine_instance_id: string;
  engine_instance_snapshot: ComfyUIWorkflowTestEngineSnapshot;
  parameter_override_count: number;
  workflow_validation_id: string;
  dag_task_group_id?: string | null;
  external_job_id?: string | null;
  idempotency_key: string;
  task_creation_status: "pending" | "created" | "failed";
  task_creation_failure?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export type ComfyUIWorkflowTestRunDetail = ComfyUIWorkflowTestRun & { status: string; progress: number; current_step?: string | null; failure_summary?: string | null; parameter_snapshot: ComfyUIWorkflowTestParameter[] | null; output_snapshot: ComfyUIWorkflowTestOutputSelection[] | null; steps: ComfyUIWorkflowTestStep[] | null; outputs: ComfyUIWorkflowTestOutput[] | null; };

export interface ComfyUIWorkflowTestRunListResponse {
  total: number;
  items: ComfyUIWorkflowTestRunDetail[];
}

export interface ApplicationTemplate {
  id: string;
  name: string;
  description?: string;
  capability_definition_id: string;
  capability_source_type: CapabilitySourceType;
  current_version_id?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface ApplicationTemplateCreateRequest {
  name: string;
  description?: string;
  capability_definition_id: string;
  capability_source_type: "provider_capability";
  provider_capability_id: string;
  provider_operation_id: string;
  template_contract: Record<string, unknown>;
}

export interface ApplicationTemplateListResponse {
  total: number;
  items: ApplicationTemplate[];
}

export const CapabilitySourceTypeValues = ["provider_capability","comfyui_workflow"] as const;
export type CapabilitySourceType = typeof CapabilitySourceTypeValues[number];

export interface ApplicationTemplateVersion {
  id: string;
  application_template_id: string;
  version: number;
  status: "draft" | "published" | "retired";
  capability_source_type: CapabilitySourceType;
  source_revision: string;
  provider_capability_id?: string | null;
  provider_capability_revision?: string | null;
  provider_operation_id?: string | null;
  workflow_contract_revision?: string | null;
  source_comfyui_workflow_id?: string | null;
  template_contract: Record<string, unknown>;
  comfyui_api_workflow?: Record<string, unknown> | null;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface ApplicationTemplateVersionCreateRequest {
  name?: string;
  description?: string;
  capability_source_type: CapabilitySourceType;
  provider_capability_id?: string;
  provider_operation_id?: string;
  comfyui_api_workflow?: Record<string, unknown>;
  template_contract: Record<string, unknown>;
}

export interface ApplicationTemplateVersionListResponse {
  total: number;
  items: ApplicationTemplateVersion[];
}

export interface Application {
  id: string;
  name: string;
  description?: string;
  owner_user_id: string;
  capability_definition_id: string;
  visibility: "private" | "global";
  run_enabled: boolean;
  canvas_enabled: boolean;
  copy_enabled: boolean;
  preset_enabled: boolean;
  current_version_id?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface ApplicationCreateRequest {
  name: string;
  description?: string;
  capability_definition_id: string;
  visibility?: "private" | "global";
  run_enabled?: boolean;
  canvas_enabled?: boolean;
  copy_enabled?: boolean;
  preset_enabled?: boolean;
}

export interface ApplicationUpdateRequest {
  name?: string;
  description?: string;
  visibility?: "private" | "global";
  run_enabled?: boolean;
  canvas_enabled?: boolean;
  copy_enabled?: boolean;
  preset_enabled?: boolean;
  resource_version: number;
}

export interface ApplicationListResponse {
  total: number;
  items: Application[];
}

export interface ApplicationVersionCreateRequest {
  semantic_version: string;
  application_template_version_id: string;
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  parameter_policies: Record<string, unknown>;
}

export interface ApplicationVersion {
  id: string;
  application_id: string;
  semantic_version: string;
  application_template_version_id: string;
  status: "draft" | "published" | "retired";
  input_schema: Record<string, unknown>;
  output_schema: Record<string, unknown>;
  parameter_policies: Record<string, unknown>;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface ApplicationSummary {
  id: string;
  name: string;
  visibility: "private" | "global";
}

export interface ApplicationVersionSummary {
  id: string;
  semantic_version: string;
  status: "draft" | "published" | "retired";
}

export interface ApplicationTemplateVersionSummary {
  id: string;
  version: number;
  status: "draft" | "published" | "retired";
  capability_source_type: CapabilitySourceType;
  source_revision: string;
}

export interface ProviderCapabilityRefSummary {
  id: string;
  name: string;
  revision: string;
  availability: ProviderCapabilityAvailability;
  operation_id?: string | null;
  operation_name?: string | null;
}

export interface EngineInstanceRefSummary {
  id: string;
  name: string;
  application_engine_type_id: string;
  enabled: boolean;
  health_status: EngineHealthStatus;
}

export interface AtomicTaskRefSummary {
  id: string;
  name: string;
  status: string;
  progress: number;
  function_ref?: string;
}

export interface ApplicationVersionListResponse {
  total: number;
  items: ApplicationVersion[];
}

export interface RuntimeFormResolveRequest {
  application_version_id: string;
  engine_instance_id?: string;
  current_values?: Record<string, unknown>;
}

export interface RuntimeFormSchema {
  application_version_id: string;
  capability_source_type: CapabilitySourceType;
  source_revision: string;
  provider_capability_id?: string | null;
  provider_capability_revision?: string | null;
  workflow_contract_revision?: string | null;
  compatible_engine_instance_ids: string[];
  fields: RuntimeFormField[];
  changes: RuntimeFormChange[];
  violations: RuntimeFormViolation[];
  resolved_at: string;
}

export interface RuntimeFormField {
  name: string;
  type: string;
  required: boolean;
  value: RuntimeValue;
  options: RuntimeValue[];
  connectable: boolean;
  dynamic: boolean;
  depends_on?: string[];
  on_invalid?: "reset" | "fallback" | "clamp" | "reject";
  unavailable_reason?: string | null;
  ui?: Record<string, unknown>;
}

export interface RuntimeFormChange {
  field: string;
  reason: string;
  strategy: "reset" | "fallback" | "clamp";
  previous_value?: RuntimeValue;
  current_value?: RuntimeValue;
}

export interface RuntimeFormViolation {
  field: string;
  code: string;
  message: string;
  current_value?: RuntimeValue;
}

export type RuntimeValue = string | null | number | boolean | Record<string, unknown> | unknown[];

export interface ApplicationRunCreateRequest {
  application_version_id: string;
  engine_instance_id?: string;
  inputs: Record<string, unknown>;
  idempotency_key: string;
}

export interface ApplicationRun {
  id: string;
  application_id: string;
  application?: ApplicationSummary | null;
  application_version_id: string;
  application_version?: ApplicationVersionSummary | null;
  application_template_version_id: string;
  application_template_version?: ApplicationTemplateVersionSummary | null;
  atomic_task_id?: string | null;
  atomic_task?: AtomicTaskRefSummary | null;
  engine_instance_id: string;
  engine_instance?: EngineInstanceRefSummary | null;
  capability_source_type: CapabilitySourceType;
  source_revision: string;
  provider_capability_id?: string | null;
  provider_capability?: ProviderCapabilityRefSummary | null;
  provider_capability_revision?: string | null;
  provider_operation_id?: string | null;
  workflow_contract_revision?: string | null;
  input_snapshot: Record<string, unknown>;
  execution_snapshot: Record<string, unknown>;
  output_mapping_snapshot: Record<string, unknown>;
  task_creation_status: "pending" | "created" | "failed";
  task_creation_failure?: string | null;
  task_status_projection?: string | null;
  task_resource_version: number;
  output_values?: Record<string, unknown>[];
  artifacts: ApplicationArtifactRef[];
  failure_summary?: string;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface ApplicationRunListResponse {
  total: number;
  items: ApplicationRun[];
}

export interface ApplicationArtifactRef {
  id: string;
  application_run_id: string;
  artifact_id: string;
  output_key: string;
  sequence: number;
  media_type: "image" | "video" | "audio" | "text" | "document" | "model_3d" | "prompt" | "prompt_template" | "pdf" | "other";
  artifact_processing_status: "created" | "transferring" | "processing" | "ready" | "failed" | "deleted";
  artifact_registration_status: "pending" | "registered" | "failed";
  asset_id?: string | null;
  asset_version_id?: string | null;
  artifact_resource_version: number;
  last_error_code?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface DeleteResult {
  id: string;
  deleted: boolean;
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

export interface ListProviderCapabilitiesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  application_engine_type_id?: string;
  availability?: ProviderCapabilityAvailability;
}

export interface GetProviderCapabilityParams {
  provider_capability_id: string;
}

export interface ListProviderCapabilityLoadResultsParams {
  page_num?: number;
  page_size?: number;
  result?: "loaded" | "disabled" | "failed";
}

export interface ListApplicationEngineTypesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
}

export interface ListEngineInstancesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  application_engine_type_id?: string;
  health_status?: EngineHealthStatus;
}

export interface GetEngineInstanceParams {
  engine_instance_id: string;
}

export interface UpdateEngineInstanceParams {
  engine_instance_id: string;
}

export interface DeleteEngineInstanceParams {
  engine_instance_id: string;
}

export interface CheckEngineInstanceHealthParams {
  engine_instance_id: string;
}

export interface GetEngineInstanceObjectInfoParams {
  engine_instance_id: string;
}

export interface RefreshEngineInstanceObjectInfoParams {
  engine_instance_id: string;
}

export interface ListEngineCapabilityBindingsParams {
  page_num?: number;
  page_size?: number;
  engine_instance_id?: string;
  provider_capability_id?: string;
}

export interface UpdateEngineCapabilityBindingParams {
  binding_id: string;
}

export interface DeleteEngineCapabilityBindingParams {
  binding_id: string;
}

export interface ListComfyuiWorkflowsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  owner_user_id?: string;
}

export interface GetComfyuiWorkflowParams {
  workflow_id: string;
}

export interface UpdateComfyuiWorkflowMetadataParams {
  workflow_id: string;
}

export interface ListComfyuiWorkflowNodesParams {
  workflow_id: string;
  engine_instance_id: string;
  page_num?: number;
  page_size?: number;
}

export interface ListComfyuiWorkflowInputCandidatesParams {
  workflow_id: string;
  engine_instance_id: string;
}

export interface ListComfyuiWorkflowOutputCandidatesParams {
  workflow_id: string;
  engine_instance_id: string;
}

export interface ListComfyuiWorkflowDependenciesParams {
  workflow_id: string;
  engine_instance_id: string;
}

export interface ListComfyuiWorkflowValidationsParams {
  workflow_id: string;
  page_num?: number;
  page_size?: number;
  sort_field?: string;
  sort_order?: "asc" | "desc";
}

export interface ValidateComfyuiWorkflowParams {
  workflow_id: string;
}

export interface GetComfyuiWorkflowValidationParams {
  workflow_validation_id: string;
}

export interface ConvertComfyuiWorkflowToApplicationTemplateParams {
  workflow_id: string;
}

export interface ConvertComfyuiWorkflowToApiParams {
  workflow_id: string;
}

export interface ListComfyuiWorkflowTestRunsParams {
  workflow_id: string;
  page_num?: number;
  page_size?: number;
  detail?: boolean;
}

export interface CreateComfyuiWorkflowTestRunParams {
  workflow_id: string;
}

export interface GetComfyuiWorkflowTestRunParams {
  test_run_id: string;
}

export interface CancelComfyuiWorkflowTestRunParams {
  test_run_id: string;
}

export interface GetComfyuiWorkflowTestOutputContentParams {
  test_run_id: string;
  output_id: string;
}

export interface ListApplicationTemplatesParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
}

export interface GetApplicationTemplateParams {
  application_template_id: string;
}

export interface ListApplicationTemplateVersionsParams {
  application_template_id: string;
  page_num?: number;
  page_size?: number;
  sort_field?: string;
  sort_order?: "asc" | "desc";
}

export interface CreateApplicationTemplateVersionParams {
  application_template_id: string;
}

export interface GetApplicationTemplateVersionParams {
  application_template_version_id: string;
}

export interface PublishApplicationTemplateVersionParams {
  application_template_version_id: string;
}

export interface ListApplicationsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  capability_definition_id?: string;
  visibility?: "private" | "global";
  run_enabled?: boolean;
}

export interface GetApplicationParams {
  application_id: string;
}

export interface UpdateApplicationParams {
  application_id: string;
}

export interface ListApplicationVersionsParams {
  application_id: string;
  page_num?: number;
  page_size?: number;
  sort_field?: string;
  sort_order?: "asc" | "desc";
}

export interface CreateApplicationVersionParams {
  application_id: string;
}

export interface GetApplicationVersionParams {
  application_version_id: string;
}

export interface PublishApplicationVersionParams {
  application_version_id: string;
}

export interface ResolveApplicationRuntimeFormParams {
  application_id: string;
}

export interface ListApplicationRunsParams {
  application_id: string;
  page_num?: number;
  page_size?: number;
  sort_field?: "created_at" | "updated_at";
  sort_order?: "asc" | "desc";
}

export interface CreateApplicationRunParams {
  application_id: string;
}

export interface GetApplicationRunParams {
  application_run_id: string;
}

export async function list_provider_capabilities(params: ListProviderCapabilitiesParams = {}, options: RequestOptions = {}): Promise<ProviderCapabilityListResponse> {
  return apiClient.get<ProviderCapabilityListResponse>("/provider-capabilities", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","application_engine_type_id","availability"]) });
}

export async function get_provider_capability(params: GetProviderCapabilityParams, options: RequestOptions = {}): Promise<ProviderCapability | ErrorResponse> {
  return apiClient.get<ProviderCapability | ErrorResponse>("/provider-capabilities/" + encodeURIComponent(params.provider_capability_id), { ...options });
}

export async function list_provider_capability_load_results(params: ListProviderCapabilityLoadResultsParams = {}, options: RequestOptions = {}): Promise<ProviderCapabilityLoadResultListResponse> {
  return apiClient.get<ProviderCapabilityLoadResultListResponse>("/provider-capability-load-results", { ...options, query: pickQuery(params, ["page_num","page_size","result"]) });
}

export async function list_application_engine_types(params: ListApplicationEngineTypesParams = {}, options: RequestOptions = {}): Promise<ApplicationEngineTypeListResponse> {
  return apiClient.get<ApplicationEngineTypeListResponse>("/application-engine-types", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
}

export async function list_engine_instances(params: ListEngineInstancesParams = {}, options: RequestOptions = {}): Promise<EngineInstanceListResponse> {
  return apiClient.get<EngineInstanceListResponse>("/engine-instances", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","sort_field","sort_order","application_engine_type_id","health_status"]) });
}

export async function create_engine_instance(body: EngineInstanceCreateRequest, options: RequestOptions = {}): Promise<EngineInstance | ErrorResponse> {
  return apiClient.post<EngineInstance | ErrorResponse>("/engine-instances", body, { ...options });
}

export async function get_engine_instance(params: GetEngineInstanceParams, options: RequestOptions = {}): Promise<EngineInstance | ErrorResponse> {
  return apiClient.get<EngineInstance | ErrorResponse>("/engine-instances/" + encodeURIComponent(params.engine_instance_id), { ...options });
}

export async function update_engine_instance(params: UpdateEngineInstanceParams, body: EngineInstanceUpdateRequest, options: RequestOptions = {}): Promise<EngineInstance | ErrorResponse> {
  return apiClient.patch<EngineInstance | ErrorResponse>("/engine-instances/" + encodeURIComponent(params.engine_instance_id), body, { ...options });
}

export async function delete_engine_instance(params: DeleteEngineInstanceParams, options: RequestOptions = {}): Promise<DeleteResult | ErrorResponse> {
  return apiClient.delete<DeleteResult | ErrorResponse>("/engine-instances/" + encodeURIComponent(params.engine_instance_id), { ...options });
}

export async function check_engine_instance_health(params: CheckEngineInstanceHealthParams, options: RequestOptions = {}): Promise<EngineHealthCheckResult | ErrorResponse> {
  return apiClient.post<EngineHealthCheckResult | ErrorResponse>("/engine-instances/" + encodeURIComponent(params.engine_instance_id) + "/health-check", undefined, { ...options });
}

export async function get_engine_instance_object_info(params: GetEngineInstanceObjectInfoParams, options: RequestOptions = {}): Promise<ComfyUIEngineObjectInfo | ErrorResponse> {
  return apiClient.get<ComfyUIEngineObjectInfo | ErrorResponse>("/engine-instances/" + encodeURIComponent(params.engine_instance_id) + "/object-info", { ...options });
}

export async function refresh_engine_instance_object_info(params: RefreshEngineInstanceObjectInfoParams, options: RequestOptions = {}): Promise<ComfyUIEngineObjectInfoStatus | ErrorResponse> {
  return apiClient.post<ComfyUIEngineObjectInfoStatus | ErrorResponse>("/engine-instances/" + encodeURIComponent(params.engine_instance_id) + "/object-info/refresh", undefined, { ...options });
}

export async function list_engine_capability_bindings(params: ListEngineCapabilityBindingsParams = {}, options: RequestOptions = {}): Promise<EngineCapabilityBindingListResponse> {
  return apiClient.get<EngineCapabilityBindingListResponse>("/engine-capability-bindings", { ...options, query: pickQuery(params, ["page_num","page_size","engine_instance_id","provider_capability_id"]) });
}

export async function create_engine_capability_binding(body: EngineCapabilityBindingCreateRequest, options: RequestOptions = {}): Promise<EngineCapabilityBinding | ErrorResponse> {
  return apiClient.post<EngineCapabilityBinding | ErrorResponse>("/engine-capability-bindings", body, { ...options });
}

export async function update_engine_capability_binding(params: UpdateEngineCapabilityBindingParams, body: EngineCapabilityBindingUpdateRequest, options: RequestOptions = {}): Promise<EngineCapabilityBinding | ErrorResponse> {
  return apiClient.patch<EngineCapabilityBinding | ErrorResponse>("/engine-capability-bindings/" + encodeURIComponent(params.binding_id), body, { ...options });
}

export async function delete_engine_capability_binding(params: DeleteEngineCapabilityBindingParams, options: RequestOptions = {}): Promise<DeleteResult> {
  return apiClient.delete<DeleteResult>("/engine-capability-bindings/" + encodeURIComponent(params.binding_id), { ...options });
}

export async function list_comfyui_workflows(params: ListComfyuiWorkflowsParams = {}, options: RequestOptions = {}): Promise<ComfyUIWorkflowListResponse> {
  return apiClient.get<ComfyUIWorkflowListResponse>("/comfyui-workflows", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","created_after","created_before","owner_user_id"]) });
}

export async function import_comfyui_workflow(body: ComfyUIWorkflowImportRequest, options: RequestOptions = {}): Promise<ComfyUIWorkflowImportResult | ErrorResponse> {
  return apiClient.post<ComfyUIWorkflowImportResult | ErrorResponse>("/comfyui-workflows", toFormData(body), { ...options });
}

export async function get_comfyui_workflow(params: GetComfyuiWorkflowParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowDetail | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowDetail | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id), { ...options });
}

export async function update_comfyui_workflow_metadata(params: UpdateComfyuiWorkflowMetadataParams, body: ComfyUIWorkflowUpdateRequest, options: RequestOptions = {}): Promise<ComfyUIWorkflow | ErrorResponse> {
  return apiClient.patch<ComfyUIWorkflow | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id), body, { ...options });
}

export async function list_comfyui_workflow_nodes(params: ListComfyuiWorkflowNodesParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowNodeListResponse | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowNodeListResponse | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/nodes", { ...options, query: pickQuery(params, ["engine_instance_id","page_num","page_size"]) });
}

export async function list_comfyui_workflow_input_candidates(params: ListComfyuiWorkflowInputCandidatesParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowInputCandidateListResponse | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowInputCandidateListResponse | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/input-candidates", { ...options, query: pickQuery(params, ["engine_instance_id"]) });
}

export async function list_comfyui_workflow_output_candidates(params: ListComfyuiWorkflowOutputCandidatesParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowOutputCandidateListResponse | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowOutputCandidateListResponse | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/output-candidates", { ...options, query: pickQuery(params, ["engine_instance_id"]) });
}

export async function list_comfyui_workflow_dependencies(params: ListComfyuiWorkflowDependenciesParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowDependencyListResponse | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowDependencyListResponse | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/dependencies", { ...options, query: pickQuery(params, ["engine_instance_id"]) });
}

export async function list_comfyui_workflow_validations(params: ListComfyuiWorkflowValidationsParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowValidationListResponse | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowValidationListResponse | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/validations", { ...options, query: pickQuery(params, ["page_num","page_size","sort_field","sort_order"]) });
}

export async function validate_comfyui_workflow(params: ValidateComfyuiWorkflowParams, body: ComfyUIWorkflowValidationCreateRequest, options: RequestOptions = {}): Promise<ComfyUIWorkflowValidation | ErrorResponse> {
  return apiClient.post<ComfyUIWorkflowValidation | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/validations", body, { ...options });
}

export async function get_comfyui_workflow_validation(params: GetComfyuiWorkflowValidationParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowValidation | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowValidation | ErrorResponse>("/comfyui-workflow-validations/" + encodeURIComponent(params.workflow_validation_id), { ...options });
}

export async function convert_comfyui_workflow_to_application_template(params: ConvertComfyuiWorkflowToApplicationTemplateParams, body: ComfyUIWorkflowConvertRequest, options: RequestOptions = {}): Promise<ComfyUIWorkflowConvertResult | ErrorResponse> {
  return apiClient.post<ComfyUIWorkflowConvertResult | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/convert-to-application-template", body, { ...options });
}

export async function convert_comfyui_workflow_to_api(params: ConvertComfyuiWorkflowToApiParams, body: ComfyUIWorkflowAPIConversionRequest, options: RequestOptions = {}): Promise<ComfyUIWorkflowDetail | ErrorResponse> {
  return apiClient.post<ComfyUIWorkflowDetail | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/convert-to-api-workflow", body, { ...options });
}

export async function list_comfyui_workflow_test_runs(params: ListComfyuiWorkflowTestRunsParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowTestRunListResponse> {
  return apiClient.get<ComfyUIWorkflowTestRunListResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/test-runs", { ...options, query: pickQuery(params, ["page_num","page_size","detail"]) });
}

export async function create_comfyui_workflow_test_run(params: CreateComfyuiWorkflowTestRunParams, body: ComfyUIWorkflowTestRunCreateRequest, options: RequestOptions = {}): Promise<ComfyUIWorkflowTestRunDetail | ErrorResponse> {
  return apiClient.post<ComfyUIWorkflowTestRunDetail | ErrorResponse>("/comfyui-workflows/" + encodeURIComponent(params.workflow_id) + "/test-runs", body, { ...options });
}

export async function get_comfyui_workflow_test_run(params: GetComfyuiWorkflowTestRunParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowTestRunDetail | ErrorResponse> {
  return apiClient.get<ComfyUIWorkflowTestRunDetail | ErrorResponse>("/comfyui-workflow-test-runs/" + encodeURIComponent(params.test_run_id), { ...options });
}

export async function cancel_comfyui_workflow_test_run(params: CancelComfyuiWorkflowTestRunParams, options: RequestOptions = {}): Promise<ComfyUIWorkflowTestRunDetail | ErrorResponse> {
  return apiClient.post<ComfyUIWorkflowTestRunDetail | ErrorResponse>("/comfyui-workflow-test-runs/" + encodeURIComponent(params.test_run_id) + "/cancel", undefined, { ...options });
}

export async function get_comfyui_workflow_test_output_content(params: GetComfyuiWorkflowTestOutputContentParams, options: RequestOptions = {}): Promise<Blob> {
  return apiClient.requestBlob("/comfyui-workflow-test-runs/" + encodeURIComponent(params.test_run_id) + "/outputs/" + encodeURIComponent(params.output_id) + "/content", { ...{ ...options }, method: "GET" });
}

export async function list_application_templates(params: ListApplicationTemplatesParams = {}, options: RequestOptions = {}): Promise<ApplicationTemplateListResponse> {
  return apiClient.get<ApplicationTemplateListResponse>("/application-templates", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
}

export async function create_application_template(body: ApplicationTemplateCreateRequest, options: RequestOptions = {}): Promise<ApplicationTemplate | ErrorResponse> {
  return apiClient.post<ApplicationTemplate | ErrorResponse>("/application-templates", body, { ...options });
}

export async function get_application_template(params: GetApplicationTemplateParams, options: RequestOptions = {}): Promise<ApplicationTemplate | ErrorResponse> {
  return apiClient.get<ApplicationTemplate | ErrorResponse>("/application-templates/" + encodeURIComponent(params.application_template_id), { ...options });
}

export async function list_application_template_versions(params: ListApplicationTemplateVersionsParams, options: RequestOptions = {}): Promise<ApplicationTemplateVersionListResponse> {
  return apiClient.get<ApplicationTemplateVersionListResponse>("/application-templates/" + encodeURIComponent(params.application_template_id) + "/versions", { ...options, query: pickQuery(params, ["page_num","page_size","sort_field","sort_order"]) });
}

export async function create_application_template_version(params: CreateApplicationTemplateVersionParams, body: ApplicationTemplateVersionCreateRequest, options: RequestOptions = {}): Promise<ApplicationTemplateVersion | ErrorResponse> {
  return apiClient.post<ApplicationTemplateVersion | ErrorResponse>("/application-templates/" + encodeURIComponent(params.application_template_id) + "/versions", body, { ...options });
}

export async function get_application_template_version(params: GetApplicationTemplateVersionParams, options: RequestOptions = {}): Promise<ApplicationTemplateVersion | ErrorResponse> {
  return apiClient.get<ApplicationTemplateVersion | ErrorResponse>("/application-template-versions/" + encodeURIComponent(params.application_template_version_id), { ...options });
}

export async function publish_application_template_version(params: PublishApplicationTemplateVersionParams, options: RequestOptions = {}): Promise<ApplicationTemplateVersion | ErrorResponse> {
  return apiClient.post<ApplicationTemplateVersion | ErrorResponse>("/application-template-versions/" + encodeURIComponent(params.application_template_version_id) + "/publish", undefined, { ...options });
}

export async function list_applications(params: ListApplicationsParams = {}, options: RequestOptions = {}): Promise<ApplicationListResponse> {
  return apiClient.get<ApplicationListResponse>("/applications", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","capability_definition_id","visibility","run_enabled"]) });
}

export async function create_application(body: ApplicationCreateRequest, options: RequestOptions = {}): Promise<Application | ErrorResponse> {
  return apiClient.post<Application | ErrorResponse>("/applications", body, { ...options });
}

export async function get_application(params: GetApplicationParams, options: RequestOptions = {}): Promise<Application | ErrorResponse> {
  return apiClient.get<Application | ErrorResponse>("/applications/" + encodeURIComponent(params.application_id), { ...options });
}

export async function update_application(params: UpdateApplicationParams, body: ApplicationUpdateRequest, options: RequestOptions = {}): Promise<Application | ErrorResponse> {
  return apiClient.patch<Application | ErrorResponse>("/applications/" + encodeURIComponent(params.application_id), body, { ...options });
}

export async function list_application_versions(params: ListApplicationVersionsParams, options: RequestOptions = {}): Promise<ApplicationVersionListResponse> {
  return apiClient.get<ApplicationVersionListResponse>("/applications/" + encodeURIComponent(params.application_id) + "/versions", { ...options, query: pickQuery(params, ["page_num","page_size","sort_field","sort_order"]) });
}

export async function create_application_version(params: CreateApplicationVersionParams, body: ApplicationVersionCreateRequest, options: RequestOptions = {}): Promise<ApplicationVersion | ErrorResponse> {
  return apiClient.post<ApplicationVersion | ErrorResponse>("/applications/" + encodeURIComponent(params.application_id) + "/versions", body, { ...options });
}

export async function get_application_version(params: GetApplicationVersionParams, options: RequestOptions = {}): Promise<ApplicationVersion | ErrorResponse> {
  return apiClient.get<ApplicationVersion | ErrorResponse>("/application-versions/" + encodeURIComponent(params.application_version_id), { ...options });
}

export async function publish_application_version(params: PublishApplicationVersionParams, options: RequestOptions = {}): Promise<ApplicationVersion | ErrorResponse> {
  return apiClient.post<ApplicationVersion | ErrorResponse>("/application-versions/" + encodeURIComponent(params.application_version_id) + "/publish", undefined, { ...options });
}

export async function resolve_application_runtime_form(params: ResolveApplicationRuntimeFormParams, body: RuntimeFormResolveRequest, options: RequestOptions = {}): Promise<RuntimeFormSchema | ErrorResponse> {
  return apiClient.post<RuntimeFormSchema | ErrorResponse>("/applications/" + encodeURIComponent(params.application_id) + "/runtime-form", body, { ...options });
}

export async function list_application_runs(params: ListApplicationRunsParams, options: RequestOptions = {}): Promise<ApplicationRunListResponse | ErrorResponse> {
  return apiClient.get<ApplicationRunListResponse | ErrorResponse>("/applications/" + encodeURIComponent(params.application_id) + "/runs", { ...options, query: pickQuery(params, ["page_num","page_size","sort_field","sort_order"]) });
}

export async function create_application_run(params: CreateApplicationRunParams, body: ApplicationRunCreateRequest, options: RequestOptions = {}): Promise<ApplicationRun | ErrorResponse> {
  return apiClient.post<ApplicationRun | ErrorResponse>("/applications/" + encodeURIComponent(params.application_id) + "/runs", body, { ...options });
}

export async function get_application_run(params: GetApplicationRunParams, options: RequestOptions = {}): Promise<ApplicationRun | ErrorResponse> {
  return apiClient.get<ApplicationRun | ErrorResponse>("/application-runs/" + encodeURIComponent(params.application_run_id), { ...options });
}
