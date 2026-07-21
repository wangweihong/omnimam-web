import { apiClient } from "./client";
import { listModelOptions, type ProviderModel } from "./generated/model-management-client";

export interface ErrorResponse {
  code: string;
  message: string;
  messages?: string[];
  detail?: Record<string, unknown>;
  causes?: Record<string, unknown>[];
  data?: Record<string, unknown>;
}

export interface DeleteResponse {
  deleted?: boolean;
  success?: boolean;
}

export interface AIModel {
  id: string;
  provider_model_id?: string;
  name: string;
  provider: string;
  capabilities: string[];
  enabled: boolean;
  health_status?: "unknown" | "healthy" | "unhealthy" | string;
  health_reason?: string;
  is_default_translation?: boolean;
}

export interface AIModelListResponse {
  total: number;
  items: AIModel[];
}

export interface AssistantSummary {
  id: string;
  name: string;
  is_system: boolean;
}

export interface ProviderModelRefSummary {
  id: string;
  display_name: string;
  provider_id: string;
  provider_name: string;
  model: string;
  health_status: "unknown" | "healthy" | "unhealthy" | string;
  enabled: boolean;
}

export interface Assistant {
  id: string;
  name: string;
  system: boolean;
  suggested_model_id?: string;
  suggested_model?: ProviderModelRefSummary;
  use_suggested_model?: boolean;
  system_prompt?: string;
  runtime_config: Record<string, unknown>;
}

export interface AssistantUpsertRequest {
  name: string;
  suggested_model_id?: string;
  use_suggested_model?: boolean;
  system_prompt?: string;
  runtime_config?: Record<string, unknown>;
}

export interface AssistantListResponse {
  items: Assistant[];
}

export interface Topic {
  id: string;
  title: string;
  pinned: boolean;
  assistant_id?: string;
  assistant?: AssistantSummary;
  model_id?: string;
  model?: ProviderModelRefSummary;
  branch_source_topic_id?: string;
  branch_source_message_id?: string;
  last_active_at: string;
}

export interface TopicCreateRequest {
  title?: string;
  assistant_id?: string;
  model_id?: string;
}

export interface TopicUpdateRequest {
  title?: string;
  pinned?: boolean;
  assistant_id?: string;
  model_id?: string;
}

export interface TopicListResponse {
  total: number;
  items: Topic[];
}

export interface ImageAttachmentInput {
  file_name?: string;
  mime_type: "image/jpeg" | "image/png" | "image/webp" | "image/bmp";
  size_bytes: number;
  base64_data: string;
}

export interface ImageAttachmentMeta {
  id: string;
  file_name?: string;
  mime_type: string;
  size_bytes: number;
  display_mode: "icon";
  stored: false;
}

export interface Message {
  id: string;
  topic_id: string;
  role: "user" | "assistant" | "system";
  content: string;
  status: "queued" | "generating" | "done" | "interrupted" | "failed";
  version: number;
  parent_message_id?: string;
  model_snapshot?: Record<string, unknown>;
  assistant_snapshot?: Record<string, unknown>;
  attachments?: ImageAttachmentMeta[];
}

export interface MessageCreateRequest {
  content: string;
  operation?: "chat" | "translate" | string;
  target_language?: string;
  model_id?: string;
  assistant_id?: string;
  slash_command?: string;
  images?: ImageAttachmentInput[];
  attachments?: ImageAttachmentInput[];
}

export interface MessageListResponse {
  total: number;
  items: Message[];
}

export interface GenerationRun {
  id: string;
  topic_id?: string;
  assistant_message_id?: string;
  status: string;
  operation?: "chat" | "translate" | string;
}

export interface GenerationResponse {
  generation?: GenerationRun;
  user_message?: Message;
  assistant_message?: Message;
}

export interface EditRegenerateRequest {
  content: string;
}

export interface QuickPhrase {
  id: string;
  title: string;
  content: string;
  scope: "global" | "assistant";
  assistant_id?: string;
  assistant?: AssistantSummary;
  phrase_type: "plain" | "prompt";
}

export interface QuickPhraseUpsertRequest {
  title: string;
  content: string;
  scope: "global" | "assistant";
  assistant_id?: string;
  phrase_type: "plain" | "prompt" | "text";
}

export interface QuickPhraseListResponse {
  items: QuickPhrase[];
}

export interface TranslationResponse {
  translated_content: string;
  target_language: string;
}

function unwrapAiChatCompatResponse<T>(value: T | ErrorResponse): T {
  if (isAiChatErrorResponse(value)) {
    throw new Error(value.message || value.code || "AI Chat request failed");
  }
  return value as T;
}

