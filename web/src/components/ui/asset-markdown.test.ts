import { describe, expect, it } from "vitest";

import type { AssetDetail, AssetRepresentation, AssetVersion, UserAsset } from "../../shared/api/generated/asset-library-client";
import {
  getAssetMarkdownSource,
  hasMarkdownExtension,
  isMarkdownFormat,
  isMarkdownMimeType,
  markdownByteLength,
  safeMarkdownUrl,
  updateCanonicalMarkdown,
} from "./asset-markdown";

const version: AssetVersion = {
  id: "version-1",
  asset_id: "asset-1",
  owner_user_id: "user-1",
  version_no: 1,
  status: "ready",
  source_type: "upload",
  content: { format: "markdown", text: "# Canonical", metadata: "preserved" },
  profile_version: "canonical-v1",
  expected_count: 0,
  completed_count: 0,
  failed_count: 0,
  resource_version: 1,
  created_at: "2026-07-29T00:00:00Z",
  updated_at: "2026-07-29T00:00:00Z",
};

const asset: UserAsset = {
  id: "asset-1",
  owner_user_id: "user-1",
  display_name: "README.md",
  original_name: "README.md",
  media_type: "text",
  format: "md",
  size_bytes: 128,
  source_type: "upload",
  status: "active",
  current_version_id: version.id,
  thumbnail_status: "none",
  labels: {},
  tags: [],
  label_sources: {},
  tag_sources: {},
  resource_version: 1,
  created_at: "2026-07-29T00:00:00Z",
  updated_at: "2026-07-29T00:00:00Z",
};

function representation(overrides: Partial<AssetRepresentation> = {}): AssetRepresentation {
  return {
    id: "representation-1",
    asset_version_id: version.id,
    representation_type: "original",
    profile: "original",
    profile_version: "default-v1",
    format: "md",
    mime_type: "text/markdown",
    status: "ready",
    required: true,
    retry_count: 0,
    resource_version: 1,
    created_at: "2026-07-29T00:00:00Z",
    updated_at: "2026-07-29T00:00:00Z",
    ...overrides,
  };
}

function detail(representations: AssetRepresentation[]): AssetDetail {
  return {
    asset,
    current_version: version,
    versions: [version],
    representations,
    collections: [],
    reference_summary: { reference_count: 0, sources: [] },
  };
}

describe("asset Markdown detection", () => {
  it("recognizes explicit extensions, MIME types, and formats", () => {
    expect(hasMarkdownExtension("README.md")).toBe(true);
    expect(hasMarkdownExtension("guide.markdown")).toBe(true);
    expect(isMarkdownMimeType("text/markdown; charset=utf-8")).toBe(true);
    expect(isMarkdownFormat(".MD")).toBe(true);
    expect(isMarkdownFormat("txt")).toBe(false);
  });

  it("preserves uploaded Markdown as a representation source", () => {
    expect(getAssetMarkdownSource(detail([representation()]))).toMatchObject({
      kind: "representation",
      fileName: "README.md",
      mimeType: "text/markdown",
      profileVersion: "canonical-v1",
    });
  });

  it("uses canonical content only when Markdown is explicit and preserves other fields", () => {
    const source = getAssetMarkdownSource(detail([]));
    expect(source).toMatchObject({ kind: "canonical", content: "# Canonical", contentKey: "text" });
    expect(source?.kind === "canonical" && updateCanonicalMarkdown(source, "# Updated")).toEqual({
      format: "markdown",
      text: "# Updated",
      metadata: "preserved",
    });
  });

  it("does not reinterpret ordinary text as Markdown", () => {
    const ordinary = detail([]);
    ordinary.asset = { ...ordinary.asset, display_name: "notes.txt", original_name: "notes.txt", format: "txt" };
    ordinary.current_version = { ...version, content: { format: "plain_text", text: "# Plain" } };

    expect(getAssetMarkdownSource(ordinary)).toBeUndefined();
  });
});

describe("Markdown safety helpers", () => {
  it("allows only selected link and image protocols", () => {
    expect(safeMarkdownUrl("#section", "href")).toBe("#section");
    expect(safeMarkdownUrl("https://example.com", "href")).toBe("https://example.com");
    expect(safeMarkdownUrl("mailto:user@example.com", "href")).toBe("mailto:user@example.com");
    expect(safeMarkdownUrl("javascript:alert(1)", "href")).toBe("");
    expect(safeMarkdownUrl("./relative", "href")).toBe("");
    expect(safeMarkdownUrl("https://example.com/image.png", "src")).toBe("https://example.com/image.png");
    expect(safeMarkdownUrl("data:image/png;base64,AAAA", "src")).toBe("");
    expect(safeMarkdownUrl("./image.png", "src")).toBe("");
  });

  it("measures UTF-8 byte length", () => {
    expect(markdownByteLength("abc")).toBe(3);
    expect(markdownByteLength("中文")).toBe(6);
  });
});
