import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { ProviderCapability } from "@/shared/api/generated/application-platform-client";
import { ProviderCapabilityParameterDialog } from "./provider-capability-parameter-dialog";

describe("ProviderCapabilityParameterDialog", () => {
  afterEach(async () => {
    cleanup();
    await setLanguagePreference("en-US");
  });

  it("keeps required fields selected and returns the optional field selection", async () => {
    await setLanguagePreference("en-US");
    const onConfirm = vi.fn();
    render(
      <ProviderCapabilityParameterDialog
        capability={capability}
        operationID="text-to-video"
        onCancel={() => undefined}
        onConfirm={onConfirm}
      />,
    );

    const required = screen.getByRole("checkbox", { name: "Select parameter prompt" });
    expect(required).toBeChecked();
    expect(required).toBeDisabled();
    expect(screen.getAllByText("Not supported yet")).toHaveLength(2);

    fireEvent.click(screen.getByRole("checkbox", { name: "Select parameter resolution" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm parameters" }));

    expect(onConfirm).toHaveBeenCalledWith(["prompt"]);
  });

  it("switches model variants without losing the shared field selection", async () => {
    await setLanguagePreference("en-US");
    render(
      <ProviderCapabilityParameterDialog
        capability={capability}
        operationID="text-to-video"
        onCancel={() => undefined}
        onConfirm={() => undefined}
      />,
    );

    fireEvent.click(screen.getByRole("checkbox", { name: "Select parameter resolution" }));
    fireEvent.click(screen.getByRole("tab", { name: "Seedance Fast" }));
    expect(screen.getByRole("checkbox", { name: "Select parameter resolution" })).not.toBeChecked();
  });
});

const capability: ProviderCapability = {
  schema_version: "1.0",
  id: "seedance",
  name: "Seedance",
  kind: "catalog",
  origin: "directory",
  binding_policy: "manual",
  application_engine_type_id: "modelark",
  revision: "1",
  enabled: true,
  provider: { name: "ByteDance" },
  sources: [],
  models: [
    { id: "standard", provider_model_id: "standard", display_name: "Seedance Standard", family: "seedance", variant: "standard", lifecycle: { status: "active" } },
    { id: "fast", provider_model_id: "fast", display_name: "Seedance Fast", family: "seedance", variant: "fast", lifecycle: { status: "active" } },
  ],
  operations: [
    { id: "text-to-video", capability_definition_id: "video.text_to_video", execution_mode: "asynchronous", input_media_types: ["text"], output_media_types: ["video"] },
  ],
  variants: [
    {
      id: "standard-text-to-video",
      model_id: "standard",
      operation_id: "text-to-video",
      lifecycle: { status: "active" },
      input_schema: { type: "object", required: ["prompt"], properties: { prompt: { type: "string", maxLength: 1000 }, resolution: { type: "string", enum: ["720p", "4k"], default: "720p" } } },
      output_schema: { type: "object" },
    },
    {
      id: "fast-text-to-video",
      model_id: "fast",
      operation_id: "text-to-video",
      lifecycle: { status: "active" },
      input_schema: { type: "object", required: ["prompt"], properties: { prompt: { type: "string", maxLength: 1000 }, resolution: { type: "string", enum: ["720p"], default: "720p" } } },
      output_schema: { type: "object" },
    },
  ],
  availability: "available",
  loaded_at: "2026-07-28T00:00:00Z",
};
