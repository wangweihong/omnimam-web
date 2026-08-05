import { ApiError, apiClient } from "./client";
import { translate } from "../../i18n";
import { get_current_permissions, get_current_user, logout_current_session, type PermissionProjection, type User as IdentityUser } from "./generated/identity-client";
import {
  createModelProvider,
  createProviderModel as createProviderModelV2,
  deleteModelProvider,
  deleteProviderModel as deleteProviderModelV2,
  getDefaultModel,
  listProviderTypes,
  listModelProviders,
  listProviderModels as listProviderModelsV2,
  saveDefaultModel,
  syncProviderModels as syncProviderModelsV2,
  testProviderModel,
  testUnsavedModelProvider,
  updateModelProvider,
  updateProviderModel as updateProviderModelV2,
  type DefaultModelConfig,
  type HealthCheckResult,
  type ModelProvider,
  type ProviderModel as UserModelProviderModel,
  type ProviderType
} from "./generated/user-model-client";
import type {
  AssetChunkUploadCancelResponse,
  AssetChunkUploadInitResponse,
  AssetChunkUploadPartResponse,
  AssetListResponse,
  AssetSearchParseResponse,
  AssetUploadResponse,
  CanvasAssetRegisterOutputResponse,
  CanvasConnection,
  CanvasCreateResponse,
  CanvasDetail,
  CanvasExportPayload,
  CanvasExportResponse,
  CanvasGetResponse,
  CanvasImportResponse,
  CanvasListResponse,
  CanvasNode,
  CanvasRunResponse,
  CanvasViewport,
  CanvasWorkflowExportResponse,
  CanvasWorkflowImportResponse,
  CanvasWorkflowPackageExportResponse,
  CanvasWorkflowPackageImportResponse,
  CanvasWorkflowPayload,
  MeResponse,
  Provider,
  ProviderListResponse,
  ProviderModel,
  ProviderModelListResponse,
  ProviderModelHealthCheckResponse,
  ProviderModelSyncResponse,
  ProviderPresetListResponse,
  ProviderTestResponse,
  SystemLLMConfig,
  SystemLLMConfigListResponse
} from "./types";

function toLegacyProvider(provider: ModelProvider): Provider {
  return {
    id: provider.id,
    name: provider.name,
    type: provider.provider_type,
    enabled: provider.enabled,
    base_url: provider.api_base_url,
    auth_type: provider.auth_type,
    credential_ref: provider.api_key_ref,
    config: provider.extra_config || {}
  };
}

function toModelProviderInput(input: Record<string, unknown>) {
  return {
    name: String(input.name || ""),
    provider_type: String(input.type || input.provider_type || input.providerType || "openai-compatible"),
    api_base_url: String(input.base_url || input.api_base_url || input.apiBaseUrl || ""),
    auth_type: String(input.auth_type || input.authType || "api_key"),
    api_key_ref: String(input.credential_ref || input.api_key_ref || input.apiKeyRef || input.api_key || ""),
    enabled: Boolean(input.enabled ?? true),
    description: String((input.config as Record<string, unknown> | undefined)?.remark || input.description || ""),
    extra_config: (input.config as Record<string, unknown> | undefined) || (input.extra_config as Record<string, unknown> | undefined) || (input.extraConfig as Record<string, unknown> | undefined) || {}
  };
}

export type UserModelProviderType = ProviderType;

function toLegacyProviderModel(model: UserModelProviderModel): ProviderModel {
  return {
    id: model.id,
    name: model.display_name || model.model,
    provider_id: model.provider_id,
    provider_name: model.provider_name,
    model: model.model,
    group_name: model.group || "",
    health_status: model.health_status,
    health_reason: model.unhealthy_reason,
    capabilities: model.capability_definition_ids || [],
    model_types: model.feature_labels || [],
    feature_labels: model.feature_labels || [],
    disabled_capability_definition_ids: model.disabled_capability_definition_ids || [],
    executable: model.executable,
    unavailable_reason: model.unavailable_reason,
    capability_resolution_status: model.capability_resolution_status,
    enabled: model.enabled,
    default_params: { supports_stream: model.stream_supported }
  };
}

