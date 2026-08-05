import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AssetDetail, UserAsset } from "../../shared/api/generated/asset-library-client";
import { ToastProvider } from "../ToastViewport";
import { AssetViewer } from "./asset-viewer";
import { useAssetWorkspaceStore } from "./asset-workspace-state";
import { TooltipProvider } from "./tooltip";

const api = vi.hoisted(() => ({
  getAsset: vi.fn(),
  getAccess: vi.fn(),
  getLineage: vi.fn(),
  listRelations: vi.fn(),
  listReferences: vi.fn(),
  listUsages: vi.fn(),
}));

vi.mock("@tanstack/react-virtual", () => ({
  useVirtualizer: ({ count }: { count: number }) => ({
    getTotalSize: () => count * 88,
    getVirtualItems: () => Array.from({ length: count }, (_, index) => ({
      index,
      key: index,
      start: index * 88,
    })),
    scrollToIndex: () => undefined,
  }),
}));

vi.mock("../../shared/api/generated/asset-library-client", () => ({
  get_asset: api.getAsset,
  get_asset_lineage: api.getLineage,
  get_asset_representation_access_url: api.getAccess,
  list_asset_relations: api.listRelations,
  list_asset_references: api.listReferences,
  list_asset_usages: api.listUsages,
}));

vi.mock("./asset-browser", () => ({
  selectAssetRepresentation: (items: AssetDetail["representations"]) => items[0],
  useAssetMediaUrl: () => ({ data: undefined }),
}));

vi.mock("./asset-representation-content", () => ({
  useAssetRepresentationContentUrl: (representationId?: string) => ({
    data: representationId ? "blob:asset-preview" : undefined,
    error: null,
    isLoading: false,
    refetch: vi.fn(),
  }),
}));

vi.mock("./asset-media-viewer", () => ({
  AssetMediaViewer: ({ detail, url, onEnterEdit }: { detail: AssetDetail; url?: string; onEnterEdit?: () => void }) => (
    <div>
      {detail.asset.display_name} media
      {url && onEnterEdit ? <button type="button" data-testid="media-editor-entry" onClick={onEnterEdit}>Enter edit mode</button> : null}
    </div>
  ),
}));

vi.mock("./asset-structure-view", () => ({
  AssetStructureView: () => <div>structure canvas</div>,
}));

const asset: UserAsset = {
  id: "asset-1",
  owner_user_id: "user-1",
  display_name: "hero.png",
  media_type: "image",
  format: "png",
  size_bytes: 4096,
  source_type: "upload",
  status: "active",
  current_version_id: "version-1",
  thumbnail_status: "ready",
  labels: {},
  tags: [],
  label_sources: {},
  tag_sources: {},
  resource_version: 1,
  created_at: "2026-07-26T08:00:00Z",
  updated_at: "2026-07-26T08:00:00Z",
};
const nextAsset: UserAsset = {
  ...asset,
  id: "asset-2",
  display_name: "next.png",
};
const videoAsset: UserAsset = {
  ...asset,
  id: "asset-3",
  display_name: "clip.mp4",
  media_type: "video",
  format: "mp4",
};
const audioAsset: UserAsset = {
  ...asset,
  id: "asset-4",
  display_name: "sound.mp3",
  media_type: "audio",
  format: "mp3",
};

const detail: AssetDetail = {
  asset,
  current_version: null,
  versions: [],
  representations: [{
    id: "representation-1",
    asset_version_id: "version-1",
    representation_type: "preview",
    profile: "web",
    profile_version: "1",
    status: "ready",
    required: true,
    retry_count: 0,
    resource_version: 1,
    created_at: "2026-07-26T08:00:00Z",
    updated_at: "2026-07-26T08:00:00Z",
  }],
  collections: [],
  reference_summary: { reference_count: 0, sources: [] },
};

function renderViewer(onOpenFullDetails = vi.fn()) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const onNavigate = vi.fn();
  return {
    onOpenFullDetails,
    onNavigate,
    ...render(
      <QueryClientProvider client={client}>
        <ToastProvider>
          <TooltipProvider>
            <AssetViewer
              assetId={asset.id}
              contextAssets={[asset, nextAsset, videoAsset, audioAsset]}
              contextAvailable
              canReadContent
              canReadReferences
              canReadRepresentations
              canReadStorage={false}
              canUpdate={false}
              canUpload={false}
              onLoadMore={vi.fn()}
              onClose={vi.fn()}
              onNavigate={onNavigate}
              onOpenFullDetails={onOpenFullDetails}
            />
          </TooltipProvider>
        </ToastProvider>
      </QueryClientProvider>,
    ),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
  api.getAsset.mockResolvedValue(detail);
  api.getAccess.mockResolvedValue({ representation_id: "representation-1", access_url: "/media/hero.png", expires_at: "2026-07-26T09:00:00Z" });
  api.getLineage.mockResolvedValue({ asset_id: asset.id, nodes: [], edges: [] });
  api.listRelations.mockResolvedValue({ total: 0, items: [] });
  api.listReferences.mockResolvedValue({ total: 0, items: [] });
  api.listUsages.mockResolvedValue({ total: 0, items: [] });
  useAssetWorkspaceStore.getState().setViewerPanelCollapsed(false);
});

