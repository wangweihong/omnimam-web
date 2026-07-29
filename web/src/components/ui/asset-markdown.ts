import type {
  AssetDetail,
  AssetRepresentation,
  AssetVersion,
} from "../../shared/api/generated/asset-library-client";

export const MAX_MARKDOWN_BYTES = 2 * 1024 * 1024;

const MARKDOWN_FORMATS = new Set(["md", "markdown"]);
const CANONICAL_TEXT_KEYS = ["text", "content", "prompt", "template"] as const;

export type CanonicalTextKey = typeof CANONICAL_TEXT_KEYS[number];

export type AssetMarkdownSource =
  | {
      kind: "canonical";
      content: string;
      contentKey: CanonicalTextKey;
      canonicalContent: Record<string, unknown>;
      profileVersion: string;
    }
  | {
      kind: "representation";
      representation: AssetRepresentation;
      fileName: string;
      mimeType: string;
      profileVersion: string;
    };

export function getAssetMarkdownSource(detail: AssetDetail): AssetMarkdownSource | undefined {
  const { asset, current_version: currentVersion } = detail;
  if (!currentVersion) return undefined;

  const currentRepresentations = detail.representations.filter(
    (representation) => representation.asset_version_id === currentVersion.id
      && representation.status === "ready",
  );
  const original = currentRepresentations.find(
    (representation) => representation.representation_type === "original"
      && representationMatchesMarkdown(representation, asset.original_name || asset.display_name, asset.format),
  );

  if (original) {
    return {
      kind: "representation",
      representation: original,
      fileName: markdownFileName(asset.original_name || asset.display_name),
      mimeType: isMarkdownMimeType(original.mime_type) ? original.mime_type! : "text/markdown;charset=UTF-8",
      profileVersion: currentVersion.profile_version,
    };
  }

  const canonical = extractCanonicalMarkdown(currentVersion);
  const canonicalExplicit = isMarkdownFormat(asset.format)
    || hasMarkdownExtension(asset.original_name)
    || hasMarkdownExtension(asset.display_name)
    || isMarkdownFormat(readString(currentVersion.content?.format));
  if (!canonical || !canonicalExplicit) return undefined;

  return {
    kind: "canonical",
    content: canonical.content,
    contentKey: canonical.key,
    canonicalContent: currentVersion.content || {},
    profileVersion: currentVersion.profile_version,
  };
}

export function extractCanonicalMarkdown(version?: AssetVersion | null) {
  if (!version?.content) return undefined;
  for (const key of CANONICAL_TEXT_KEYS) {
    const value = version.content[key];
    if (typeof value === "string") return { key, content: value };
  }
  return undefined;
}

export function updateCanonicalMarkdown(source: Extract<AssetMarkdownSource, { kind: "canonical" }>, content: string) {
  return {
    ...source.canonicalContent,
    [source.contentKey]: content,
  };
}

export function isMarkdownFormat(value?: string | null) {
  return MARKDOWN_FORMATS.has(normalizeFormat(value));
}

export function isMarkdownMimeType(value?: string | null) {
  return value?.toLowerCase().split(";")[0].trim() === "text/markdown";
}

export function hasMarkdownExtension(value?: string | null) {
  return Boolean(value && /\.(?:md|markdown)$/i.test(value.trim()));
}

export function markdownByteLength(value: string) {
  return new TextEncoder().encode(value).byteLength;
}

export function safeMarkdownUrl(url: string, key: string) {
  const normalized = url.trim();
  if (key === "href" && normalized.startsWith("#")) return normalized;

  try {
    const parsed = new URL(normalized);
    if (key === "src") {
      return parsed.protocol === "http:" || parsed.protocol === "https:" ? normalized : "";
    }
    return ["http:", "https:", "mailto:"].includes(parsed.protocol) ? normalized : "";
  } catch {
    return "";
  }
}

function representationMatchesMarkdown(representation: AssetRepresentation, fileName?: string, assetFormat?: string) {
  return isMarkdownMimeType(representation.mime_type)
    || isMarkdownFormat(representation.format)
    || isMarkdownFormat(assetFormat)
    || hasMarkdownExtension(fileName);
}

function normalizeFormat(value?: string | null) {
  return (value || "").trim().toLowerCase().replace(/^\./, "");
}

function markdownFileName(value: string) {
  const trimmed = value.trim() || "asset.md";
  return hasMarkdownExtension(trimmed) ? trimmed : `${trimmed}.md`;
}

function readString(value: unknown) {
  return typeof value === "string" ? value : undefined;
}
