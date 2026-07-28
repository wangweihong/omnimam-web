import { describe, expect, it } from "vitest";

import type { ComfyUIWorkflowInputCandidate } from "./api/generated/application-platform-client";
import { deriveComfyTemplateFixedParameters } from "./comfy-workflow-template-contract";

const candidates: ComfyUIWorkflowInputCandidate[] = [
  { node_id: "6", input_name: "text", classification: "exposable", data_type: "STRING", current_value: "portrait" },
  { node_id: "3", input_name: "seed", classification: "exposable", data_type: "INT", current_value: 42 },
  { node_id: "3", input_name: "steps", classification: "fixed_only", data_type: "INT", current_value: 24 },
  { node_id: "9", input_name: "images", classification: "connection", data_type: "IMAGE", current_value: ["3", 0] },
];

describe("deriveComfyTemplateFixedParameters", () => {
  it("fixes every unselected literal input and excludes selected or connected inputs", () => {
    expect(deriveComfyTemplateFixedParameters(candidates, new Set(["6:text"]))).toEqual([
      { node_id: "3", input_name: "seed", value: 42 },
      { node_id: "3", input_name: "steps", value: 24 },
    ]);
  });

  it("fixes all literal inputs when the user has not selected any input", () => {
    expect(deriveComfyTemplateFixedParameters(candidates, new Set())).toEqual([
      { node_id: "6", input_name: "text", value: "portrait" },
      { node_id: "3", input_name: "seed", value: 42 },
      { node_id: "3", input_name: "steps", value: 24 },
    ]);
  });
});