function getFeatureLabels(input: Record<string, unknown>) {
  return Array.isArray(input.feature_labels)
    ? input.feature_labels as string[]
    : Array.isArray(input.model_types)
    ? input.model_types as string[]
    : [];
}

function toProviderModelCreateInput(input: Record<string, unknown>) {
  return {
    model: String(input.model || ""),
    display_name: String(input.name || input.display_name || input.displayName || input.model || ""),
    group: String(input.group_name || input.group || ""),
    feature_labels: getFeatureLabels(input),
    enabled: Boolean(input.enabled ?? true)
  };
}

function toProviderModelUpdateInput(input: Record<string, unknown>) {
  return {
    display_name: String(input.name || input.display_name || input.displayName || ""),
    group: String(input.group_name || input.group || ""),
    feature_labels: getFeatureLabels(input),
    disabled_capability_definition_ids: Array.isArray(input.disabled_capability_definition_ids)
      ? input.disabled_capability_definition_ids as string[]
      : [],
    enabled: Boolean(input.enabled ?? true)
  };
}

function toLegacyProviderTestResponse(result: HealthCheckResult): ProviderTestResponse {
  return {
    ok: result.success,
    message: result.message || translate(result.success ? "connection.healthy" : "connection.failed", {}, "user-model"),
    latency_ms: 0
  };
}

function toLegacySystemLLMConfig(config: DefaultModelConfig): SystemLLMConfig {
  return {
    id: config.id,
    purpose: config.usage,
    provider_id: config.provider_id,
    model_id: config.model_id,
    model: config.model?.model,
    enabled: true
  };
}

export function getMe() {
  return Promise.all([get_current_user(), get_current_permissions()]).then(([userResponse, permissionsResponse]) => {
    const user = userResponse as IdentityUser;
    const permissions = permissionsResponse as PermissionProjection;
    return {
    user: {
      id: user.id,
      name: user.display_name || user.username
    },
    roles: [],
    permissions: permissions.permission_codes,
    feature_flags: {}
    } satisfies MeResponse;
  });
}

export function logoutCurrentSession() {
  return logout_current_session();
}

export function listProviders() {
  return listModelProviders()
    .then((resp) => ({ total: resp.total, providers: (resp.items || []).map(toLegacyProvider) }));
}

export function listUserModelProviderTypes() {
  return listProviderTypes();
}

export function listProviderPresets() {
  return apiClient.get<ProviderPresetListResponse>("/provider-presets");
}

export function installProviderPreset(presetKey: string) {
  return apiClient.post("/provider-presets/" + encodeURIComponent(presetKey) + "/install");
}

export function createProvider(input: Record<string, unknown>) {
  return createModelProvider(toModelProviderInput(input))
    .then(toLegacyProvider);
}

export function updateProvider(providerID: string, input: Record<string, unknown>) {
  return updateModelProvider({ provider_id: providerID }, toModelProviderInput(input))
    .then(toLegacyProvider);
}

export function deleteProvider(providerID: string) {
  return deleteModelProvider({ provider_id: providerID });
}


export function testProvider(providerID: string, input: Record<string, unknown>) {
  const request = toModelProviderInput(input);
  const next = providerID
    ? testUnsavedModelProvider(request)
    : testUnsavedModelProvider(request);
  return next
    .then(toLegacyProviderTestResponse);
}

export function listProviderModels(providerID: string) {
  return listProviderModelsV2({ provider_id: providerID })
    .then((resp) => ({ total: resp.total, models: (resp.items || []).map(toLegacyProviderModel) }));
}

