import { describe, expect, it } from "vitest";

import { buildApplicationVersionContract } from "./application-template-contract";

describe("buildApplicationVersionContract", () => {
  it("derives application schemas from a ComfyUI template contract", () => {
    const result = buildApplicationVersionContract({
      inputs: [{ key: "158_text", label: "Prompt", data_type: "string", required: true, connectable: false, default_value: "portrait" }],
      outputs: [{ key: "images", label: "Images", data_type: "IMAGE", media_type: "image" }],
    });

    expect(result.input_schema).toEqual({
      type: "object",
      properties: {
        "158_text": {
          type: "string",
          title: "Prompt",
          default: "portrait",
          connectable: false,
          literal_allowed: true,
        },
      },
      required: ["158_text"],
    });
    expect(result.output_schema).toEqual({
      type: "object",
      properties: { images: { type: "string", title: "Images" } },
      required: ["images"],
    });
    expect(result.parameter_policies).toEqual({});
  });

  it("uses provider field names when detailed inputs are unavailable", () => {
    const result = buildApplicationVersionContract({ fields: ["prompt", "duration"] });

    expect(result.inputs.map((field) => field.key)).toEqual(["prompt", "duration"]);
    expect(result.input_schema).toMatchObject({
      type: "object",
      properties: { prompt: { type: "string" }, duration: { type: "string" } },
    });
  });
});
