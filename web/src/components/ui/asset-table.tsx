import { File, FileAudio, FileImage, FileText, FileVideo } from "lucide-react";
import { useState, type ReactNode } from "react";
import type { UserAsset } from "../../shared/api/generated/asset-library-client";
import { StatusBadge } from "../StatusBadge";
import { Checkbox } from "./checkbox";
import { EmptyState } from "./empty-state";
import { ListTableViewport } from "./list";

import { formatDateTime, getAssetMediaTypeLabel, getStatusLabel, translate as i18nText } from "@/i18n";

export type AssetViewMode = "list" | "small" | "large";

interface AssetTableProps {
  assets: UserAsset[];
  mode?: AssetViewMode;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  onOpen: (asset: UserAsset) => void;
  actions?: (asset: UserAsset) => ReactNode;
  thumbnailUrls?: Readonly<Record<string, string>>;
}

export function AssetTable({ assets, mode = "list", selectedIds = new Set(), onSelectionChange, onOpen, actions, thumbnailUrls = {} }: AssetTableProps) {
  const selectable = Boolean(onSelectionChange);
  const rowClassName = `asset-library-row ${selectable ? "asset-library-row-selectable" : "asset-library-row-plain"} ${actions ? "asset-library-row-actions" : "asset-library-row-readonly"}`;
  const toggle = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id); else next.delete(id);
    onSelectionChange?.(next);
  };
  if (mode !== "list") {
    return (
      <div className={`asset-grid asset-grid-${mode}`}>{assets.length ? assets.map((asset) => (
        <article className="asset-grid-item" key={asset.id} role="button" tabIndex={0} onClick={() => onOpen(asset)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(asset); } }}>
          <AssetThumbnail asset={asset} url={thumbnailUrls[asset.id]} className="asset-grid-preview" />
          <div className="asset-grid-copy"><strong>{asset.display_name}</strong><small>{asset.format || getAssetMediaTypeLabel(asset.media_type)} · {formatBytes(asset.size_bytes)}</small></div>
          <StatusBadge value={asset.status} />
        </article>
      )) : <EmptyState variant="row">{i18nText("auto.40aafc8628a1", {}, "asset-library")}</EmptyState>}</div>
    );
  }
  return (
    <ListTableViewport>
      <div className="omni-table asset-library-table">
        <div className={`table-head ${rowClassName}`}><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span>{selectable ? <span><Checkbox checked={assets.some((asset) => selectedIds.has(asset.id)) && !assets.every((asset) => selectedIds.has(asset.id)) ? "indeterminate" : assets.length > 0 && assets.every((asset) => selectedIds.has(asset.id))} onCheckedChange={(checked) => onSelectionChange?.(checked === true ? new Set(assets.map((asset) => asset.id)) : new Set())} aria-label={i18nText("auto.cb70fd366d4b", {}, "asset-library")} /></span> : null}<span>{i18nText("auto.49300f58097c", {}, "asset-library")}</span><span>{i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}</span><span>{i18nText("auto.7cbaa0975c90", {}, "asset-library")}</span><span>{i18nText("auto.35f4d7e8bded", {}, "asset-library")}</span><span>{i18nText("auto.d7b4df1af76d", {}, "asset-library")}</span><span>{i18nText("auto.e1f31660a02b", {}, "asset-library")}</span>{actions ? <span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span> : null}</div>
        {assets.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.40aafc8628a1", {}, "asset-library")}</EmptyState> : assets.map((asset, index) => (
          <div className={`omni-table-row ${rowClassName}`} key={asset.id} role="button" tabIndex={0} onClick={() => onOpen(asset)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(asset); } }}>
            <span className="table-sequence-cell">{index + 1}</span>
            {selectable ? <span onClick={(event) => event.stopPropagation()}><Checkbox checked={selectedIds.has(asset.id)} onCheckedChange={(checked) => toggle(asset.id, checked === true)} aria-label={i18nText("auto.f3452b96c799", {
              value0: asset.display_name
            }, "asset-library")} /></span> : null}
            <span className="asset-library-name"><AssetThumbnail asset={asset} url={thumbnailUrls[asset.id]} className="asset-library-thumbnail" /><span><strong>{asset.display_name}</strong><small>{asset.id}</small></span></span>
            <span>{getAssetMediaTypeLabel(asset.media_type)}{asset.format ? ` / ${asset.format}` : ""}</span>
            <span><StatusBadge value={asset.status} /></span>
            <span>{asset.current_version ? `v${asset.current_version.version_no} · ${getStatusLabel(asset.current_version.status)}` : asset.current_version_id || "-"}</span>
            <span>{formatBytes(asset.size_bytes)}</span>
            <span>{formatDateTime(asset.updated_at)}</span>
            {actions ? <span className="task-actions" onClick={(event) => event.stopPropagation()}>{actions(asset)}</span> : null}
          </div>
        ))}
      </div>
    </ListTableViewport>
  );
}

function AssetThumbnail({ asset, url, className }: { asset: UserAsset; url?: string; className: string }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  const canShowThumbnail = asset.thumbnail_status === "ready" && Boolean(url) && url !== failedUrl;

  return (
    <div className={className}>
      {canShowThumbnail ? <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} /> : mediaIcon(asset.media_type)}
    </div>
  );
}

function mediaIcon(mediaType: UserAsset["media_type"]) {
  if (mediaType === "image") return <FileImage aria-hidden="true" />;
  if (mediaType === "video") return <FileVideo aria-hidden="true" />;
  if (mediaType === "audio") return <FileAudio aria-hidden="true" />;
  if (["text", "prompt", "prompt_template", "document", "pdf"].includes(mediaType)) return <FileText aria-hidden="true" />;
  return <File aria-hidden="true" />;
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}
