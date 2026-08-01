import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import videojs from "video.js";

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

function renderViewer(assetDetail: AssetDetail, url = "/media/example", onEnterEdit?: () => void) {
  return render(<TooltipProvider><AssetMediaViewer detail={assetDetail} url={url} onEnterEdit={onEnterEdit} /></TooltipProvider>);
}

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("AssetMediaViewer", () => {
  it("shows image zoom controls and moves the editor entry into the image toolbar", async () => {
    const onEnterEdit = vi.fn();
    const { container } = renderViewer(detail("image", "poster.png"), "/media/example", onEnterEdit);

    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    const zoomIn = screen.getByRole("button", { name: "Zoom in" });
    const scale = screen.getByRole("status", { name: "Current zoom: 100%" });
    const enterEditMode = screen.getByRole("button", { name: "Enter edit mode" });

    expect(scale).toHaveTextContent("100%");
    expect(zoomOut.compareDocumentPosition(scale) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(scale.compareDocumentPosition(zoomIn) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Edit image" })).not.toBeInTheDocument();
    expect(container.querySelector(".asset-image-tools")).toContainElement(enterEditMode);
    expect(enterEditMode).toHaveAttribute("data-size", "icon");

    fireEvent.click(enterEditMode);
    expect(onEnterEdit).toHaveBeenCalledOnce();

    fireEvent.click(zoomIn);
    await waitFor(() => expect(scale).not.toHaveTextContent("100%"));
  });

  it("fits an image to the preview viewport instead of only centering at 100%", async () => {
    const { container } = renderViewer(detail("image", "poster.png"));
    const wrapper = container.querySelector(".asset-image-transform") as HTMLDivElement;
    const content = container.querySelector(".asset-image-transform-content") as HTMLDivElement;
    const image = content.querySelector("img") as HTMLImageElement;

    Object.defineProperties(wrapper, {
      offsetWidth: { configurable: true, value: 800 },
      offsetHeight: { configurable: true, value: 600 },
    });
    Object.defineProperties(content, {
      offsetWidth: { configurable: true, value: 800 },
      offsetHeight: { configurable: true, value: 1200 },
    });
    Object.defineProperties(image, {
      offsetWidth: { configurable: true, value: 800 },
      offsetHeight: { configurable: true, value: 1200 },
    });
    vi.spyOn(wrapper, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 600));
    vi.spyOn(content, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 1200));
    vi.spyOn(image, "getBoundingClientRect").mockReturnValue(new DOMRect(0, 0, 800, 1200));

    fireEvent.click(screen.getByRole("button", { name: "Fit to window" }));

    await waitFor(() => expect(screen.getByRole("status", { name: "Current zoom: 50%" })).toBeInTheDocument());
  });

  it("renders real video controls while keeping advanced tools disabled", async () => {
    const onEnterEdit = vi.fn();
    const { container } = renderViewer(detail("video", "preview.mp4"), "/media/example", onEnterEdit);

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
    const pictureInPicture = container.querySelector(".vjs-picture-in-picture-control");
    const fullscreen = container.querySelector(".vjs-fullscreen-control");
    expect(volume!.compareDocumentPosition(pictureInPicture!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(pictureInPicture!.compareDocumentPosition(fullscreen!) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    const videoTools = screen.getByRole("button", { name: "Video tools" });
    expect(videoTools).toHaveAttribute("aria-expanded", "false");
    fireEvent.pointerEnter(videoTools, { pointerType: "mouse" });
    await waitFor(() => expect(videoTools).toHaveAttribute("aria-expanded", "true"));
    expect(screen.getByRole("button", { name: "Frame viewer" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Keyframes" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Step frame" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Capture frame" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Frame viewer" })).toHaveTextContent("");
    const enterEditMode = screen.getByRole("button", { name: "Enter edit mode" });
    expect(enterEditMode).toHaveAttribute("data-size", "icon");
    expect(enterEditMode).toHaveTextContent("");
    expect(container.querySelectorAll(".asset-video-tool-button")).toHaveLength(2);
    expect(screen.getByRole("group", { name: "Video tools" })).toBeInTheDocument();
    fireEvent.click(enterEditMode);
    expect(onEnterEdit).toHaveBeenCalledOnce();
    expect(container.querySelector(".asset-video-secondary-controls")).toBeInTheDocument();
    expect(container.querySelector(".vjs-fullscreen-control")).toBeInTheDocument();
    expect(container.querySelector(".vjs-skip-backward-5")).not.toBeInTheDocument();
    expect(container.querySelector(".vjs-skip-forward-5")).not.toBeInTheDocument();
  });

  it("fits the video player to the preview area and follows container resizes", () => {
    let resize: ResizeObserverCallback | undefined;
    const disconnect = vi.fn();
    class ControlledResizeObserver implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        resize = callback;
      }
      observe() {}
      unobserve() {}
      disconnect = disconnect;
    }
    vi.stubGlobal("ResizeObserver", ControlledResizeObserver);

    const { container } = renderViewer(detail("video", "preview.mp4"));
    const host = container.querySelector(".asset-video-player-host") as HTMLDivElement;
    const videoPlayer = container.querySelector(".video-js");
    const player = videojs.getPlayer(videoPlayer!.id);
    Object.defineProperties(host, {
      clientWidth: { configurable: true, value: 854 },
      clientHeight: { configurable: true, value: 706 },
    });

    resize?.([], {} as ResizeObserver);

    expect(player?.width()).toBe(854);
    expect(player?.height()).toBe(706);
    expect(player?.el().className).toContain("vjs-fill");

    cleanup();
    expect(disconnect).toHaveBeenCalled();
  });

  it("shows a central replay action when playback ends", async () => {
    const { container } = renderViewer(detail("video", "preview.mp4"));
    const videoPlayer = container.querySelector(".video-js");
    expect(videoPlayer).toBeInTheDocument();

    fireEvent.ended(videoPlayer!);

    await waitFor(() => expect(screen.getByRole("button", { name: "Replay video" })).toBeInTheDocument());
    expect(container.querySelector(".asset-video-ended")).toBeInTheDocument();
  });

  it("primes the first playback frame once without changing later play positions", () => {
    const { container } = renderViewer(detail("video", "preview.mp4"));
    const videoPlayer = container.querySelector(".video-js");
    expect(videoPlayer).toBeInTheDocument();
    const player = videojs.getPlayer(videoPlayer!.id);
    expect(player).toBeDefined();
    const currentTime = vi.spyOn(player!, "currentTime");

    fireEvent.play(videoPlayer!);
    expect(currentTime).toHaveBeenCalledWith(0.001);

    currentTime.mockClear();
    fireEvent.play(videoPlayer!);
    expect(currentTime).not.toHaveBeenCalledWith(0.001);
  });

  it("clears the ended overlay when seeking to a new playback position", async () => {
    const { container } = renderViewer(detail("video", "preview.mp4"));
    const videoPlayer = container.querySelector(".video-js");
    expect(videoPlayer).toBeInTheDocument();

    fireEvent.ended(videoPlayer!);
    await waitFor(() => expect(screen.getByRole("button", { name: "Replay video" })).toBeInTheDocument());

    fireEvent.seeking(videoPlayer!);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Replay video" })).not.toBeInTheDocument());
    expect(container.querySelector(".asset-video-ended")).not.toBeInTheDocument();
  });

  it("uses the complete response as a local source when the content endpoint ignores ranges", async () => {
    const createObjectURL = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:seekable-video");
    const revokeObjectURL = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined);
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      blob: vi.fn().mockResolvedValue(new Blob(["video-bytes"], { type: "video/mp4" })),
    });
    vi.stubGlobal("fetch", fetchMock);

    const { container, unmount } = renderViewer(
      detail("video", "preview.mp4"),
      "/api/v1/asset-representations/representation-1/content?disposition=inline",
    );

    expect(screen.getByRole("status")).toHaveTextContent("Loading asset preview");
    await waitFor(() => expect(container.querySelector(".video-js")).toBeInTheDocument());
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/v1/asset-representations/representation-1/content?disposition=inline",
      expect.objectContaining({ headers: { Range: "bytes=0-1" } }),
    );
    expect(createObjectURL).toHaveBeenCalledOnce();

    unmount();
    expect(revokeObjectURL).toHaveBeenCalledWith("blob:seekable-video");
  });

  it("keeps the remote source when the content endpoint supports range requests", async () => {
    const cancel = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({
      status: 206,
      body: { cancel },
    }));

    const { container } = renderViewer(
      detail("video", "preview.mp4"),
      "/api/v1/asset-representations/representation-1/content?disposition=inline",
    );

    await waitFor(() => expect(container.querySelector(".video-js")).toBeInTheDocument());
    expect(cancel).toHaveBeenCalledOnce();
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