export function createProviderModel(providerID: string, input: Record<string, unknown>) {
  return createProviderModelV2({ provider_id: providerID }, toProviderModelCreateInput(input))
    .then(toLegacyProviderModel);
}

export function updateProviderModel(providerID: string, modelID: string, input: Record<string, unknown>) {
  void providerID;
  return updateProviderModelV2({ model_id: modelID }, toProviderModelUpdateInput(input))
    .then(toLegacyProviderModel);
}

export function deleteProviderModel(providerID: string, modelID: string) {
  void providerID;
  return deleteProviderModelV2({ model_id: modelID });
}

export function syncProviderModels(providerID: string) {
  return syncProviderModelsV2({ provider_id: providerID })
    .then((resp) => ({
      total: resp.total,
      created: resp.created,
      updated: resp.updated,
      skipped: resp.skipped,
      models: (resp.models || []).map(toLegacyProviderModel)
    }));
}

export function checkProviderModelHealth(providerID: string, modelID: string) {
  return testProviderModel({ model_id: modelID })
    .then(async () => {
      const resp = await listProviderModelsV2({ provider_id: providerID });
      const model = (resp.items || []).find((item) => item.id === modelID);
      if (!model) throw new Error(`Tested model ${modelID} was not returned by User Model`);
      return { model: toLegacyProviderModel(model) };
    });
}

export function getSystemLLMConfig() {
  const usages = ["assistant.default", "quick", "translation"];
  return Promise.allSettled(usages.map((usage) => getDefaultModel({ usage })))
    .then((results) => {
      const unexpectedError = results.find((result): result is PromiseRejectedResult => (
        result.status === "rejected"
        && !(
          result.reason instanceof ApiError
          && (result.reason.code === 120600 || result.reason.code === "ERR_DEFAULT_MODEL_MISSING")
        )
      ));
      if (unexpectedError) throw unexpectedError.reason;
      const configs = results
        .filter((result): result is PromiseFulfilledResult<DefaultModelConfig> => result.status === "fulfilled")
        .map((result) => toLegacySystemLLMConfig(result.value));
      return { configs };
    });
}

export function putSystemLLMConfig(configs: SystemLLMConfig[]) {
  return Promise.all(configs.filter((config) => config.enabled !== false).map((config) => (
    saveDefaultModel({ usage: config.purpose }, { provider_id: config.provider_id, model_id: config.model_id || "" })
  )))
    .then((items) => ({ configs: items.map(toLegacySystemLLMConfig) }));
}

export function listAssets(query: Record<string, string | number | boolean | undefined> = {}) {
  return apiClient.get<AssetListResponse>("/assets", { query });
}

export function parseAssetSearch(text: string) {
  return apiClient.post<AssetSearchParseResponse>("/assets/search/parse", { text });
}

export function uploadAsset(file: File, tags: string, sourceType = "user_upload") {
  const form = new FormData();
  form.set("file", file);
  form.set("tags", tags);
  form.set("source_type", sourceType);
  return apiClient.post<AssetUploadResponse>("/assets/upload", form);
}

export function initAssetChunkUpload(input: {
  filename: string;
  size: number;
  checksum: string;
  chunk_size: number;
  total_chunks: number;
  tag_names?: string[];
  source_type?: string;
}) {
  return apiClient.post<AssetChunkUploadInitResponse>("/assets/uploads/chunks/init", input);
}

export function uploadAssetChunk(checksum: string, index: number, chunk: Blob) {
  return apiClient.put<AssetChunkUploadPartResponse>(`/assets/uploads/chunks/${checksum}/${index}`, chunk, {
    headers: { "Content-Type": "application/octet-stream" }
  });
}

export function completeAssetChunkUpload(input: {
  filename: string;
  size: number;
  checksum: string;
  chunk_size: number;
  total_chunks: number;
  tag_names?: string[];
  source_type?: string;
}) {
  return apiClient.post<AssetUploadResponse>(`/assets/uploads/chunks/${input.checksum}/complete`, input);
}

