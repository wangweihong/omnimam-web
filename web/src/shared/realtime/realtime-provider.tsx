import { fetchEventSource, type EventSourceMessage } from "@microsoft/fetch-event-source";
import { type QueryClient, useQueryClient } from "@tanstack/react-query";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import {
  get_current_user_event_sync_state,
  list_current_user_events,
  UserEventTypeValues,
  type EventSyncState,
  type UserEventEnvelope,
  type UserEventListResponse,
  type UserEventType
} from "../api/generated/sse-client";
import { getAccessToken } from "../auth/session";
import { queryKeys } from "../query-keys";
import { createUUID } from "../uuid";

import { translate as i18nText } from "@/i18n";

export type RealtimeConnectionState = "connecting" | "connected" | "reconnecting" | "degraded" | "resyncing" | "disconnected";
export type RealtimeEventListener = (event: UserEventEnvelope) => void;

export interface RealtimeContextValue {
  state: RealtimeConnectionState;
  lastEventId: number;
  subscribe: (listener: RealtimeEventListener) => () => void;
  resync: () => Promise<void>;
}

const RealtimeContext = createContext<RealtimeContextValue | null>(null);
const eventTypes = new Set<string>(UserEventTypeValues);
const retryDelays = [1_000, 2_000, 3_000, 5_000, 15_000];

interface RealtimeProviderProps {
  children: ReactNode;
  enabled: boolean;
  userId: string;
}

