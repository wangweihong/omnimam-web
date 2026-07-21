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
import "./AIChat.css";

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

const modelCapabilities: Record<ModelCapability, { label: string; icon: typeof Brain }> = {
  reasoning: { label: "推理", icon: Brain },
  vision: { label: "视觉", icon: Eye },
  image: { label: "图像", icon: Image },
  code: { label: "代码", icon: Code2 }
};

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

const slashCommands = [
  { id: "translate", command: "/翻译", label: "翻译", description: "临时调用翻译助手", assistantId: "translator", icon: Languages },
  { id: "summary", command: "/总结", label: "总结", description: "提炼重点和行动项", assistantId: "general", icon: Sparkles },
  { id: "code", command: "/解释代码", label: "解释代码", description: "临时调用代码解释助手", assistantId: "code", icon: Wand2 }
];

function apiAssistantToPreset(assistant: ApiAssistant, models: ModelOption[]): AssistantPreset {
  const runtime = assistant.runtime_config || {};
  return {
    id: assistant.id,
    name: assistant.name,
    description: assistant.system ? "系统助手" : "用户自定义预设",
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
  const assistantName = snapshotLabel(message.assistant_snapshot, "助手");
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
  const assistantName = topic.assistant?.name || assistants.find((assistant) => assistant.id === topic.assistant_id)?.name || assistants[0]?.name || "助手";
  return {
    id: topic.id,
    title: topic.title,
    lastActive: topic.last_active_at ? new Date(topic.last_active_at).toLocaleString("zh-CN") : "刚刚",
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
    reader.onerror = () => reject(reader.error || new Error("读取图片失败"));
    reader.readAsDataURL(file);
  });
}

function nowLabel() {
  return new Intl.DateTimeFormat("zh-CN", { hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date());
}

function makeId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function uniqueAssistantName(name: string, assistants: AssistantPreset[]) {
  const base = name.trim() || "新建助手";
  const names = new Set(assistants.map((assistant) => assistant.name.trim().toLowerCase()));
  if (!names.has(base.toLowerCase())) return base;
  let index = 2;
  while (names.has(`${base} ${index}`.toLowerCase())) index += 1;
  return `${base} ${index}`;
}

function assistantInitial(name: string) {
  const trimmed = name.trim();
  if (!trimmed) return "助";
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
    `# ${topic.title || "未命名对话"}`,
    "",
    `- Topic ID: ${topic.id}`,
    `- Model: ${topic.model}`,
    `- Assistant: ${topic.assistantName}`,
    `- Exported At: ${exportedAt}`,
    `- Messages: ${topic.messages.length}`,
    ""
  ];

  topic.messages.forEach((message, index) => {
    const speaker = message.role === "user" ? "你" : message.assistantName || "助手";
    lines.push(`## ${index + 1}. ${speaker}`);
    lines.push(`- Role: ${message.role}`);
    lines.push(`- Created At: ${message.createdAt}`);
    if (message.model) lines.push(`- Model: ${message.model}`);
    if (message.version) lines.push(`- Version: v${message.version}`);
    if (message.status) lines.push(`- Status: ${message.status}`);
    lines.push("", message.content || "（空消息）", "");
  });

  if (!topic.messages.length) lines.push("当前对话暂无消息。", "");
  return lines.join("\n");
}

function lastAssistantMessageIndex(messages: ChatMessage[]) {
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    if (messages[index].role === "assistant") return index;
  }
  return -1;
}

