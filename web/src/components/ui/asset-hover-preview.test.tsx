import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AssetRepresentation, UserAsset } from "../../shared/api/generated/asset-library-client";
import {
  AssetHoverPreview,
  ASSET_HOVER_FRAME_COUNT,
  getUniformFrameIndexes,
  getVideoSampleTimes,
  isGifAsset,
  isMostlyBlackFrame,
  nextFrameIndex,
  selectHoverRepresentation,
} from "./asset-hover-preview";

const api = vi.hoisted(() => ({
  listRepresentations: vi.fn(),
  readContent: vi.fn(),
}));

vi.mock("../../shared/api/generated/asset-library-client", async (importOriginal) => ({
  ...await importOriginal<typeof import("../../shared/api/generated/asset-library-client")>(),
  list_asset_representations: api.listRepresentations,
  read_asset_representation_content: api.readContent,
}));

function asset(overrides: Partial<UserAsset> = {}): UserAsset {
  return {
    id: "asset-1",
    owner_user_id: "user-1",
    display_name: "still.png",
    original_name: "still.png",
    media_type: "image",
    format: "png",
    size_bytes: 10,
    source_type: "upload",
    status: "active",
    current_version_id: "version-1",
    thumbnail_status: "ready",
    preview_status: "ready",
    labels: {},
    tags: [],
    label_sources: {},
    tag_sources: {},
    resource_version: 1,
    created_at: "2026-07-22T00:00:00Z",
    updated_at: "2026-07-22T00:00:00Z",
    ...overrides,
  };
}

function representation(id: string, type: AssetRepresentation["representation_type"], overrides: Partial<AssetRepresentation> = {}): AssetRepresentation {
  return {
    id,
    asset_version_id: "version-1",
    representation_type: type,
    profile: "default",
    profile_version: "1",
    status: "ready",
    required: false,
    retry_count: 0,
    resource_version: 1,
    created_at: "2026-07-22T00:00:00Z",
    updated_at: "2026-07-22T00:00:00Z",
    ...overrides,
  };
}

describe("asset hover preview helpers", () => {
  it("selects the released representation priorities", () => {
    const items = [
      representation("thumbnail", "thumbnail"),
      representation("original", "original"),
      representation("preview", "preview"),
      representation("playback", "playback"),
    ];
    expect(selectHoverRepresentation(asset(), items).representation?.id).toBe("preview");
    expect(selectHoverRepresentation(asset({ media_type: "video", format: "mp4" }), items).representation?.id).toBe("playback");
    expect(selectHoverRepresentation(asset({ display_name: "motion.gif", original_name: "motion.gif", format: "gif" }), items).representation?.id).toBe("original");
    expect(selectHoverRepresentation(asset({ display_name: "motion.gif", original_name: "motion.gif", format: "gif" }), [representation("thumbnail", "thumbnail")]).kind).toBe("image");
  });

  it("detects GIF from the asset or original representation", () => {
    expect(isGifAsset(asset({ format: "GIF" }))).toBe(true);
    expect(isGifAsset(asset({ display_name: "motion.GIF", original_name: "motion.GIF", format: "" }))).toBe(true);
    expect(isGifAsset(asset(), [representation("original", "original", { mime_type: "image/gif" })])).toBe(true);
    expect(isGifAsset(asset())).toBe(false);
  });

  it("builds six evenly distributed video samples inside the safe period", () => {
    const points = getVideoSampleTimes(10);
    expect(points).toHaveLength(ASSET_HOVER_FRAME_COUNT);
    expect(points[0]).toBeCloseTo(0.2);
    expect(points.every((point, index) => index === 0 || point > points[index - 1])).toBe(true);
    expect(points[points.length - 1]).toBeLessThan(9.99);
    expect(getUniformFrameIndexes(20)).toEqual([0, 4, 8, 11, 15, 19]);
  });

  it("identifies high-ratio black frames and loops indexes", () => {
    expect(isMostlyBlackFrame(new Uint8ClampedArray(64 * 4))).toBe(true);
    const bright = new Uint8ClampedArray(64 * 4).fill(255);
    expect(isMostlyBlackFrame(bright)).toBe(false);
    expect(nextFrameIndex(5, 6)).toBe(0);
    expect(nextFrameIndex(0, 0)).toBe(0);
  });
});

