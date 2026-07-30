import { type FormEvent, type KeyboardEvent, type MouseEvent, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import {
  branchAiChatMessage,
  createAiChatAssistant,
  createAiChatMessage,
  createAiChatQuickPhrase,
  createAiChatTopic,
  deleteAiChatAssistant,
  deleteAiChatQuickPhrase,
  deleteAiChatTopic,
  listAiChatAssistants,
  listAiChatMessages,
  listAiChatModels,
  listAiChatQuickPhrases,
  listAiChatTopics,
  stopAiChatGeneration,
  streamCreateAiChatMessage,
  streamEditRegenerateAiChatMessage,
  streamRegenerateAiChatMessage,
  unwrapAiChatResponse,
  updateAiChatAssistant,
  updateAiChatQuickPhrase,
  updateAiChatTopic,
  type AIModel as ApiAIModel,
  type Assistant as ApiAssistant,
  type ImageAttachmentInput,
  type Message as ApiMessage,
  type QuickPhrase as ApiQuickPhrase,
  type Topic as ApiTopic
} from "@omnimam/shared";
import {
  Archive,
  Bot,
  Brain,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Code2,
  Copy,
  Download,
  Edit3,
  FilePlus2,
  GitBranch,
  Eye,
  Image,
  Keyboard,
  KeyboardOff,
  Languages,
  MessageCirclePlus,
  MoreHorizontal,
  Paperclip,
  Pin,
  PinOff,
  Plug,
  Plus,
  Quote,
  RefreshCw,
  Search,
  Send,
  Settings,
  Sparkles,
  Square,
  Star,
  Trash2,
  Wand2,
  X
} from "lucide-react";
import { useToast } from "../components/ToastViewport";
import { AttachmentPreview } from "../components/ui/ai-chat/AttachmentPreview";
import { ChatComposer, chatComposerStyles } from "../components/ui/ai-chat/ChatComposer";
import { ChatSidebar, chatSidebarStyles } from "../components/ui/ai-chat/ChatSidebar";
import { MessageItem, messageItemStyles } from "../components/ui/ai-chat/MessageItem";
import { MessageList } from "../components/ui/ai-chat/MessageList";
import { ModelSelector, modelSelectorStyles } from "../components/ui/ai-chat/ModelSelector";

import { formatDateTime, getActiveLocale, translate as i18nText } from "@/i18n";
import pageStyles from "./AIChatPage.module.css";

type Role = "user" | "assistant";
type ModelCapability = "reasoning" | "vision" | "image" | "code";
type AssistantTab = "model" | "prompt" | "phrase" | "mcp";
type AssistantEditorMode = "create" | "edit";
type ModelPickerTarget = "chat" | "assistant";
type ToolCallMode = "function" | "prompt";
type CustomParameterType = "string" | "number" | "boolean";

interface CustomParameter {
  id: string;
  key: string;
  value: string;
  type: CustomParameterType;
}

interface ModelOption {
  id: string;
  name: string;
  provider: string;
  capabilities: ModelCapability[];
  healthStatus?: string;
  healthReason?: string;
  providerId?: string;
  providerModelId?: string;
  rawModel?: ApiAIModel;
}

interface AssistantPreset {
  id: string;
  name: string;
  description: string;
  icon: string;
  system: boolean;
  suggestedModel: string;
  suggestModelWhenUsing: boolean;
  prompt: string;
  temperature: number;
  topP: number;
  maxTokens: number;
  contextSize: number;
  streamOutput: boolean;
  toolCallMode: ToolCallMode;
  limitToolCalls: boolean;
  maxToolCalls: number;
  customParameters: CustomParameter[];
}

interface ChatMessage {
  id: string;
  role: Role;
  content: string;
  createdAt: string;
  model?: string;
  assistantName?: string;
  version?: number;
  status?: "done" | "generating" | "interrupted";
  parentId?: string;
  translationStatus?: "translating" | "done";
  translationContent?: string;
  translationModel?: string;
  translationTarget?: string;
  translatedAt?: string;
  generationId?: string;
  attachments?: ComposerAttachment[];
}

interface TopicSummary {
  id: string;
  title: string;
  lastActive: string;
  model: string;
  assistantName: string;
  pinned: boolean;
  messages: ChatMessage[];
}

interface QuickPhrase {
  id: string;
  title: string;
  content: string;
  type: "global" | "assistant";
  kind: "phrase" | "prompt";
  assistantId?: string;
}

interface ContextMenuState {
  x: number;
  y: number;
  message: ChatMessage;
}

interface TopicMenuState {
  id: string;
  x: number;
  y: number;
}

interface ComposerTranslationState {
  originalContent: string;
  translatedContent: string;
  translationModel: string;
  translatedAt: string;
  targetLanguage: string;
}

interface ComposerAttachment {
  id: string;
  name: string;
  mediaType: "image";
  mimeType: string;
  size: number;
  base64Data: string;
}

interface PendingRun {
  id: string;
  topicId: string;
  assistantMessageId: string;
  generationId?: string;
}

interface TextZipFile {
  name: string;
  content: string;
}

const modelCapabilities: Record<ModelCapability, { labelKey: string; icon: typeof Brain }> = {
  reasoning: { labelKey: "capabilities.reasoning", icon: Brain },
  vision: { labelKey: "capabilities.vision", icon: Eye },
  image: { labelKey: "capabilities.image", icon: Image },
  code: { labelKey: "capabilities.code", icon: Code2 }
};

function modelCapabilityLabel(capability: ModelCapability) {
  return i18nText(modelCapabilities[capability].labelKey, {}, "ai-chat");
}

const modelOptions: ModelOption[] = [];

function normalizeModelCapability(value: string): ModelCapability | null {
  const normalized = value.trim().toLowerCase();
  if (["text", "reasoning", "reason", "thinking"].includes(normalized)) return "reasoning";
  if (["vision", "visual"].includes(normalized)) return "vision";
  if (["image", "image-generation", "text-to-image"].includes(normalized)) return "image";
  if (["code", "coding"].includes(normalized)) return "code";
  return null;
}

function apiModelCapabilities(model: ApiAIModel): ModelCapability[] {
  const capabilities = model.capabilities
    .map(normalizeModelCapability)
    .filter((capability): capability is ModelCapability => Boolean(capability));
  return Array.from(new Set(capabilities));
}

function apiModelToOption(model: ApiAIModel): ModelOption {
  return {
    id: model.id,
    providerModelId: model.id,
    name: model.name,
    provider: model.provider,
    capabilities: apiModelCapabilities(model),
    healthStatus: model.health_status || "unknown",
    healthReason: model.health_reason || "",
    rawModel: model
  };
}

function optionMatchesModel(option: ModelOption, modelId: string) {
  return option.id === modelId || option.providerModelId === modelId || option.name === modelId;
}

function modelNameFromId(models: ModelOption[], modelId?: string) {
  if (!modelId) return models[0]?.name || "";
  return models.find((model) => optionMatchesModel(model, modelId))?.name || modelId;
}

function modelIdFromName(models: ModelOption[], modelName?: string) {
  if (!modelName) return undefined;
  return models.find((model) => optionMatchesModel(model, modelName))?.id || modelName;
}

function snapshotLabel(snapshot: Record<string, unknown> | undefined, fallback = "") {
  if (!snapshot) return fallback;
  return String(snapshot.name || snapshot.model || fallback);
}

function defaultAssistantModelSettings(): Pick<AssistantPreset, "contextSize" | "streamOutput" | "toolCallMode" | "limitToolCalls" | "maxToolCalls" | "customParameters"> {
  return {
    contextSize: 8,
    streamOutput: true,
    toolCallMode: "function",
    limitToolCalls: true,
    maxToolCalls: 20,
    customParameters: []
  };
}

function getSlashCommands() { return [
  { id: "translate", command: i18nText("commands.translate.command", {}, "ai-chat"), label: i18nText("commands.translate.label", {}, "ai-chat"), description: i18nText("commands.translate.description", {}, "ai-chat"), assistantId: "translator", icon: Languages },
  { id: "summary", command: i18nText("commands.summary.command", {}, "ai-chat"), label: i18nText("commands.summary.label", {}, "ai-chat"), description: i18nText("commands.summary.description", {}, "ai-chat"), assistantId: "general", icon: Sparkles },
  { id: "code", command: i18nText("commands.code.command", {}, "ai-chat"), label: i18nText("commands.code.label", {}, "ai-chat"), description: i18nText("commands.code.description", {}, "ai-chat"), assistantId: "code", icon: Wand2 }
]; }

function apiAssistantToPreset(assistant: ApiAssistant, models: ModelOption[]): AssistantPreset {
  const runtime = assistant.runtime_config || {};
  return {
    id: assistant.id,
    name: assistant.name,
    description: assistant.system ? i18nText("auto.999492e3f11f", {}, "ai-chat") : i18nText("auto.25d7922e766d", {}, "ai-chat"),
    icon: assistant.system ? "AI" : "New",
    system: assistant.system,
    suggestedModel: assistant.suggested_model?.display_name || modelNameFromId(models, assistant.suggested_model_id),
    suggestModelWhenUsing: Boolean(assistant.use_suggested_model),
    prompt: assistant.system_prompt || "",
    temperature: Number(runtime.temperature ?? 0.5),
    topP: Number(runtime.top_p ?? 0.9),
    maxTokens: Number(runtime.max_tokens ?? 4096),
    contextSize: Number(runtime.context_size ?? 8),
    streamOutput: Boolean(runtime.stream_output ?? true),
    toolCallMode: runtime.tool_call_mode === "prompt" ? "prompt" : "function",
    limitToolCalls: Boolean(runtime.limit_tool_calls ?? true),
    maxToolCalls: Number(runtime.max_tool_calls ?? 20),
    customParameters: Array.isArray(runtime.custom_parameters)
      ? runtime.custom_parameters.map((parameter, index) => {
        const record = parameter as Record<string, unknown>;
        const type = record.type === "number" || record.type === "boolean" ? record.type : "string";
        return {
          id: `${assistant.id}-param-${index}`,
          key: String(record.key || ""),
          value: String(record.value || ""),
          type
        };
      })
      : []
  };
}

function assistantPresetToRequest(assistant: AssistantPreset, models: ModelOption[]) {
  return {
    name: assistant.name.trim(),
    suggested_model_id: modelIdFromName(models, assistant.suggestedModel),
    use_suggested_model: assistant.suggestModelWhenUsing,
    system_prompt: assistant.prompt,
    runtime_config: {
      temperature: assistant.temperature,
      top_p: assistant.topP,
      max_tokens: assistant.maxTokens,
      context_size: assistant.contextSize,
      stream_output: assistant.streamOutput,
      tool_call_mode: assistant.toolCallMode,
      limit_tool_calls: assistant.limitToolCalls,
      max_tool_calls: assistant.maxToolCalls,
      custom_parameters: assistant.customParameters.map((parameter) => ({
        key: parameter.key,
        type: parameter.type,
        value: parameter.value
      }))
    }
  };
}

function apiMessageToChatMessage(message: ApiMessage): ChatMessage {
  const assistantName = snapshotLabel(message.assistant_snapshot, i18nText("auto.364ec9627461", {}, "ai-chat"));
  const modelName = snapshotLabel(message.model_snapshot, "");
  return {
    id: message.id,
    role: message.role === "assistant" ? "assistant" : "user",
    content: message.content || "",
    createdAt: nowLabel(),
    model: modelName,
    assistantName,
    version: message.version,
    status: message.status === "failed" ? "interrupted" : message.status === "done" || message.status === "interrupted" || message.status === "generating" ? message.status : "generating",
    parentId: message.parent_message_id,
    attachments: message.attachments?.map((attachment) => ({
      id: attachment.id,
      name: attachment.file_name || attachment.mime_type,
      mediaType: "image",
      mimeType: attachment.mime_type,
      size: attachment.size_bytes,
      base64Data: ""
    }))
  };
}

function apiTopicToSummary(topic: ApiTopic, messages: ChatMessage[], models: ModelOption[], assistants: AssistantPreset[]): TopicSummary {
  const modelName = topic.model?.display_name || modelNameFromId(models, topic.model_id);
  const assistantName = topic.assistant?.name || assistants.find((assistant) => assistant.id === topic.assistant_id)?.name || assistants[0]?.name || i18nText("auto.364ec9627461", {}, "ai-chat");
  return {
    id: topic.id,
    title: topic.title,
    lastActive: topic.last_active_at ? formatDateTime(topic.last_active_at) : i18nText("auto.aa83d5b68444", {}, "ai-chat"),
    model: modelName,
    assistantName,
    pinned: topic.pinned,
    messages
  };
}

function apiQuickPhraseToLocal(phrase: ApiQuickPhrase): QuickPhrase {
  return {
    id: phrase.id,
    title: phrase.title,
    content: phrase.content,
    type: phrase.scope,
    kind: phrase.phrase_type === "prompt" ? "prompt" : "phrase",
    assistantId: phrase.assistant_id
  };
}

function localQuickPhraseToRequest(phrase: Pick<QuickPhrase, "title" | "content" | "type" | "kind" | "assistantId">) {
  return {
    title: phrase.title,
    content: phrase.content,
    scope: phrase.type,
    assistant_id: phrase.type === "assistant" ? phrase.assistantId : undefined,
    phrase_type: phrase.kind === "prompt" ? "prompt" : "text"
  } as const;
}

function attachmentToInput(attachment: ComposerAttachment): ImageAttachmentInput {
  return {
    file_name: attachment.name,
    mime_type: attachment.mimeType as ImageAttachmentInput["mime_type"],
    size_bytes: attachment.size,
    base64_data: attachment.base64Data
  };
}

function readImageAttachment(file: File): Promise<ComposerAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || "");
      const base64Data = result.includes(",") ? result.split(",").pop() || "" : result;
      resolve({
        id: makeId("media"),
        name: file.name,
        mediaType: "image",
        mimeType: file.type || "image/png",
        size: file.size,
        base64Data
      });
    };
    reader.onerror = () => reject(reader.error || new Error(i18nText("auto.4680875933c2", {}, "ai-chat")));
    reader.readAsDataURL(file);
  });
}

