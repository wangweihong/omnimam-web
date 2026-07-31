import { describe, expect, it } from "vitest";
import { parseUserEvent } from "./realtime-provider";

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
