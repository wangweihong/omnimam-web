import { describe, expect, it } from "vitest";

import { ApiError } from "@/shared/api/client";
import {
  assertStudioAgentStreamResponse,
  getStudioAgentStreamRetryDelay,
  parseStudioAgentInvocationEvent,
  shouldPollStudioAgentQuery,
  StudioAgentStreamConnectionError,
} from "./appstudio-agent-stream";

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

describe("AppStudio Agent stream retry policy", () => {
  it("accepts only a successful SSE response", () => {
    expect(() => assertStudioAgentStreamResponse(new Response(null, {
      status: 200,
      headers: { "Content-Type": "text/event-stream;charset=UTF-8" },
    }))).not.toThrow();

    expect(() => assertStudioAgentStreamResponse(new Response(null, {
      status: 200,
      headers: { "Content-Type": "application/json" },
    }))).toThrow(StudioAgentStreamConnectionError);
  });

  it("marks 404 as fatal and 5xx as retryable", () => {
    let fatalError: StudioAgentStreamConnectionError | undefined;
    try {
      assertStudioAgentStreamResponse(new Response(null, { status: 404 }));
      throw new Error("Expected the 404 response to be rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(StudioAgentStreamConnectionError);
      expect((error as StudioAgentStreamConnectionError).retryable).toBe(false);
      fatalError = error as StudioAgentStreamConnectionError;
    }

    let retryableError: StudioAgentStreamConnectionError | undefined;
    try {
      assertStudioAgentStreamResponse(new Response(null, { status: 503 }));
      throw new Error("Expected the 503 response to be rejected");
    } catch (error) {
      expect(error).toBeInstanceOf(StudioAgentStreamConnectionError);
      expect((error as StudioAgentStreamConnectionError).retryable).toBe(true);
      retryableError = error as StudioAgentStreamConnectionError;
    }

    expect(() => getStudioAgentStreamRetryDelay(fatalError, 1)).toThrow(fatalError);
    expect(getStudioAgentStreamRetryDelay(retryableError, 1)).toBe(1_000);
    expect(getStudioAgentStreamRetryDelay(retryableError, 2)).toBe(2_000);
    expect(() => getStudioAgentStreamRetryDelay(retryableError, 3)).toThrow(retryableError);
  });

  it("does not degraded-poll a non-retryable REST 4xx", () => {
    const missingRoute = new ApiError(404, {
      code: 404,
      message: "Page not found.",
      detail: "Page not found.",
      retryable: false,
    });

    expect(shouldPollStudioAgentQuery(missingRoute)).toBe(false);
    expect(shouldPollStudioAgentQuery(new ApiError(503, {
      code: 503,
      message: "Unavailable",
      retryable: true,
    }))).toBe(true);
    expect(shouldPollStudioAgentQuery(undefined)).toBe(true);
  });
});
