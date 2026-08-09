import { describe, expect, it } from "vitest";

import { parseStudioAgentInvocationEvent } from "./appstudio-agent-stream";

const invocationId = "invocation-1";
const validEvent = {
  invocation_id: invocationId,
  sequence_no: 3,
  occurred_at: "2026-08-09T06:00:00Z",
  event: "message.delta",
  payload: { message_id: "message-1", delta: "hello" },
};

describe("parseStudioAgentInvocationEvent", () => {
  it("accepts a contract-matching typed event", () => {
    expect(parseStudioAgentInvocationEvent({ id: "3", event: "message.delta", data: JSON.stringify(validEvent) }, invocationId))
      .toEqual(validEvent);
  });

  it("rejects mismatched cursors, event names, invocations, and malformed data", () => {
    expect(parseStudioAgentInvocationEvent({ id: "2", event: "message.delta", data: JSON.stringify(validEvent) }, invocationId)).toBeNull();
    expect(parseStudioAgentInvocationEvent({ id: "3", event: "message.completed", data: JSON.stringify(validEvent) }, invocationId)).toBeNull();
    expect(parseStudioAgentInvocationEvent({ id: "3", event: "message.delta", data: JSON.stringify(validEvent) }, "invocation-2")).toBeNull();
    expect(parseStudioAgentInvocationEvent({ id: "3", event: "message.delta", data: "{" }, invocationId)).toBeNull();
  });
});
