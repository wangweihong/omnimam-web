import { File, FileAudio, FileImage, FileText, FileVideo } from "lucide-react";
import type { ReactNode } from "react";
import type { UserAsset } from "../../shared/api/generated/asset-library-client";
import { StatusBadge } from "../StatusBadge";
import { Checkbox } from "./checkbox";
import { ListTableViewport } from "./list";

export type AssetViewMode = "list" | "small" | "large";

interface AssetTableProps {
  assets: UserAsset[];
  mode?: AssetViewMode;
  selectedIds?: Set<string>;
  onSelectionChange?: (ids: Set<string>) => void;
  onOpen: (asset: UserAsset) => void;
  actions?: (asset: UserAsset) => ReactNode;
}

export function AssetTable({ assets, mode = "list", selectedIds = new Set(), onSelectionChange, onOpen, actions }: AssetTableProps) {
  const selectable = Boolean(onSelectionChange);
  const rowClassName = `asset-library-row ${selectable ? "asset-library-row-selectable" : "asset-library-row-plain"} ${actions ? "asset-library-row-actions" : "asset-library-row-readonly"}`;
  const toggle = (id: string, checked: boolean) => {
    const next = new Set(selectedIds);
    if (checked) next.add(id); else next.delete(id);
    onSelectionChange?.(next);
  };
  if (mode !== "list") {
    return <div className={`asset-grid asset-grid-${mode}`}>{assets.length ? assets.map((asset) => (
      <article className="asset-grid-item" key={asset.id} role="button" tabIndex={0} onClick={() => onOpen(asset)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(asset); } }}>
        <div className="asset-grid-preview">{mediaIcon(asset.media_type)}</div>
        <div className="asset-grid-copy"><strong>{asset.display_name}</strong><small>{asset.format || asset.media_type} · {formatBytes(asset.size_bytes)}</small></div>
        <StatusBadge value={asset.status} />
      </article>
    )) : <div className="task-empty-row">暂无素材</div>}</div>;
  }
  return (
    <ListTableViewport>
      <div className="table asset-library-table">
        <div className={`table-head ${rowClassName}`}><span>序号</span>{selectable ? <span><Checkbox checked={assets.some((asset) => selectedIds.has(asset.id)) && !assets.every((asset) => selectedIds.has(asset.id)) ? "indeterminate" : assets.length > 0 && assets.every((asset) => selectedIds.has(asset.id))} onCheckedChange={(checked) => onSelectionChange?.(checked === true ? new Set(assets.map((asset) => asset.id)) : new Set())} aria-label="选择当前页全部素材" /></span> : null}<span>素材</span><span>类型</span><span>状态</span><span>版本</span><span>大小</span><span>更新时间</span>{actions ? <span>操作</span> : null}</div>
        {assets.length === 0 ? <div className="table-row task-empty-row">暂无素材</div> : assets.map((asset, index) => (
          <div className={`table-row ${rowClassName}`} key={asset.id} role="button" tabIndex={0} onClick={() => onOpen(asset)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(asset); } }}>
            <span className="table-sequence-cell">{index + 1}</span>
            {selectable ? <span onClick={(event) => event.stopPropagation()}><Checkbox checked={selectedIds.has(asset.id)} onCheckedChange={(checked) => toggle(asset.id, checked === true)} aria-label={`选择素材 ${asset.display_name}`} /></span> : null}
            <span className="asset-library-name">{mediaIcon(asset.media_type)}<span><strong>{asset.display_name}</strong><small>{asset.id}</small></span></span>
            <span>{asset.media_type}{asset.format ? ` / ${asset.format}` : ""}</span>
            <span><StatusBadge value={asset.status} /></span>
            <span>{asset.current_version ? `v${asset.current_version.version_no} · ${asset.current_version.status}` : asset.current_version_id || "-"}</span>
            <span>{formatBytes(asset.size_bytes)}</span>
            <span>{new Date(asset.updated_at).toLocaleString()}</span>
            {actions ? <span className="task-actions" onClick={(event) => event.stopPropagation()}>{actions(asset)}</span> : null}
          </div>
        ))}
      </div>
    </ListTableViewport>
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
