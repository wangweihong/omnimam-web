import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { createElement, type ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { storeAuthSession } from "../auth/session";
import { parseUserEvent, RealtimeProvider, useRealtime } from "./realtime-provider";

const realtimeApi = vi.hoisted(() => ({
  getSyncState: vi.fn(),
  listEvents: vi.fn(),
}));

const realtimeTransport = vi.hoisted(() => ({
  fetchEventSource: vi.fn(),
}));

vi.mock("../api/generated/sse-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../api/generated/sse-client")>(),
  get_current_user_event_sync_state: realtimeApi.getSyncState,
  list_current_user_events: realtimeApi.listEvents,
}));

vi.mock("@microsoft/fetch-event-source", async (importOriginal) => ({
  ...await importOriginal<typeof import("@microsoft/fetch-event-source")>(),
  fetchEventSource: realtimeTransport.fetchEventSource,
}));

const valid = {
  event_id: 7,
  event_type: "atomic_task.progressed",
  event_version: 1,
  occurred_at: "2026-07-20T12:00:00Z",
  aggregate_type: "atomic_task",
  aggregate_id: "task-1",
  aggregate_version: 3,
  atomic_task_id: "task-1",
  payload: { status: "RUNNING", progress: 0.5 }
};

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  realtimeApi.getSyncState.mockReset();
  realtimeApi.listEvents.mockReset();
  realtimeTransport.fetchEventSource.mockReset();
  realtimeTransport.fetchEventSource.mockResolvedValue(undefined);
});

afterEach(cleanup);

describe("parseUserEvent", () => {
  it("accepts a matching v1 business event", () => {
    expect(parseUserEvent({ id: "7", event: valid.event_type, data: JSON.stringify(valid) }))
      .toMatchObject({ event_id: 7, aggregate_version: 3 });
  });

  it("ignores unknown, mismatched, or malformed events", () => {
    expect(parseUserEvent({ id: "7", event: "future.event", data: JSON.stringify({ ...valid, event_type: "future.event" }) })).toBeNull();
    expect(parseUserEvent({ id: "8", event: valid.event_type, data: JSON.stringify(valid) })).toBeNull();
    expect(parseUserEvent({ id: "7", event: valid.event_type, data: "{" })).toBeNull();
  });

  it("accepts workflow-canvas events from the shared user stream", () => {
    const canvasEvent = {
      ...valid,
      event_id: 9,
      event_type: "canvas.node.output_available",
      aggregate_type: "canvas_node_run",
      aggregate_id: "node-run-1",
      aggregate_version: 4,
      canvas_run_id: "canvas-run-1",
      canvas_node_run_id: "node-run-1",
      payload: {
        canvas_run_id: "canvas-run-1",
        canvas_node_run_id: "node-run-1",
        node_id: "image-node",
        execution_key: "image-node",
        artifact_id: "artifact-1",
        port_key: "image"
      }
    };
    expect(parseUserEvent({ id: "9", event: canvasEvent.event_type, data: JSON.stringify(canvasEvent) }))
      .toMatchObject({ event_type: "canvas.node.output_available", aggregate_version: 4 });
  });

  it("accepts Notification Center refresh hints from the shared user stream", () => {
    const notificationEvent = {
      ...valid,
      event_id: 10,
      event_type: "notification.updated",
      aggregate_type: "notification",
      aggregate_id: "notification-1",
      aggregate_version: 5,
      notification_id: "notification-1",
      payload: {
        notification_id: "notification-1",
        inbox_status: "read",
        changed_fields: ["inbox_status"]
      }
    };
    expect(parseUserEvent({ id: "10", event: notificationEvent.event_type, data: JSON.stringify(notificationEvent) }))
      .toMatchObject({ event_type: "notification.updated", notification_id: "notification-1", aggregate_version: 5 });
  });
});

describe("RealtimeProvider resync", () => {
  it("clears a stale persisted cursor and refreshes active queries once when the new cursor is zero", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const invalidateQueries = vi.spyOn(queryClient, "invalidateQueries").mockResolvedValue();
    const refetchQueries = vi.spyOn(queryClient, "refetchQueries").mockResolvedValue();
    sessionStorage.setItem("sse:client-instance-id", "client-1");
    sessionStorage.setItem("sse:last-event-id:user-1:client-1", "42");
    realtimeApi.getSyncState.mockResolvedValue({
      latest_event_id: 0,
      earliest_available_event_id: 0,
      retention_seconds: 86_400,
      server_time: "2026-08-01T00:00:00Z",
    });
    realtimeApi.listEvents.mockResolvedValue({ total: 0, items: [] });

    const wrapper = ({ children }: { children: ReactNode }) => createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RealtimeProvider, { children, enabled: true, userId: "user-1" }),
    );
    const { result } = renderHook(() => useRealtime(), { wrapper });

    await act(async () => result.current.resync());

    expect(result.current.lastEventId).toBe(0);
    expect(sessionStorage.getItem("sse:last-event-id:user-1:client-1")).toBeNull();
    expect(invalidateQueries).toHaveBeenCalledTimes(1);
    expect(invalidateQueries).toHaveBeenCalledWith();
    expect(refetchQueries).not.toHaveBeenCalled();
  });
});

describe("RealtimeProvider connection", () => {
  it("sends the access token and persisted cursor when opening the event stream", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    sessionStorage.setItem("sse:client-instance-id", "client-1");
    sessionStorage.setItem("sse:last-event-id:user-1:client-1", "42");
    storeAuthSession({
      accessToken: "access-token",
      refreshToken: "refresh-token",
      expiresIn: 300,
      remember: false,
    });

    const wrapper = ({ children }: { children: ReactNode }) => createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RealtimeProvider, { children, enabled: true, userId: "user-1" }),
    );
    renderHook(() => useRealtime(), { wrapper });

    await waitFor(() => expect(realtimeTransport.fetchEventSource).toHaveBeenCalledWith(
      "/api/v1/events/stream?client_instance_id=client-1",
      expect.objectContaining({
        headers: {
          Authorization: "Bearer access-token",
          "Last-Event-ID": "42",
        },
      }),
    ));
  });

  it("does not open the event stream without an access token", async () => {
    const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const wrapper = ({ children }: { children: ReactNode }) => createElement(
      QueryClientProvider,
      { client: queryClient },
      createElement(RealtimeProvider, { children, enabled: true, userId: "user-1" }),
    );
    const { result } = renderHook(() => useRealtime(), { wrapper });

    await waitFor(() => expect(result.current.state).toBe("disconnected"));
    expect(realtimeTransport.fetchEventSource).not.toHaveBeenCalled();
  });
});
