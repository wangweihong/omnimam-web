import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { setLanguagePreference } from "@/i18n";
import type { ProviderCapability } from "@/shared/api/generated/application-platform-client";
import { ProviderCapabilityDetailPanel } from "./provider-capability-detail-panel";

describe("ProviderCapabilityDetailPanel", () => {
  afterEach(async () => {
    cleanup();
    await setLanguagePreference("en-US");
  });

  it("renders contract-derived model, input, constraint, output, and note data", async () => {
    await setLanguagePreference("zh-CN");
    render(<ProviderCapabilityDetailPanel capability={capability} />);

    expect(screen.getByText("Dreamina Seedance 2.0")).toBeInTheDocument();
    expect(screen.getByText("Dreamina Seedance 2.0 Fast")).toBeInTheDocument();
    expect(screen.getByText("提示词")).toBeInTheDocument();
    expect(screen.getByText("content.text", { exact: false })).toBeInTheDocument();
    expect(screen.getByText("4k 输出仅适用于 standard 模型。")).toBeInTheDocument();
    expect(screen.getByText("video_url")).toBeInTheDocument();
    expect(screen.getByText("seed")).toBeInTheDocument();
    expect(screen.getByText("能力数据来自只读目录。")).toBeInTheDocument();
  });

  it("switches operation tabs and shows the matching schema", async () => {
    await setLanguagePreference("zh-CN");
    render(<ProviderCapabilityDetailPanel capability={capability} />);

    const imageToVideo = screen.getByRole("tab", { name: "图生视频" });
    fireEvent.click(imageToVideo);

    expect(imageToVideo).toHaveAttribute("aria-selected", "true");
    expect(screen.getByText("输入图片")).toBeInTheDocument();
    expect(screen.queryByText("content.text", { exact: false })).not.toBeInTheDocument();
  });
});

const capability: ProviderCapability = {
  schema_version: "1.0",
  id: "seedance-byteplus",
  name: "Seedance on BytePlus",
  kind: "catalog",
  origin: "directory",
  binding_policy: "manual",
  application_engine_type_id: "byteplus_modelark",
  revision: "2026-07-15.1",
  enabled: true,
  provider: {
    name: "ByteDance Seedance",
    model_owner: "ByteDance Seed",
    serving_platform: "BytePlus ModelArk",
  },
  sources: [],
  models: [
    {
      id: "seedance-2.0",
      provider_model_id: "dreamina-seedance-2-0",
      display_name: "Dreamina Seedance 2.0",
      family: "seedance-2.0",
      variant: "standard",
      lifecycle: { status: "active" },
      limits: { output_resolutions: ["480p", "720p", "4k"] },
    },
    {
      id: "seedance-2.0-fast",
      provider_model_id: "dreamina-seedance-2-0-fast",
      display_name: "Dreamina Seedance 2.0 Fast",
      family: "seedance-2.0",
      variant: "fast",
      lifecycle: { status: "active" },
      limits: { output_resolutions: ["480p", "720p"] },
    },
  ],
  operations: [
    {
      id: "text-to-video",
      capability_definition_id: "video.text_to_video",
      execution_mode: "asynchronous",
      input_media_types: ["text"],
      output_media_types: ["video", "json"],
    },
    {
      id: "image-to-video",
      capability_definition_id: "video.image_to_video",
      execution_mode: "asynchronous",
      input_media_types: ["text", "image"],
      output_media_types: ["video", "json"],
    },
  ],
  variants: [
    {
      id: "standard-text-to-video",
      model_id: "seedance-2.0",
      operation_id: "text-to-video",
      lifecycle: { status: "active" },
      input_schema: {
        type: "object",
        required: ["prompt"],
        properties: {
          prompt: { type: "string", minLength: 1, maxLength: 10000, "x-provider-parameter": "content.text" },
          resolution: { type: "string", enum: ["480p", "720p", "4k"], default: "720p" },
        },
        "x-omnimam-constraints": ["4k 输出仅适用于 standard 模型。"],
      },
      output_schema: {
        type: "object",
        required: ["task_id", "video_url"],
        properties: {
          task_id: { type: "string" },
          video_url: { type: "string", format: "uri" },
        },
      },
      unsupported_parameters: ["seed"],
    },
    {
      id: "standard-image-to-video",
      model_id: "seedance-2.0",
      operation_id: "image-to-video",
      lifecycle: { status: "active" },
      input_schema: {
        type: "object",
        required: ["input_images"],
        properties: {
          input_images: { type: "array", minItems: 1, maxItems: 2, items: { type: "string", format: "asset_image" } },
        },
      },
      output_schema: {
        type: "object",
        required: ["video_url"],
        properties: { video_url: { type: "string", format: "uri" } },
      },
    },
  ],
  notes: ["能力数据来自只读目录。"],
  availability: "available",
  loaded_at: "2026-07-26T00:00:00Z",
};
