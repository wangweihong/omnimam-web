import { describe, expect, it } from "vitest";
import type { AssetRepresentation } from "../../shared/api/generated/asset-library-client";
import { selectAssetRepresentation } from "./asset-browser";

function representation(id: string, type: AssetRepresentation["representation_type"]): AssetRepresentation {
  return {
    id,
    asset_version_id: "version-1",
    representation_type: type,
    profile: "default",
    profile_version: "1",
    status: "ready",
    required: true,
    retry_count: 0,
    resource_version: 1,
    created_at: "2026-07-22T00:00:00Z",
    updated_at: "2026-07-22T00:00:00Z"
  };
}

describe("selectAssetRepresentation", () => {
  it("prefers playback for video and preview for images", () => {
    const items = [representation("original", "original"), representation("preview", "preview"), representation("playback", "playback")];

    expect(selectAssetRepresentation(items, "video")?.id).toBe("playback");
    expect(selectAssetRepresentation(items, "image")?.id).toBe("preview");
  });

  it("falls back to original content", () => {
    expect(selectAssetRepresentation([representation("original", "original")], "audio")?.id).toBe("original");
  });
});