export function AIChat({ canWrite }: { canWrite: boolean }) {
  const toast = useToast();
  const location = useLocation();
  const [assistants, setAssistants] = useState<AssistantPreset[]>([]);
  const [activeAssistantId, setActiveAssistantId] = useState("");
  const [activeModel, setActiveModel] = useState("");
  const [topicTitle, setTopicTitle] = useState("未命名新话题");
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
    name: "助手",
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
  const fallbackModel: ModelOption = { id: "", name: "未选择模型", provider: "OmniMAM", capabilities: [] };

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
        setTopicTitle("未命名新话题");
        setMessages([]);
        setActiveModel(nextModels.find(isSelectableModel)?.name || "");
        setActiveAssistantId(nextAssistants[0]?.id || "");
      }
    } catch (error) {
      toast.error("加载 AI 聊天失败", error);
    }
  }

  function updateTopicState(topicId: string, update: (topic: TopicSummary) => TopicSummary) {
    setTopics((current) => current.map((topic) => (topic.id === topicId ? update({ ...topic, messages: topic.messages.map((message) => ({ ...message })) }) : topic)));
    if (topicId === selectedTopicId) {
      setMessages((current) => {
        const syntheticTopic: TopicSummary = {
          id: topicId,
          title: topicTitle,
          lastActive: "刚刚",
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
      title: topicTitle.trim() || "未命名新话题",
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
      return { ...topic, lastActive: "刚刚", messages: nextMessages };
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

  function showPending(title = "功能开发中") {
    toast.info(title, "当前正式切片暂未开放该能力。");
  }

  function toggleSlashShortcuts() {
    if (slashShortcutsEnabled) {
      setSlashShortcutsEnabled(false);
      setSlashOpen(false);
      setSlashIndex(0);
      toast.info("快捷键功能已关闭", "行首输入 / 将不再打开命令菜单，可在工具栏重新开启。");
      return;
    }
    setSlashShortcutsEnabled(true);
    toast.success("快捷键功能已开启", "行首输入 / 可预览命令。");
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }

  function showMissingTranslationModel() {
    toast.warning("未设置默认翻译模型", "请前往模型管理 > 默认模型 > 翻译模型设置。");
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
    return `已附加 ${attachments.length} 个媒体：${names}`;
  }

  function openMediaUpload() {
    if (!canAttachVisualMedia) {
      toast.warning("当前模型不支持图像或视觉能力", `${activeModelOption.name} 未声明 vision/image capability。`);
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return;
    }
    uploadInputRef.current?.click();
  }

  async function handleMediaUpload(files: FileList | null) {
    const allowedTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/bmp"]);
    const selectedFiles = Array.from(files || []).filter((file) => allowedTypes.has(file.type));
    if (!selectedFiles.length) {
      toast.warning("请选择支持的图片", "支持 jpg、png、webp、bmp。");
      return;
    }
    const oversized = selectedFiles.find((file) => file.size > 5 * 1024 * 1024);
    if (oversized) {
      toast.warning("图片超过 5MB", `${oversized.name} 超过单张图片大小限制。`);
      return;
    }
    try {
      const nextAttachments = await Promise.all(selectedFiles.map(readImageAttachment));
      setComposerAttachments((current) => [...current, ...nextAttachments]);
      toast.success("已添加图片", attachmentSummary(nextAttachments));
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      toast.error("读取图片失败", error);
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
      toast.warning("默认翻译模型异常", translationModelOption.healthReason || "请先在模型管理中检测并恢复模型连接。");
      return null;
    }
    return translationModelOption;
  }

  async function translateComposerInput(source = input) {
    const model = getTranslationModelOrWarn();
    if (!model) return;
    const content = source.trim();
    if (!content) {
      toast.warning("请输入需要翻译的内容");
      window.setTimeout(() => inputRef.current?.focus(), 0);
      return;
    }
    if (inputTranslating) return;
    if (composerTranslation && input === composerTranslation.translatedContent) {
      setInput(composerTranslation.originalContent);
      setComposerTranslation(null);
      toast.info("已恢复原文");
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
      toast.success("已翻译输入内容", `${model.name} · ${targetLanguage}`);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      setInputTranslating(false);
      toast.error("翻译输入内容失败", error);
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
      toast.info("已取消译文");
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
      toast.success("已翻译对话内容", `${model.name} · ${targetLanguage}`);
    } catch (error) {
      updateTopicState(selectedTopic.id, (topic) => ({
        ...topic,
        messages: topic.messages.map((item) => (
          item.id === message.id ? { ...item, translationStatus: undefined, translationContent: undefined } : item
        ))
      }));
      toast.error("翻译对话内容失败", error);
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
      setExportError("当前没有可导出的对话。");
      toast.warning("没有可导出的对话");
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
      toast.success("已导出当前对话", `${selectedTopic.messages.length} 条消息已打包下载。`);
    } catch (error) {
      setExportError("导出失败，请重试。");
      toast.error("导出失败", error);
    }
  }

  async function finishTopicTitleEdit() {
    setEditingTitle(false);
    const title = topicTitle.trim() || "未命名新话题";
    setTopicTitle(title);
    if (selectedTopicId) {
      try {
        unwrapAiChatResponse(await updateAiChatTopic({ topic_id: selectedTopicId }, { title }));
        updateTopicState(selectedTopicId, (topic) => ({ ...topic, title }));
      } catch (error) {
        toast.error("重命名话题失败", error);
      }
    }
  }

  async function startNewTopic() {
    if (!canWrite) return;
    try {
      const topic = unwrapAiChatResponse(await createAiChatTopic({
        title: "未命名新话题",
        assistant_id: activeAssistant.id || undefined,
        model_id: modelIdFromName(availableModels, activeModel)
      }));
      const newTopic = apiTopicToSummary(topic, [], availableModels, assistants);
      setTopics((current) => [newTopic, ...current]);
      setTopicTitle(newTopic.title);
      setMessages([]);
      setSelectedTopicId(newTopic.id);
      setHistoryPreviewTopicId(newTopic.id);
      toast.success("已创建新话题");
    } catch (error) {
      toast.error("创建新话题失败", error);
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
      if (shouldOpenSlash) toast.info("快捷键功能已关闭", "可通过输入框工具栏重新开启快捷键。");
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
    toast.info("斜杠命令功能开发中", `${command.command} 已作为本次请求的临时助手预览。`);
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
        assistantName: command ? `${assistantForRun.name}（临时）` : assistantForRun.name,
        version: 1,
        status: "generating"
      };
      updateTopicState(topic.id, (current) => ({
        ...current,
        model: activeModel,
        assistantName: assistantForRun.name,
        lastActive: "刚刚",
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
      toast.success("回复已生成", "AI 聊天消息已完成。");
    } catch (error) {
      setInput(content);
      setComposerAttachments(attachments);
      setPendingRuns((current) => current.filter((run) => run.topicId !== selectedTopicId));
      toast.error("发送失败", error);
    }
  }

  async function stopGeneration() {
    if (!currentPendingRun?.generationId) {
      toast.info("暂无运行中的生成");
      return;
    }
    try {
      unwrapAiChatResponse(await stopAiChatGeneration({ generation_id: currentPendingRun.generationId }));
      setPendingRuns((current) => current.filter((run) => run.id !== currentPendingRun.id));
      await refreshTopic(selectedTopicId);
      toast.warning("已停止生成");
    } catch (error) {
      toast.error("停止生成失败", error);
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
      toast.success("已重新生成");
    } catch (error) {
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      toast.error("重新生成失败", error);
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
      toast.warning("消息内容不能为空");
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
      toast.success("已编辑并重新生成");
    } catch (error) {
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      toast.error("编辑后重新生成失败", error);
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
      toast.success("已重新生成");
    } catch (error) {
      setPendingRuns((current) => current.filter((run) => run.id !== runId));
      toast.error("重新生成失败", error);
    }
  }

  async function createBranchFrom(message: ChatMessage) {
    try {
      const topic = unwrapAiChatResponse(await branchAiChatMessage({ message_id: message.id }));
      await loadWorkspace(topic.id);
      toast.success("已创建新分支", topic.title);
    } catch (error) {
      toast.error("创建分支失败", error);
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
        setTopicTitle(fallback?.title || "未命名新话题");
        setMessages(fallback?.messages || []);
      }
      setTopicMenu(null);
      toast.success("已删除话题");
    } catch (error) {
      toast.error("删除话题失败", error);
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
      toast.error("重命名话题失败", error);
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
      toast.error("更新置顶失败", error);
    }
  }

  function openContextMenu(event: MouseEvent<HTMLDivElement>, message: ChatMessage) {
    event.preventDefault();
    setContextMenu({ x: event.clientX, y: event.clientY, message });
  }

  async function copyMessage(message: ChatMessage) {
    await navigator.clipboard.writeText(message.content);
    toast.success("已复制");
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
      toast.success("已删除");
    } catch (error) {
      toast.error("删除短语失败", error);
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
      const kindLabel = phrase.kind === "prompt" ? "提示词" : "短语";
      return (
        <div key={phrase.id} className="s0-phrase-row">
          <button className="s0-phrase-main" type="button" onClick={() => insertPhrase(phrase, closePanelOnInsert)}>
            <span className="s0-phrase-kind" title={kindLabel} aria-label={kindLabel}><KindIcon size={16} /></span>
            <strong>{phrase.title}</strong>
            <small>{phrase.content}</small>
          </button>
          <div className="s0-phrase-actions">
            <button className="icon-button" type="button" title="编辑" aria-label="编辑" onClick={() => openEditPhraseDialog(phrase)}><Edit3 size={15} /></button>
            <button className="icon-button" type="button" title="删除" aria-label="删除" onClick={() => deletePhrase(phrase.id)}><Trash2 size={15} /></button>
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
      toast.warning("请填写标题和内容");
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
        toast.success("已保存");
      } else {
        const phrase = unwrapAiChatResponse(await createAiChatQuickPhrase(localQuickPhraseToRequest(draft)));
        setQuickPhrases((current) => [...current, apiQuickPhraseToLocal(phrase)]);
        toast.success("已添加");
      }
      closePhraseDialog();
    } catch (error) {
      toast.error(editingPhraseId ? "保存短语失败" : "添加短语失败", error);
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
      toast.warning("模型当前不可用", model.healthReason || "请先在模型管理中检测并恢复模型连接。");
      return;
    }
    if (modelPickerTarget === "assistant") {
      updateAssistantDraft("suggestedModel", model.name);
      updateAssistantDraft("suggestModelWhenUsing", true);
      toast.success("建议模型已更新", model.name);
    } else {
      setActiveModel(model.name);
      toast.success("模型已切换", model.name);
    }
    setModelOpen(false);
  }

  function createAssistant(name = "新建助手") {
    const normalizedName = uniqueAssistantName(name, assistants);
    const id = makeId("assistant");
    setAssistants((current) => [
      ...current,
      {
        id,
        name: normalizedName,
        description: "用户自定义预设",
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
      toast.warning("助手名称不能为空");
      return;
    }
    const duplicated = assistants.some((assistant) => assistant.id !== activeAssistantId && assistant.name.trim().toLowerCase() === name.toLowerCase());
    if (duplicated) {
      toast.warning("助手名称已存在", "助手名称需要保持唯一。");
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
      toast.success(assistantEditorMode === "create" ? "助手已创建" : "助手配置已保存");
    } catch (error) {
      toast.error(assistantEditorMode === "create" ? "创建助手失败" : "保存助手失败", error);
    }
  }

  async function deleteAssistant(assistantId: string) {
    const target = assistants.find((assistant) => assistant.id === assistantId);
    if (!target) return;
    if (target.system) {
      toast.warning("系统助手不能删除");
      return;
    }
    try {
      await deleteAiChatAssistant({ assistant_id: assistantId });
      const nextAssistants = assistants.filter((assistant) => assistant.id !== assistantId);
      setAssistants(nextAssistants);
      if (activeAssistantId === assistantId) setActiveAssistantId(nextAssistants[0]?.id || "");
      setAssistantMenuId(null);
      toast.success("助手已删除");
    } catch (error) {
      toast.error("删除助手失败", error);
    }
  }

  return (
    <section className="s0-chat-page" onClick={() => { setContextMenu(null); setTopicMenu(null); }}>
      <div className="s0-chat-shell">
        <header className="s0-chat-topbar">
          <div className="s0-topbar-left">
            <button className="s0-assistant-trigger" type="button" onClick={() => setAssistantOpen(true)}>
              <span className="s0-avatar">{assistantInitial(activeAssistant.name)}</span>
              <strong>{activeAssistant.name}</strong>
              <ChevronDown size={16} />
            </button>
            <button className="s0-model-trigger" type="button" onClick={() => openModelPicker("chat")}>
              <Bot size={16} />
              <span>{activeModel}</span>
              <span className="s0-capability-mini">
                {activeModelOption.capabilities.slice(0, 3).map((capability) => {
                  const Icon = modelCapabilities[capability].icon;
                  return <span key={capability} title={modelCapabilities[capability].label}><Icon size={13} /></span>;
                })}
              </span>
            </button>
          </div>
          <div className="s0-topic-title">
            {editingTitle ? (
              <input value={topicTitle} onChange={(event) => setTopicTitle(event.target.value)} onBlur={finishTopicTitleEdit} onKeyDown={(event) => { if (event.key === "Enter") finishTopicTitleEdit(); }} autoFocus />
            ) : (
              <button type="button" onClick={() => setEditingTitle(true)}>
                <strong>{topicTitle}</strong>
                <Edit3 size={14} />
              </button>
            )}
          </div>
          <div className="s0-topbar-actions">
            <button className="icon-button" type="button" title="历史" onClick={() => setHistoryOpen(true)}>
              <Clock3 size={18} />
            </button>
          </div>
        </header>

        <main className="s0-message-flow">
          {messages.map((message) => {
            const isEditingMessage = editingMessageId === message.id;
            return (
              <div key={message.id} className={`s0-message-row ${message.role}`}>
                <div className="s0-message-meta">
                  {message.role === "assistant" ? <span>{message.model} · {message.assistantName}</span> : <span>你</span>}
                  <time>{message.createdAt}</time>
                  {message.version ? <button type="button" className="s0-version" onClick={() => showPending("版本链切换开发中")}>v{message.version}</button> : null}
                </div>
                {isEditingMessage ? (
                  <textarea
                    className="s0-message-edit"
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
                    <div className={`s0-bubble ${message.status === "generating" ? "is-generating" : ""}`} onContextMenu={(event) => openContextMenu(event, message)}>
                      {message.content}
                    </div>
                    {message.translationStatus ? (
                      <div className={`s0-translation-result ${message.translationStatus}`}>
                        <div className="s0-translation-meta">
                          <Languages size={14} />
                          <span>{message.translationStatus === "translating" ? "正在翻译..." : `${message.translationModel} · ${message.translationTarget ? `${message.translationTarget} · ` : ""}${message.translatedAt}`}</span>
                        </div>
                        {message.translationStatus === "done" ? <p>{message.translationContent}</p> : null}
                      </div>
                    ) : null}
                  </>
                )}
                {message.role === "user" ? (
                  <div className="s0-message-actions">
                    {isEditingMessage ? (
                      <>
                        <button className="icon-button" type="button" title="确认" aria-label="确认" onClick={() => confirmEditUserMessage(message)} disabled={hasGenerating}><Check size={15} /></button>
                        <button className="icon-button" type="button" title="取消" aria-label="取消" onClick={cancelEditUserMessage}><X size={15} /></button>
                      </>
                    ) : (
                      <>
                        <button className="icon-button" type="button" title="编辑消息" aria-label="编辑消息" onClick={() => startEditUserMessage(message)} disabled={hasGenerating}><Edit3 size={15} /></button>
                        <button className="icon-button" type="button" title="重新生成" aria-label="重新生成" onClick={() => regenerateFromUserMessage(message)} disabled={hasGenerating}><RefreshCw size={15} /></button>
                      </>
                    )}
                  </div>
                ) : null}
                {message.role === "assistant" ? (
                  <div className="s0-message-actions">
                    {message.status === "generating" ? (
                      <button className="icon-button" type="button" title="停止" aria-label="停止" onClick={stopGeneration}><Square size={15} /></button>
                    ) : (
                      <>
                        <button className="icon-button" type="button" title="重新生成" aria-label="重新生成" onClick={() => regenerate(message)} disabled={hasGenerating}><RefreshCw size={15} /></button>
                        <button className="icon-button" type="button" title="新分支" aria-label="新分支" onClick={() => createBranchFrom(message)} disabled={hasGenerating}><GitBranch size={15} /></button>
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            );
          })}
          {!messages.length ? <div className="s0-empty-chat">新话题已准备好</div> : null}
        </main>

        <footer className="s0-composer">
          {temporaryCommand ? <div className="s0-command-pill"><Sparkles size={14} /> {temporaryCommand} 本次临时助手 <button type="button" onClick={() => setTemporaryCommand(null)}><X size={14} /></button></div> : null}
          <div className={`s0-input-wrap ${composerAttachments.length ? "has-attachments" : ""}`}>
            {slashShortcutsEnabled && slashOpen ? (
              <div className="s0-slash-menu">
                {slashCommands.map((command, index) => {
                  const Icon = command.icon;
                  return (
                    <button key={command.id} type="button" className={index === slashIndex ? "active" : ""} onMouseDown={(event) => event.preventDefault()} onClick={() => selectSlashCommand(command)}>
                      <Icon size={17} />
                      <span><strong>{command.command}</strong><small>{command.description}</small></span>
                      <em>开发中</em>
                    </button>
                  );
                })}
              </div>
            ) : null}
            <textarea
              ref={inputRef}
              value={input}
              placeholder={slashShortcutsEnabled ? "输入消息，行首输入 / 预览命令" : "输入消息，快捷键已关闭"}
              onChange={(event) => handleInputChange(event.target.value)}
              onKeyDown={handleInputKeyDown}
            />
            {composerAttachments.length ? (
              <div className="s0-attachment-tray" aria-label="已选择媒体">
                {composerAttachments.map((attachment) => (
                  <div key={attachment.id} className="s0-attachment-card">
                    <div className="s0-attachment-preview">
                      <Image size={18} />
                    </div>
                    <span>
                      <strong>{attachment.name}</strong>
                      <small>图片 · {attachment.mimeType} · {formatAttachmentSize(attachment.size)}</small>
                    </span>
                    <button className="icon-button" type="button" title="移除媒体" aria-label={`移除 ${attachment.name}`} onClick={() => removeComposerAttachment(attachment.id)}>
                      <X size={14} />
                    </button>
                  </div>
                ))}
              </div>
            ) : null}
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
            <div className="s0-tool-strip">
              <button className="s0-tool" type="button" title="新增话题" onClick={startNewTopic}><Plus size={17} /></button>
              <button className={`s0-tool ${canAttachVisualMedia ? "active" : "off"}`} type="button" title={canAttachVisualMedia ? "上传图片或视频" : "当前模型不支持图像或视觉能力"} onClick={openMediaUpload}><Paperclip size={17} /></button>
              <button className="s0-tool" type="button" title="快捷短语" onClick={() => setQuickOpen(true)}><MessageCirclePlus size={17} /></button>
              <button
                className={`s0-tool ${translationModelOption ? "active" : "off"}`}
                type="button"
                title={inputTranslating ? "正在翻译输入内容" : translationModelOption ? `翻译输入内容：${translationModelOption.name}` : "未设置默认翻译模型"}
                aria-label={inputTranslating ? "正在翻译输入内容" : translationModelOption ? `翻译输入内容：${translationModelOption.name}` : "未设置默认翻译模型"}
                disabled={inputTranslating}
                onClick={() => translateComposerInput()}
              >
                <Languages size={17} />
              </button>
              <button className="s0-tool" type="button" title={toolbarExpanded ? "收起" : "展开"} onClick={() => setToolbarExpanded((current) => !current)}>
                {toolbarExpanded ? <ChevronLeft size={17} /> : <ChevronRight size={17} />}
              </button>
              {guideVisible ? <span className="s0-guide">更多工具在这里</span> : null}
              {toolbarExpanded ? (
                <>
                  <button className="s0-tool pending" type="button" title="MCP 工具" onClick={() => showPending()}><Plug size={17} /></button>
                  <button
                    className={`s0-tool ${slashShortcutsEnabled ? "active" : "off"}`}
                    type="button"
                    title={slashShortcutsEnabled ? "关闭快捷键" : "开启快捷键"}
                    aria-label={slashShortcutsEnabled ? "关闭快捷键" : "开启快捷键"}
                    onClick={toggleSlashShortcuts}
                  >
                    {slashShortcutsEnabled ? <Keyboard size={17} /> : <KeyboardOff size={17} />}
                  </button>
                  <button className="s0-tool pending" type="button" title="消息收藏" onClick={() => showPending()}><Star size={17} /></button>
                  <button className="s0-tool" type="button" title="对话导出" aria-label="对话导出" onClick={openExportConfirm}><Download size={17} /></button>
                </>
              ) : null}
            </div>
            <button
              className="button primary s0-send"
              type="button"
              disabled={!canSendMessage}
              title={!hasSelectedModel ? "请先在后端模型 API 中配置并启用可用模型" : undefined}
              onClick={() => void sendMessage()}
            >
              <Send size={17} /> 发送
            </button>
          </div>
        </footer>
      </div>

      {contextMenu ? (
        <div className="s0-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => void copyMessage(contextMenu.message)}><Copy size={15} /> 复制</button>
          <button type="button" onClick={() => quoteMessage(contextMenu.message)}><Quote size={15} /> 引用</button>
          <button type="button" title="功能开发中，敬请期待" onClick={() => showPending()} disabled><Archive size={15} /> 构建资产</button>
          <button
            className={translationModelOption ? "" : "warning"}
            type="button"
            title={contextMenu.message.translationStatus || contextMenu.message.translationContent ? "取消翻译内容" : translationModelOption ? `使用翻译助手：${translationModelOption.name}` : "未设置默认翻译模型"}
            onClick={() => translateMessage(contextMenu.message)}
          >
            <Languages size={15} /> {contextMenu.message.translationStatus || contextMenu.message.translationContent ? "取消翻译" : "翻译"}
          </button>
        </div>
      ) : null}

      {exportConfirmOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={closeExportConfirm}>
          <div className="settings-dialog s0-export-dialog" role="alertdialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head">
              <h3>导出当前对话</h3>
              <button className="dialog-close" type="button" onClick={closeExportConfirm}><X size={18} /></button>
            </div>
            <p className="s0-export-copy">确认后将提取当前话题的对话记录，打包为 ZIP 并下载到本地。</p>
            <div className="s0-export-summary">
              <span><strong>{selectedTopic?.title || "未命名对话"}</strong><small>当前话题</small></span>
              <span><strong>{selectedTopic?.messages.length ?? 0}</strong><small>{selectedTopic?.messages.length ? "条消息" : "当前对话暂无消息"}</small></span>
              <span><strong>JSON + Markdown</strong><small>ZIP 压缩包</small></span>
            </div>
            {exportError ? <p className="s0-export-error">{exportError}</p> : null}
            <div className="form-actions">
              <button className="button" type="button" onClick={closeExportConfirm}>取消</button>
              <button className="button primary" type="button" onClick={confirmExportConversation}><Download size={16} /> 确认导出</button>
            </div>
          </div>
        </div>
      ) : null}

      {modelOpen ? (
        <div className="asset-modal-backdrop s0-model-dialog-backdrop" role="presentation" onMouseDown={() => setModelOpen(false)}>
          <div className="settings-dialog s0-model-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head">
              <h3>{modelPickerTarget === "assistant" ? "选择建议模型" : "选择模型"}</h3>
              <button className="dialog-close" type="button" onClick={() => setModelOpen(false)}><X size={18} /></button>
            </div>
            <label className="s0-search"><Search size={16} /><input value={modelQuery} onChange={(event) => setModelQuery(event.target.value)} placeholder="搜索模型或服务商" /></label>
            <div className="s0-capability-filter">
              {(Object.keys(modelCapabilities) as ModelCapability[]).map((capability) => {
                const Icon = modelCapabilities[capability].icon;
                return (
                  <button key={capability} className={selectedCapabilities.includes(capability) ? "active" : ""} type="button" onClick={() => toggleCapability(capability)} title={modelCapabilities[capability].label} aria-label={modelCapabilities[capability].label}>
                    <Icon size={16} />
                  </button>
                );
              })}
            </div>
            <div className="s0-model-list">
              {filteredModels.map((model) => (
                <button
                  key={model.id}
                  className={`${model.name === selectedModelName ? "active" : ""} ${isSelectableModel(model) ? "" : "unhealthy"}`}
                  type="button"
                  disabled={!isSelectableModel(model)}
                  title={isSelectableModel(model) ? undefined : model.healthReason || "模型当前不可用"}
                  onClick={() => selectModel(model)}
                >
                  <span><strong>{model.name}</strong><small>{model.provider}{!isSelectableModel(model) ? ` · ${model.healthReason || "模型异常"}` : ""}</small></span>
                  <span className="s0-capability-icons">
                    {model.capabilities.map((capability) => {
                      const Icon = modelCapabilities[capability].icon;
                      return <i key={capability} title={modelCapabilities[capability].label}><Icon size={15} /></i>;
                    })}
                  </span>
                </button>
              ))}
              {!filteredModels.length ? <div className="s0-empty-state">{availableModels.length ? "没有匹配模型" : "没有已启用模型"}</div> : null}
            </div>
          </div>
        </div>
      ) : null}

      {quickOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setQuickOpen(false)}>
          <div className="settings-dialog s0-side-panel" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head">
              <h3>快捷短语</h3>
              <button className="dialog-close" type="button" onClick={() => setQuickOpen(false)}><X size={18} /></button>
            </div>
            <div className="s0-tabs">
              <button className={quickTab === "global" ? "active" : ""} type="button" onClick={() => setQuickTab("global")}>全局</button>
              <button className={quickTab === "assistant" ? "active" : ""} type="button" onClick={() => setQuickTab("assistant")}>当前助手</button>
            </div>
            <div className="s0-phrase-list">
              {renderPhraseRows(visibleQuickPhrases, true)}
              {!visibleQuickPhrases.length ? <div className="s0-empty-state">暂无内容</div> : null}
            </div>
            <div className="form-actions"><button className="button primary" type="button" onClick={() => openAddPhraseDialog(quickTab)}><Plus size={16} /> 添加</button></div>
          </div>
        </div>
      ) : null}

      {addPhraseOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={closePhraseDialog}>
          <form className="settings-dialog provider-add-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()} onSubmit={savePhrase}>
            <div className="dialog-head"><h3>{editingPhrase ? "编辑" : "添加"}</h3><button className="dialog-close" type="button" onClick={closePhraseDialog}><X size={18} /></button></div>
            <div className="settings-form">
              <div className="s0-tabs">
                <button className={phraseKind === "phrase" ? "active" : ""} type="button" onClick={() => setPhraseKind("phrase")}><MessageCirclePlus size={15} /> 短语</button>
                <button className={phraseKind === "prompt" ? "active" : ""} type="button" onClick={() => setPhraseKind("prompt")}><Sparkles size={15} /> 提示词</button>
              </div>
              <label><span>标题</span><input name="title" maxLength={40} defaultValue={editingPhrase?.title || ""} required /></label>
              <label><span>内容</span><textarea name="content" rows={5} defaultValue={editingPhrase?.content || ""} required /></label>
            </div>
            <div className="form-actions"><button className="button" type="button" onClick={closePhraseDialog}>取消</button><button className="button primary" type="submit">保存</button></div>
          </form>
        </div>
      ) : null}

      {historyOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setHistoryOpen(false)}>
          <div className="settings-dialog wide s0-history-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head"><h3>对话历史</h3><button className="dialog-close" type="button" onClick={() => setHistoryOpen(false)}><X size={18} /></button></div>
            <div className="s0-history-grid">
              <aside>
                <label className="s0-search"><Search size={16} /><input value={historyQuery} onChange={(event) => setHistoryQuery(event.target.value)} placeholder="搜索标题" /></label>
                <div className="s0-history-section">
                  <h4>置顶</h4>
                  <div className="s0-topic-list pinned">
                    {pinnedTopics.map((topic) => (
                      <div key={topic.id} className={`s0-topic-row ${topic.id === historyPreviewTopic?.id ? "active" : ""}`} role="button" tabIndex={0} onClick={() => setHistoryPreviewTopicId(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") setHistoryPreviewTopicId(topic.id); }}>
                        <span>
                          {renamingTopicId === topic.id ? (
                            <input className="s0-topic-rename" value={renameDraft} onClick={(event) => event.stopPropagation()} onChange={(event) => setRenameDraft(event.target.value)} onBlur={() => confirmRenameTopic(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") confirmRenameTopic(topic.id); }} autoFocus />
                          ) : <strong>{topic.title}</strong>}
                          <small>{topic.lastActive} · {topic.model} · {topic.assistantName}</small>
                        </span>
                        <i onClick={(event) => openTopicMenu(event, topic.id)}><MoreHorizontal size={15} /></i>
                      </div>
                    ))}
                    {!pinnedTopics.length ? <div className="s0-history-empty">暂无置顶</div> : null}
                  </div>
                </div>
                <div className="s0-history-section">
                  <h4>最近</h4>
                  <div className="s0-topic-list recent">
                    {recentTopics.map((topic) => (
                      <div key={topic.id} className={`s0-topic-row ${topic.id === historyPreviewTopic?.id ? "active" : ""}`} role="button" tabIndex={0} onClick={() => setHistoryPreviewTopicId(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") setHistoryPreviewTopicId(topic.id); }}>
                        <span>
                          {renamingTopicId === topic.id ? (
                            <input className="s0-topic-rename" value={renameDraft} onClick={(event) => event.stopPropagation()} onChange={(event) => setRenameDraft(event.target.value)} onBlur={() => confirmRenameTopic(topic.id)} onKeyDown={(event) => { if (event.key === "Enter") confirmRenameTopic(topic.id); }} autoFocus />
                          ) : <strong>{topic.title}</strong>}
                          <small>{topic.lastActive} · {topic.model} · {topic.assistantName}</small>
                        </span>
                        <i onClick={(event) => openTopicMenu(event, topic.id)}><MoreHorizontal size={15} /></i>
                      </div>
                    ))}
                    {!recentTopics.length ? <div className="s0-history-empty">暂无最近对话</div> : null}
                  </div>
                </div>
              </aside>
              <section className="s0-history-preview">
                {historyPreviewTopic ? (
                  <>
                    <h4>{historyPreviewTopic.title}</h4>
                    <div className="s0-preview-list">
                      {historyPreviewTopic.messages.map((message) => (
                        <div key={message.id} className={`s0-history-message ${message.role}`}>
                          <div className="s0-message-meta">
                            {message.role === "assistant" ? <span>{message.model} · {message.assistantName}</span> : <span>你</span>}
                            <time>{message.createdAt}</time>
                          </div>
                          <div className="s0-bubble">{message.content}</div>
                          {message.role === "assistant" ? (
                            <div className="s0-history-message-actions">
                              <button
                                className="icon-button s0-history-continue"
                                type="button"
                                title={lastAssistantMessageIndex(historyPreviewTopic.messages) === historyPreviewTopic.messages.findIndex((item) => item.id === message.id) ? "继续对话" : "从此处分支"}
                                aria-label={lastAssistantMessageIndex(historyPreviewTopic.messages) === historyPreviewTopic.messages.findIndex((item) => item.id === message.id) ? "继续对话" : "从此处分支"}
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
                ) : <div className="s0-empty-state">暂无匹配历史</div>}
              </section>
            </div>
          </div>
        </div>
      ) : null}

      {topicMenu && topicMenuTarget ? (
        <div className="s0-topic-menu" style={{ left: topicMenu.x, top: topicMenu.y }} onClick={(event) => event.stopPropagation()}>
          <button type="button" onClick={() => toggleTopicPinned(topicMenuTarget.id)}>
            {topicMenuTarget.pinned ? <PinOff size={14} /> : <Pin size={14} />}
            {topicMenuTarget.pinned ? "取消置顶" : "置顶"}
          </button>
          <button type="button" onClick={() => startRenameTopic(topicMenuTarget)}>
            <Edit3 size={14} /> 重命名
          </button>
          <button type="button" onClick={() => deleteTopic(topicMenuTarget.id)}>
            <Trash2 size={14} /> 删除
          </button>
        </div>
      ) : null}

      {assistantOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setAssistantOpen(false)}>
          <div className="settings-dialog s0-assistant-picker" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head"><h3>选择助手</h3><button className="dialog-close" type="button" onClick={() => setAssistantOpen(false)}><X size={18} /></button></div>
            <label className="s0-search"><Search size={16} /><input value={assistantQuery} onChange={(event) => setAssistantQuery(event.target.value)} placeholder="搜索或输入新助手名称" autoFocus /></label>
            <div className="s0-assistant-pick-list">
              {assistantMatches.map((assistant) => (
                <div key={assistant.id} className={`s0-assistant-row ${assistant.id === activeAssistantId ? "active" : ""}`} role="button" tabIndex={0} onClick={() => selectAssistant(assistant.id)} onKeyDown={(event) => { if (event.key === "Enter") selectAssistant(assistant.id); }}>
                  <span className="s0-avatar">{assistantInitial(assistant.name)}</span>
                  <strong>{assistant.name}</strong>
                  {assistant.system ? <span className="s0-badge system">系统</span> : null}
                  <span className="s0-row-spacer" />
                  <span className="s0-assistant-actions">
                    <span className="s0-more" title="更多" onClick={(event) => { event.stopPropagation(); setAssistantMenuId((current) => current === assistant.id ? null : assistant.id); }}><MoreHorizontal size={17} /></span>
                    {assistantMenuId === assistant.id ? (
                      <span className="s0-assistant-menu" onClick={(event) => event.stopPropagation()}>
                        <button type="button" onClick={() => openAssistantEditor(assistant.id)}><Edit3 size={14} /> 编辑</button>
                        <button type="button" disabled={assistant.system} title={assistant.system ? "系统助手不能删除" : "删除助手"} onClick={() => deleteAssistant(assistant.id)}><Trash2 size={14} /> 删除</button>
                      </span>
                    ) : null}
                  </span>
                </div>
              ))}
              {canCreateAssistantFromQuery ? (
                <button className="new" type="button" onClick={() => createAssistant(assistantQuery.trim())}>
                  <span className="s0-avatar">{assistantInitial(assistantQuery)}</span>
                  <strong>{assistantQuery.trim()}</strong>
                  <span className="s0-badge new">新建</span>
                </button>
              ) : null}
              {!assistantMatches.length && !canCreateAssistantFromQuery ? <div className="s0-empty-state">没有匹配助手</div> : null}
            </div>
          </div>
        </div>
      ) : null}

      {assistantEditOpen ? (
        <div className="asset-modal-backdrop" role="presentation" onMouseDown={() => setAssistantEditOpen(false)}>
          <div className="settings-dialog wide s0-assistant-dialog" role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
            <div className="dialog-head"><h3>{assistantEditorMode === "create" ? "新建助手" : "编辑助手"}</h3><button className="dialog-close" type="button" onClick={() => setAssistantEditOpen(false)}><X size={18} /></button></div>
            <section>
              <div className="s0-tabs">
                <button className={assistantTab === "model" ? "active" : ""} type="button" onClick={() => setAssistantTab("model")}>模型设置</button>
                <button className={assistantTab === "prompt" ? "active" : ""} type="button" onClick={() => setAssistantTab("prompt")}>提示词</button>
                <button className={assistantTab === "phrase" ? "active" : ""} type="button" onClick={() => setAssistantTab("phrase")}>短语</button>
                <button className={assistantTab === "mcp" ? "active" : ""} type="button" onClick={() => setAssistantTab("mcp")}>MCP 服务器</button>
              </div>
              {assistantTab === "model" ? (
                <div className="settings-form two-column">
                  <label><span>助手名称</span><input value={activeAssistant.name} readOnly={activeAssistant.system} onChange={(event) => updateAssistantDraft("name", event.target.value)} /></label>
                  <label className="span-two">
                    <span>建议模型</span>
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
                                return <i key={capability} title={modelCapabilities[capability].label}><Icon size={15} /></i>;
                              })}
                            </span>
                          </>
                        ) : (
                          <>
                            <span>
                              <strong>未设置建议模型</strong>
                              <small>可从模型弹窗选择</small>
                            </span>
                            <Plus size={16} />
                          </>
                        )}
                      </button>
                      {suggestedModelOption ? <button className="icon-button s0-clear-suggested" type="button" title="移除建议模型" aria-label="移除建议模型" onClick={clearSuggestedModel}><X size={15} /></button> : null}
                    </div>
                  </label>
                  <label className="s0-checkbox-row span-two">
                    <input
                      type="checkbox"
                      checked={Boolean(suggestedModelOption) && activeAssistant.suggestModelWhenUsing}
                      disabled={!suggestedModelOption}
                      onChange={(event) => updateAssistantDraft("suggestModelWhenUsing", event.target.checked)}
                    />
                    <span>使用助手时提示适用建议模型</span>
                  </label>
                  <label><span>上下文数</span><input type="number" min="1" max="200" value={activeAssistant.contextSize} onChange={(event) => updateAssistantDraft("contextSize", Number(event.target.value))} /></label>
                  <label className="s0-checkbox-row">
                    <input type="checkbox" checked={activeAssistant.streamOutput} onChange={(event) => updateAssistantDraft("streamOutput", event.target.checked)} />
                    <span>流式输出</span>
                  </label>
                  <label className="span-two">
                    <span>工具调用方式</span>
                    <div className="s0-segmented-control">
                      <button className={activeAssistant.toolCallMode === "function" ? "active" : ""} type="button" onClick={() => updateAssistantDraft("toolCallMode", "function")}>函数</button>
                      <button className={activeAssistant.toolCallMode === "prompt" ? "active" : ""} type="button" onClick={() => updateAssistantDraft("toolCallMode", "prompt")}>提示词</button>
                    </div>
                  </label>
                  <label className="s0-checkbox-row">
                    <input type="checkbox" checked={activeAssistant.limitToolCalls} onChange={(event) => updateAssistantDraft("limitToolCalls", event.target.checked)} />
                    <span>最大工具次数</span>
                  </label>
                  <label>
                    <span>次数上限</span>
                    <input type="number" min="1" max="200" value={activeAssistant.maxToolCalls} disabled={!activeAssistant.limitToolCalls} onChange={(event) => updateAssistantDraft("maxToolCalls", Number(event.target.value) || 20)} />
                  </label>
                  <label><span>温度 {activeAssistant.temperature}</span><input type="range" min="0" max="1" step="0.05" value={activeAssistant.temperature} onChange={(event) => updateAssistantDraft("temperature", Number(event.target.value))} /></label>
                  <label><span>Top P {activeAssistant.topP}</span><input type="range" min="0" max="1" step="0.05" value={activeAssistant.topP} onChange={(event) => updateAssistantDraft("topP", Number(event.target.value))} /></label>
                  <label><span>最大令牌数</span><input type="number" min="512" max="16000" step="256" value={activeAssistant.maxTokens} onChange={(event) => updateAssistantDraft("maxTokens", Number(event.target.value))} /></label>
                  <div className="s0-parameter-editor span-two">
                    <div className="s0-parameter-head">
                      <span>自定义参数</span>
                      <button className="button" type="button" onClick={addAssistantParameter}><Plus size={15} /> 添加参数</button>
                    </div>
                    {activeAssistant.customParameters.length ? (
                      <div className="s0-parameter-table">
                        {activeAssistant.customParameters.map((parameter) => (
                          <div className="s0-parameter-row" key={parameter.id}>
                            <input aria-label="参数名" placeholder="参数名" value={parameter.key} onChange={(event) => updateAssistantParameter(parameter.id, "key", event.target.value)} />
                            <select aria-label="参数类型" value={parameter.type} onChange={(event) => updateAssistantParameter(parameter.id, "type", event.target.value as CustomParameterType)}>
                              <option value="string">字符串</option>
                              <option value="number">数字</option>
                              <option value="boolean">布尔</option>
                            </select>
                            <input aria-label="参数值" placeholder="参数值" value={parameter.value} onChange={(event) => updateAssistantParameter(parameter.id, "value", event.target.value)} />
                            <button className="icon-button" type="button" title="删除参数" aria-label="删除参数" onClick={() => deleteAssistantParameter(parameter.id)}><Trash2 size={15} /></button>
                          </div>
                        ))}
                      </div>
                    ) : <div className="s0-empty-state">暂无自定义参数</div>}
                  </div>
                </div>
              ) : null}
              {assistantTab === "prompt" ? (
                <div className="settings-form">
                  <label><span>系统提示词</span><textarea rows={10} value={activeAssistant.prompt} onChange={(event) => updateAssistantDraft("prompt", event.target.value)} /></label>
                </div>
              ) : null}
              {assistantTab === "phrase" ? (
                <div className="s0-assistant-phrase-panel">
                  <div className="s0-phrase-list">
                    {renderPhraseRows(visibleAssistantPhrases, false)}
                    {!visibleAssistantPhrases.length ? <div className="s0-empty-state">暂无内容</div> : null}
                  </div>
                  <div className="form-actions"><button className="button primary" type="button" onClick={() => openAddPhraseDialog("assistant")}><Plus size={16} /> 添加</button></div>
                </div>
              ) : null}
              {assistantTab === "mcp" ? (
                <div className="s0-mcp-options" role="radiogroup" aria-label="MCP 服务器">
                  <button className="active" type="button"><Plug size={16} /> 禁用</button>
                  <button type="button" disabled title="当前功能仍不支持"><Sparkles size={16} /> 自动</button>
                  <button type="button" disabled title="当前功能仍不支持"><Settings size={16} /> 手动</button>
                </div>
              ) : null}
            </section>
            <div className="form-actions s0-assistant-dialog-actions">
              {assistantEditorMode === "edit" && assistantTab === "model" ? (
                <button className="button" type="button" onClick={() => toast.info("已重置默认值")}>重置默认值</button>
              ) : <span />}
              <button className="button primary" type="button" onClick={confirmAssistantSettings}>确认</button>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function isSelectableModel(model: ModelOption) {
  return model.healthStatus !== "unhealthy";
}

function getSystemLanguageLabel() {
  const language = (document.documentElement.lang || navigator.language || "zh-CN").toLowerCase();
  if (language.startsWith("en")) return "English";
  if (language.startsWith("ja")) return "日本語";
  if (language.startsWith("ko")) return "한국어";
  return "中文";
}
