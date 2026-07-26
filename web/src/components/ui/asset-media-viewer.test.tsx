import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AssetDetail, UserAsset } from "../../shared/api/generated/asset-library-client";
import { AssetMediaViewer } from "./asset-media-viewer";
import { TooltipProvider } from "./tooltip";

const baseAsset: UserAsset = {
  id: "asset-1",
  owner_user_id: "user-1",
  display_name: "preview.mp4",
  media_type: "video",
  size_bytes: 2048,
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
};

function detail(mediaType: UserAsset["media_type"], name: string): AssetDetail {
  return {
    asset: { ...baseAsset, media_type: mediaType, display_name: name },
    current_version: null,
    versions: [],
    representations: [],
    collections: [],
    reference_summary: { reference_count: 0, sources: [] },
  };
}

function renderViewer(assetDetail: AssetDetail, url = "/media/example") {
  return render(<TooltipProvider><AssetMediaViewer detail={assetDetail} url={url} /></TooltipProvider>);
}

afterEach(() => vi.unstubAllGlobals());

describe("AssetMediaViewer", () => {
  it("shows the live image zoom between the zoom-out and zoom-in controls", async () => {
    renderViewer(detail("image", "poster.png"));

    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const scale = screen.getByRole("status", { name: "Current zoom: 100%" });

    expect(scale).toHaveTextContent("100%");
    expect(zoomOut.compareDocumentPosition(scale) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(scale.compareDocumentPosition(zoomIn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    fireEvent.click(zoomIn);
    await waitFor(() => expect(scale).not.toHaveTextContent("100%"));
  });

  it("renders real video controls while keeping advanced tools disabled", () => {
    const { container } = renderViewer(detail("video", "preview.mp4"));

    expect(container.querySelector(".video-js")).toBeInTheDocument();
    const progress = container.querySelector(".vjs-progress-control");
    const volume = container.querySelector(".vjs-volume-panel");
    expect(progress).toBeInTheDocument();
    expect(container.querySelector(".vjs-current-time-display")).toBeInTheDocument();
    expect(container.querySelector(".vjs-duration-display")).toBeInTheDocument();
    expect(container.querySelector(".vjs-remaining-time")).not.toBeInTheDocument();
    expect(container.querySelectorAll(".vjs-volume-panel")).toHaveLength(1);
    expect(container.querySelector(".vjs-volume-panel-vertical")).toBeInTheDocument();
    expect(container.querySelector(".vjs-mute-control")).toBeEnabled();
    expect(progress!.compareDocumentPosition(volume!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByRole("button", { name: "Frame viewer" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keyframes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Step frame" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Capture frame" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Frame viewer" })).toHaveTextContent("");
  });

  it("falls back cleanly when the browser cannot generate an audio waveform", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("unavailable")));
    renderViewer(detail("audio", "meeting.mp3"));

    expect(await screen.findByText("Unable to generate audio waveform")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Edit audio" })).toBeDisabled();
  });

  it("keeps document editing visible but disabled", () => {
    renderViewer(detail("document", "report.pdf"));

    expect(screen.getByTitle("report.pdf")).toHaveAttribute("src", "/media/example");
    expect(screen.getByRole("button", { name: "Edit document" })).toBeDisabled();
  });
});