describe("AssetHoverPreview", () => {
  beforeEach(() => {
    api.listRepresentations.mockReset();
    api.readContent.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("keeps the thumbnail visible until a static preview resolves", async () => {
    let resolveList!: (value: { total: number; items: AssetRepresentation[] }) => void;
    const blob = new Blob(["preview"], { type: "image/png" });
    api.listRepresentations.mockReturnValue(new Promise((resolve) => { resolveList = resolve; }));
    api.readContent.mockResolvedValue(blob);
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:hover-preview");
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const view = render(<AssetHoverPreview asset={asset()} open allowControlledPreview thumbnailUrl="/thumb.png" onAspectRatioChange={vi.fn()} />);

    expect(view.container.querySelector("img")).toHaveAttribute("src", "/thumb.png");
    resolveList({ total: 1, items: [representation("preview", "preview", { mime_type: "image/png" })] });
    await waitFor(() => expect(view.container.querySelector("img")).toHaveAttribute("src", "blob:hover-preview"));
    expect(api.readContent).toHaveBeenCalledWith(
      { representation_id: "preview", disposition: "inline" },
      expect.objectContaining({ signal: expect.any(AbortSignal) }),
    );
    expect(createObjectURL).toHaveBeenCalledWith(blob);

    view.unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:hover-preview");
  });

  it("does not request controlled content without both preview permissions", () => {
    render(<AssetHoverPreview asset={asset()} open allowControlledPreview={false} onAspectRatioChange={vi.fn()} />);
    expect(screen.getByRole("img", { name: /preview unavailable|预览不可用/i })).toBeInTheDocument();
    expect(api.listRepresentations).not.toHaveBeenCalled();
    expect(api.readContent).not.toHaveBeenCalled();
  });

  it("shows a type poster when no visual representation exists", async () => {
    api.listRepresentations.mockResolvedValue({ total: 1, items: [representation("original", "original", { mime_type: "text/plain" })] });
    const view = render(<AssetHoverPreview asset={asset({ media_type: "text", format: "txt" })} open allowControlledPreview onAspectRatioChange={vi.fn()} />);
    await waitFor(() => expect(api.listRepresentations).toHaveBeenCalled());
    expect(view.container.querySelector(".asset-hover-placeholder")).toBeInTheDocument();
    expect(api.readContent).not.toHaveBeenCalled();
  });

  it("aborts an in-flight representation request when the card closes", async () => {
    let aborted = false;
    api.listRepresentations.mockImplementation((_params, options: { signal: AbortSignal }) => new Promise((_resolve, reject) => {
      options.signal.addEventListener("abort", () => {
        aborted = true;
        reject(new DOMException("Aborted", "AbortError"));
      });
    }));
    const view = render(<AssetHoverPreview asset={asset()} open allowControlledPreview onAspectRatioChange={vi.fn()} />);
    await waitFor(() => expect(api.listRepresentations).toHaveBeenCalled());
    view.rerender(<AssetHoverPreview asset={asset()} open={false} allowControlledPreview onAspectRatioChange={vi.fn()} />);
    await waitFor(() => expect(aborted).toBe(true));
  });

  it("updates the aspect ratio from a loaded thumbnail", () => {
    const onAspectRatioChange = vi.fn();
    const view = render(<AssetHoverPreview asset={asset()} open={false} allowControlledPreview thumbnailUrl="/thumb.png" onAspectRatioChange={onAspectRatioChange} />);
    const image = view.container.querySelector("img")!;
    Object.defineProperties(image, { naturalWidth: { value: 400 }, naturalHeight: { value: 200 } });
    fireEvent.load(image);
    expect(onAspectRatioChange).toHaveBeenLastCalledWith(2);
  });
});
