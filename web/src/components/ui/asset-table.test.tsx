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
});
