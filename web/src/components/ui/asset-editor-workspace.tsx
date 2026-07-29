import { useMemo, useState } from "react";
import {
  Bookmark,
  ChevronLeft,
  FilePenLine,
  Highlighter,
  Image as ImageIcon,
  ListRestart,
  Redo2,
  RotateCcw,
  Save,
  Scissors,
  SlidersHorizontal,
  Type,
  Undo2,
  Volume2,
  WandSparkles,
} from "lucide-react";

import type { AssetDetail } from "../../shared/api/generated/asset-library-client";
import { getAssetMediaTypeLabel, translate as i18nText } from "@/i18n";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

interface AssetEditorWorkspaceProps {
  detail: AssetDetail;
  url?: string;
  onClose: () => void;
}

interface EditorToolGroup {
  id: string;
  label: string;
  icon: React.ReactNode;
  actions: string[];
}

export function AssetEditorWorkspace({ detail, url, onClose }: AssetEditorWorkspaceProps) {
  const groups = useMemo(() => getEditorGroups(detail.asset.media_type), [detail.asset.media_type]);
  const [activeGroupID, setActiveGroupID] = useState(groups[0]?.id || "");
  const activeGroup = groups.find((group) => group.id === activeGroupID) || groups[0];
  const usesFloatingToolrail = detail.asset.media_type === "image" || detail.asset.media_type === "video";

  return (
    <section
      className={`asset-editor-workspace ${usesFloatingToolrail ? "asset-editor-workspace-floating-tools" : ""}`}
      aria-label={i18nText("workspace.editorMode", {}, "asset-library")}
    >
      <header className="asset-editor-topbar">
        <div className="asset-editor-primary-actions">
          <DisabledEditorAction icon={<Save />} label={i18nText("workspace.editorSave", {}, "asset-library")} />
          <Button className="asset-editor-topbar-button" variant="outline" size="sm" type="button" onClick={onClose}>
            <ChevronLeft />{i18nText("workspace.editorClose", {}, "asset-library")}
          </Button>
        </div>
        <div className="asset-editor-meta">
          <strong>{detail.asset.display_name}</strong>
          <span>{formatEditorMetadata(detail)}</span>
        </div>
        <div className="asset-editor-history-actions">
          <DisabledEditorAction icon={<RotateCcw />} label={i18nText("workspace.editorReset", {}, "asset-library")} compact />
          <DisabledEditorAction icon={<Undo2 />} label={i18nText("workspace.editorUndo", {}, "asset-library")} compact />
          <DisabledEditorAction icon={<Redo2 />} label={i18nText("workspace.editorRedo", {}, "asset-library")} compact />
        </div>
      </header>

      <nav className="asset-editor-toolrail" aria-label={i18nText("workspace.editorTools", {}, "asset-library")} aria-orientation="vertical">
        {groups.map((group) => (
          <button
            key={group.id}
            className={`asset-editor-tool-category ${group.id === activeGroup?.id ? "active" : ""}`}
            type="button"
            aria-pressed={group.id === activeGroup?.id}
            onClick={() => setActiveGroupID(group.id)}
          >
            {group.icon}
            <span>{group.label}</span>
          </button>
        ))}
      </nav>

      <div className="asset-editor-canvas">
        <EditorMedia detail={detail} url={url} />
        <div className="asset-editor-unavailable-note">
          <FilePenLine />
          <strong>{i18nText("workspace.editorUnavailableTitle", {}, "asset-library")}</strong>
          <span>{i18nText("workspace.editingUnavailable", {}, "asset-library")}</span>
        </div>
      </div>

      <div className="asset-editor-subtools" aria-label={activeGroup?.label}>
        {(activeGroup?.actions || []).map((label) => (
          <Tooltip key={label}>
            <TooltipTrigger asChild>
              <span className="asset-disabled-action" tabIndex={0}>
                <Button className="asset-editor-subtool-button" variant="outline" size="sm" type="button" disabled aria-disabled="true" aria-label={label}>
                  <SlidersHorizontal />{label}
                </Button>
              </span>
            </TooltipTrigger>
            <TooltipContent>{i18nText("workspace.editingUnavailable", {}, "asset-library")}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    </section>
  );
}

function EditorMedia({ detail, url }: { detail: AssetDetail; url?: string }) {
  const asset = detail.asset;
  if (!url) {
    return <div className="asset-editor-media-empty">{i18nText("workspace.previewUnavailable", {}, "asset-library")}</div>;
  }
  if (asset.media_type === "image") return <img className="asset-editor-image" src={url} alt={asset.display_name} />;
  if (asset.media_type === "video") return <video className="asset-editor-video" src={url} controls />;
  if (asset.media_type === "audio") return <div className="asset-editor-audio"><Volume2 /><strong>{asset.display_name}</strong><audio src={url} controls /></div>;
  if (asset.media_type === "document" || asset.media_type === "pdf") return <iframe className="asset-editor-document" src={url} title={asset.display_name} />;
  return <div className="asset-editor-media-empty">{getAssetMediaTypeLabel(asset.media_type)}</div>;
}

function DisabledEditorAction({ icon, label, compact = false }: { icon: React.ReactNode; label: string; compact?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="asset-disabled-action" tabIndex={0}>
          <Button className="asset-editor-topbar-button" variant="outline" size={compact ? "icon-sm" : "sm"} type="button" disabled aria-disabled="true" aria-label={label}>
            {icon}{compact ? null : label}
          </Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{i18nText("workspace.editingUnavailable", {}, "asset-library")}</TooltipContent>
    </Tooltip>
  );
}

function getEditorGroups(mediaType: AssetDetail["asset"]["media_type"]): EditorToolGroup[] {
  const t = (key: string) => i18nText(`workspace.${key}`, {}, "asset-library");
  if (mediaType === "image") {
    return [
      { id: "adjust", label: t("editorImageAdjust"), icon: <ImageIcon />, actions: [t("editorBrightness"), t("editorSaturation"), t("editorBlur"), t("editorTemperature")] },
      { id: "filter", label: t("editorImageFilter"), icon: <WandSparkles />, actions: [t("editorFilterPreset")] },
      { id: "watermark", label: t("editorImageWatermark"), icon: <Bookmark />, actions: [t("editorAddWatermark")] },
      { id: "text", label: t("editorImageText"), icon: <Type />, actions: [t("editorAddText")] },
      { id: "direction", label: t("editorImageDirection"), icon: <RotateCcw />, actions: [t("editorRotate"), t("editorFlip")] },
    ];
  }
  if (mediaType === "document" || mediaType === "pdf") {
    return [
      { id: "annotation", label: t("editorDocumentAnnotation"), icon: <FilePenLine />, actions: [t("editorAddAnnotation"), t("editorFreehand")] },
      { id: "highlight", label: t("editorDocumentHighlight"), icon: <Highlighter />, actions: [t("editorHighlight")] },
      { id: "pages", label: t("editorDocumentPages"), icon: <ListRestart />, actions: [t("editorRotate"), t("editorDeletePage")] },
      { id: "signature", label: t("editorDocumentSignature"), icon: <Type />, actions: [t("editorAddSignature")] },
      { id: "bookmark", label: t("editorDocumentBookmark"), icon: <Bookmark />, actions: [t("editorAddBookmark")] },
    ];
  }
  if (mediaType === "audio") {
    return [
      { id: "trim", label: t("editorAudioTrim"), icon: <Scissors />, actions: [t("editorStartTime"), t("editorEndTime")] },
      { id: "volume", label: t("editorAudioVolume"), icon: <Volume2 />, actions: [t("editorVolume")] },
      { id: "noise", label: t("editorAudioNoise"), icon: <WandSparkles />, actions: [t("editorNoiseReduction")] },
      { id: "speed", label: t("editorAudioSpeed"), icon: <Redo2 />, actions: [t("editorSpeed")] },
      { id: "equalizer", label: t("editorAudioEqualizer"), icon: <SlidersHorizontal />, actions: [t("editorEqualizer")] },
    ];
  }
  return [
    { id: "trim", label: t("editorVideoTrim"), icon: <Scissors />, actions: [t("editorStartTime"), t("editorEndTime")] },
    { id: "frames", label: t("editorVideoFrames"), icon: <ImageIcon />, actions: [t("frameViewer"), t("frameStep")] },
    { id: "keyframes", label: t("keyframes"), icon: <WandSparkles />, actions: [t("keyframes")] },
    { id: "audio", label: t("editorVideoAudio"), icon: <Volume2 />, actions: [t("editorVolume")] },
    { id: "subtitles", label: t("editorVideoSubtitles"), icon: <Type />, actions: [t("editorAddSubtitles")] },
  ];
}

function formatEditorMetadata(detail: AssetDetail) {
  const asset = detail.asset;
  if (asset.width && asset.height) return `${asset.width} × ${asset.height}`;
  if (asset.duration_seconds !== undefined) {
    const minutes = Math.floor(asset.duration_seconds / 60);
    const seconds = Math.floor(asset.duration_seconds % 60);
    return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  }
  return asset.format || getAssetMediaTypeLabel(asset.media_type);
}
