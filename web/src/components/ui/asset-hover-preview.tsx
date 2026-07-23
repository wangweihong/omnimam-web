import { decompressFrames, parseGIF, type ParsedFrame } from "gifuct-js";
import { File, FileAudio, FileImage, FileText, FileVideo, Play } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { CSSProperties } from "react";
import type { AssetRepresentation, BusinessError, UserAsset } from "../../shared/api/generated/asset-library-client";
import {
  get_asset_representation_access_url,
  list_asset_representations,
} from "../../shared/api/generated/asset-library-client";
import { getLocalizedErrorMessage, translate as i18nText } from "@/i18n";

export const ASSET_HOVER_FRAME_COUNT = 6;
export const ASSET_HOVER_FRAME_INTERVAL_MS = 600;
export const ASSET_HOVER_MAX_WIDTH = 520;
const FRAME_CACHE_TTL_MS = 45_000;
const FRAME_CACHE_MAX_ITEMS = 12;

export interface AssetPreviewFrames {
  frames: string[];
  aspectRatio: number;
}

export interface HoverRepresentationSelection {
  kind: "image" | "gif" | "video" | "placeholder";
  representation?: AssetRepresentation;
  thumbnail?: AssetRepresentation;
}

interface CachedFrames {
  expiresAt: number;
  value: AssetPreviewFrames;
}

const frameCache = new Map<string, CachedFrames>();

export function isGifAsset(asset: UserAsset, representations: AssetRepresentation[] = []) {
  const format = asset.format?.trim().toLowerCase();
  const fileName = (asset.original_name || asset.display_name).trim().toLowerCase();
  return format === "gif"
    || fileName.endsWith(".gif")
    || representations.some((item) => item.mime_type?.toLowerCase() === "image/gif" || item.format?.toLowerCase() === "gif");
}

export function selectHoverRepresentation(asset: UserAsset, items: AssetRepresentation[]): HoverRepresentationSelection {
  const ready = items.filter((item) => item.status === "ready");
  const thumbnail = findByType(ready, ["thumbnail"]);
  if (asset.media_type === "video") {
    return { kind: "video", representation: findByType(ready, ["playback", "original"]), thumbnail };
  }
  if (asset.media_type === "image" && isGifAsset(asset, ready)) {
    const original = findByType(ready, ["original"]);
    return original
      ? { kind: "gif", representation: original, thumbnail }
      : { kind: "image", representation: findByType(ready, ["preview", "thumbnail"]), thumbnail };
  }
  if (asset.media_type === "image") {
    return { kind: "image", representation: findByType(ready, ["preview", "thumbnail", "original"]), thumbnail };
  }

  const visualPreview = ready.find((item) => item.representation_type === "preview" && isImageRepresentation(item));
  if (visualPreview || thumbnail) {
    return { kind: "image", representation: visualPreview || thumbnail, thumbnail };
  }
  return { kind: "placeholder", thumbnail };
}

export function getVideoSampleTimes(duration: number, frameCount = ASSET_HOVER_FRAME_COUNT) {
  if (!Number.isFinite(duration) || duration <= 0 || frameCount <= 0) return [];
  const safeStart = Math.min(Math.max(0.1, duration * 0.02), Math.max(0.01, duration - 0.01));
  const safeEnd = Math.max(safeStart, duration - 0.01);
  return Array.from({ length: frameCount }, (_, index) => (
    frameCount === 1 ? safeStart : Math.min(safeEnd, safeStart + (safeEnd - safeStart) * (index / frameCount))
  ));
}

export function getUniformFrameIndexes(totalFrames: number, frameCount = ASSET_HOVER_FRAME_COUNT) {
  if (totalFrames <= 0 || frameCount <= 0) return [];
  const count = Math.min(totalFrames, frameCount);
  if (count === 1) return [0];
  return Array.from({ length: count }, (_, index) => Math.round(index * (totalFrames - 1) / (count - 1)));
}

