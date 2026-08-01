import { useCallback, useEffect, useRef, useState } from "react";
import {
  Camera,
  FilePenLine,
  Info,
  KeyRound,
  LoaderCircle,
  Maximize2,
  Minus,
  RotateCcw,
  Settings,
  SkipForward,
  Volume2,
  ZoomIn,
} from "lucide-react";
import videojs from "video.js";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";

import type { AssetDetail } from "../../shared/api/generated/asset-library-client";
import { translate as i18nText } from "@/i18n";
import { Button } from "./button";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

interface AssetMediaViewerProps {
  detail: AssetDetail;
  url?: string;
  mimeType?: string;
  onEnterEdit?: () => void;
}

const FIRST_FRAME_NUDGE_SECONDS = 0.001;

export function AssetMediaViewer({ detail, url, mimeType, onEnterEdit }: AssetMediaViewerProps) {
  const asset = detail.asset;
  const content = detail.current_version?.content;

  if (!url && !content) {
    return <div className="asset-viewer-empty">{i18nText("auto.db5171ecfdc1", {}, "asset-library")}</div>;
  }

  if (asset.media_type === "image" && url) {
    return <AssetImageViewer detail={detail} url={url} onEnterEdit={onEnterEdit} />;
  }

  if (asset.media_type === "video" && url) {
    return <AssetVideoViewer detail={detail} url={url} mimeType={mimeType} onEnterEdit={onEnterEdit} />;
  }

  if (asset.media_type === "audio" && url) {
    return <AssetAudioViewer detail={detail} url={url} />;
  }

  if ((asset.media_type === "pdf" || asset.media_type === "document") && url) {
    return (
      <div className="asset-document-viewer">
        <iframe className="asset-viewer-document" src={url} title={asset.display_name} />
        <DisabledMediaEditAction label={i18nText("workspace.editDocument", {}, "asset-library")} />
      </div>
    );
  }

  if (["text", "prompt", "prompt_template"].includes(asset.media_type)) {
    return <pre className="asset-viewer-text">{formatTextContent(content)}</pre>;
  }

  if (asset.media_type === "model_3d") {
    return (
      <div className="asset-viewer-model">
        <Info />
        <strong>{asset.display_name}</strong>
        <span>{i18nText("workspace.modelPosterOnly", {}, "asset-library")}</span>
        {url ? <img src={url} alt="" /> : null}
      </div>
    );
  }

  return url ? (
    <a className="asset-viewer-download-link" href={url} download={asset.display_name}>
      {i18nText("workspace.download", {}, "asset-library")}
    </a>
  ) : (
    <div className="asset-viewer-empty">{i18nText("auto.db5171ecfdc1", {}, "asset-library")}</div>
  );
}

function AssetImageViewer({ detail, url, onEnterEdit }: {
  detail: AssetDetail;
  url: string;
  onEnterEdit?: () => void;
}) {
  const imageRef = useRef<HTMLImageElement>(null);
  const [scale, setScale] = useState(1);
  const scalePercent = Math.round(scale * 100);

  return (
    <div className="asset-image-viewer">
      <TransformWrapper
        centerOnInit
        minScale={0.1}
        maxScale={8}
        smooth={false}
        wheel={{ step: 0.04 }}
        onInit={(ref) => setScale(ref.state.scale)}
        onTransform={(_, state) => setScale(state.scale)}
      >
        {({ zoomIn, zoomOut, resetTransform, centerView }) => (
          <div className="asset-image-viewer-grid">
            <TransformComponent wrapperClass="asset-image-transform" contentClass="asset-image-transform-content">
              <img ref={imageRef} src={url} alt={detail.asset.display_name} />
            </TransformComponent>
            <div className="asset-image-tools">
              <ViewerToolButton label={i18nText("workspace.zoomOut", {}, "asset-library")} onClick={() => zoomOut()}><Minus /></ViewerToolButton>
              <output className="asset-image-scale" aria-live="polite" aria-label={i18nText("workspace.zoomLevel", { value: scalePercent }, "asset-library")}>
                {scalePercent}%
              </output>
              <ViewerToolButton label={i18nText("workspace.zoomIn", {}, "asset-library")} onClick={() => zoomIn()}><ZoomIn /></ViewerToolButton>
              <ViewerToolButton label={i18nText("workspace.originalSize", {}, "asset-library")} onClick={() => resetTransform()}><RotateCcw /></ViewerToolButton>
              <ViewerToolButton label={i18nText("workspace.fitWindow", {}, "asset-library")} onClick={() => fitImageToWindow(imageRef.current, centerView)}>
                <Maximize2 />
              </ViewerToolButton>
              {onEnterEdit ? (
                <ViewerToolButton label={i18nText("workspace.enterEditorMode", {}, "asset-library")} onClick={onEnterEdit}>
                  <FilePenLine />
                </ViewerToolButton>
              ) : null}
            </div>
          </div>
        )}
      </TransformWrapper>
    </div>
  );
}