function nowLabel() {
  return new Intl.DateTimeFormat(getActiveLocale(), { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function uniqueAssistantName(name: string, assistants: AssistantPreset[]) {
  const base = name.trim() || i18nText("auto.c5a204bb49d4", {}, "ai-chat");
  const names = new Set(assistants.map((assistant) => assistant.name.trim().toLowerCase()));
  if (!names.has(base.toLowerCase())) return base;
  let index = 2;
  while (names.has(`${base} ${index}`.toLowerCase())) index += 1;
  return `${base} ${index}`;
}

function assistantInitial(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return i18nText("auto.708fcbb6307d", {}, "ai-chat");
  const first = Array.from(trimmed)[0];
  return /[\u4e00-\u9fa5]/.test(first) ? first : first.toUpperCase();
}

function sanitizeDownloadName(value: string) {
  const cleaned = value
    .trim()
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 80);
  return cleaned || "ai-chat";
}

const crc32Table = Array.from({ length: 256 }, (_, index) => {
  let value = index;
  for (let bit = 0; bit < 8; bit += 1) {
    value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
  }
  return value >>> 0;
});

function crc32(bytes: Uint8Array) {
  let value = 0xffffffff;
  for (const byte of bytes) {
    value = crc32Table[(value ^ byte) & 0xff] ^ (value >>> 8);
  }
  return (value ^ 0xffffffff) >>> 0;
}

function dosDateTime(date: Date) {
  const year = Math.max(1980, date.getFullYear());
  const dosTime = (date.getHours() << 11) | (date.getMinutes() << 5) | Math.floor(date.getSeconds() / 2);
  const dosDate = ((year - 1980) << 9) | ((date.getMonth() + 1) << 5) | date.getDate();
  return { dosTime, dosDate };
}

function uint16(value: number) {
  const bytes = new Uint8Array(2);
  new DataView(bytes.buffer).setUint16(0, value, true);
  return bytes;
}

function uint32(value: number) {
  const bytes = new Uint8Array(4);
  new DataView(bytes.buffer).setUint32(0, value >>> 0, true);
  return bytes;
}

function concatBytes(parts: Uint8Array[]) {
  const total = parts.reduce((sum, part) => sum + part.length, 0);
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const part of parts) {
    bytes.set(part, offset);
    offset += part.length;
  }
  return bytes;
}

function createTextZip(files: TextZipFile[]) {
  const encoder = new TextEncoder();
  const timestamp = dosDateTime(new Date());
  const localParts: Uint8Array[] = [];
  const centralParts: Uint8Array[] = [];
  let offset = 0;

  for (const file of files) {
    const nameBytes = encoder.encode(file.name);
    const contentBytes = encoder.encode(file.content);
    const checksum = crc32(contentBytes);
    const localHeader = concatBytes([
      uint32(0x04034b50),
      uint16(20),
      uint16(0x0800),
      uint16(0),
      uint16(timestamp.dosTime),
      uint16(timestamp.dosDate),
      uint32(checksum),
      uint32(contentBytes.length),
      uint32(contentBytes.length),
      uint16(nameBytes.length),
      uint16(0),
      nameBytes
    ]);
    const centralHeader = concatBytes([
      uint32(0x02014b50),
      uint16(20),
      uint16(20),
      uint16(0x0800),
      uint16(0),
      uint16(timestamp.dosTime),
      uint16(timestamp.dosDate),
      uint32(checksum),
      uint32(contentBytes.length),
      uint32(contentBytes.length),
      uint16(nameBytes.length),
      uint16(0),
      uint16(0),
      uint16(0),
      uint16(0),
      uint32(0),
      uint32(offset),
      nameBytes
    ]);

    localParts.push(localHeader, contentBytes);
    centralParts.push(centralHeader);
    offset += localHeader.length + contentBytes.length;
  }

  const centralDirectory = concatBytes(centralParts);
  const endOfCentralDirectory = concatBytes([
    uint32(0x06054b50),
    uint16(0),
    uint16(0),
    uint16(files.length),
    uint16(files.length),
    uint32(centralDirectory.length),
    uint32(offset),
    uint16(0)
  ]);

  return new Blob([concatBytes([...localParts, centralDirectory, endOfCentralDirectory])], { type: "application/zip" });
}

function downloadBlob(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function conversationMarkdown(topic: TopicSummary, exportedAt: string) {
  const lines = [
    `# ${topic.title || i18nText("auto.1f5ca0ac6077", {}, "ai-chat")}`,
    "",
    `- Topic ID: ${topic.id}`,
    `- Model: ${topic.model}`,
    `- Assistant: ${topic.assistantName}`,
    `- Exported At: ${exportedAt}`,
    `- Messages: ${topic.messages.length}`,
    ""
  ];

  topic.messages.forEach((message, index) => {
    const speaker = message.role === "user" ? i18nText("auto.f75add12bdd2", {}, "ai-chat") : message.assistantName || i18nText("auto.364ec9627461", {}, "ai-chat");
    lines.push(`## ${index + 1}. ${speaker}`);
    lines.push(`- Role: ${message.role}`);
    lines.push(`- Created At: ${message.createdAt}`);
    if (message.model) lines.push(`- Model: ${message.model}`);
    if (message.version) lines.push(`- Version: v${message.version}`);
    if (message.status) lines.push(`- Status: ${message.status}`);
    lines.push("", message.content || i18nText("auto.dc16f8735a24", {}, "ai-chat"), "");
  });

  if (!topic.messages.length) lines.push(i18nText("auto.1f54cabc7943", {}, "ai-chat"), "");
  return lines.join("\n");
}

function lastAssistantMessageIndex(messages: ChatMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "assistant") return index;
  }
  return -1;
}