export function RealtimeProvider({ children, enabled, userId }: RealtimeProviderProps) {
  const queryClient = useQueryClient();
  const [state, setState] = useState<RealtimeConnectionState>(enabled ? "connecting" : "disconnected");
  const [lastEventId, setLastEventId] = useState(0);
  const listeners = useRef(new Set<RealtimeEventListener>());
  const aggregateVersions = useRef(new Map<string, number>());
  const terminalAtomicTasks = useRef(new Set<string>());
  const processedEventId = useRef(0);
  const bufferedEvents = useRef<UserEventEnvelope[]>([]);
  const resyncing = useRef(false);
  const needsRecoverySync = useRef(false);
  const clientInstanceId = useMemo(() => getClientInstanceId(), []);
  const cursorKey = useMemo(() => `sse:last-event-id:${userId}:${clientInstanceId}`, [clientInstanceId, userId]);

  const subscribe = useCallback((listener: RealtimeEventListener) => {
    listeners.current.add(listener);
    return () => listeners.current.delete(listener);
  }, []);

  const applyEvent = useCallback((event: UserEventEnvelope) => {
    if (event.event_id <= processedEventId.current) return;
    processedEventId.current = event.event_id;
    setLastEventId(event.event_id);
    sessionStorage.setItem(cursorKey, String(event.event_id));

    const aggregateKey = `${event.aggregate_type}:${event.aggregate_id}`;
    const knownVersion = aggregateVersions.current.get(aggregateKey) ?? -1;
    if (event.aggregate_version <= knownVersion) return;
    if (knownVersion >= 0 && event.aggregate_version > knownVersion + 1) {
      bufferedEvents.current.push(event);
      void resyncRef.current();
      return;
    }
    if (event.aggregate_type === "atomic_task") {
      const status = getPayloadStatus(event);
      if (terminalAtomicTasks.current.has(event.aggregate_id) && status && !isAtomicTaskTerminal(status)) return;
      if (status && isAtomicTaskTerminal(status)) terminalAtomicTasks.current.add(event.aggregate_id);
    }
    aggregateVersions.current.set(aggregateKey, event.aggregate_version);
    routeEvent(queryClient, event);
    listeners.current.forEach((listener) => listener(event));
  }, [cursorKey, queryClient]);

  const resyncRef = useRef<() => Promise<void>>(async () => undefined);

  const resync = useCallback(async () => {
    if (resyncing.current) return;
    resyncing.current = true;
    setState("resyncing");
    try {
      const boundary = unwrapSyncState(await get_current_user_event_sync_state());
      await queryClient.invalidateQueries();
      aggregateVersions.current.clear();
      terminalAtomicTasks.current.clear();
      processedEventId.current = boundary.latest_event_id;
      const replay = unwrapEventList(await list_current_user_events({
        after_event_id: boundary.latest_event_id || undefined,
        page_num: 0,
        page_size: 500,
        sort_field: "event_id",
        sort_order: "asc"
      }));
      [...replay.items, ...bufferedEvents.current]
        .sort((left, right) => left.event_id - right.event_id)
        .forEach(applyEvent);
      bufferedEvents.current = [];
      const lastReplayItem = replay.items[replay.items.length - 1];
      const cursor = lastReplayItem?.event_id ?? boundary.latest_event_id;
      setLastEventId(cursor);
      if (cursor > 0) {
        sessionStorage.setItem(cursorKey, String(cursor));
      } else {
        sessionStorage.removeItem(cursorKey);
      }
      setState("connected");
      needsRecoverySync.current = false;
    } catch {
      setState("degraded");
    } finally {
      resyncing.current = false;
    }
  }, [applyEvent, cursorKey, queryClient]);

  resyncRef.current = resync;

  useEffect(() => {
    if (!enabled) {
      setState("disconnected");
      return undefined;
    }
    const accessToken = getAccessToken();
    if (!accessToken) {
      setState("disconnected");
      return undefined;
    }
    const controller = new AbortController();
    let failures = 0;
    const storedCursor = parseCursor(sessionStorage.getItem(cursorKey));
    processedEventId.current = storedCursor;
    setLastEventId(storedCursor);
    setState("connecting");
    const url = new URL("/api/v1/events/stream", window.location.origin);
    url.searchParams.set("client_instance_id", clientInstanceId);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`
    };
    // fetch-event-source updates this lowercase key on reconnect; matching it avoids a second case-variant header.
    if (storedCursor > 0) headers["last-event-id"] = String(storedCursor);

    void fetchEventSource(url.pathname + url.search, {
      signal: controller.signal,
      headers,
      credentials: "same-origin",
      openWhenHidden: true,
      async onopen(response) {
        if (!response.ok || !response.headers.get("content-type")?.includes("text/event-stream")) {
          throw new Error(`SSE connection rejected with HTTP ${response.status}`);
        }
        failures = 0;
      },
      onmessage(message) {
        const control = parseControlEvent(message);
        if (control === "ready") {
          if (needsRecoverySync.current) void resync();
          else if (!resyncing.current) setState("connected");
          return;
        }
        if (control === "resync") {
          void resync();
          return;
        }
        if (control === "draining") {
          setState("reconnecting");
          return;
        }
        const event = parseUserEvent(message);
        if (!event) return;
        if (resyncing.current) bufferedEvents.current.push(event);
        else applyEvent(event);
      },
      onclose() {
        if (!controller.signal.aborted) throw new Error("SSE connection closed");
      },
      onerror() {
        failures += 1;
        if (failures >= 3) needsRecoverySync.current = true;
        setState(failures >= 3 ? "degraded" : "reconnecting");
        return retryDelays[Math.min(failures - 1, retryDelays.length - 1)];
      }
    });

    const handleOnline = () => setState("reconnecting");
    const handleVisibility = () => {
      if (!document.hidden) void queryClient.refetchQueries({ type: "active" });
    };
    window.addEventListener("online", handleOnline);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      controller.abort();
      window.removeEventListener("online", handleOnline);
      document.removeEventListener("visibilitychange", handleVisibility);
      setState("disconnected");
    };
  }, [applyEvent, clientInstanceId, cursorKey, enabled, queryClient, resync]);

  useEffect(() => {
    if (state !== "degraded") return undefined;
    let timer: number | undefined;
    const poll = () => {
      void queryClient.refetchQueries({ type: "active" });
      timer = window.setTimeout(poll, document.hidden ? 20_000 : 5_000);
    };
    timer = window.setTimeout(poll, document.hidden ? 20_000 : 5_000);
    return () => window.clearTimeout(timer);
  }, [queryClient, state]);

  const value = useMemo<RealtimeContextValue>(() => ({ state, lastEventId, subscribe, resync }), [lastEventId, resync, state, subscribe]);
  return <RealtimeContext.Provider value={value}>{children}</RealtimeContext.Provider>;
}

export function useRealtime() {
  const context = useContext(RealtimeContext);
  if (!context) throw new Error("useRealtime must be used inside RealtimeProvider");
  return context;
}

export function RealtimeStatusBanner() {
  const { state } = useRealtime();
  if (!(["reconnecting", "degraded", "resyncing"] as RealtimeConnectionState[]).includes(state)) return null;
  const text = state === "resyncing"
    ? i18nText("auto.ed284eeb27ab", {}, "common")
    : i18nText("auto.cf0edd5e4fda", {}, "common");
  return <div className={`realtime-status realtime-status-${state}`} role="status">{text}</div>;
}

export function parseUserEvent(message: Pick<EventSourceMessage, "data" | "event" | "id">): UserEventEnvelope | null {
  if (!message.data) return null;
  try {
    const value = JSON.parse(message.data) as Partial<UserEventEnvelope>;
    if (!value || typeof value !== "object") return null;
    if (!eventTypes.has(String(value.event_type))) return null;
    if (value.event_version !== 1 || typeof value.event_id !== "number" || typeof value.aggregate_version !== "number") return null;
    if (!value.aggregate_type || !value.aggregate_id || !value.payload || typeof value.payload !== "object") return null;
    if (message.id && Number(message.id) !== value.event_id) return null;
    if (message.event && message.event !== value.event_type) return null;
    return value as UserEventEnvelope;
  } catch {
    return null;
  }
}

function parseControlEvent(message: Pick<EventSourceMessage, "data" | "event">): "ready" | "resync" | "draining" | null {
  if (!message.event.startsWith("connection.")) return null;
  if (message.event === "connection.ready") return "ready";
  if (message.event === "connection.resync_required") return "resync";
  if (message.event === "connection.server_draining") return "draining";
  return null;
}

function routeEvent(queryClient: QueryClient, event: UserEventEnvelope) {
  if (event.event_type.startsWith("notification.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.notifications.root });
  } else if (event.event_type.startsWith("atomic_task.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.atomicLists });
    if (event.atomic_task_id) void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.atomic(event.atomic_task_id) });
    if (event.dag_task_group_id) {
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.dag(event.dag_task_group_id) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.dagTasksRoot(event.dag_task_group_id) });
    }
  } else if (event.event_type.startsWith("task_attempt.")) {
    if (event.atomic_task_id) void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.attempts(event.atomic_task_id) });
  } else if (event.event_type.startsWith("task_group.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.groups });
    if (event.task_group_id) void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.group(event.task_group_id) });
  } else if (event.event_type.startsWith("dag_task_group.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.dags });
    if (event.dag_task_group_id) void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.dag(event.dag_task_group_id) });
  } else if (event.event_type.startsWith("artifact.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.artifacts.root });
    if (event.artifact_id) void queryClient.invalidateQueries({ queryKey: queryKeys.artifacts.detail(event.artifact_id) });
    if (event.atomic_task_id) void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.atomic(event.atomic_task_id) });
    if (event.dag_task_group_id) void queryClient.invalidateQueries({ queryKey: queryKeys.tasks.dagTasksRoot(event.dag_task_group_id) });
  } else if (event.event_type.startsWith("asset_version.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.assetVersions.root });
    void queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
  } else if (event.event_type.startsWith("canvas.run.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.canvases.root });
    if (event.canvas_run_id) void queryClient.invalidateQueries({ queryKey: queryKeys.canvases.run(event.canvas_run_id) });
  } else if (event.event_type.startsWith("canvas.node.")) {
    void queryClient.invalidateQueries({ queryKey: queryKeys.canvases.root });
    if (event.canvas_run_id) void queryClient.invalidateQueries({ queryKey: queryKeys.canvases.run(event.canvas_run_id) });
    if (event.canvas_node_run_id) void queryClient.invalidateQueries({ queryKey: queryKeys.canvases.nodeRun(event.canvas_node_run_id) });
  }
  if (event.application_run_id) void queryClient.invalidateQueries({ queryKey: queryKeys.applicationRuns.detail(event.application_run_id) });
}

function getPayloadStatus(event: UserEventEnvelope) {
  const status = (event.payload as { status?: unknown }).status;
  return typeof status === "string" ? status : null;
}

function isAtomicTaskTerminal(status: string) {
  return ["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"].includes(status);
}

function getClientInstanceId() {
  const key = "sse:client-instance-id";
  const existing = sessionStorage.getItem(key);
  if (existing) return existing;
  const value = createUUID();
  sessionStorage.setItem(key, value);
  return value;
}

function parseCursor(value: string | null) {
  const cursor = Number(value);
  return Number.isSafeInteger(cursor) && cursor > 0 ? cursor : 0;
}

function unwrapSyncState(value: EventSyncState | { code: string }): EventSyncState {
  if ("code" in value) throw new Error(value.code);
  return value;
}

function unwrapEventList(value: UserEventListResponse | { code: string }): UserEventListResponse {
  if ("code" in value) throw new Error(value.code);
  return value;
}