function fitImageToWindow(
  image: HTMLImageElement | null,
  centerView: (scale?: number, animationTime?: number) => void,
) {
  const wrapper = image?.closest<HTMLElement>(".asset-image-transform");
  const imageWidth = image?.offsetWidth ?? 0;
  const imageHeight = image?.offsetHeight ?? 0;
  const wrapperWidth = wrapper?.offsetWidth ?? 0;
  const wrapperHeight = wrapper?.offsetHeight ?? 0;

  if (!imageWidth || !imageHeight || !wrapperWidth || !wrapperHeight) {
    centerView(1);
    return;
  }

  const fitScale = Math.min(1, wrapperWidth / imageWidth, wrapperHeight / imageHeight);
  centerView(fitScale);
}

function AssetVideoViewer({ detail, url, mimeType, onEnterEdit }: {
  detail: AssetDetail;
  url: string;
  mimeType?: string;
  onEnterEdit?: () => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<ReturnType<typeof videojs>>();
  const hideTimerRef = useRef<number>();
  const initialPlaybackPrimedRef = useRef(false);
  const playbackUrl = useSeekableVideoSource(url);
  const [controlsVisible, setControlsVisible] = useState(true);
  const [ended, setEnded] = useState(false);
  const [videoToolsOpen, setVideoToolsOpen] = useState(false);

  const revealControls = useCallback(() => {
    window.clearTimeout(hideTimerRef.current);
    setControlsVisible(true);
    hideTimerRef.current = window.setTimeout(() => {
      const container = containerRef.current;
      if (container?.contains(document.activeElement)) return;
      setControlsVisible(false);
    }, 1800);
  }, []);

  useEffect(() => {
    const container = containerRef.current;
    if (!container || !playbackUrl) return;

    const element = document.createElement("video-js");
    element.classList.add("vjs-big-play-centered", "asset-viewer-video");
    element.setAttribute("aria-label", detail.asset.display_name);
    container.append(element);

    const player = videojs(element, {
      controls: true,
      fill: true,
      fluid: false,
      preload: "metadata",
      playsinline: true,
      volume: 0.8,
      inactivityTimeout: 1800,
      sources: [{
        src: playbackUrl,
        type: getVideoMimeType(mimeType, detail.asset.format),
      }],
      controlBar: {
        children: [
          "playToggle",
          "currentTimeDisplay",
          "timeDivider",
          "durationDisplay",
          "progressControl",
          "volumePanel",
          "pictureInPictureToggle",
          "fullscreenToggle",
        ],
        volumePanel: { inline: false },
      },
    });
    playerRef.current = player;
    initialPlaybackPrimedRef.current = false;

    const syncPlayerSize = () => {
      const width = Math.round(container.clientWidth);
      const height = Math.round(container.clientHeight);
      if (width > 0 && height > 0) player.dimensions(width, height);
    };
    const resizeObserver = new ResizeObserver(syncPlayerSize);
    resizeObserver.observe(container);
    syncPlayerSize();

    const handlePlay = () => {
      if (!initialPlaybackPrimedRef.current) {
        initialPlaybackPrimedRef.current = true;
        const currentTime = player.currentTime();
        if (typeof currentTime === "number" && currentTime <= 0) {
          player.currentTime(FIRST_FRAME_NUDGE_SECONDS);
        }
      }
      setEnded(false);
      revealControls();
    };
    const handleEnded = () => {
      setEnded(true);
      revealControls();
    };
    const handleSeeking = () => {
      setEnded(false);
      revealControls();
    };
    player.on("play", handlePlay);
    player.on("ended", handleEnded);
    player.on("seeking", handleSeeking);
    revealControls();

    return () => {
      window.clearTimeout(hideTimerRef.current);
      resizeObserver.disconnect();
      playerRef.current = undefined;
      player.dispose();
    };
  }, [detail.asset.display_name, detail.asset.format, mimeType, playbackUrl, revealControls]);

  if (!playbackUrl) {
    return (
      <div className="asset-video-viewer">
        <div className="asset-video-player-host asset-video-player-loading" role="status">
          <LoaderCircle className="animate-spin" />
          <span>{i18nText("workspace.loadingPreview", {}, "asset-library")}</span>
        </div>
      </div>
    );
  }

  function replay() {
    const player = playerRef.current;
    if (!player) return;
    player.currentTime(0);
    setEnded(false);
    void player.play();
    revealControls();
  }

  return (
    <div
      className={`asset-video-viewer ${controlsVisible ? "asset-video-controls-visible" : "asset-video-controls-hidden"} ${ended ? "asset-video-ended" : ""}`}
      onPointerMove={revealControls}
      onPointerDown={revealControls}
      onFocusCapture={() => {
        window.clearTimeout(hideTimerRef.current);
        setControlsVisible(true);
      }}
      onBlurCapture={revealControls}
    >
      <div ref={containerRef} className="asset-video-player-host" />
      <div className="asset-video-secondary-controls" aria-hidden={!controlsVisible}>
        {onEnterEdit ? (
          <VideoToolButton
            icon={<FilePenLine />}
            label={i18nText("workspace.enterEditorMode", {}, "asset-library")}
            onClick={onEnterEdit}
          />
        ) : null}
        <HoverCard open={videoToolsOpen} onOpenChange={setVideoToolsOpen} openDelay={100} closeDelay={160}>
          <Tooltip>
            <TooltipTrigger asChild>
              <HoverCardTrigger asChild>
                <Button
                  className="asset-video-tool-button"
                  variant="outline"
                  size="icon"
                  type="button"
                  aria-label={i18nText("workspace.videoTools", {}, "asset-library")}
                  aria-expanded={videoToolsOpen}
                  onClick={() => setVideoToolsOpen((open) => !open)}
                >
                  <Settings />
                </Button>
              </HoverCardTrigger>
            </TooltipTrigger>
            <TooltipContent side="left">{i18nText("workspace.videoTools", {}, "asset-library")}</TooltipContent>
          </Tooltip>
          <HoverCardContent
            className="asset-video-tools-popover"
            side="top"
            align="end"
            sideOffset={4}
            role="group"
            aria-label={i18nText("workspace.videoTools", {}, "asset-library")}
          >
            <VideoToolButton icon={<FilePenLine />} label={i18nText("workspace.frameViewer", {}, "asset-library")} disabled />
            <VideoToolButton icon={<KeyRound />} label={i18nText("workspace.keyframes", {}, "asset-library")} disabled />
            <VideoToolButton icon={<SkipForward />} label={i18nText("workspace.frameStep", {}, "asset-library")} disabled />
            <VideoToolButton icon={<Camera />} label={i18nText("workspace.captureFrame", {}, "asset-library")} disabled />
          </HoverCardContent>
        </HoverCard>
      </div>
      {ended ? (
        <Button className="asset-video-replay" variant="outline" size="icon" type="button" onClick={replay} aria-label={i18nText("workspace.replayVideo", {}, "asset-library")}>
          <RotateCcw />
        </Button>
      ) : null}
    </div>
  );
}

function useSeekableVideoSource(url: string) {
  const [playbackUrl, setPlaybackUrl] = useState<string>();

  useEffect(() => {
    if (!shouldProbeVideoRangeSupport(url)) {
      setPlaybackUrl(url);
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | undefined;

    async function resolveSource() {
      try {
        const response = await fetch(url, {
          headers: { Range: "bytes=0-1" },
          signal: controller.signal,
        });
        if (response.status === 206) {
          await response.body?.cancel();
          if (!controller.signal.aborted) setPlaybackUrl(url);
          return;
        }
        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const blob = await response.blob();
        if (controller.signal.aborted) return;
        objectUrl = URL.createObjectURL(blob);
        setPlaybackUrl(objectUrl);
      } catch (error) {
        if (!controller.signal.aborted) setPlaybackUrl(url);
      }
    }

    setPlaybackUrl(undefined);
    void resolveSource();
    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url]);

  return playbackUrl;
}

function shouldProbeVideoRangeSupport(url: string) {
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.origin === window.location.origin
      && /^\/api\/v1\/asset-representations\/[^/]+\/content$/.test(parsed.pathname);
  } catch {
    return false;
  }
}

function AssetAudioViewer({ detail, url }: { detail: AssetDetail; url: string }) {
  const [waveform, setWaveform] = useState<number[]>();
  const [waveformFailed, setWaveformFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let disposed = false;
    let audioContext: AudioContext | undefined;

    async function loadWaveform() {
      try {
        const AudioContextClass = window.AudioContext
          || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!AudioContextClass) throw new Error("AudioContext unavailable");
        const response = await fetch(url, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        audioContext = new AudioContextClass();
        const buffer = await audioContext.decodeAudioData(await response.arrayBuffer());
        const channel = buffer.getChannelData(0);
        const bucketCount = 72;
        const bucketSize = Math.max(1, Math.floor(channel.length / bucketCount));
        const peaks = Array.from({ length: bucketCount }, (_, bucketIndex) => {
          const start = bucketIndex * bucketSize;
          const end = Math.min(channel.length, start + bucketSize);
          let peak = 0;
          for (let sampleIndex = start; sampleIndex < end; sampleIndex += 1) {
            peak = Math.max(peak, Math.abs(channel[sampleIndex] || 0));
          }
          return peak;
        });
        const maximum = Math.max(...peaks, 0.001);
        if (!disposed) setWaveform(peaks.map((peak) => Math.max(0.08, peak / maximum)));
      } catch (error) {
        if (!disposed && !(error instanceof DOMException && error.name === "AbortError")) setWaveformFailed(true);
      } finally {
        if (audioContext?.state !== "closed") void audioContext?.close();
      }
    }

    void loadWaveform();
    return () => {
      disposed = true;
      controller.abort();
      if (audioContext?.state !== "closed") void audioContext?.close();
    };
  }, [url]);

  return (
    <div className="asset-viewer-audio">
      <div className="asset-audio-poster">
        <Volume2 />
        <strong>{detail.asset.display_name}</strong>
        <span>{formatDuration(detail.asset.duration_seconds)}</span>
      </div>
      {waveform ? (
        <div className="asset-audio-waveform" role="img" aria-label={i18nText("workspace.waveformLabel", {}, "asset-library")}>
          {waveform.map((height, index) => <span key={index} style={{ height: `${Math.round(height * 100)}%` }} aria-hidden="true" />)}
        </div>
      ) : (
        <div className="asset-audio-waveform-unavailable" aria-live="polite">
          <span>{i18nText(waveformFailed ? "workspace.waveformUnavailable" : "workspace.waveformLoading", {}, "asset-library")}</span>
        </div>
      )}
      <audio controls src={url} />
      <DisabledMediaEditAction label={i18nText("workspace.editAudio", {}, "asset-library")} />
    </div>
  );
}

