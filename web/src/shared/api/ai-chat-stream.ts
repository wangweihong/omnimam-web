import type { EditRegenerateRequest, ErrorResponse, MessageCreateRequest } from "./generated/ai-chat-client";

export interface AiChatStreamEvent {
  event: "generation" | "delta" | "done" | "failed" | string;
  id?: string;
  generation_id?: string;
  message_id?: string;
  delta?: string;
  code?: string;
  message?: string;
  [key: string]: unknown;
}

export class AiChatBusinessError extends Error {
  code: string;
  detail?: unknown;

  constructor(body: ErrorResponse) {
    super(body.message || body.code || "AI Chat request failed");
    this.name = "AiChatBusinessError";
    this.code = body.code;
    this.detail = body.detail;
  }
}

export function isAiChatErrorResponse(value: unknown): value is ErrorResponse {
  if (!value || typeof value !== "object") return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}

export function unwrapAiChatResponse<T>(value: T | ErrorResponse): T {
  if (isAiChatErrorResponse(value)) throw new AiChatBusinessError(value);
  return value as T;
}

export function streamCreateAiChatMessage(topicId: string, body: MessageCreateRequest, onEvent: (event: AiChatStreamEvent) => void, signal?: AbortSignal) {
  return streamAiChatRequest(`/api/v1/ai-chat/topics/${encodeURIComponent(topicId)}/messages`, body, onEvent, signal);
}

export function streamRegenerateAiChatMessage(messageId: string, onEvent: (event: AiChatStreamEvent) => void, signal?: AbortSignal) {
  return streamAiChatRequest(`/api/v1/ai-chat/messages/${encodeURIComponent(messageId)}/regenerate`, undefined, onEvent, signal);
}

export function streamEditRegenerateAiChatMessage(messageId: string, body: EditRegenerateRequest, onEvent: (event: AiChatStreamEvent) => void, signal?: AbortSignal) {
  return streamAiChatRequest(`/api/v1/ai-chat/messages/${encodeURIComponent(messageId)}/edit-regenerate`, body, onEvent, signal);
}

async function streamAiChatRequest(url: string, body: unknown, onEvent: (event: AiChatStreamEvent) => void, signal?: AbortSignal) {
  const response = await fetch(url, {
    method: "POST",
    signal,
    headers: {
      Accept: "text/event-stream, application/json",
      ...(body === undefined ? {} : { "Content-Type": "application/json" })
    },
    body: body === undefined ? undefined : JSON.stringify(body)
  });

  const contentType = response.headers.get("Content-Type") || "";
  if (!response.ok || contentType.includes("application/json") || !response.body) {
    const data = await response.json().catch(() => ({ code: String(response.status), message: response.statusText || "AI Chat request failed" }));
    if (isAiChatErrorResponse(data)) throw new AiChatBusinessError(data);
    throw new Error(response.statusText || "AI Chat request failed");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    const chunks = buffer.split(/\n\n/);
    buffer = chunks.pop() || "";
    chunks.forEach((chunk) => emitSseChunk(chunk, onEvent));
  }
  if (buffer.trim()) emitSseChunk(buffer, onEvent);
}

function emitSseChunk(chunk: string, onEvent: (event: AiChatStreamEvent) => void) {
  const lines = chunk.split(/\r?\n/);
  const event = lines.find((line) => line.startsWith("event:"))?.slice(6).trim() || "message";
  const data = lines.filter((line) => line.startsWith("data:")).map((line) => line.slice(5).trim()).join("\n");
  if (!data) {
    onEvent({ event });
    return;
  }
  try {
    onEvent({ event, ...(JSON.parse(data) as Record<string, unknown>) });
  } catch {
    onEvent({ event, delta: data });
  }
}