export function AIChatPage({ canWrite }: { canWrite: boolean }) {
  const slashCommands = getSlashCommands();
  const toast = useToast();
  const location = useLocation();
  const [assistants, setAssistants] = useState<AssistantPreset[]>([]);
  const [activeAssistantId, setActiveAssistantId] = useState("");
  const [activeModel, setActiveModel] = useState("");
  const [topicTitle, setTopicTitle] = useState(i18nText("auto.d00a3ff8b212", {}, "ai-chat"));
  const [editingTitle, setEditingTitle] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [toolbarExpanded, setToolbarExpanded] = useState(false);
  const [guideVisible, setGuideVisible] = useState(false);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [quickOpen, setQuickOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantEditOpen, setAssistantEditOpen] = useState(false);
  const [assistantEditorMode, setAssistantEditorMode] = useState<AssistantEditorMode>("edit");
  const [assistantTab, setAssistantTab] = useState<AssistantTab>("model");
  const [assistantMenuId, setAssistantMenuId] = useState<string | null>(null);
  const [topicMenu, setTopicMenu] = useState<TopicMenuState | null>(null);
  const [renamingTopicId, setRenamingTopicId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [messageEditDraft, setMessageEditDraft] = useState("");
  const [assistantQuery, setAssistantQuery] = useState("");
  const [modelOpen, setModelOpen] = useState(false);
  const [modelPickerTarget, setModelPickerTarget] = useState<ModelPickerTarget>("chat");
  const [modelQuery, setModelQuery] = useState("");
  const [availableModels, setAvailableModels] = useState<ModelOption[]>(modelOptions);
  const [translationModelId, setTranslationModelId] = useState<string | null>(null);
  const [selectedCapabilities, setSelectedCapabilities] = useState<ModelCapability[]>([]);
  const [quickTab, setQuickTab] = useState<"global" | "assistant">("global");
  const [addPhraseOpen, setAddPhraseOpen] = useState(false);
  const [editingPhraseId, setEditingPhraseId] = useState<string | null>(null);
  const [phraseKind, setPhraseKind] = useState<QuickPhrase["kind"]>("phrase");
  const [phraseDialogScope, setPhraseDialogScope] = useState<QuickPhrase["type"]>("global");
  const [selectedTopicId, setSelectedTopicId] = useState("");
  const [historyPreviewTopicId, setHistoryPreviewTopicId] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");
  const [slashShortcutsEnabled, setSlashShortcutsEnabled] = useState(true);
  const [slashOpen, setSlashOpen] = useState(false);
  const [slashIndex, setSlashIndex] = useState(0);
  const [temporaryCommand, setTemporaryCommand] = useState<string | null>(null);
  const [inputTranslating, setInputTranslating] = useState(false);
  const [composerTranslation, setComposerTranslation] = useState<ComposerTranslationState | null>(null);
  const [composerAttachments, setComposerAttachments] = useState<ComposerAttachment[]>([]);
  const [exportConfirmOpen, setExportConfirmOpen] = useState(false);
  const [exportError, setExportError] = useState("");
  const [pendingRuns, setPendingRuns] = useState<PendingRun[]>([]);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const [quickPhrases, setQuickPhrases] = useState<QuickPhrase[]>([]);
  const [topics, setTopics] = useState<TopicSummary[]>([]);
  const fallbackAssistant: AssistantPreset = {
    id: "",
    name: i18nText("auto.364ec9627461", {}, "ai-chat"),
    description: "",
    icon: "AI",
    system: true,
    suggestedModel: "",
    suggestModelWhenUsing: false,
    prompt: "",
    temperature: 0.5,
    topP: 0.9,
    maxTokens: 4096,
    ...defaultAssistantModelSettings()
  };
  const fallbackModel: ModelOption = { id: "", name: i18nText("auto.1a29ab7c52f4", {}, "ai-chat"), provider: "OmniMAM", capabilities: [] };

  const activeAssistant = assistants.find((assistant) => assistant.id === activeAssistantId) || assistants[0] || fallbackAssistant;
  const activeModelOption = availableModels.find((model) => model.name === activeModel) || availableModels.find(isSelectableModel) || availableModels[0] || fallbackModel;
  const suggestedModelOption = availableModels.find((model) => model.name === activeAssistant.suggestedModel);
  const translationModelOption = translationModelId ? availableModels.find((model) => optionMatchesModel(model, translationModelId)) || null : null;
  const selectedModelName = modelPickerTarget === "assistant" ? activeAssistant.suggestedModel : activeModel;
  const assistantMatches = useMemo(() => {
    const query = assistantQuery.trim().toLowerCase();
    return assistants.filter((assistant) => !query || assistant.name.toLowerCase().includes(query));
  }, [assistantQuery, assistants]);
  const canCreateAssistantFromQuery = Boolean(assistantQuery.trim()) && !assistants.some((assistant) => assistant.name.toLowerCase() === assistantQuery.trim().toLowerCase());
  const filteredModels = useMemo(() => {
    const query = modelQuery.trim().toLowerCase();
    return availableModels.filter((model) => {
      const nameMatched = !query || model.name.toLowerCase().includes(query) || model.provider.toLowerCase().includes(query);
      const capabilitiesMatched = selectedCapabilities.every((capability) => model.capabilities.includes(capability));
      return nameMatched && capabilitiesMatched;
    });
  }, [availableModels, modelQuery, selectedCapabilities]);
  const visibleQuickPhrases = quickPhrases.filter((phrase) => phrase.type === quickTab && (phrase.type === "global" || phrase.assistantId === activeAssistantId));
  const visibleAssistantPhrases = quickPhrases.filter((phrase) => phrase.type === "assistant" && phrase.assistantId === activeAssistantId);
  const filteredTopics = useMemo(() => {
    const query = historyQuery.trim().toLowerCase();
    return [...topics]
      .filter((topic) => {
        if (!query) return true;
        return topic.title.toLowerCase().includes(query);
      })
      .sort((a, b) => Number(b.pinned) - Number(a.pinned));
  }, [historyQuery, topics]);
  const pinnedTopics = filteredTopics.filter((topic) => topic.pinned);
  const recentTopics = filteredTopics.filter((topic) => !topic.pinned);
  const selectedTopic = topics.find((topic) => topic.id === selectedTopicId) || filteredTopics[0] || topics[0];
  const historyPreviewTopic = filteredTopics.find((topic) => topic.id === historyPreviewTopicId) || filteredTopics[0];
  const editingPhrase = editingPhraseId ? quickPhrases.find((phrase) => phrase.id === editingPhraseId) : null;
  const topicMenuTarget = topicMenu ? topics.find((topic) => topic.id === topicMenu.id) : null;
  const currentPendingRun = pendingRuns.find((run) => run.topicId === selectedTopicId) || null;
  const hasGenerating = Boolean(currentPendingRun);
  const hasSelectedModel = Boolean(activeModelOption.id) && availableModels.some((model) => optionMatchesModel(model, activeModel) && isSelectableModel(model));
  const canSendMessage = canWrite && hasSelectedModel && (Boolean(input.trim()) || composerAttachments.length > 0) && !hasGenerating;
  const canAttachVisualMedia = activeModelOption.capabilities.includes("vision") || activeModelOption.capabilities.includes("image");

  async function loadWorkspace(preferredTopicId = selectedTopicId) {
    try {
      const [modelResp, assistantResp, topicResp, phraseResp] = await Promise.all([
        listAiChatModels({ page_size: 100 }),
        listAiChatAssistants(),
        listAiChatTopics({ page_size: 100 }),
        listAiChatQuickPhrases()
      ]);
      const nextModels = (modelResp.items || []).filter((model) => model.enabled).map(apiModelToOption);
      const nextAssistants = (assistantResp.items || []).map((assistant) => apiAssistantToPreset(assistant, nextModels));
      const nextMessagesByTopic = new Map<string, ChatMessage[]>();
      await Promise.all((topicResp.items || []).map(async (topic) => {
        const messageResp = await listAiChatMessages({ topic_id: topic.id });
        nextMessagesByTopic.set(topic.id, (messageResp.items || []).map(apiMessageToChatMessage));
      }));
      const nextTopics = (topicResp.items || []).map((topic) => (
        apiTopicToSummary(topic, nextMessagesByTopic.get(topic.id) || [], nextModels, nextAssistants)
      ));
      const topicIdFromUrl = new URLSearchParams(location.search).get("topic") || "";
      const nextSelected = nextTopics.find((topic) => topic.id === topicIdFromUrl)
        || nextTopics.find((topic) => topic.id === preferredTopicId)
        || nextTopics[0]
        || null;
      setAvailableModels(nextModels);
      setAssistants(nextAssistants);
      setTopics(nextTopics);
      setQuickPhrases((phraseResp.items || []).map(apiQuickPhraseToLocal));
      setTranslationModelId((modelResp.items || []).find((model) => model.is_default_translation)?.id || null);
      if (nextSelected) {
        setSelectedTopicId(nextSelected.id);
        setHistoryPreviewTopicId(nextSelected.id);
        setTopicTitle(nextSelected.title);
        setMessages(nextSelected.messages);
        const nextModelName = nextModels.find((model) => model.name === nextSelected.model && isSelectableModel(model))?.name
          || nextModels.find(isSelectableModel)?.name
          || "";
        setActiveModel(nextModelName);
        const matchingAssistant = nextAssistants.find((assistant) => assistant.name === nextSelected.assistantName) || nextAssistants[0];
        setActiveAssistantId(matchingAssistant?.id || "");
      } else {
        setSelectedTopicId("");
        setHistoryPreviewTopicId("");
        setTopicTitle(i18nText("auto.d00a3ff8b212", {}, "ai-chat"));
        setMessages([]);
        setActiveModel(nextModels.find(isSelectableModel)?.name || "");
        setActiveAssistantId(nextAssistants[0]?.id || "");
      }
    } catch (error) {
      toast.error(i18nText("auto.586648fec062", {}, "ai-chat"), error);
    }
  }

  function updateTopicState(topicId: string, update: (topic: TopicSummary) => TopicSummary) {
    setTopics((current) => current.map((topic) => (topic.id === topicId ? update({ ...topic, messages: topic.messages.map((message) => ({ ...message })) }) : topic)));
    if (topicId === selectedTopicId) {
      setMessages((current) => {
        const syntheticTopic: TopicSummary = {
          id: topicId,
          title: topicTitle,
          lastActive: i18nText("auto.aa83d5b68444", {}, "ai-chat"),
          model: activeModel,
          assistantName: activeAssistant.name,
          pinned: selectedTopic?.pinned || false,
          messages: current
        };
        return update(syntheticTopic).messages;
      });
    }
  }

  async function ensureTopic() {
    if (selectedTopic) return selectedTopic;
    const topic = unwrapAiChatResponse(await createAiChatTopic({
      title: topicTitle.trim() || i18nText("auto.d00a3ff8b212", {}, "ai-chat"),
      assistant_id: activeAssistant.id || undefined,
      model_id: modelIdFromName(availableModels, activeModel)
    }));
    const summary = apiTopicToSummary(topic, [], availableModels, assistants);
    setTopics((current) => [summary, ...current]);
    setSelectedTopicId(summary.id);
    setHistoryPreviewTopicId(summary.id);
    setTopicTitle(summary.title);
    setMessages([]);
    return summary;
  }

  function applyStreamDelta(topicId: string, assistantMessageId: string, delta: string) {
    updateTopicState(topicId, (topic) => {
      const hasMessage = topic.messages.some((message) => message.id === assistantMessageId);
      const nextMessages = hasMessage
        ? topic.messages.map((message) => (
          message.id === assistantMessageId ? { ...message, content: `${message.content}${delta}`, status: "generating" as const } : message
        ))
        : [
          ...topic.messages,
          {
            id: assistantMessageId,
            role: "assistant" as const,
            content: delta,
            createdAt: nowLabel(),
            model: activeModel,
            assistantName: activeAssistant.name,
            version: 1,
            status: "generating" as const
          }
        ];
      return { ...topic, lastActive: i18nText("auto.aa83d5b68444", {}, "ai-chat"), messages: nextMessages };
    });
  }

  async function refreshTopic(topicId: string) {
    await loadWorkspace(topicId);
  }

  useEffect(() => {
    void loadWorkspace();
  }, []);

  useEffect(() => {
    const seen = window.localStorage.getItem("omnimam-ai-chat-toolbar-seen");
    if (!seen) {
      setToolbarExpanded(true);
      setGuideVisible(true);
      const timer = window.setTimeout(() => {
        setToolbarExpanded(false);
        setGuideVisible(false);
        window.localStorage.setItem("omnimam-ai-chat-toolbar-seen", "true");
      }, 3000);
      return () => window.clearTimeout(timer);
    }
    return undefined;
  }, []);

  useEffect(() => {
    const topicIdFromUrl = new URLSearchParams(location.search).get("topic");
    if (!topicIdFromUrl) return;
    const targetTopic = topics.find((topic) => topic.id === topicIdFromUrl);
    if (targetTopic) {
      loadTopic(targetTopic);
    }
  }, [location.search, topics]);

  useEffect(() => {
    if (historyOpen) {
      setHistoryPreviewTopicId(selectedTopicId);
    }
  }, [historyOpen, selectedTopicId]);

  function appendAtCursor(text: string) {
    const textarea = inputRef.current;
    if (!textarea) {
      setInput((current) => `${current}${text}`);
      return;
    }
    const start = textarea.selectionStart;
    const end = textarea.selectionEnd;
    setInput((current) => `${current.slice(0, start)}${text}${current.slice(end)}`);
    window.requestAnimationFrame(() => {
      textarea.focus();
      textarea.selectionStart = start + text.length;
      textarea.selectionEnd = start + text.length;
    });
  }

  function showPending(title = i18nText("auto.601f7e953222", {}, "ai-chat")) {
    toast.info(title, i18nText("auto.977efb09d271", {}, "ai-chat"));
  }

  function toggleSlashShortcuts() {
    if (slashShortcutsEnabled) {
      setSlashShortcutsEnabled(false);
      setSlashOpen(false);
      setSlashIndex(0);
      toast.info(i18nText("auto.fcc7d25cfddd", {}, "ai-chat"), i18nText("auto.6a24624853a2", {}, "ai-chat"));
      return;
    }
    setSlashShortcutsEnabled(true);
    toast.success(i18nText("auto.d6f9b194bfd0", {}, "ai-chat"), i18nText("auto.edd2b0d05421", {}, "ai-chat"));
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function showMissingTranslationModel() {
    toast.warning(i18nText("auto.bc9dfa531125", {}, "ai-chat"), i18nText("auto.f225d8f2d45c", {}, "ai-chat"));
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function formatAttachmentSize(size: number) {
    if (size < 1024) return `${size} B`;
    if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
    return `${(size / 1024 / 1024).toFixed(1)} MB`;
  }

  function attachmentSummary(attachments: ComposerAttachment[]) {
    if (!attachments.length) return "";
    const names = attachments.map((attachment) => attachment.name).join("、");
    return i18nText("auto.3bf2f7a25c5f", {
      value0: attachments.length,
      value1: names
    }, "ai-chat");
  }

  function openMediaUpload() {
    if (!canAttachVisualMedia) {
      toast.warning(i18nText("auto.0fbdf487889f", {}, "ai-chat"), i18nText("auto.63b5632e4c76", {
        value0: activeModelOption.name
      }, "ai-chat"));
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return;
    }
    uploadInputRef.current?.click();
  }

  async function handleMediaUpload(files: FileList | null) {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/bmp"]);
    const selectedFiles = Array.from(files || []).filter((file) => allowedTypes.has(file.type));
    if (!selectedFiles.length) {
      toast.warning(i18nText("auto.327fc2e810d6", {}, "ai-chat"), i18nText("auto.33d3d3e3723c", {}, "ai-chat"));
      return;
    }
    const oversized = selectedFiles.find((file) => file.size > 5 * 1024 * 1024);
    if (oversized) {
      toast.warning(i18nText("auto.f548a726a446", {}, "ai-chat"), i18nText("auto.f964049a570f", {
        value0: oversized.name
      }, "ai-chat"));
      return;
    }
    try {
      const nextAttachments = await Promise.all(selectedFiles.map(readImageAttachment));
      setComposerAttachments((current) => [...current, ...nextAttachments]);
      toast.success(i18nText("auto.807b38d4af9a", {}, "ai-chat"), attachmentSummary(nextAttachments));
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      toast.error(i18nText("auto.4680875933c2", {}, "ai-chat"), error);
    }
  }

  function removeComposerAttachment(attachmentId: string) {
    setComposerAttachments((current) => current.filter((attachment) => attachment.id !== attachmentId));
  }

  function clearComposerAttachments() {
    setComposerAttachments([]);
  }

  function getTranslationModelOrWarn() {
    if (!translationModelOption) {
      showMissingTranslationModel();
      return null;
    }
    if (!isSelectableModel(translationModelOption)) {
      toast.warning(i18nText("auto.73c66b4c687e", {}, "ai-chat"), translationModelOption.healthReason || i18nText("auto.50d1aa181ede", {}, "ai-chat"));
      return null;
    }
    return translationModelOption;
  }

  async function translateComposerInput(source = input) {
    const model = getTranslationModelOrWarn();
    if (!model) return;
    const content = source.trim();
    if (!content) {
      toast.warning(i18nText("auto.860009ad759f", {}, "ai-chat"));
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return;
    }
    if (inputTranslating) return;
    if (composerTranslation && input === composerTranslation.translatedContent) {
      setInput(composerTranslation.originalContent);
      setComposerTranslation(null);
      toast.info(i18nText("auto.abcac197f3ad", {}, "ai-chat"));
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return;
    }
    const targetLanguage = getSystemLanguageLabel();
    setInputTranslating(true);
    setSlashOpen(false);
    setTemporaryCommand(null);
    try {
      const topic = await ensureTopic();
      const translation = unwrapAiChatResponse(await createAiChatMessage({ topic_id: topic.id }, {
        operation: "translate",
        content,
        target_language: targetLanguage
      }));
      const translatedContent = translation.translated_content;
      setInput(translatedContent);
      setComposerTranslation({
        originalContent: content,
        translatedContent,
        translationModel: model.name,
        translatedAt: nowLabel(),
        targetLanguage
      });
      setInputTranslating(false);
      toast.success(i18nText("auto.fd7dcb932180", {}, "ai-chat"), `${model.name} · ${targetLanguage}`);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      setInputTranslating(false);
      toast.error(i18nText("auto.aa8b4757b761", {}, "ai-chat"), error);
    }
  }

  async function translateMessageContent(message: ChatMessage) {
    if (!selectedTopic) return;
    setContextMenu(null);
    if (message.translationStatus || message.translationContent) {
      updateTopicState(selectedTopic.id, (topic) => ({
        ...topic,
        messages: topic.messages.map((item) => (
          item.id === message.id
            ? {
              ...item,
              translationStatus: undefined,
              translationContent: undefined,
              translationModel: undefined,
              translationTarget: undefined,
              translatedAt: undefined
            }
            : item
        ))
      }));
      toast.info(i18nText("auto.5348cca50d51", {}, "ai-chat"));
      return;
    }
    const model = getTranslationModelOrWarn();
    if (!model) return;
    const targetLanguage = getSystemLanguageLabel();
    const translatedAt = nowLabel();
    updateTopicState(selectedTopic.id, (topic) => ({
      ...topic,
      messages: topic.messages.map((item) => (
        item.id === message.id
          ? { ...item, translationStatus: "translating", translationContent: "", translationModel: model.name, translationTarget: targetLanguage, translatedAt }
        : item
      ))
    }));
    try {
      const translation = unwrapAiChatResponse(await createAiChatMessage({ topic_id: selectedTopic.id }, {
        operation: "translate",
        content: message.content,
        target_language: targetLanguage
      }));
      updateTopicState(selectedTopic.id, (topic) => ({
        ...topic,
        messages: topic.messages.map((item) => (
          item.id === message.id && item.translationStatus === "translating"
            ? { ...item, translationStatus: "done", translationContent: translation.translated_content, translationModel: model.name, translationTarget: targetLanguage, translatedAt: nowLabel() }
            : item
        ))
      }));
      toast.success(i18nText("auto.88b67d1655d5", {}, "ai-chat"), `${model.name} · ${targetLanguage}`);
    } catch (error) {
      updateTopicState(selectedTopic.id, (topic) => ({
        ...topic,
        messages: topic.messages.map((item) => (
          item.id === message.id ? { ...item, translationStatus: undefined, translationContent: undefined } : item
        ))
      }));
      toast.error(i18nText("auto.16e095f098ce", {}, "ai-chat"), error);
    }
  }

  function openExportConfirm() {
    setExportError("");
    setExportConfirmOpen(true);
  }

  function closeExportConfirm() {
    setExportError("");
    setExportConfirmOpen(false);
  }

  function confirmExportConversation() {
    if (!selectedTopic) {
      setExportError(i18nText("auto.0abf635de71a", {}, "ai-chat"));
      toast.warning(i18nText("auto.d0c51e8ce1d1", {}, "ai-chat"));
      return;
    }

    try {
      const exportedAt = new Date().toISOString();
      const payload = {
        exportedAt,
        topic: {
          id: selectedTopic.id,
          title: selectedTopic.title,
          model: selectedTopic.model,
          assistantName: selectedTopic.assistantName,
          lastActive: selectedTopic.lastActive,
          pinned: selectedTopic.pinned
        },
        messageCount: selectedTopic.messages.length,
        messages: selectedTopic.messages.map((message) => ({ ...message }))
      };
      const zip = createTextZip([
        { name: "conversation.json", content: JSON.stringify(payload, null, 2) },
        { name: "conversation.md", content: conversationMarkdown(selectedTopic, exportedAt) }
      ]);
      downloadBlob(zip, `${sanitizeDownloadName(selectedTopic.title)}-conversation.zip`);
      closeExportConfirm();
      toast.success(i18nText("auto.0db12fe42703", {}, "ai-chat"), i18nText("auto.ca57a885189d", {
        value0: selectedTopic.messages.length
      }, "ai-chat"));
    } catch (error) {
      setExportError(i18nText("auto.9ad925a81720", {}, "ai-chat"));
      toast.error(i18nText("auto.79826873707d", {}, "ai-chat"), error);
    }
  }

  async function finishTopicTitleEdit() {
    setEditingTitle(false);
    const title = topicTitle.trim() || i18nText("auto.d00a3ff8b212", {}, "ai-chat");
    setTopicTitle(title);
    if (selectedTopicId) {
      try {
        unwrapAiChatResponse(await updateAiChatTopic({ topic_id: selectedTopicId }, { title }));
        updateTopicState(selectedTopicId, (topic) => ({ ...topic, title }));
      } catch (error) {
        toast.error(i18nText("auto.488c7ec43e58", {}, "ai-chat"), error);
      }
    }
  }

  async function startNewTopic() {
    if (!canWrite) return;
    try {
      const topic = unwrapAiChatResponse(await createAiChatTopic({
        title: i18nText("auto.d00a3ff8b212", {}, "ai-chat"),
        assistant_id: activeAssistant.id || undefined,
        model_id: modelIdFromName(availableModels, activeModel)
      }));
      const newTopic = apiTopicToSummary(topic, [], availableModels, assistants);
      setTopics((current) => [newTopic, ...current]);
      setTopicTitle(newTopic.title);
      setMessages([]);
      setSelectedTopicId(newTopic.id);
      setHistoryPreviewTopicId(newTopic.id);
      toast.success(i18nText("auto.df482b5adf5e", {}, "ai-chat"));
    } catch (error) {
      toast.error(i18nText("auto.be00ddf2f11a", {}, "ai-chat"), error);
    }
  }

  function handleInputChange(value: string) {
    setInput(value);
    if (guideVisible) {
      setToolbarExpanded(false);
      setGuideVisible(false);
      window.localStorage.setItem("omnimam-ai-chat-toolbar-seen", "true");
    }
    const cursorPrefix = value.slice(0, inputRef.current?.selectionStart ?? value.length);
    const shouldOpenSlash = cursorPrefix.endsWith("/") && (cursorPrefix.length === 1 || /\s\/$/.test(cursorPrefix));
    if (!slashShortcutsEnabled) {
      setSlashOpen(false);
      setSlashIndex(0);
      if (shouldOpenSlash) toast.info(i18nText("auto.fcc7d25cfddd", {}, "ai-chat"), i18nText("auto.3529e71d58c4", {}, "ai-chat"));
      return;
    }
    setSlashOpen(shouldOpenSlash);
    setSlashIndex(0);
  }

  function handleInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (slashOpen) {
      if (event.key === "ArrowDown") {
        event.preventDefault();
        setSlashIndex((current) => (current + 1) % slashCommands.length);
      }
      if (event.key === "ArrowUp") {
        event.preventDefault();
        setSlashIndex((current) => (current - 1 + slashCommands.length) % slashCommands.length);
      }
      if (event.key === "Enter") {
        event.preventDefault();
        selectSlashCommand(slashCommands[slashIndex]);
      }
      if (event.key === "Escape") {
        setSlashOpen(false);
      }
      return;
    }

    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void sendMessage();
    }
  }

  function selectSlashCommand(command: (typeof slashCommands)[number]) {
    const nextInput = input.replace(/(^|\s)\/$/, "$1");
    setInput(nextInput);
    if (command.id === "translate") {
      setSlashOpen(false);
      translateComposerInput(nextInput);
      return;
    }
    setTemporaryCommand(command.command);
    setSlashOpen(false);
    toast.info(i18nText("auto.93211bfd2456", {}, "ai-chat"), i18nText("auto.42dfbee1f911", {
      value0: command.command
    }, "ai-chat"));
    inputRef.current?.focus();
  }

  async function sendMessage(seed?: string) {
    const content = (seed || input).trim();
    if (!canWrite || !hasSelectedModel || (!content && !composerAttachments.length) || hasGenerating) return;
    const command = temporaryCommand;
    const commandAssistant = command ? slashCommands.find((item) => item.command === command) : null;
    const assistantForRun = assistants.find((assistant) => assistant.id === commandAssistant?.assistantId) || activeAssistant;
    const mediaSummary = attachmentSummary(composerAttachments);
    const messageContent = [content, mediaSummary].filter(Boolean).join("\n\n");
    setInput("");
    setTemporaryCommand(null);
    setComposerTranslation(null);
    const attachments = composerAttachments;
    clearComposerAttachments();
    try {
      const topic = await ensureTopic();
      const userMessage: ChatMessage = {
        id: makeId("user"),
        role: "user",
        content: messageContent,
        createdAt: nowLabel(),
        attachments
      };
      const assistantMessageId = makeId("assistant");
      const assistantMessage: ChatMessage = {
        id: assistantMessageId,
        role: "assistant",
        content: "",
        createdAt: nowLabel(),
        model: activeModel,
        assistantName: command ? i18nText("auto.bd4ebeaf05b6", {
          value0: assistantForRun.name
        }, "ai-chat") : assistantForRun.name,
        version: 1,
        status: "generating"
      };
      updateTopicState(topic.id, (current) => ({
        ...current,
        model: activeModel,
        assistantName: assistantForRun.name,
        lastActive: i18nText("auto.aa83d5b68444", {}, "ai-chat"),
        messages: [...current.messages, userMessage, assistantMessage]
      }));
      setPendingRuns((current) => [...current, { id: assistantMessageId, topicId: topic.id, assistantMessageId }]);
      await streamCreateAiChatMessage(topic.id, {
        operation: "chat",
        content,
        assistant_id: assistantForRun.id || undefined,
        model_id: modelIdFromName(availableModels, activeModel),
        slash_command: command || undefined,
        images: attachments.map(attachmentToInput)
      }, (event) => {
        const streamAssistantId = typeof event.message_id === "string" ? event.message_id : assistantMessageId;
        if (event.event === "generation" && typeof event.id === "string") {
          setPendingRuns((current) => current.map((run) => (
            run.id === assistantMessageId ? { ...run, generationId: event.id, assistantMessageId: streamAssistantId } : run
          )));
        }
        if (event.event === "delta" && typeof event.delta === "string") {
          applyStreamDelta(topic.id, streamAssistantId, event.delta);
        }
      });
      setPendingRuns((current) => current.filter((run) => run.id !== assistantMessageId));
      await refreshTopic(topic.id);
      toast.success(i18nText("auto.852eb5d0834e", {}, "ai-chat"), i18nText("auto.2dc608bfbd2e", {}, "ai-chat"));
    } catch (error) {
      setInput(content);
      setComposerAttachments(attachments);
      setPendingRuns((current) => current.filter((run) => run.topicId !== selectedTopicId));
      toast.error(i18nText("auto.826e69d3bd48", {}, "ai-chat"), error);
    }
  }

  async function stopGeneration() {
    if (!currentPendingRun?.generationId) {
      toast.info(i18nText("auto.ec0c9e9ad1b2", {}, "ai-chat"));
      return;
    }
    try {
      unwrapAiChatResponse(await stopAiChatGeneration({ generation_id: currentPendingRun.generationId }));
      setPendingRuns((current) => current.filter((run) => run.id !== currentPendingRun.id));
      await refreshTopic(selectedTopicId);
      toast.warning(i18nText("auto.af8ff6f00368", {}, "ai-chat"));
    } catch (error) {
      toast.error(i18nText("auto.87c80188a056", {}, "ai-chat"), error);
    }
  }

  async function regenerate(message: ChatMessage) {
    if (hasGenerating || !selectedTopic) return;
    const runId = makeId("regen");
    setPendingRuns((current) => [...current, { id: runId, topicId: selectedTopic.id, assistantMessageId: message.id }]);
    updateTopicState(selectedTopic.id, (topic) => ({
      ...topic,
      messages: topic.messages.map((item) => item.id === message.id ? { ...item, content: "", status: "generating" } : item)
    }));
    try {
      await streamRegenerateAiChatMessage(message.id, (event) => {
        if (event.event === "generation" && typeof event.id === "string") {
          setPendingRuns((current) => current.map((run) => run.id === runId ? { ...run, generationId: event.id } : run));
        }
        if (event.event === "delta" && typeof event.delta === "string") {
          applyStreamDelta(selectedTopic.id, typeof event.message_id === "string" ? event.message_id : message.id, event.delta);
        }
      });
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      await refreshTopic(selectedTopic.id);
      toast.success(i18nText("auto.a48a8e46498e", {}, "ai-chat"));
    } catch (error) {
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      toast.error(i18nText("auto.3ad86dd90d6f", {}, "ai-chat"), error);
    }
  }

  function startEditUserMessage(message: ChatMessage) {
    if (message.role !== "user") return;
    setEditingMessageId(message.id);
    setMessageEditDraft(message.content);
    setContextMenu(null);
  }

  function cancelEditUserMessage() {
    setEditingMessageId(null);
    setMessageEditDraft("");
  }

  async function confirmEditUserMessage(message: ChatMessage) {
    if (!selectedTopic || hasGenerating) return;
    const content = messageEditDraft.trim();
    if (!content) {
      toast.warning(i18nText("auto.5a1a9eb52036", {}, "ai-chat"));
      return;
    }
    const runId = makeId("edit-regen");
    const assistantMessageId = makeId("assistant");
    setPendingRuns((current) => [...current, { id: runId, topicId: selectedTopic.id, assistantMessageId }]);
    try {
      cancelEditUserMessage();
      await streamEditRegenerateAiChatMessage(message.id, { content }, (event) => {
        if (event.event === "generation" && typeof event.id === "string") {
          setPendingRuns((current) => current.map((run) => run.id === runId ? { ...run, generationId: event.id } : run));
        }
        if (event.event === "delta" && typeof event.delta === "string") {
          applyStreamDelta(selectedTopic.id, typeof event.message_id === "string" ? event.message_id : assistantMessageId, event.delta);
        }
      });
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      await refreshTopic(selectedTopic.id);
      toast.success(i18nText("auto.1808dc8b4bf3", {}, "ai-chat"));
    } catch (error) {
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      toast.error(i18nText("auto.abcd6ef51e64", {}, "ai-chat"), error);
    }
  }

  async function regenerateFromUserMessage(message: ChatMessage) {
    if (!selectedTopic || hasGenerating) return;
    const runId = makeId("user-regen");
    const assistantMessageId = makeId("assistant");
    setPendingRuns((current) => [...current, { id: runId, topicId: selectedTopic.id, assistantMessageId }]);
    try {
      await streamEditRegenerateAiChatMessage(message.id, { content: message.content }, (event) => {
        if (event.event === "generation" && typeof event.id === "string") {
          setPendingRuns((current) => current.map((run) => run.id === runId ? { ...run, generationId: event.id } : run));
        }
        if (event.event === "delta" && typeof event.delta === "string") {
          applyStreamDelta(selectedTopic.id, typeof event.message_id === "string" ? event.message_id : assistantMessageId, event.delta);
        }
      });
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      await refreshTopic(selectedTopic.id);
      toast.success(i18nText("auto.a48a8e46498e", {}, "ai-chat"));
    } catch (error) {
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      toast.error(i18nText("auto.3ad86dd90d6f", {}, "ai-chat"), error);
    }
  }

  async function createBranchFrom(message: ChatMessage) {
    try {
      const topic = unwrapAiChatResponse(await branchAiChatMessage({ message_id: message.id }));
      await loadWorkspace(topic.id);
      toast.success(i18nText("auto.9130b04b9e4f", {}, "ai-chat"), topic.title);
    } catch (error) {
      toast.error(i18nText("auto.24dbd4e37927", {}, "ai-chat"), error);
    }
  }

  async function createBranchFromTopic(topic: TopicSummary, message: ChatMessage) {
    const index = topic.messages.findIndex((item) => item.id === message.id);
    if (index < 0) return;
    const lastAssistantIndex = lastAssistantMessageIndex(topic.messages);
    if (index === lastAssistantIndex) {
      loadTopic(topic);
      return;
    }
    await createBranchFrom(message);
    setHistoryOpen(false);
  }

  async function deleteTopic(topicId: string) {
    try {
      await deleteAiChatTopic({ topic_id: topicId });
      const nextTopics = topics.filter((topic) => topic.id !== topicId);
      setTopics(nextTopics);
      if (selectedTopicId === topicId) {
        const fallback = nextTopics[0];
        setSelectedTopicId(fallback?.id || "");
        setTopicTitle(fallback?.title || i18nText("auto.d00a3ff8b212", {}, "ai-chat"));
        setMessages(fallback?.messages || []);
      }
      setTopicMenu(null);
      toast.success(i18nText("auto.6697efcc8798", {}, "ai-chat"));
    } catch (error) {
      toast.error(i18nText("auto.3d64db4f74d0", {}, "ai-chat"), error);
    }
  }

  function startRenameTopic(topic: TopicSummary) {
    setRenamingTopicId(topic.id);
    setRenameDraft(topic.title);
    setTopicMenu(null);
  }

  async function confirmRenameTopic(topicId: string) {
    const title = renameDraft.trim();
    if (!title) return;
    try {
      unwrapAiChatResponse(await updateAiChatTopic({ topic_id: topicId }, { title }));
      updateTopicState(topicId, (topic) => ({ ...topic, title }));
      if (selectedTopicId === topicId) setTopicTitle(title);
      setRenamingTopicId(null);
      setRenameDraft("");
    } catch (error) {
      toast.error(i18nText("auto.488c7ec43e58", {}, "ai-chat"), error);
    }
  }

  function openTopicMenu(event: MouseEvent<HTMLElement>, topicId: string) {
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();
    setTopicMenu((current) => current?.id === topicId ? null : { id: topicId, x: rect.right - 132, y: rect.bottom + 6 });
  }

  async function toggleTopicPinned(topicId: string) {
    const target = topics.find((topic) => topic.id === topicId);
    if (!target) return;
    try {
      unwrapAiChatResponse(await updateAiChatTopic({ topic_id: topicId }, { pinned: !target.pinned }));
      updateTopicState(topicId, (topic) => ({ ...topic, pinned: !topic.pinned }));
      setTopicMenu(null);
    } catch (error) {
      toast.error(i18nText("auto.ce8cd381e4e5", {}, "ai-chat"), error);
    }
  }

  function openContextMenu(event: MouseEvent<HTMLDivElement>, message: ChatMessage) {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, message });
  }

  async function copyMessage(message: ChatMessage) {
    await navigator.clipboard.writeText(message.content);
    toast.success(i18nText("auto.12a17b6535a5", {}, "ai-chat"));
    setContextMenu(null);
  }

  function quoteMessage(message: ChatMessage) {
    const quote = message.content
      .split("\n")
      .map((line) => `> ${line}`)
      .join("\n");
    appendAtCursor(`${quote}\n\n`);
    setContextMenu(null);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function translateMessage(message: ChatMessage) {
    void translateMessageContent(message);
  }

  function loadTopic(topic: TopicSummary) {
    setTopicTitle(topic.title);
    setActiveModel(topic.model);
    setMessages(topic.messages);
    const assistant = assistants.find((item) => item.name === topic.assistantName);
    if (assistant) setActiveAssistantId(assistant.id);
    setSelectedTopicId(topic.id);
    setHistoryOpen(false);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function openAddPhraseDialog(scope: QuickPhrase["type"] = quickTab) {
    setEditingPhraseId(null);
    setPhraseKind("phrase");
    setPhraseDialogScope(scope);
    setAddPhraseOpen(true);
  }

  function openEditPhraseDialog(phrase: QuickPhrase) {
    setEditingPhraseId(phrase.id);
    setPhraseKind(phrase.kind);
    setPhraseDialogScope(phrase.type);
    setAddPhraseOpen(true);
  }

  function closePhraseDialog() {
    setAddPhraseOpen(false);
    setEditingPhraseId(null);
    setPhraseKind("phrase");
    setPhraseDialogScope("global");
  }

  async function deletePhrase(phraseId: string) {
    try {
      await deleteAiChatQuickPhrase({ quick_phrase_id: phraseId });
      setQuickPhrases((current) => current.filter((phrase) => phrase.id !== phraseId));
      toast.success(i18nText("auto.132f335ee258", {}, "ai-chat"));
    } catch (error) {
      toast.error(i18nText("auto.814c821e7549", {}, "ai-chat"), error);
    }
  }

  function insertPhrase(phrase: QuickPhrase, closePanel: boolean) {
    appendAtCursor(phrase.content);
    if (closePanel) setQuickOpen(false);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function renderPhraseRows(phrases: QuickPhrase[], closePanelOnInsert: boolean) {
    return phrases.map((phrase) => {
      const KindIcon = phrase.kind === "prompt" ? Sparkles : MessageCirclePlus;
      const kindLabel = phrase.kind === "prompt" ? i18nText("auto.740838382392", {}, "ai-chat") : i18nText("auto.3c1388c4034f", {}, "ai-chat");
      return (
        <div key={phrase.id} className="s0-phrase-row">
          <button className="s0-phrase-main" type="button" onClick={() => insertPhrase(phrase, closePanelOnInsert)}>
            <span className="s0-phrase-kind" title={kindLabel} aria-label={kindLabel}><KindIcon size={16} /></span>
            <strong>{phrase.title}</strong>
            <small>{phrase.content}</small>
          </button>
          <div className="s0-phrase-actions">
            <button className="icon-button" type="button" title={i18nText("auto.437ef6805ddf", {}, "ai-chat")} aria-label={i18nText("auto.437ef6805ddf", {}, "ai-chat")} onClick={() => openEditPhraseDialog(phrase)}><Edit3 size={15} /></button>
            <button className="icon-button" type="button" title={i18nText("auto.b264adbbd828", {}, "ai-chat")} aria-label={i18nText("auto.b264adbbd828", {}, "ai-chat")} onClick={() => deletePhrase(phrase.id)}><Trash2 size={15} /></button>
          </div>
        </div>
      );
    });
  }

  async function savePhrase(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const title = String(form.get("title") || "").trim();
    const content = String(form.get("content") || "").trim();
    if (!title || !content) {
      toast.warning(i18nText("auto.f51153b03a23", {}, "ai-chat"));
      return;
    }
    const draft = {
      title,
      content,
      type: phraseDialogScope,
      kind: phraseKind,
      assistantId: phraseDialogScope === "assistant" ? activeAssistantId : undefined
    };
    try {
      if (editingPhraseId) {
        const phrase = unwrapAiChatResponse(await updateAiChatQuickPhrase({ quick_phrase_id: editingPhraseId }, localQuickPhraseToRequest(draft)));
        setQuickPhrases((current) => current.map((item) => (item.id === editingPhraseId ? apiQuickPhraseToLocal(phrase) : item)));
        toast.success(i18nText("auto.8c723972e75e", {}, "ai-chat"));
      } else {
        const phrase = unwrapAiChatResponse(await createAiChatQuickPhrase(localQuickPhraseToRequest(draft)));
        setQuickPhrases((current) => [...current, apiQuickPhraseToLocal(phrase)]);
        toast.success(i18nText("auto.4738288473a2", {}, "ai-chat"));
      }
      closePhraseDialog();
    } catch (error) {
      toast.error(editingPhraseId ? i18nText("auto.7d58d57061ad", {}, "ai-chat") : i18nText("auto.6832aefc5ae7", {}, "ai-chat"), error);
    }
  }

  function updateAssistantDraft<K extends keyof AssistantPreset>(key: K, value: AssistantPreset[K]) {
    setAssistants((current) => current.map((assistant) => {
      if (assistant.id !== activeAssistantId) return assistant;
      if (assistant.system && key === "name") return assistant;
      return { ...assistant, [key]: value };
    }));
  }

  function clearSuggestedModel(event: MouseEvent<HTMLElement>) {
    event.stopPropagation();
    updateAssistantDraft("suggestedModel", "");
    updateAssistantDraft("suggestModelWhenUsing", false);
  }

  function addAssistantParameter() {
    updateAssistantDraft("customParameters", [
      ...activeAssistant.customParameters,
      { id: makeId("param"), key: "", value: "", type: "string" }
    ]);
  }

  function updateAssistantParameter<K extends keyof CustomParameter>(parameterId: string, key: K, value: CustomParameter[K]) {
    updateAssistantDraft("customParameters", activeAssistant.customParameters.map((parameter) => (
      parameter.id === parameterId ? { ...parameter, [key]: value } : parameter
    )));
  }

  function deleteAssistantParameter(parameterId: string) {
    updateAssistantDraft("customParameters", activeAssistant.customParameters.filter((parameter) => parameter.id !== parameterId));
  }

  function openModelPicker(target: ModelPickerTarget) {
    setModelPickerTarget(target);
    setModelOpen(true);
  }

  function selectModel(model: ModelOption) {
    if (!isSelectableModel(model)) {
      toast.warning(i18nText("auto.4c8425b0678d", {}, "ai-chat"), model.healthReason || i18nText("auto.50d1aa181ede", {}, "ai-chat"));
      return;
    }
    if (modelPickerTarget === "assistant") {
      updateAssistantDraft("suggestedModel", model.name);
      updateAssistantDraft("suggestModelWhenUsing", true);
      toast.success(i18nText("auto.56d140333d15", {}, "ai-chat"), model.name);
    } else {
      setActiveModel(model.name);
      toast.success(i18nText("auto.9de0e52cac86", {}, "ai-chat"), model.name);
    }
    setModelOpen(false);
  }

  function createAssistant(name = i18nText("auto.c5a204bb49d4", {}, "ai-chat")) {
    const normalizedName = uniqueAssistantName(name, assistants);
    const id = makeId("assistant");
    setAssistants((current) => [
      ...current,
      {
        id,
        name: normalizedName,
        description: i18nText("auto.25d7922e766d", {}, "ai-chat"),
        icon: "New",
        system: false,
        suggestedModel: activeModel,
        suggestModelWhenUsing: true,
        prompt: "",
        temperature: 0.5,
        topP: 0.9,
        maxTokens: 4096,
        ...defaultAssistantModelSettings()
      }
    ]);
    setActiveAssistantId(id);
    setAssistantQuery("");
    setAssistantEditorMode("create");
    setAssistantTab("model");
    setAssistantEditOpen(true);
  }

  function toggleCapability(capability: ModelCapability) {
    setSelectedCapabilities((current) => current.includes(capability) ? current.filter((item) => item !== capability) : [...current, capability]);
  }

  function selectAssistant(assistantId: string) {
    setActiveAssistantId(assistantId);
    setAssistantOpen(false);
    setAssistantQuery("");
  }

  function openAssistantEditor(assistantId: string) {
    setActiveAssistantId(assistantId);
    setAssistantEditorMode("edit");
    setAssistantTab("model");
    setAssistantMenuId(null);
    setAssistantEditOpen(true);
  }

  async function confirmAssistantSettings() {
    const name = activeAssistant.name.trim();
    if (!name) {
      toast.warning(i18nText("auto.6b79f26869ec", {}, "ai-chat"));
      return;
    }
    const duplicated = assistants.some((assistant) => assistant.id !== activeAssistantId && assistant.name.trim().toLowerCase() === name.toLowerCase());
    if (duplicated) {
      toast.warning(i18nText("auto.780b0a351ad9", {}, "ai-chat"), i18nText("auto.5d90323c2bc6", {}, "ai-chat"));
      return;
    }
    try {
      if (assistantEditorMode === "create") {
        const created = unwrapAiChatResponse(await createAiChatAssistant(assistantPresetToRequest({ ...activeAssistant, name }, availableModels)));
        const preset = apiAssistantToPreset(created, availableModels);
        setAssistants((current) => current.map((assistant) => assistant.id === activeAssistantId ? preset : assistant));
        setActiveAssistantId(preset.id);
      } else {
        const updated = unwrapAiChatResponse(await updateAiChatAssistant({ assistant_id: activeAssistantId }, assistantPresetToRequest({ ...activeAssistant, name }, availableModels)));
        const preset = apiAssistantToPreset(updated, availableModels);
        setAssistants((current) => current.map((assistant) => assistant.id === activeAssistantId ? preset : assistant));
      }
      setAssistantEditOpen(false);
      setAssistantOpen(false);
      toast.success(assistantEditorMode === "create" ? i18nText("auto.f5aa49492a7e", {}, "ai-chat") : i18nText("auto.4e47dc8ac58d", {}, "ai-chat"));
    } catch (error) {
      toast.error(assistantEditorMode === "create" ? i18nText("auto.09fa222f4aaa", {}, "ai-chat") : i18nText("auto.8bf82b73b1ae", {}, "ai-chat"), error);
    }
  }

  async function deleteAssistant(assistantId: string) {
    const target = assistants.find((assistant) => assistant.id === assistantId);
    if (!target) return;
    if (target.system) {
      toast.warning(i18nText("auto.158c084f5eb1", {}, "ai-chat"));
      return;
    }
    try {
      await deleteAiChatAssistant({ assistant_id: assistantId });
      const nextAssistants = assistants.filter((assistant) => assistant.id !== assistantId);
      setAssistants(nextAssistants);
      if (activeAssistantId === assistantId) setActiveAssistantId(nextAssistants[0]?.id || "");
      setAssistantMenuId(null);
      toast.success(i18nText("auto.9abba12ee678", {}, "ai-chat"));
    } catch (error) {
      toast.error(i18nText("auto.65035988ae92", {}, "ai-chat"), error);
    }
  }

  return (
    <section className={pageStyles.root} onClick={() => { setContextMenu(null); setTopicMenu(null); }}>
      <div className={pageStyles.shell}>
        <header className={pageStyles.topbar}>
          <div className={pageStyles.topbarLeft}>
            <button className={pageStyles.assistantTrigger} type="button" onClick={() => setAssistantOpen(true)}>
              <span className={pageStyles.avatar}>{assistantInitial(activeAssistant.name)}</span>
              <strong className={pageStyles.assistantName}>{activeAssistant.name}</strong>
              <ChevronDown size={16} />
            </button>
            <button className={modelSelectorStyles.trigger} type="button" onClick={() => openModelPicker("chat")}>
              <Bot size={16} />
              <span className={modelSelectorStyles.triggerLabel}>{activeModel}</span>
              <span className={modelSelectorStyles.capabilityMini}>
                {activeModelOption.capabilities.slice(0, 3).map((capability) => {
                  const Icon = modelCapabilities[capability].icon;
                  return <span key={capability} title={modelCapabilityLabel(capability)}><Icon size={13} /></span>;
                })}
              </span>
            </button>
          </div>
          <div className={pageStyles.topicTitle}>
            {editingTitle ? (
              <input className={pageStyles.topicTitleInput} value={topicTitle} onChange={(event) => setTopicTitle(event.target.value)} onBlur={finishTopicTitleEdit} onKeyDown={(event) => { if (event.key === "Enter") finishTopicTitleEdit(); }} autoFocus />
            ) : (
              <button className={pageStyles.topicTitleButton} type="button" onClick={() => setEditingTitle(true)}>
                <strong className={pageStyles.topicTitleText}>{topicTitle}</strong>
                <Edit3 size={14} />
              </button>
            )}
          </div>
          <div className={pageStyles.topbarActions}>
            <button className="icon-button" type="button" title={i18nText("auto.99c3f5350753", {}, "ai-chat")} onClick={() => setHistoryOpen(true)}>
              <Clock3 size={18} />
            </button>
          </div>
        </header>

        <MessageList empty={!messages.length} emptyContent={i18nText("auto.db7ec2ffd56b", {}, "ai-chat")}>
          {messages.map((message) => {
            const isEditingMessage = editingMessageId === message.id;
            return (
              <MessageItem key={message.id} messageRole={message.role}>
                <div className={messageItemStyles.meta}>
                  {message.role === "assistant" ? <span>{message.model} · {message.assistantName}</span> : <span>{i18nText("auto.f75add12bdd2", {}, "ai-chat")}</span>}
                  <time>{message.createdAt}</time>
                  {message.version ? <button type="button" className={messageItemStyles.version} onClick={() => showPending(i18nText("auto.65aa974a8577", {}, "ai-chat"))}>v{message.version}</button> : null}
                </div>
                {isEditingMessage ? (
                  <textarea
                    className={messageItemStyles.edit}
                    value={messageEditDraft}
                    onChange={(event) => setMessageEditDraft(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Escape") cancelEditUserMessage();
                      if ((event.metaKey || event.ctrlKey) && event.key === "Enter") confirmEditUserMessage(message);
                    }}
                    autoFocus
                  />
                ) : (
                  <>
                    <div className={messageItemStyles.bubble} data-status={message.status} onContextMenu={(event) => openContextMenu(event, message)}>
                      {message.content}
                    </div>
                    {message.translationStatus ? (
                      <div className={messageItemStyles.translation} data-status={message.translationStatus}>
                        <div className={messageItemStyles.translationMeta}>
                          <Languages size={14} />
                          <span>{message.translationStatus === "translating" ? i18nText("auto.7efceba2483e", {}, "ai-chat") : `${message.translationModel} · ${message.translationTarget ? `${message.translationTarget} · ` : ""}${message.translatedAt}`}</span>
                        </div>
                        {message.translationStatus === "done" ? <p className={messageItemStyles.translationText}>{message.translationContent}</p> : null}
                      </div>
                    ) : null}
                  </>
                )}
                {message.role === "user" ? (
                  <div className={messageItemStyles.actions}>
                    {isEditingMessage ? (
                      <>
                        <button className="icon-button" type="button" title={i18nText("auto.60fb78ae5617", {}, "ai-chat")} aria-label={i18nText("auto.60fb78ae5617", {}, "ai-chat")} onClick={() => confirmEditUserMessage(message)} disabled={hasGenerating}><Check size={15} /></button>
                        <button className="icon-button" type="button" title={i18nText("auto.75a7e0b587ca", {}, "ai-chat")} aria-label={i18nText("auto.75a7e0b587ca", {}, "ai-chat")} onClick={cancelEditUserMessage}><X size={15} /></button>
                      </>
                    ) : (
                      <>
                        <button className="icon-button" type="button" title={i18nText("auto.f14b05d7abfa", {}, "ai-chat")} aria-label={i18nText("auto.f14b05d7abfa", {}, "ai-chat")} onClick={() => startEditUserMessage(message)} disabled={hasGenerating}><Edit3 size={15} /></button>
                        <button className="icon-button" type="button" title={i18nText("auto.6a8966dfbdcf", {}, "ai-chat")} aria-label={i18nText("auto.6a8966dfbdcf", {}, "ai-chat")} onClick={() => regenerateFromUserMessage(message)} disabled={hasGenerating}><RefreshCw size={15} /></button>
                      </>
                    )}
                  </div>
                ) : null}
                {message.role === "assistant" ? (
                  <div className={messageItemStyles.actions}>
                    {message.status === "generating" ? (
                      <button className="icon-button" type="button" title={i18nText("auto.044d2049a952", {}, "ai-chat")} aria-label={i18nText("auto.044d2049a952", {}, "ai-chat")} onClick={stopGeneration}><Square size={15} /></button>
                    ) : (
                      <>
                        <button className="icon-button" type="button" title={i18nText("auto.6a8966dfbdcf", {}, "ai-chat")} aria-label={i18nText("auto.6a8966dfbdcf", {}, "ai-chat")} onClick={() => regenerate(message)} disabled={hasGenerating}><RefreshCw size={15} /></button>
                        <button className="icon-button" type="button" title={i18nText("auto.7fe3f930f997", {}, "ai-chat")} aria-label={i18nText("auto.7fe3f930f997", {}, "ai-chat")} onClick={() => createBranchFrom(message)} disabled={hasGenerating}><GitBranch size={15} /></button>
                      </>
                    )}
                  </div>
                ) : null}
              </MessageItem>
            );
          })}
        </MessageList>

        <ChatComposer>
          {temporaryCommand ? <div className={chatComposerStyles.commandPill}><Sparkles size={14} /> {temporaryCommand}{i18nText("auto.2993b85ba64f", {}, "ai-chat")}<button className={chatComposerStyles.commandDismiss} type="button" onClick={() => setTemporaryCommand(null)}><X size={14} /></button></div> : null}
          <div className={chatComposerStyles.inputWrap} data-has-attachments={composerAttachments.length > 0}>
            {slashShortcutsEnabled && slashOpen ? (
              <div className={chatComposerStyles.slashMenu}>
                {slashCommands.map((command, index) => {
                  const Icon = command.icon;
                  return (
                    <button key={command.id} type="button" className={chatComposerStyles.slashOption} data-active={index === slashIndex} onMouseDown={(event) => event.preventDefault()} onClick={() => selectSlashCommand(command)}>
                      <Icon size={17} />
                      <span><strong className={chatComposerStyles.slashLabel}>{command.command}</strong><small className={chatComposerStyles.slashDescription}>{command.description}</small></span>
                      <em className={chatComposerStyles.slashHint}>{i18nText("auto.7847992ca061", {}, "ai-chat")}</em>
                    </button>
                  );
                })}
              </div>
            ) : null}
            <textarea
              className={chatComposerStyles.textarea}
              ref={inputRef}
              value={input}
              placeholder={slashShortcutsEnabled ? i18nText("auto.0377b4489408", {}, "ai-chat") : i18nText("auto.3db45790dabc", {}, "ai-chat")}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={handleInputKeyDown}
            />
            <AttachmentPreview attachments={composerAttachments} formatSize={formatAttachmentSize} onRemove={removeComposerAttachment} />
            <input
              ref={uploadInputRef}
              hidden
              type="file"
              multiple
              accept="image/jpeg,image/png,image/webp,image/bmp"
              onChange={(event) => {
                void handleMediaUpload(event.target.files);
                event.target.value = "";
              }}
            />
            <div className={chatComposerStyles.toolStrip}>
              <button className={chatComposerStyles.tool} type="button" title={i18nText("auto.5f669052ad64", {}, "ai-chat")} onClick={startNewTopic}><Plus size={17} /></button>
              <button className={chatComposerStyles.tool} data-state={canAttachVisualMedia ? "active" : "off"} type="button" title={canAttachVisualMedia ? i18nText("auto.dd6a1f5d9c42", {}, "ai-chat") : i18nText("auto.0fbdf487889f", {}, "ai-chat")} onClick={openMediaUpload}><Paperclip size={17} /></button>
              <button className={chatComposerStyles.tool} type="button" title={i18nText("auto.d119a11ef37b", {}, "ai-chat")} onClick={() => setQuickOpen(true)}><MessageCirclePlus size={17} /></button>
              <button
                className={chatComposerStyles.tool}
                data-state={translationModelOption ? "active" : "off"}
                type="button"
                title={inputTranslating ? i18nText("auto.e8d9af440ced", {}, "ai-chat") : translationModelOption ? i18nText("auto.cc3b3d12ccfc", {
                  value0: translationModelOption.name
                }, "ai-chat") : i18nText("auto.bc9dfa531125", {}, "ai-chat")}
                aria-label={inputTranslating ? i18nText("auto.e8d9af440ced", {}, "ai-chat") : translationModelOption ? i18nText("auto.cc3b3d12ccfc", {
                  value0: translationModelOption.name
                }, "ai-chat") : i18nText("auto.bc9dfa531125", {}, "ai-chat")}
                disabled={inputTranslating}
                onClick={() => translateComposerInput()}
              >
                <Languages size={17} />
              </button>
              <button className={chatComposerStyles.tool} type="button" title={toolbarExpanded ? i18nText("auto.dd6c7d4cd0d8", {}, "ai-chat") : i18nText("auto.bb7d46763f57", {}, "ai-chat")} onClick={() => setToolbarExpanded((current) => !current)}>
                {toolbarExpanded ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
              </button>
              {guideVisible ? <span className={chatComposerStyles.guide}>{i18nText("auto.0b456a1a5721", {}, "ai-chat")}</span> : null}
              {toolbarExpanded ? (
                <>
                  <button className={chatComposerStyles.tool} data-state="pending" type="button" title={i18nText("auto.7213e895cc99", {}, "ai-chat")} onClick={() => showPending()}><Plug size={17} /></button>
                  <button
                    className={chatComposerStyles.tool}
                    data-state={slashShortcutsEnabled ? "active" : "off"}
                    type="button"
                    title={slashShortcutsEnabled ? i18nText("auto.f72c029b8046", {}, "ai-chat") : i18nText("auto.d1074ca60a99", {}, "ai-chat")}
                    aria-label={slashShortcutsEnabled ? i18nText("auto.f72c029b8046", {}, "ai-chat") : i18nText("auto.d1074ca60a99", {}, "ai-chat")}
                    onClick={toggleSlashShortcuts}
                  >
                    {slashShortcutsEnabled ? <Keyboard size={17} /> : <KeyboardOff size={17} />}
                  </button>
                  <button className={chatComposerStyles.tool} data-state="pending" type="button" title={i18nText("auto.d647512c100f", {}, "ai-chat")} onClick={() => showPending()}><Star size={17} /></button>
                  <button className={chatComposerStyles.tool} type="button" title={i18nText("auto.f5276a1ce2d6", {}, "ai-chat")} aria-label={i18nText("auto.f5276a1ce2d6", {}, "ai-chat")} onClick={openExportConfirm}><Download size={17} /></button>
                </>
              ) : null}
            </div>
            <button
              className={`button primary ${chatComposerStyles.send}`}
              type="button"
              disabled={!canSendMessage}
              title={!hasSelectedModel ? i18nText("auto.cc9701af894d", {}, "ai-chat") : undefined}
              onClick={() => void sendMessage()}
            >
              <Send size={17} />{i18nText("auto.c0ae3257af7e", {}, "ai-chat")}</button>
          </div>
        </ChatComposer>
      </div>
      {contextMenu ? (
        <div className="s0-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => void copyMessage(contextMenu.message)}><Copy size={15} />{i18nText("auto.b2eb90778ebe", {}, "ai-chat")}</button>
          <button type="button" onClick={() => quoteMessage(contextMenu.message)}><Quote size={15} />{i18nText("auto.1577b46afafe", {}, "ai-chat")}</button>
          <button type="button" title={i18nText("auto.74c703f5a5d9", {}, "ai-chat")} onClick={() => showPending()} disabled><Archive size={15} />{i18nText("auto.8f398870214a", {}, "ai-chat")}</button>
          <button
            className={translationModelOption ? "" : "warning"}
            type="button"
            title={contextMenu.message.translationStatus || contextMenu.message.translationContent ? i18nText("auto.af10ce040c6a", {}, "ai-chat") : translationModelOption ? i18nText("auto.b2e48d33a131", {
              value0: translationModelOption.name
            }, "ai-chat") : i18nText("auto.bc9dfa531125", {}, "ai-chat")}
            onClick={() => translateMessage(contextMenu.message)}
          >
            <Languages size={15} /> {contextMenu.message.translationStatus || contextMenu.message.translationContent ? i18nText("auto.f8c7eb4e4eed", {}, "ai-chat") : i18nText("auto.781d900d78cb", {}, "ai-chat")}
          </button>
        </div>
      ) : null}
      {exportConfirmOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={closeExportConfirm}>
          <div className="settings-dialog s0-export-dialog" role="alertdialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head">
              <h3>{i18nText("auto.6a5c5743173f", {}, "ai-chat")}</h3>
              <button className="dialog-close" type="button" onClick={closeExportConfirm}><X size={18} /></button>
            </div>
            <p className="s0-export-copy">{i18nText("auto.7a4fd6e03830", {}, "ai-chat")}</p>
            <div className="s0-export-summary">
              <span><strong>{selectedTopic?.title || i18nText("auto.1f5ca0ac6077", {}, "ai-chat")}</strong><small>{i18nText("auto.7e0d46c4dc04", {}, "ai-chat")}</small></span>
              <span><strong>{selectedTopic?.messages.length ?? 0}</strong><small>{selectedTopic?.messages.length ? i18nText("auto.ff66338b2d3d", {}, "ai-chat") : i18nText("auto.1db029cc2463", {}, "ai-chat")}</small></span>
              <span><strong>JSON + Markdown</strong><small>{i18nText("auto.1092307eabfc", {}, "ai-chat")}</small></span>
            </div>
            {exportError ? <p className="s0-export-error">{exportError}</p> : null}
            <div className="form-actions">
              <button className="button" type="button" onClick={closeExportConfirm}>{i18nText("auto.75a7e0b587ca", {}, "ai-chat")}</button>
              <button className="button primary" type="button" onClick={confirmExportConversation}><Download size={16} />{i18nText("auto.8f7f850e5a2f", {}, "ai-chat")}</button>
            </div>
          </div>
        </div>
      ) : null}
      {modelOpen ? (
        <ModelSelector
          title={modelPickerTarget === "assistant" ? i18nText("auto.a6f7fbf1fc49", {}, "ai-chat") : i18nText("auto.5551133ef722", {}, "ai-chat")}
          onClose={() => setModelOpen(false)}
        >
            <label className={modelSelectorStyles.search}><Search size={16} /><input className={modelSelectorStyles.searchInput} value={modelQuery} onChange={(event) => setModelQuery(event.target.value)} placeholder={i18nText("auto.68dc08e4309b", {}, "ai-chat")} /></label>
            <div className={modelSelectorStyles.capabilityFilter}>
              {(Object.keys(modelCapabilities) as ModelCapability[]).map((capability) => {
                const Icon = modelCapabilities[capability].icon;
                return (
                  <button key={capability} className={modelSelectorStyles.capabilityFilterButton} data-active={selectedCapabilities.includes(capability)} type="button" onClick={() => toggleCapability(capability)} title={modelCapabilityLabel(capability)} aria-label={modelCapabilityLabel(capability)}>
                    <Icon size={16} />
                  </button>
                );
              })}
            </div>
            <div className={modelSelectorStyles.list}>
              {filteredModels.map((model) => (
                <button
                  key={model.id}
                  className={modelSelectorStyles.option}
                  data-active={model.name === selectedModelName}
                  data-health={isSelectableModel(model) ? undefined : "unhealthy"}
                  type="button"
                  disabled={!isSelectableModel(model)}
                  title={isSelectableModel(model) ? undefined : model.healthReason || i18nText("auto.4c8425b0678d", {}, "ai-chat")}
                  onClick={() => selectModel(model)}
                >
                  <span><strong className={modelSelectorStyles.optionName}>{model.name}</strong><small className={modelSelectorStyles.optionProvider}>{model.provider}{!isSelectableModel(model) ? ` · ${model.healthReason || i18nText("auto.2a20a6c33673", {}, "ai-chat")}` : ""}</small></span>
                  <span className={modelSelectorStyles.capabilityIcons}>
                    {model.capabilities.map((capability) => {
                      const Icon = modelCapabilities[capability].icon;
                      return <i className={modelSelectorStyles.capabilityIcon} key={capability} title={modelCapabilityLabel(capability)}><Icon size={15} /></i>;
                    })}
                  </span>
                </button>
              ))}
              {!filteredModels.length ? <div className={modelSelectorStyles.empty}>{availableModels.length ? i18nText("auto.b2ac6f801b4d", {}, "ai-chat") : i18nText("auto.aab88ad5c97e", {}, "ai-chat")}</div> : null}
            </div>
        </ModelSelector>
      ) : null}
      {quickOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setQuickOpen(false)}>
          <div className="settings-dialog s0-side-panel" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head">
              <h3>{i18nText("auto.d119a11ef37b", {}, "ai-chat")}</h3>
              <button className="dialog-close" type="button" onClick={() => setQuickOpen(false)}><X size={18} /></button>
            </div>
            <div className="s0-tabs">
              <button className={quickTab === "global" ? "active" : ""} type="button" onClick={() => setQuickTab("global")}>{i18nText("auto.773e2b0bf87e", {}, "ai-chat")}</button>
              <button className={quickTab === "assistant" ? "active" : ""} type="button" onClick={() => setQuickTab("assistant")}>{i18nText("auto.04881a940d2b", {}, "ai-chat")}</button>
            </div>
            <div className="s0-phrase-list">
              {renderPhraseRows(visibleQuickPhrases, true)}
              {!visibleQuickPhrases.length ? <div className="s0-empty-state">{i18nText("auto.46f1e7c82ec5", {}, "ai-chat")}</div> : null}
            </div>
            <div className="form-actions"><button className="button primary" type="button" onClick={() => openAddPhraseDialog(quickTab)}><Plus size={16} />{i18nText("auto.d65d87657444", {}, "ai-chat")}</button></div>
          </div>
        </div>
      ) : null}
      {addPhraseOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={closePhraseDialog}>
          <form className="settings-dialog provider-add-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()} onSubmit={savePhrase}>
            <div className="dialog-head"><h3>{editingPhrase ? i18nText("auto.437ef6805ddf", {}, "ai-chat") : i18nText("auto.d65d87657444", {}, "ai-chat")}</h3><button className="dialog-close" type="button" onClick={closePhraseDialog}><X size={18} /></button></div>
            <div className="settings-form legacy-native-controls">
              <div className="s0-tabs">
                <button className={phraseKind === "phrase" ? "active" : ""} type="button" onClick={() => setPhraseKind("phrase")}><MessageCirclePlus size={15} />{i18nText("auto.3c1388c4034f", {}, "ai-chat")}</button>
                <button className={phraseKind === "prompt" ? "active" : ""} type="button" onClick={() => setPhraseKind("prompt")}><Sparkles size={15} />{i18nText("auto.740838382392", {}, "ai-chat")}</button>
              </div>
              <label><span>{i18nText("auto.9ba1b6e02a1e", {}, "ai-chat")}</span><input name="title" maxLength={40} defaultValue={editingPhrase?.title || ""} required /></label>
              <label><span>{i18nText("auto.04c7a5a8a6de", {}, "ai-chat")}</span><textarea name="content" rows={5} defaultValue={editingPhrase?.content || ""} required /></label>
            </div>
            <div className="form-actions"><button className="button" type="button" onClick={closePhraseDialog}>{i18nText("auto.75a7e0b587ca", {}, "ai-chat")}</button><button className="button primary" type="submit">{i18nText("auto.877283f19038", {}, "ai-chat")}</button></div>
          </form>
        </div>
      ) : null}
      {historyOpen ? (
        <ChatSidebar title={i18nText("auto.4eee41dc671f", {}, "ai-chat")} onClose={() => setHistoryOpen(false)}>
            <div className={chatSidebarStyles.grid}>
              <aside className={chatSidebarStyles.sidebar}>
                <label className={chatSidebarStyles.search}><Search size={16} /><input className={chatSidebarStyles.searchInput} value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} placeholder={i18nText("auto.89b58be291b3", {}, "ai-chat")} /></label>
                <div className={chatSidebarStyles.section}>
                  <h4 className={chatSidebarStyles.sectionTitle}>{i18nText("auto.d4d737eb5794", {}, "ai-chat")}</h4>
                  <div className={chatSidebarStyles.topicList}>
                    {pinnedTopics.map((topic) => (
                      <div key={topic.id} className={chatSidebarStyles.topicRow} data-active={topic.id === historyPreviewTopic?.id} role="button" tabIndex={0} onClick={() => setHistoryPreviewTopicId(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") setHistoryPreviewTopicId(topic.id); }}>
                        <span className={chatSidebarStyles.topicSummary}>
                          {renamingTopicId === topic.id ? (
                            <input className={chatSidebarStyles.renameInput} value={renameDraft} onClick={(event) => event.stopPropagation()} onChange={(event) => setRenameDraft(event.target.value)} onBlur={() => confirmRenameTopic(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") confirmRenameTopic(topic.id); }} autoFocus />
                          ) : <strong className={chatSidebarStyles.topicTitle}>{topic.title}</strong>}
                          <small className={chatSidebarStyles.topicMeta}>{topic.lastActive} · {topic.model} · {topic.assistantName}</small>
                        </span>
                        <i className={chatSidebarStyles.topicAction} onClick={(event) => openTopicMenu(event, topic.id)}><MoreHorizontal size={15} /></i>
                      </div>
                    ))}
                    {!pinnedTopics.length ? <div className={chatSidebarStyles.empty}>{i18nText("auto.884f29b51445", {}, "ai-chat")}</div> : null}
                  </div>
                </div>
                <div className={chatSidebarStyles.section}>
                  <h4 className={chatSidebarStyles.sectionTitle}>{i18nText("auto.c2e4428c374c", {}, "ai-chat")}</h4>
                  <div className={chatSidebarStyles.topicList}>
                    {recentTopics.map((topic) => (
                      <div key={topic.id} className={chatSidebarStyles.topicRow} data-active={topic.id === historyPreviewTopic?.id} role="button" tabIndex={0} onClick={() => setHistoryPreviewTopicId(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") setHistoryPreviewTopicId(topic.id); }}>
                        <span className={chatSidebarStyles.topicSummary}>
                          {renamingTopicId === topic.id ? (
                            <input className={chatSidebarStyles.renameInput} value={renameDraft} onClick={(event) => event.stopPropagation()} onChange={(event) => setRenameDraft(event.target.value)} onBlur={() => confirmRenameTopic(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") confirmRenameTopic(topic.id); }} autoFocus />
                          ) : <strong className={chatSidebarStyles.topicTitle}>{topic.title}</strong>}
                          <small className={chatSidebarStyles.topicMeta}>{topic.lastActive} · {topic.model} · {topic.assistantName}</small>
                        </span>
                        <i className={chatSidebarStyles.topicAction} onClick={(event) => openTopicMenu(event, topic.id)}><MoreHorizontal size={15} /></i>
                      </div>
                    ))}
                    {!recentTopics.length ? <div className={chatSidebarStyles.empty}>{i18nText("auto.37ac9476b343", {}, "ai-chat")}</div> : null}
                  </div>
                </div>
              </aside>
              <section className={chatSidebarStyles.preview}>
                {historyPreviewTopic ? (
                  <>
                    <h4 className={chatSidebarStyles.previewTitle}>{historyPreviewTopic.title}</h4>
                    <div className={chatSidebarStyles.previewList}>
                      {historyPreviewTopic.messages.map((message) => (
                        <div key={message.id} className={chatSidebarStyles.historyMessage} data-role={message.role}>
                          <div className={chatSidebarStyles.messageMeta}>
                            {message.role === "assistant" ? <span>{message.model} · {message.assistantName}</span> : <span>{i18nText("auto.f75add12bdd2", {}, "ai-chat")}</span>}
                            <time>{message.createdAt}</time>
                          </div>
                          <div className={chatSidebarStyles.messageBubble}>{message.content}</div>
                          {message.role === "assistant" ? (
                            <div className={chatSidebarStyles.messageActions}>
                              <button
                                className={`icon-button ${chatSidebarStyles.continueButton}`}
                                type="button"
                                title={lastAssistantMessageIndex(historyPreviewTopic.messages) === historyPreviewTopic.messages.findIndex((item) => item.id === message.id) ? i18nText("auto.05e1c70b0108", {}, "ai-chat") : i18nText("auto.44e61909a786", {}, "ai-chat")}
                                aria-label={lastAssistantMessageIndex(historyPreviewTopic.messages) === historyPreviewTopic.messages.findIndex((item) => item.id === message.id) ? i18nText("auto.05e1c70b0108", {}, "ai-chat") : i18nText("auto.44e61909a786", {}, "ai-chat")}
                                onClick={() => createBranchFromTopic(historyPreviewTopic, message)}
                              >
                                {lastAssistantMessageIndex(historyPreviewTopic.messages) === historyPreviewTopic.messages.findIndex((item) => item.id === message.id) ? <Send size={15} /> : <GitBranch size={15} />}
                              </button>
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>
                  </>
                ) : <div className={chatSidebarStyles.empty}>{i18nText("auto.c8698c500032", {}, "ai-chat")}</div>}
              </section>
            </div>
        </ChatSidebar>
      ) : null}
      {topicMenu && topicMenuTarget ? (
        <div className={chatSidebarStyles.menu} style={{ left: topicMenu.x, top: topicMenu.y }} onClick={(event) => event.stopPropagation()}>
          <button className={chatSidebarStyles.menuButton} type="button" onClick={() => toggleTopicPinned(topicMenuTarget.id)}>
            {topicMenuTarget.pinned ? <PinOff size={14} /> : <Pin size={14} />}
            {topicMenuTarget.pinned ? i18nText("auto.e73f00779c72", {}, "ai-chat") : i18nText("auto.d4d737eb5794", {}, "ai-chat")}
          </button>
          <button className={chatSidebarStyles.menuButton} type="button" onClick={() => startRenameTopic(topicMenuTarget)}>
            <Edit3 size={14} />{i18nText("auto.48b0bcffa71a", {}, "ai-chat")}</button>
          <button className={chatSidebarStyles.menuButton} type="button" onClick={() => deleteTopic(topicMenuTarget.id)}>
            <Trash2 size={14} />{i18nText("auto.b264adbbd828", {}, "ai-chat")}</button>
        </div>
      ) : null}
      {assistantOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setAssistantOpen(false)}>
          <div className="settings-dialog s0-assistant-picker" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head"><h3>{i18nText("auto.c74321d65b20", {}, "ai-chat")}</h3><button className="dialog-close" type="button" onClick={() => setAssistantOpen(false)}><X size={18} /></button></div>
            <label className="s0-search"><Search size={16} /><input value={assistantQuery} onChange={(event) => setAssistantQuery(event.target.value)} placeholder={i18nText("auto.b42ab4b1d6c5", {}, "ai-chat")} autoFocus /></label>
            <div className="s0-assistant-pick-list">
              {assistantMatches.map((assistant) => (
                <div key={assistant.id} className={`s0-assistant-row ${assistant.id === activeAssistantId ? "active" : ""}`} role="button" tabIndex={0} onClick={() => selectAssistant(assistant.id)} onKeyDown={(event) => { if (event.key === "Enter") selectAssistant(assistant.id); }}>
                  <span className="s0-avatar">{assistantInitial(assistant.name)}</span>
                  <strong>{assistant.name}</strong>
                  {assistant.system ? <span className="s0-badge system">{i18nText("auto.57fc7182fc1d", {}, "ai-chat")}</span> : null}
                  <span className="s0-row-spacer" />
                  <span className="s0-assistant-actions">
                    <span className="s0-more" title={i18nText("auto.6662cb1c289b", {}, "ai-chat")} onClick={(event) => { event.stopPropagation(); setAssistantMenuId((current) => current === assistant.id ? null : assistant.id); }}><MoreHorizontal size={17} /></span>
                    {assistantMenuId === assistant.id ? (
                      <span className="s0-assistant-menu" onClick={(event) => event.stopPropagation()}>
                        <button type="button" onClick={() => openAssistantEditor(assistant.id)}><Edit3 size={14} />{i18nText("auto.437ef6805ddf", {}, "ai-chat")}</button>
                        <button type="button" disabled={assistant.system} title={assistant.system ? i18nText("auto.158c084f5eb1", {}, "ai-chat") : i18nText("auto.1ecc8030e9d2", {}, "ai-chat")} onClick={() => deleteAssistant(assistant.id)}><Trash2 size={14} />{i18nText("auto.b264adbbd828", {}, "ai-chat")}</button>
                      </span>
                    ) : null}
                  </span>
                </div>
              ))}
              {canCreateAssistantFromQuery ? (
                <button className="new" type="button" onClick={() => createAssistant(assistantQuery.trim())}>
                  <span className="s0-avatar">{assistantInitial(assistantQuery)}</span>
                  <strong>{assistantQuery.trim()}</strong>
                  <span className="s0-badge new">{i18nText("auto.afa5c9ef4773", {}, "ai-chat")}</span>
                </button>
              ) : null}
              {!assistantMatches.length && !canCreateAssistantFromQuery ? <div className="s0-empty-state">{i18nText("auto.6f265c8e7c26", {}, "ai-chat")}</div> : null}
            </div>
          </div>
        </div>
      ) : null}
      {assistantEditOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setAssistantEditOpen(false)}>
          <div className="settings-dialog wide s0-assistant-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head"><h3>{assistantEditorMode === "create" ? i18nText("auto.c5a204bb49d4", {}, "ai-chat") : i18nText("auto.cd1022aae646", {}, "ai-chat")}</h3><button className="dialog-close" type="button" onClick={() => setAssistantEditOpen(false)}><X size={18} /></button></div>
            <section>
              <div className="s0-tabs">
                <button className={assistantTab === "model" ? "active" : ""} type="button" onClick={() => setAssistantTab("model")}>{i18nText("auto.e3f8626a9240", {}, "ai-chat")}</button>
                <button className={assistantTab === "prompt" ? "active" : ""} type="button" onClick={() => setAssistantTab("prompt")}>{i18nText("auto.740838382392", {}, "ai-chat")}</button>
                <button className={assistantTab === "phrase" ? "active" : ""} type="button" onClick={() => setAssistantTab("phrase")}>{i18nText("auto.3c1388c4034f", {}, "ai-chat")}</button>
                <button className={assistantTab === "mcp" ? "active" : ""} type="button" onClick={() => setAssistantTab("mcp")}>{i18nText("auto.a20a92dd68c9", {}, "ai-chat")}</button>
              </div>
              {assistantTab === "model" ? (
                <div className="settings-form legacy-native-controls two-column">
                  <label><span>{i18nText("auto.6808c5daed1e", {}, "ai-chat")}</span><input value={activeAssistant.name} readOnly={activeAssistant.system} onChange={(event) => updateAssistantDraft("name", event.target.value)} /></label>
                  <label className="span-two">
                    <span>{i18nText("auto.935d94f9ceac", {}, "ai-chat")}</span>
                    <div className="s0-suggested-model-field">
                      <button className={`s0-suggested-model-button ${suggestedModelOption ? "" : "empty"}`} type="button" onClick={() => openModelPicker("assistant")}>
                        {suggestedModelOption ? (
                          <>
                            <span>
                              <strong>{suggestedModelOption.name}</strong>
                              <small>{suggestedModelOption.provider}</small>
                            </span>
                            <span className="s0-capability-icons">
                              {suggestedModelOption.capabilities.map((capability) => {
                                const Icon = modelCapabilities[capability].icon;
                                return <i key={capability} title={modelCapabilityLabel(capability)}><Icon size={15} /></i>;
                              })}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>
                              <strong>{i18nText("auto.353ea633d6b9", {}, "ai-chat")}</strong>
                              <small>{i18nText("auto.81501b720158", {}, "ai-chat")}</small>
                            </span>
                            <Plus size={16} />
                          </>
                        )}
                      </button>
                      {suggestedModelOption ? <button className="icon-button s0-clear-suggested" type="button" title={i18nText("auto.2124872952ab", {}, "ai-chat")} aria-label={i18nText("auto.2124872952ab", {}, "ai-chat")} onClick={clearSuggestedModel}><X size={15} /></button> : null}
                    </div>
                  </label>
                  <label className="s0-checkbox-row span-two">
                    <input
                      type="checkbox"
                      checked={Boolean(suggestedModelOption) && activeAssistant.suggestModelWhenUsing}
                      disabled={!suggestedModelOption}
                      onChange={(event) => updateAssistantDraft("suggestModelWhenUsing", event.target.checked)}
                    />
                    <span>{i18nText("auto.2cbe684afeb4", {}, "ai-chat")}</span>
                  </label>
                  <label><span>{i18nText("auto.a0d5c7aca616", {}, "ai-chat")}</span><input type="number" min="1" max="200" value={activeAssistant.contextSize} onChange={(event) => updateAssistantDraft("contextSize", Number(event.target.value))} /></label>
                  <label className="s0-checkbox-row">
                    <input type="checkbox" checked={activeAssistant.streamOutput} onChange={(event) => updateAssistantDraft("streamOutput", event.target.checked)} />
                    <span>{i18nText("auto.bf52bb2bad5a", {}, "ai-chat")}</span>
                  </label>
                  <label className="span-two">
                    <span>{i18nText("auto.51c449f4805a", {}, "ai-chat")}</span>
                    <div className="s0-segmented-control">
                      <button className={activeAssistant.toolCallMode === "function" ? "active" : ""} type="button" onClick={() => updateAssistantDraft("toolCallMode", "function")}>{i18nText("auto.50e0474969ca", {}, "ai-chat")}</button>
                      <button className={activeAssistant.toolCallMode === "prompt" ? "active" : ""} type="button" onClick={() => updateAssistantDraft("toolCallMode", "prompt")}>{i18nText("auto.740838382392", {}, "ai-chat")}</button>
                    </div>
                  </label>
                  <label className="s0-checkbox-row">
                    <input type="checkbox" checked={activeAssistant.limitToolCalls} onChange={(event) => updateAssistantDraft("limitToolCalls", event.target.checked)} />
                    <span>{i18nText("auto.39a1f063ebf8", {}, "ai-chat")}</span>
                  </label>
                  <label>
                    <span>{i18nText("auto.e5973197a0ac", {}, "ai-chat")}</span>
                    <input type="number" min="1" max="200" value={activeAssistant.maxToolCalls} disabled={!activeAssistant.limitToolCalls} onChange={(event) => updateAssistantDraft("maxToolCalls", Number(event.target.value) || 20)} />
                  </label>
                  <label><span>{i18nText("auto.998fcc168e37", {}, "ai-chat")}{activeAssistant.temperature}</span><input type="range" min="0" max="1" step="0.05" value={activeAssistant.temperature} onChange={(event) => updateAssistantDraft("temperature", Number(event.target.value))} /></label>
                  <label><span>Top P {activeAssistant.topP}</span><input type="range" min="0" max="1" step="0.05" value={activeAssistant.topP} onChange={(event) => updateAssistantDraft("topP", Number(event.target.value))} /></label>
                  <label><span>{i18nText("auto.64a582f7fbfe", {}, "ai-chat")}</span><input type="number" min="512" max="16000" step="256" value={activeAssistant.maxTokens} onChange={(event) => updateAssistantDraft("maxTokens", Number(event.target.value))} /></label>
                  <div className="s0-parameter-editor span-two">
                    <div className="s0-parameter-head">
                      <span>{i18nText("auto.644e01269fca", {}, "ai-chat")}</span>
                      <button className="button" type="button" onClick={addAssistantParameter}><Plus size={15} />{i18nText("auto.357f5adfb743", {}, "ai-chat")}</button>
                    </div>
                    {activeAssistant.customParameters.length ? (
                      <div className="s0-parameter-table">
                        {activeAssistant.customParameters.map((parameter) => (
                          <div className="s0-parameter-row" key={parameter.id}>
                            <input aria-label={i18nText("auto.3fd0606df6bc", {}, "ai-chat")} placeholder={i18nText("auto.3fd0606df6bc", {}, "ai-chat")} value={parameter.key} onChange={(event) => updateAssistantParameter(parameter.id, "key", event.target.value)} />
                            <select aria-label={i18nText("auto.a2a10b49b89b", {}, "ai-chat")} value={parameter.type} onChange={(event) => updateAssistantParameter(parameter.id, "type", event.target.value as CustomParameterType)}>
                              <option value="string">{i18nText("auto.c333ac849d43", {}, "ai-chat")}</option>
                              <option value="number">{i18nText("auto.719b2b2c9af4", {}, "ai-chat")}</option>
                              <option value="boolean">{i18nText("auto.c9f95f719d27", {}, "ai-chat")}</option>
                            </select>
                            <input aria-label={i18nText("auto.db90620bec6c", {}, "ai-chat")} placeholder={i18nText("auto.db90620bec6c", {}, "ai-chat")} value={parameter.value} onChange={(event) => updateAssistantParameter(parameter.id, "value", event.target.value)} />
                            <button className="icon-button" type="button" title={i18nText("auto.c0bc40faa44b", {}, "ai-chat")} aria-label={i18nText("auto.c0bc40faa44b", {}, "ai-chat")} onClick={() => deleteAssistantParameter(parameter.id)}><Trash2 size={15} /></button>
                          </div>
                        ))}
                      </div>
                    ) : <div className="s0-empty-state">{i18nText("auto.ec9baed6b74d", {}, "ai-chat")}</div>}
                  </div>
                </div>
              ) : null}
              {assistantTab === "prompt" ? (
                <div className="settings-form legacy-native-controls">
                  <label><span>{i18nText("auto.5e7f88c4c64d", {}, "ai-chat")}</span><textarea rows={10} value={activeAssistant.prompt} onChange={(event) => updateAssistantDraft("prompt", event.target.value)} /></label>
                </div>
              ) : null}
              {assistantTab === "phrase" ? (
                <div className="s0-assistant-phrase-panel">
                  <div className="s0-phrase-list">
                    {renderPhraseRows(visibleAssistantPhrases, false)}
                    {!visibleAssistantPhrases.length ? <div className="s0-empty-state">{i18nText("auto.46f1e7c82ec5", {}, "ai-chat")}</div> : null}
                  </div>
                  <div className="form-actions"><button className="button primary" type="button" onClick={() => openAddPhraseDialog("assistant")}><Plus size={16} />{i18nText("auto.d65d87657444", {}, "ai-chat")}</button></div>
                </div>
              ) : null}
              {assistantTab === "mcp" ? (
                <div className="s0-mcp-options" role="radiogroup" aria-label={i18nText("auto.a20a92dd68c9", {}, "ai-chat")}>
                  <button className="active" type="button"><Plug size={16} />{i18nText("auto.0d5b05a2df07", {}, "ai-chat")}</button>
                  <button type="button" disabled title={i18nText("auto.bd45ca363c06", {}, "ai-chat")}><Sparkles size={16} />{i18nText("auto.b0ac0af1f34d", {}, "ai-chat")}</button>
                  <button type="button" disabled title={i18nText("auto.bd45ca363c06", {}, "ai-chat")}><Settings size={16} />{i18nText("auto.956e0d44692c", {}, "ai-chat")}</button>
                </div>
              ) : null}
            </section>
            <div className="form-actions s0-assistant-dialog-actions">
              {assistantEditorMode === "edit" && assistantTab === "model" ? (
                <button className="button" type="button" onClick={() => toast.info(i18nText("auto.e23612a919b0", {}, "ai-chat"))}>{i18nText("auto.a8efaf7f279b", {}, "ai-chat")}</button>
              ) : <span />}
              <button className="button primary" type="button" onClick={confirmAssistantSettings}>{i18nText("auto.60fb78ae5617", {}, "ai-chat")}</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

export const AIChat = AIChatPage;

function isSelectableModel(model: ModelOption) {
  return model.healthStatus !== "unhealthy";
}

function getSystemLanguageLabel() {
  const language = (document.documentElement.lang || navigator.language || "zh-CN").toLowerCase();
  if (language.startsWith("en")) return "English";
  if (language.startsWith("ja")) return i18nText("auto.a65187bcfb8a", {}, "ai-chat");
  if (language.startsWith("ko")) return "한국어";
  return i18nText("auto.36358aa7615a", {}, "ai-chat");
}