function ViewerToolButton({ label, onClick, children, dark = false }: { label: string; onClick: () => void; children: React.ReactNode; dark?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button surface="panel" className={dark ? "asset-viewer-dark-button" : undefined} variant="outline" size="icon" type="button" aria-label={label} onClick={onClick}>
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function VideoToolButton({
  icon,
  label,
  onClick,
  disabled = false,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
}) {
  const button = (
    <Button
      className="asset-video-tool-button"
      variant="outline"
      size="icon"
      type="button"
      disabled={disabled}
      aria-disabled={disabled || undefined}
      aria-label={label}
      onClick={onClick}
    >
      {icon}
    </Button>
  );

  return disabled ? (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="asset-disabled-action" tabIndex={0}>
          {button}
        </span>
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  ) : (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function DisabledMediaEditAction({ label }: { label: string }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="asset-disabled-action asset-media-edit-action" tabIndex={0}>
          <Button surface="panel" className="asset-media-edit-button" variant="outline" size="sm" type="button" disabled aria-disabled="true" aria-label={label}>
            <FilePenLine />
            {label}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{i18nText("workspace.editingUnavailable", {}, "asset-library")}</TooltipContent>
    </Tooltip>
  );
}

function formatTextContent(content: Record<string, unknown> | undefined) {
  if (!content) return "";
  const readable = content.text ?? content.content ?? content.prompt ?? content.template;
  return typeof readable === "string" ? readable : JSON.stringify(content, null, 2);
}

function getVideoMimeType(mimeType?: string, format?: string) {
  const normalizedMimeType = mimeType?.toLowerCase().split(";")[0].trim();
  const normalizedFormat = format?.toLowerCase().replace(/^\./, "");
  if (normalizedMimeType?.startsWith("video/")) return normalizedMimeType;
  return normalizedFormat === "webm"
    ? "video/webm"
    : normalizedFormat === "ogg" || normalizedFormat === "ogv"
      ? "video/ogg"
      : normalizedFormat === "3gp"
        ? "video/3gp"
        : normalizedFormat === "avi"
          ? "video/avi"
          : normalizedFormat === "mpeg" || normalizedFormat === "mpg"
            ? "video/mpeg"
            : "video/mp4";
}

function formatDuration(value?: number) {
  if (value === undefined || !Number.isFinite(value)) return "--:--";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}
