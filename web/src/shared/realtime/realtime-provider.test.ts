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
});
