import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import type { AssetDetail } from "../../shared/api/generated/asset-library-client";
import { AssetEditorWorkspace } from "./asset-editor-workspace";
import { TooltipProvider } from "./tooltip";

const detail: AssetDetail = {
  asset: {
    id: "asset-1",
    owner_user_id: "user-1",
    display_name: "hero.png",
    media_type: "image",
    format: "png",
    size_bytes: 4096,
    width: 1920,
    height: 1080,
    source_type: "upload",
    status: "active",
    thumbnail_status: "ready",
    labels: {},
    tags: [],
    label_sources: {},
    tag_sources: {},
    resource_version: 1,
    created_at: "2026-07-26T08:00:00Z",
    updated_at: "2026-07-26T08:00:00Z",
  },
  current_version: null,
  versions: [],
  representations: [],
  collections: [],
  reference_summary: { reference_count: 0, sources: [] },
};

describe("AssetEditorWorkspace", () => {
  it("allows tool-category navigation while keeping backend actions disabled", () => {
    const { container } = render(
      <TooltipProvider>
        <AssetEditorWorkspace detail={detail} url="/media/hero.png" onClose={() => undefined} />
      </TooltipProvider>,
    );

    expect(container.querySelector(".asset-editor-workspace")).toHaveClass("asset-editor-workspace-floating-tools");
    expect(screen.getByRole("navigation", { name: "Editing tools" })).toHaveAttribute("aria-orientation", "vertical");
    expect(screen.getByRole("button", { name: "Save" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Brightness" })).toBeDisabled();

    fireEvent.click(screen.getByRole("button", { name: "Filters" }));
    expect(screen.getByRole("button", { name: "Filters" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "Filter preset" })).toBeDisabled();
  });

  it.each([
    ["video", "Frames", "Frame viewer"],
    ["audio", "Noise reduction", "Noise reduction level"],
    ["document", "Pages", "Delete page"],
  ] as const)("shows %s-specific navigation while keeping its actions disabled", (mediaType, category, action) => {
    const { container } = render(
      <TooltipProvider>
        <AssetEditorWorkspace
          detail={{ ...detail, asset: { ...detail.asset, media_type: mediaType } }}
          url="/media/example"
          onClose={() => undefined}
        />
      </TooltipProvider>,
    );

    if (mediaType === "video") {
      expect(container.querySelector(".asset-editor-workspace")).toHaveClass("asset-editor-workspace-floating-tools");
    } else {
      expect(container.querySelector(".asset-editor-workspace")).not.toHaveClass("asset-editor-workspace-floating-tools");
    }
    fireEvent.click(screen.getByRole("button", { name: category }));
    expect(screen.getByRole("button", { name: category })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: action })).toBeDisabled();
    expect(screen.getByRole("button", { name: action })).toHaveAttribute("aria-disabled", "true");
  });
});