export function isMostlyBlackFrame(data: ArrayLike<number>, darkRatio = 0.92) {
  let dark = 0;
  let sampled = 0;
  const pixelStep = 16;
  for (let index = 0; index < data.length; index += 4 * pixelStep) {
    if ((data[index] || 0) + (data[index + 1] || 0) + (data[index + 2] || 0) < 45) dark += 1;
    sampled += 1;
  }
  return dark / Math.max(1, sampled) > darkRatio;
}

export function nextFrameIndex(current: number, frameCount: number) {
  return frameCount > 0 ? (current + 1) % frameCount : 0;
}

export function fitHoverPreviewSize(aspectRatio: number, viewportWidth: number, viewportHeight: number) {
  const safeAspect = Math.max(0.2, Number.isFinite(aspectRatio) ? aspectRatio : 1);
  const maxWidth = Math.max(1, Math.min(ASSET_HOVER_MAX_WIDTH, viewportWidth - 24));
  const maxHeight = Math.max(1, viewportHeight - 24);
  const width = Math.max(1, Math.min(maxWidth, maxHeight * safeAspect));
  return { width, height: width / safeAspect };
}

export function useHoverCapableDevice() {
  const query = "(hover: hover) and (pointer: fine)";
  const [capable, setCapable] = useState(() => typeof window === "undefined" || typeof window.matchMedia !== "function" ? true : window.matchMedia(query).matches);
  useEffect(() => {
    if (typeof window.matchMedia !== "function") return;
    const media = window.matchMedia(query);
    const update = () => setCapable(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return capable;
}

export function AssetHoverPreview({
  asset,
  open,
  allowControlledPreview,
  thumbnailUrl,
  onAspectRatioChange,
}: {
  asset: UserAsset;
  open: boolean;
  allowControlledPreview: boolean;
  thumbnailUrl?: string;
  onAspectRatioChange: (aspectRatio: number) => void;
}) {
  const [state, setState] = useState<{ frames: string[]; imageUrl?: string }>({ frames: [] });
  const [activeFrame, setActiveFrame] = useState(0);

  useEffect(() => {
    setState({ frames: [] });
    setActiveFrame(0);
    onAspectRatioChange(assetAspectRatio(asset));
    if (!open || !allowControlledPreview || !asset.current_version_id) return;

    const controller = new AbortController();
    let current = true;
    void (async () => {
      const response = unwrap(await list_asset_representations(
        { asset_version_id: asset.current_version_id || "" },
        { signal: controller.signal },
      ));
      const selection = selectHoverRepresentation(asset, response.items);
      if (!selection.representation || selection.kind === "placeholder") return;

      const access = unwrap(await get_asset_representation_access_url(
        { representation_id: selection.representation.id, disposition: "inline" },
        { signal: controller.signal },
      ));
      if (!current || controller.signal.aborted) return;

      if (selection.kind === "image") {
        setState({ frames: [], imageUrl: access.access_url });
        return;
      }

      const cacheKey = `${selection.representation.id}:${selection.representation.resource_version}`;
      const cached = getCachedFrames(cacheKey);
      const result = cached || (selection.kind === "gif"
        ? await extractGifFrames(access.access_url, controller.signal)
        : await extractVideoFrames(access.access_url, controller.signal));
      if (!cached) setCachedFrames(cacheKey, result);
      if (!current || controller.signal.aborted) return;
      setActiveFrame(0);
      setState({ frames: result.frames });
      onAspectRatioChange(result.aspectRatio);
    })().catch(() => {
      if (current && !controller.signal.aborted) setState({ frames: [] });
    });

    return () => {
      current = false;
      controller.abort();
    };
  }, [allowControlledPreview, asset, onAspectRatioChange, open]);

  useEffect(() => {
    if (!open || state.frames.length <= 1) return;
    const timer = window.setInterval(() => setActiveFrame((current) => nextFrameIndex(current, state.frames.length)), ASSET_HOVER_FRAME_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [open, state.frames.length]);

  const source = state.frames[activeFrame] || state.imageUrl || thumbnailUrl;
  if (source) {
    return <img src={source} alt="" onLoad={(event) => {
      const image = event.currentTarget;
      if (image.naturalWidth && image.naturalHeight) onAspectRatioChange(image.naturalWidth / image.naturalHeight);
    }} />;
  }
  return (
    <span className="asset-hover-placeholder" role="img" aria-label={i18nText("workspace.previewUnavailable", {}, "asset-library")}>
      {mediaIcon(asset.media_type)}
    </span>
  );
}

export function useHoverPreviewDimensions(aspectRatio: number, open: boolean) {
  const [viewport, setViewport] = useState(() => ({
    width: typeof window === "undefined" ? 1440 : window.innerWidth,
    height: typeof window === "undefined" ? 900 : window.innerHeight,
  }));
  useEffect(() => {
    if (!open) return;
    const update = () => setViewport({ width: window.innerWidth, height: window.innerHeight });
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, [open]);
  return useMemo(() => fitHoverPreviewSize(aspectRatio, viewport.width, viewport.height), [aspectRatio, viewport]);
}

export async function extractVideoFrames(url: string, signal: AbortSignal, frameCount = ASSET_HOVER_FRAME_COUNT): Promise<AssetPreviewFrames> {
  const blob = await fetchRepresentationBlob(url, signal);
  const objectUrl = URL.createObjectURL(blob);
  const video = document.createElement("video");
  video.muted = true;
  video.playsInline = true;
  video.preload = "metadata";
  try {
    video.src = objectUrl;
    const metadata = waitForVideoEvent(video, "loadedmetadata", signal);
    video.load();
    await metadata;
    throwIfAborted(signal);

    const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 1;
    const aspectRatio = video.videoWidth && video.videoHeight ? video.videoWidth / video.videoHeight : 16 / 9;
    const width = Math.max(1, Math.min(ASSET_HOVER_MAX_WIDTH, video.videoWidth || ASSET_HOVER_MAX_WIDTH));
    const height = Math.max(1, Math.round(width / aspectRatio));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    if (!context) return { frames: [], aspectRatio };

    const frames: string[] = [];
    for (const point of getVideoSampleTimes(duration, frameCount)) {
      throwIfAborted(signal);
      if (Math.abs(video.currentTime - point) > 0.001) {
        const seeked = waitForVideoEvent(video, "seeked", signal);
        video.currentTime = point;
        await seeked;
      }
      throwIfAborted(signal);
      context.drawImage(video, 0, 0, width, height);
      const frame = canvas.toDataURL("image/jpeg", 0.78);
      if (frames.length || !isMostlyBlackFrame(context.getImageData(0, 0, width, height).data)) frames.push(frame);
    }
    if (!frames.length) {
      context.drawImage(video, 0, 0, width, height);
      frames.push(canvas.toDataURL("image/jpeg", 0.78));
    }
    return { frames, aspectRatio };
  } finally {
    video.pause();
    video.removeAttribute("src");
    video.load();
    URL.revokeObjectURL(objectUrl);
  }
}

export async function extractGifFrames(url: string, signal: AbortSignal, frameCount = ASSET_HOVER_FRAME_COUNT): Promise<AssetPreviewFrames> {
  const blob = await fetchRepresentationBlob(url, signal);
  throwIfAborted(signal);
  const parsed = parseGIF(await blob.arrayBuffer());
  const decoded = decompressFrames(parsed, true);
  throwIfAborted(signal);
  const width = Math.max(1, parsed.lsd.width || 1);
  const height = Math.max(1, parsed.lsd.height || 1);
  const aspectRatio = width / height;
  const outputWidth = Math.min(ASSET_HOVER_MAX_WIDTH, width);
  const outputHeight = Math.max(1, Math.round(outputWidth / aspectRatio));
  const source = document.createElement("canvas");
  const target = document.createElement("canvas");
  source.width = width;
  source.height = height;
  target.width = outputWidth;
  target.height = outputHeight;
  const sourceContext = source.getContext("2d");
  const targetContext = target.getContext("2d");
  if (!sourceContext || !targetContext) return { frames: [], aspectRatio };

  const sampleIndexes = new Set(getUniformFrameIndexes(decoded.length, frameCount));
  const frames: string[] = [];
  for (let index = 0; index < decoded.length; index += 1) {
    throwIfAborted(signal);
    drawGifPatch(sourceContext, decoded[index]);
    if (sampleIndexes.has(index)) {
      targetContext.clearRect(0, 0, outputWidth, outputHeight);
      targetContext.drawImage(source, 0, 0, outputWidth, outputHeight);
      frames.push(target.toDataURL("image/jpeg", 0.78));
    }
    disposeGifFrame(sourceContext, decoded[index]);
  }
  return { frames, aspectRatio };
}

function findByType(items: AssetRepresentation[], types: AssetRepresentation["representation_type"][]) {
  return types.map((type) => items.find((item) => item.representation_type === type)).find(Boolean);
}

function isImageRepresentation(item: AssetRepresentation) {
  if (item.representation_type === "thumbnail") return true;
  const mimeType = item.mime_type?.toLowerCase();
  const format = item.format?.toLowerCase();
  return Boolean(mimeType?.startsWith("image/") || ["jpg", "jpeg", "png", "webp", "gif", "avif"].includes(format || ""));
}

function assetAspectRatio(asset: UserAsset) {
  if (asset.width && asset.height) return asset.width / asset.height;
  return asset.media_type === "video" ? 16 / 9 : 1;
}

async function fetchRepresentationBlob(url: string, signal: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error("asset preview content unavailable");
  return response.blob();
}

function waitForVideoEvent(video: HTMLVideoElement, event: "loadedmetadata" | "seeked", signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const onDone = () => {
      cleanup();
      resolve();
    };
    const onError = () => {
      cleanup();
      reject(new Error("video preview failed"));
    };
    const onAbort = () => {
      cleanup();
      reject(new DOMException("Aborted", "AbortError"));
    };
    const cleanup = () => {
      video.removeEventListener(event, onDone);
      video.removeEventListener("error", onError);
      signal.removeEventListener("abort", onAbort);
    };
    video.addEventListener(event, onDone, { once: true });
    video.addEventListener("error", onError, { once: true });
    signal.addEventListener("abort", onAbort, { once: true });
  });
}

function drawGifPatch(context: CanvasRenderingContext2D, frame: ParsedFrame) {
  const patch = document.createElement("canvas");
  patch.width = frame.dims.width;
  patch.height = frame.dims.height;
  const patchContext = patch.getContext("2d");
  if (!patchContext) return;
  const imageData = patchContext.createImageData(frame.dims.width, frame.dims.height);
  imageData.data.set(frame.patch);
  patchContext.putImageData(imageData, 0, 0);
  context.drawImage(patch, frame.dims.left, frame.dims.top);
}

function disposeGifFrame(context: CanvasRenderingContext2D, frame: ParsedFrame) {
  if (frame.disposalType === 2) context.clearRect(frame.dims.left, frame.dims.top, frame.dims.width, frame.dims.height);
}

function getCachedFrames(key: string) {
  pruneFrameCache();
  return frameCache.get(key)?.value;
}

function setCachedFrames(key: string, value: AssetPreviewFrames) {
  if (!value.frames.length) return;
  pruneFrameCache();
  if (frameCache.size >= FRAME_CACHE_MAX_ITEMS) frameCache.delete(frameCache.keys().next().value as string);
  frameCache.set(key, { expiresAt: Date.now() + FRAME_CACHE_TTL_MS, value });
}

function pruneFrameCache() {
  const now = Date.now();
  frameCache.forEach((entry, key) => {
    if (entry.expiresAt <= now) frameCache.delete(key);
  });
}

export function clearAssetHoverFrameCache() {
  frameCache.clear();
}

function throwIfAborted(signal: AbortSignal) {
  if (signal.aborted) throw new DOMException("Aborted", "AbortError");
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}

function mediaIcon(mediaType: UserAsset["media_type"]) {
  if (mediaType === "image") return <FileImage aria-hidden="true" />;
  if (mediaType === "video") return <><FileVideo aria-hidden="true" /><Play className="asset-media-play" aria-hidden="true" /></>;
  if (mediaType === "audio") return <FileAudio aria-hidden="true" />;
  if (["text", "prompt", "prompt_template", "document", "pdf"].includes(mediaType)) return <FileText aria-hidden="true" />;
  return <File aria-hidden="true" />;
}

export type AssetHoverPreviewStyle = CSSProperties;
