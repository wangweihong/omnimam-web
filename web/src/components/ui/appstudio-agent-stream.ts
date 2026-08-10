import { fetchEventSource, type EventSourceMessage } from "@microsoft/fetch-event-source";
import { useEffect, useRef, useState } from "react";

import { ApiError } from "@/shared/api/client";
import type { StudioAgentInvocationEventEnvelope } from "@/shared/api/generated/appstudio-client";
import { getAccessToken } from "@/shared/auth/session";

export type StudioAgentStreamState = "idle" | "connecting" | "connected" | "reconnecting" | "degraded";

const eventNames = new Set([
  "invocation.started",
  "message.delta",
  "message.completed",
  "tool.requested",
  "tool.started",
  "tool.progress",
  "tool.completed",
  "tool.failed",
  "user.input_required",
  "invocation.completed",
  "invocation.failed",
  "invocation.canceled",
]);
const terminalEventNames = new Set(["invocation.completed", "invocation.failed", "invocation.canceled"]);
const retryDelays = [1_000, 2_000];

export class StudioAgentStreamConnectionError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
    this.name = "StudioAgentStreamConnectionError";
  }
}

export function assertStudioAgentStreamResponse(response: Pick<Response, "headers" | "ok" | "status">) {
  const isEventStream = response.headers.get("content-type")?.includes("text/event-stream");
  if (response.ok && isEventStream) return;

  const retryable = !response.ok && (response.status >= 500 || [408, 425, 429].includes(response.status));
  throw new StudioAgentStreamConnectionError(
    `AppStudio SSE connection rejected with HTTP ${response.status}`,
    retryable,
  );
}

export function shouldPollStudioAgentQuery(error: unknown) {
  return !(error instanceof ApiError
    && !error.retryable
    && error.status >= 400
    && error.status < 500);
}

export function getStudioAgentStreamRetryDelay(error: unknown, failureCount: number) {
  if ((error instanceof StudioAgentStreamConnectionError && !error.retryable) || failureCount >= 3) {
    throw error;
  }
  return retryDelays[Math.min(Math.max(failureCount, 1) - 1, retryDelays.length - 1)];
}

export function parseStudioAgentInvocationEvent(
  message: Pick<EventSourceMessage, "data" | "event" | "id">,
  invocationId: string,
): StudioAgentInvocationEventEnvelope | null {
  if (!message.data || !message.id || !eventNames.has(message.event)) return null;
  try {
    const value = JSON.parse(message.data) as Partial<StudioAgentInvocationEventEnvelope> & { payload?: unknown };
    if (!value || typeof value !== "object" || value.invocation_id !== invocationId || value.event !== message.event) return null;
    if (!Number.isSafeInteger(value.sequence_no) || Number(value.sequence_no) < 1 || String(value.sequence_no) !== message.id) return null;
    if (typeof value.occurred_at !== "string" || !value.payload || typeof value.payload !== "object" || Array.isArray(value.payload)) return null;
    return value as StudioAgentInvocationEventEnvelope;
  } catch {
    return null;
  }
}

export function useStudioAgentInvocationStream({
  applicationId,
  invocationId,
  initialSequence,
  enabled,
  onEvent,
}: {
  applicationId: string;
  invocationId?: string;
  initialSequence: number;
  enabled: boolean;
  onEvent: (event: StudioAgentInvocationEventEnvelope) => void;
}) {
  const [state, setState] = useState<StudioAgentStreamState>("idle");
  const onEventRef = useRef(onEvent);

  useEffect(() => {
    onEventRef.current = onEvent;
  }, [onEvent]);

  useEffect(() => {
    if (!enabled || !applicationId || !invocationId) {
      setState("idle");
      return undefined;
    }
    const accessToken = getAccessToken();
    if (!accessToken) {
      setState("degraded");
      return undefined;
    }

    const controller = new AbortController();
    const cursorKey = `appstudio:sse:last-event-id:${applicationId}:${invocationId}`;
    let processedSequence = Math.max(parseSequence(sessionStorage.getItem(cursorKey)), normalizeSequence(initialSequence));
    let failures = 0;
    let terminalReceived = false;
    const headers: Record<string, string> = { Authorization: `Bearer ${accessToken}` };
    // fetch-event-source updates this lowercase key on reconnect; matching it avoids a second case-variant header.
    if (processedSequence > 0) headers["last-event-id"] = String(processedSequence);
    const url = `/api/v1/studio-applications/${encodeURIComponent(applicationId)}/agent/invocations/${encodeURIComponent(invocationId)}/events`;

    setState("connecting");
    void fetchEventSource(url, {
      signal: controller.signal,
      headers,
      credentials: "same-origin",
      openWhenHidden: true,
      async onopen(response) {
        assertStudioAgentStreamResponse(response);
        failures = 0;
        setState("connected");
      },
      onmessage(message) {
        const event = parseStudioAgentInvocationEvent(message, invocationId);
        if (!event || event.sequence_no <= processedSequence) return;
        processedSequence = event.sequence_no;
        sessionStorage.setItem(cursorKey, String(processedSequence));
        onEventRef.current(event);
        if (terminalEventNames.has(event.event)) {
          terminalReceived = true;
          controller.abort();
        }
      },
      onclose() {
        if (!terminalReceived && !controller.signal.aborted) throw new Error("AppStudio SSE connection closed before a terminal event");
      },
      onerror(error) {
        failures += 1;
        try {
          const delay = getStudioAgentStreamRetryDelay(error, failures);
          setState("reconnecting");
          return delay;
        } catch (terminalError) {
          setState("degraded");
          throw terminalError;
        }
      },
    }).catch(() => {
      if (!controller.signal.aborted) setState("degraded");
    });

    return () => controller.abort();
  }, [applicationId, enabled, initialSequence, invocationId]);

  return state;
}

function parseSequence(value: string | null) {
  if (!value || !/^(0|[1-9][0-9]*)$/.test(value)) return 0;
  return normalizeSequence(Number(value));
}

function normalizeSequence(value: number) {
  return Number.isSafeInteger(value) && value >= 0 ? value : 0;
}
