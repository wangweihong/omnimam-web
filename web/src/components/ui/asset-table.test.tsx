import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { UserAsset } from "../../shared/api/generated/asset-library-client";
import { AssetTable } from "./asset-table";

const asset: UserAsset = {
  id: "asset-1",
  owner_user_id: "user-1",
  display_name: "Reference image",
  media_type: "image",
  size_bytes: 1024,
  source_type: "upload",
  status: "active",
  thumbnail_status: "ready",
  labels: {},
  tags: [],
  label_sources: {},
  tag_sources: {},
  resource_version: 1,
  created_at: "2026-07-20T12:00:00Z",
  updated_at: "2026-07-20T12:00:00Z"
};

describe("AssetTable", () => {
  it("uses page-local sequence numbers and opens the selected asset", () => {
    const onOpen = vi.fn();
    render(<AssetTable assets={[asset]} onOpen={onOpen} />);

    expect(screen.getByText("1")).toBeInTheDocument();
    fireEvent.click(screen.getByText(asset.display_name));
    expect(onOpen).toHaveBeenCalledWith(asset);
  });

  it("renders a ready thumbnail in grid mode", () => {
    const { container } = render(<AssetTable assets={[asset]} mode="small" thumbnailUrls={{ [asset.id]: "/thumbnail.png" }} onOpen={vi.fn()} />);

    expect(container.querySelector(".asset-grid-preview img")).toHaveAttribute("src", "/thumbnail.png");
  });

  it("renders a ready thumbnail in list mode", () => {
    const { container } = render(<AssetTable assets={[asset]} thumbnailUrls={{ [asset.id]: "/thumbnail.png" }} onOpen={vi.fn()} />);

    expect(container.querySelector(".asset-library-thumbnail img")).toHaveAttribute("src", "/thumbnail.png");
  });

  it("falls back to the media icon when the thumbnail fails", () => {
    const { container } = render(<AssetTable assets={[asset]} mode="large" thumbnailUrls={{ [asset.id]: "/broken.png" }} onOpen={vi.fn()} />);

    fireEvent.error(container.querySelector(".asset-grid-preview img") as HTMLImageElement);
    expect(container.querySelector(".asset-grid-preview img")).not.toBeInTheDocument();
    expect(container.querySelector(".asset-grid-preview svg")).toBeInTheDocument();
  });

  it("keeps the media icon while a thumbnail is not ready", () => {
    const pendingAsset = { ...asset, thumbnail_status: "pending" as const };
    const { container } = render(<AssetTable assets={[pendingAsset]} mode="small" thumbnailUrls={{ [pendingAsset.id]: "/thumbnail.png" }} onOpen={vi.fn()} />);

    expect(container.querySelector(".asset-grid-preview img")).not.toBeInTheDocument();
    expect(container.querySelector(".asset-grid-preview svg")).toBeInTheDocument();
  });
});