export function cancelAssetChunkUpload(checksum: string) {
  return apiClient.delete<AssetChunkUploadCancelResponse>(`/assets/uploads/chunks/${checksum}`);
}

export function assetThumbnailURL(assetID: string) {
  return `/api/v1/assets/${assetID}/thumbnail`;
}

export function assetContentURL(assetID: string) {
  return `/api/v1/assets/${assetID}/content`;
}

export function renameAsset(assetID: string, name: string) {
  return apiClient.patch(`/assets/${assetID}`, { name });
}

export function deleteAsset(assetID: string) {
  return apiClient.delete(`/assets/${assetID}`);
}

export function listCanvases() {
  return apiClient.get<CanvasListResponse>("/canvases");
}

export function createCanvas(input: {
  title?: string;
  icon?: string;
  kind?: string;
  project?: string;
  board_x?: number;
  board_y?: number;
}) {
  return apiClient.post<CanvasCreateResponse>("/canvases", input);
}

export function getCanvas(canvasID: string) {
  return apiClient.get<CanvasGetResponse>(`/canvases/${canvasID}`);
}

export function saveCanvas(
  canvasID: string,
  input: {
    title: string;
    icon?: string;
    kind?: string;
    nodes: CanvasNode[];
    connections: CanvasConnection[];
    viewport: CanvasViewport;
    logs?: unknown[];
    settings?: Record<string, unknown>;
    base_updated_at?: number;
  }
) {
  return apiClient.put<CanvasDetail>(`/canvases/${canvasID}`, input);
}

export function updateCanvasMeta(canvasID: string, input: Record<string, unknown>) {
  return apiClient.patch(`/canvases/${canvasID}`, input);
}

export function deleteCanvas(canvasID: string) {
  return apiClient.delete(`/canvases/${canvasID}`);
}

export function runCanvas(canvasID: string) {
  return apiClient.post<CanvasRunResponse>(`/canvases/${canvasID}/run`);
}

export function exportCanvas(canvasID: string) {
  return apiClient.get<CanvasExportResponse>(`/canvases/${canvasID}/export`);
}

export function importCanvas(canvas: CanvasExportPayload, project?: string) {
  return apiClient.post<CanvasImportResponse>("/canvases/import", { canvas, project });
}

export function exportCanvasWorkflow(canvasID: string, input: Partial<CanvasWorkflowPayload> = {}) {
  return apiClient.post<CanvasWorkflowExportResponse>(`/canvases/${canvasID}/workflows/export`, input);
}

export function importCanvasWorkflow(canvasID: string, workflow: CanvasWorkflowPayload) {
  return apiClient.post<CanvasWorkflowImportResponse>(`/canvases/${canvasID}/workflows/import`, { workflow });
}

export function exportCanvasWorkflowPackage(canvasID: string, input: Partial<CanvasWorkflowPayload> & { asset_ids?: string[]; filename?: string } = {}) {
  return apiClient.post<CanvasWorkflowPackageExportResponse>(`/canvases/${canvasID}/workflows/export-package`, input);
}

export function importCanvasWorkflowPackage(canvasID: string, workflowPackage: Record<string, unknown>) {
  return apiClient.post<CanvasWorkflowPackageImportResponse>(`/canvases/${canvasID}/workflows/import-package`, { package: workflowPackage });
}

export function runCanvasNode(canvasID: string, nodeID: string, input: Record<string, unknown>) {
  return apiClient.post<CanvasRunResponse>(`/canvases/${canvasID}/nodes/${nodeID}/run`, input);
}

export function registerCanvasOutput(input: { canvas_id: string; node_id: string; asset_id: string; metadata?: Record<string, unknown> }) {
  return apiClient.post<CanvasAssetRegisterOutputResponse>("/canvas-assets/register-output", input);
}

export function canvasAssetDownloadURL() {
  return "/api/v1/canvas-assets/download";
}
