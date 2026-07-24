import { describe, expect, it } from "vitest";

import type { ApplicationEngineType } from "./api/generated/application-platform-client";
import { getEngineCapabilityOptions } from "./application-workflow-capabilities";

const engineType: ApplicationEngineType = {
  id: "comfyui",
  name: "ComfyUI",
  enabled: true,
  engine_adapter_id: "comfyui",
  operation_executors: {
    "video.text_to_video": "comfyui_workflow",
    "image.edit": "comfyui_workflow",
  },
  capability_definitions: {
    "zh-CN": ["图像编辑", "文生视频"],
    "en-US": ["Image Editing", "Text to Video"],
  },
};

describe("getEngineCapabilityOptions", () => {
  it("pairs sorted executor keys with Chinese names", () => {
    expect(getEngineCapabilityOptions(engineType, "zh-CN")).toEqual([
      { id: "image.edit", name: "图像编辑" },
      { id: "video.text_to_video", name: "文生视频" },
    ]);
  });

  it("uses English names without exposing a free-text value", () => {
    expect(getEngineCapabilityOptions(engineType, "en-US")).toEqual([
      { id: "image.edit", name: "Image Editing" },
      { id: "video.text_to_video", name: "Text to Video" },
    ]);
  });
});