function isAiChatErrorResponse(value: unknown): value is ErrorResponse {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}

function toAIModel(model: ProviderModel): AIModel {
  return {
    id: model.id,
    provider_model_id: model.id,
    name: model.display_name || model.model,
    provider: model.provider_name || model.provider_id,
    capabilities: model.capabilities || [],
    enabled: model.enabled,
    health_status: model.health_status,
    health_reason: model.unhealthy_reason
  };
}

export async function listAiChatModels(params: { page_size?: number; q?: string; capability?: string } = {}): Promise<AIModelListResponse> {
  try {
    const resp = await listModelOptions({
      capability: params.capability
    });
    return { total: resp.total, items: (resp.items || []).map(toAIModel) };
  } catch {
    return apiClient.get<AIModelListResponse>("/ai-chat/models", {
      query: { page_size: params.page_size, q: params.q, capability: params.capability }
    });
  }
}

export function listAiChatAssistants(params: { q?: string } = {}) {
  return apiClient.get<AssistantListResponse>("/ai-chat/assistants", { query: params });
}

export function createAiChatAssistant(body: AssistantUpsertRequest) {
  return apiClient.post<Assistant | ErrorResponse>("/ai-chat/assistants", body);
}

export function updateAiChatAssistant(params: { assistant_id: string }, body: AssistantUpsertRequest) {
  return apiClient.patch<Assistant | ErrorResponse>("/ai-chat/assistants/" + encodeURIComponent(params.assistant_id), body);
}

export function deleteAiChatAssistant(params: { assistant_id: string }) {
  return apiClient.delete<DeleteResponse>("/ai-chat/assistants/" + encodeURIComponent(params.assistant_id));
}

export function listAiChatTopics(params: { page_size?: number; q?: string } = {}) {
  return apiClient.get<TopicListResponse>("/ai-chat/topics", { query: params });
}

export function createAiChatTopic(body: TopicCreateRequest) {
  return apiClient.post<Topic | ErrorResponse>("/ai-chat/topics", body);
}

export function updateAiChatTopic(params: { topic_id: string }, body: TopicUpdateRequest) {
  return apiClient.patch<Topic | ErrorResponse>("/ai-chat/topics/" + encodeURIComponent(params.topic_id), body);
}

export function deleteAiChatTopic(params: { topic_id: string }) {
  return apiClient.delete<DeleteResponse>("/ai-chat/topics/" + encodeURIComponent(params.topic_id));
}

export function listAiChatMessages(params: { topic_id: string }) {
  return apiClient.get<MessageListResponse>("/ai-chat/topics/" + encodeURIComponent(params.topic_id) + "/messages");
}

export function createAiChatMessage(params: { topic_id: string }, body: MessageCreateRequest) {
  return apiClient.post<any>("/ai-chat/topics/" + encodeURIComponent(params.topic_id) + "/messages", body);
}

export function stopAiChatGeneration(params: { generation_id: string }) {
  return apiClient.post<GenerationResponse>("/ai-chat/generations/" + encodeURIComponent(params.generation_id) + "/stop");
}

export function regenerateAiChatMessage(params: { message_id: string }) {
  return apiClient.post<ErrorResponse>("/ai-chat/messages/" + encodeURIComponent(params.message_id) + "/regenerate");
}

export function editRegenerateAiChatMessage(params: { message_id: string }, body: EditRegenerateRequest) {
  return apiClient.post<ErrorResponse>("/ai-chat/messages/" + encodeURIComponent(params.message_id) + "/edit-regenerate", body);
}

export function branchAiChatMessage(params: { message_id: string }) {
  return apiClient.post<Topic | ErrorResponse>("/ai-chat/messages/" + encodeURIComponent(params.message_id) + "/branch");
}

export function listAiChatQuickPhrases(params: { scope?: string; assistant_id?: string } = {}) {
  return apiClient.get<QuickPhraseListResponse>("/ai-chat/quick-phrases", { query: params });
}

export function createAiChatQuickPhrase(body: QuickPhraseUpsertRequest) {
  return apiClient.post<QuickPhrase | ErrorResponse>("/ai-chat/quick-phrases", body);
}

export function updateAiChatQuickPhrase(params: { quick_phrase_id: string }, body: QuickPhraseUpsertRequest) {
  return apiClient.patch<QuickPhrase | ErrorResponse>("/ai-chat/quick-phrases/" + encodeURIComponent(params.quick_phrase_id), body);
}

export function deleteAiChatQuickPhrase(params: { quick_phrase_id: string }) {
  return apiClient.delete<DeleteResponse>("/ai-chat/quick-phrases/" + encodeURIComponent(params.quick_phrase_id));
}
