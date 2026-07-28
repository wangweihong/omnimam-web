import { describe, expect, it } from "vitest";

import { buildTemplateCreateRequest } from "./ApplicationPlatform";

describe("buildTemplateCreateRequest", () => {
  it("builds the provider template contract from selected fields", () => {
    expect(buildTemplateCreateRequest({
      name: "  Seedance template  ",
      description: "  ",
      capability_definition_id: "video.text_to_video",
      provider_capability_id: "seedance-byteplus",
      provider_operation_id: "text-to-video",
    }, ["prompt", "resolution"])).toEqual({
      name: "Seedance template",
      description: undefined,
      capability_definition_id: "video.text_to_video",
      capability_source_type: "provider_capability",
      provider_capability_id: "seedance-byteplus",
      provider_operation_id: "text-to-video",
      template_contract: { fields: ["prompt", "resolution"] },
    });
  });
});