afterEach(cleanup);

describe("AssetViewer", () => {
  it("keeps share and edit disabled while preserving the full-details entry", async () => {
    const onOpenFullDetails = vi.fn();
    renderViewer(onOpenFullDetails);

    expect(await screen.findByText("hero.png media")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Share" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Download" })).toBeEnabled();

    const fullDetailsButtons = screen.getAllByRole("button", { name: "Full details" });
    expect(fullDetailsButtons).toHaveLength(2);
    fireEvent.click(fullDetailsButtons[0]);
    expect(onOpenFullDetails).toHaveBeenCalledWith(detail);
  });

  it("collapses and restores the information panel", async () => {
    renderViewer();
    expect(await screen.findAllByText("Asset information")).toHaveLength(2);

    fireEvent.click(screen.getAllByRole("button", { name: "Collapse asset information" })[0]);
    await waitFor(() => expect(screen.getByRole("button", { name: "Expand asset information" })).toBeInTheDocument());
  });

  it("renders filmstrip items without media-type dots and marks playable media", async () => {
    renderViewer();
    await screen.findByText("hero.png media");

    await waitFor(() => expect(document.querySelectorAll(".asset-filmstrip-item").length).toBeGreaterThan(0));
    expect(document.querySelector(".asset-filmstrip-type-dot")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: videoAsset.display_name }).querySelector(".asset-filmstrip-play-badge")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: audioAsset.display_name }).querySelector(".asset-filmstrip-play-badge")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: asset.display_name }).querySelector(".asset-filmstrip-play-badge")).not.toBeInTheDocument();
  });

  it("switches to the next asset only when the wheel is used over the filmstrip", async () => {
    const { onNavigate } = renderViewer();
    await screen.findByText("hero.png media");
    const filmstrip = document.querySelector(".asset-filmstrip");
    const stage = document.querySelector(".asset-viewer-stage");

    expect(filmstrip).toBeInTheDocument();
    expect(stage).toBeInTheDocument();
    fireEvent.wheel(stage!, { deltaY: 100 });
    expect(onNavigate).not.toHaveBeenCalled();

    fireEvent.wheel(filmstrip!, { deltaY: 100 });
    expect(onNavigate).toHaveBeenCalledOnce();
    expect(onNavigate).toHaveBeenCalledWith(nextAsset);
  });

  it("enters the editor workspace from the preview while keeping the header edit disabled", async () => {
    renderViewer();
    await screen.findByText("hero.png media");

    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled();
    expect(document.querySelector(".asset-viewer-enter-editor")).not.toBeInTheDocument();
    fireEvent.click(screen.getByTestId("media-editor-entry"));

    expect(screen.getByRole("region", { name: "Asset edit mode" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(document.querySelector(".asset-filmstrip")).toHaveAttribute("aria-disabled", "true");

    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("region", { name: "Asset edit mode" })).not.toBeInTheDocument();
  });

  it("passes the video editor entry into the media controls", async () => {
    api.getAsset.mockResolvedValue({
      ...detail,
      asset: { ...asset, media_type: "video", format: "mp4", display_name: "clip.mp4" },
      representations: [{ ...detail.representations[0], representation_type: "playback", mime_type: "video/mp4" }],
    });
    renderViewer();

    await screen.findByText("clip.mp4 media");
    expect(screen.getByTestId("media-editor-entry")).toBeInTheDocument();
    expect(document.querySelector(".asset-viewer-enter-editor-video")).not.toBeInTheDocument();
  });

  it("switches video assets with arrow keys without showing stage navigation buttons", async () => {
    api.getAsset.mockResolvedValue({
      ...detail,
      asset: { ...asset, media_type: "video", format: "mp4", display_name: "clip.mp4" },
      representations: [{ ...detail.representations[0], representation_type: "playback", mime_type: "video/mp4" }],
    });
    const { onNavigate } = renderViewer();
    await screen.findByText("clip.mp4 media");

    fireEvent.keyDown(window, { key: "ArrowRight" });

    expect(onNavigate).toHaveBeenCalledWith(nextAsset);
    expect(screen.queryByRole("button", { name: "Next asset" })).not.toBeInTheDocument();
  });

  it("keeps the read-only editor entry available when no Representation can be previewed", async () => {
    api.getAsset.mockResolvedValue({ ...detail, representations: [] });
    renderViewer();

    await screen.findByText("hero.png media");
    fireEvent.click(screen.getByRole("button", { name: "Enter edit mode" }));

    expect(screen.getByRole("region", { name: "Asset edit mode" })).toBeInTheDocument();
    expect(screen.getByText("Preview unavailable")).toBeInTheDocument();
    expect(api.getAccess).not.toHaveBeenCalled();
  });
});
