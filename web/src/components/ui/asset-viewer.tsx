import { useQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Group, Panel, Separator } from "react-resizable-panels";
import { TransformComponent, TransformWrapper } from "react-zoom-pan-pinch";
import { ChevronLeft, ChevronRight, Download, Info, Maximize2, Minus, PanelRightClose, PanelRightOpen, RotateCcw, Search, X, ZoomIn } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import type { AssetDetail, BusinessError, UserAsset } from "../../shared/api/generated/asset-library-client";
import { get_asset, get_asset_lineage, get_asset_representation_access_url, list_asset_references, list_asset_relations, list_asset_usages } from "../../shared/api/generated/asset-library-client";
import { formatDateTime, getAssetMediaTypeLabel, getAssetSourceTypeLabel, getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import { ApiErrorView } from "../ApiErrorView";
import { Button } from "./button";
import { Input } from "./input";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { selectAssetRepresentation, useAssetMediaUrl } from "./asset-browser";
import { useAssetWorkspaceStore } from "./asset-workspace-state";

interface AssetViewerProps {
  assetId: string;
  contextAssets: UserAsset[];
  contextAvailable: boolean;
  searchValue: string;
  hasNextPage?: boolean;
  loadingMore?: boolean;
  onLoadMore: () => void;
  onClose: () => void;
  onNavigate: (asset: UserAsset) => void;
  onSearchSubmit: (value: string) => void;
  fullDetails: (detail: AssetDetail) => ReactNode;
}

export function AssetViewer({ assetId, contextAssets, contextAvailable, searchValue, hasNextPage, loadingMore, onLoadMore, onClose, onNavigate, onSearchSubmit, fullDetails }: AssetViewerProps) {
  const [fullDetailsOpen, setFullDetailsOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const [panelSearch, setPanelSearch] = useState(searchValue);
  const viewerPanelWidth = useAssetWorkspaceStore((state) => state.viewerPanelWidth);
  const viewerPanelCollapsed = useAssetWorkspaceStore((state) => state.viewerPanelCollapsed);
  const setViewerPanelWidth = useAssetWorkspaceStore((state) => state.setViewerPanelWidth);
  const setViewerPanelCollapsed = useAssetWorkspaceStore((state) => state.setViewerPanelCollapsed);
  const detailQuery = useQuery({
    queryKey: ["assets", assetId],
    queryFn: async ({ signal }) => unwrap(await get_asset({ asset_id: assetId }, { signal })),
    enabled: Boolean(assetId)
  });
  const detail = detailQuery.data;
  const asset = detail?.asset;
  const representation = asset ? selectAssetRepresentation(detail.representations, asset.media_type) : undefined;
  const access = useQuery({
    queryKey: ["asset-representations", representation?.id, "access", "inline"],
    queryFn: async ({ signal }) => unwrap(await get_asset_representation_access_url({ representation_id: representation?.id || "", disposition: "inline" }, { signal })),
    enabled: Boolean(representation?.id),
    staleTime: 5 * 60_000
  });
  const relations = useQuery({ queryKey: ["assets", assetId, "relations"], queryFn: ({ signal }) => list_asset_relations({ asset_id: assetId, page_num: 0, page_size: 100 }, { signal }).then(unwrap), enabled: Boolean(assetId) });
  const lineage = useQuery({ queryKey: ["assets", assetId, "lineage"], queryFn: ({ signal }) => get_asset_lineage({ asset_id: assetId }, { signal }).then(unwrap), enabled: Boolean(assetId) });
  const references = useQuery({ queryKey: ["assets", assetId, "references"], queryFn: ({ signal }) => list_asset_references({ asset_id: assetId, page_num: 0, page_size: 100 }, { signal }).then(unwrap), enabled: Boolean(assetId) });
  const usages = useQuery({ queryKey: ["assets", assetId, "usages"], queryFn: ({ signal }) => list_asset_usages({ asset_id: assetId, page_num: 0, page_size: 100 }, { signal }).then(unwrap), enabled: Boolean(assetId) });
  const currentIndex = contextAvailable ? contextAssets.findIndex((item) => item.id === assetId) : -1;
  const previous = currentIndex > 0 ? contextAssets[currentIndex - 1] : undefined;
  const next = currentIndex >= 0 && currentIndex < contextAssets.length - 1 ? contextAssets[currentIndex + 1] : undefined;

  useEffect(() => {
    if (currentIndex >= contextAssets.length - 3 && hasNextPage && !loadingMore) onLoadMore();
  }, [contextAssets.length, currentIndex, hasNextPage, loadingMore, onLoadMore]);

  useEffect(() => {
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") {
        if (fullDetailsOpen) setFullDetailsOpen(false); else onClose();
      }
      if (!fullDetailsOpen && event.key === "ArrowLeft" && previous) onNavigate(previous);
      if (!fullDetailsOpen && event.key === "ArrowRight" && next) onNavigate(next);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [fullDetailsOpen, next, onClose, onNavigate, previous]);

  if (detailQuery.error) return <div className="asset-viewer"><ApiErrorView error={detailQuery.error} title={i18nText("auto.c0d1dddf62f4", {}, "asset-library")} /><Button variant="outline" onClick={onClose}>{i18nText("workspace.closeViewer", {}, "asset-library")}</Button></div>;
  if (!detail || !asset) return <div className="asset-viewer asset-viewer-loading">{i18nText("workspace.loadingViewer", {}, "asset-library")}</div>;

  const panel = (
    <AssetViewerPanel
      detail={detail}
      panelSearch={panelSearch}
      onPanelSearchChange={setPanelSearch}
      onSearchSubmit={() => onSearchSubmit(panelSearch.trim())}
      relationCount={(relations.data?.items.length || 0) + (lineage.data?.edges.length || 0)}
      usageCount={(references.data?.items.length || 0) + (usages.data?.items.length || 0)}
      onOpenFullDetails={() => setFullDetailsOpen(true)}
    />
  );

  return (
    <section className="asset-viewer" aria-label={i18nText("workspace.viewer", {}, "asset-library")}>
      <header className="asset-viewer-header">
        <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" onClick={onClose} aria-label={i18nText("workspace.closeViewer", {}, "asset-library")}><X /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.closeViewer", {}, "asset-library")}</TooltipContent></Tooltip>
        <div className="asset-viewer-title"><strong>{asset.display_name}</strong><span>{getAssetMediaTypeLabel(asset.media_type)}{asset.format ? ` · ${asset.format}` : ""}</span></div>
        <div className="asset-viewer-header-actions">
          {access.data?.access_url ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={i18nText("workspace.download", {}, "asset-library")} onClick={() => triggerDownload(access.data?.access_url || "", asset.display_name)}><Download /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.download", {}, "asset-library")}</TooltipContent></Tooltip> : null}
          <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={i18nText("workspace.toggleInfo", {}, "asset-library")} onClick={() => { setMobilePanelOpen((value) => !value); setViewerPanelCollapsed(!viewerPanelCollapsed); }}><Info /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.toggleInfo", {}, "asset-library")}</TooltipContent></Tooltip>
        </div>
      </header>
      {fullDetailsOpen ? (
        <div className="asset-viewer-full-details">
          <div className="asset-viewer-full-details-header"><Button variant="ghost" onClick={() => setFullDetailsOpen(false)}><ChevronLeft />{i18nText("workspace.backToViewer", {}, "asset-library")}</Button><strong>{i18nText("workspace.fullDetails", {}, "asset-library")}</strong></div>
          <div className="asset-viewer-full-details-scroll">{fullDetails(detail)}</div>
        </div>
      ) : (
        <div className="asset-viewer-body">
          <Group orientation="horizontal" className="asset-viewer-panels">
            <Panel id="media" minSize="45%" className="asset-viewer-media-panel">
              <div className="asset-viewer-stage">
                <ViewerNavigationButton direction="previous" disabled={!previous} contextAvailable={contextAvailable} onClick={() => previous && onNavigate(previous)} />
                <AssetMediaViewer detail={detail} url={access.data?.access_url} />
                <ViewerNavigationButton direction="next" disabled={!next} contextAvailable={contextAvailable} onClick={() => next && onNavigate(next)} />
              </div>
            </Panel>
            {!viewerPanelCollapsed ? <Separator className="asset-viewer-resize-handle" /> : null}
            {!viewerPanelCollapsed ? <Panel id="info" defaultSize={`${viewerPanelWidth}px`} minSize="300px" maxSize="560px" groupResizeBehavior="preserve-pixel-size" onResize={(size) => { if (size.inPixels > 0) setViewerPanelWidth(size.inPixels); }} className="asset-viewer-info-panel">{panel}</Panel> : null}
          </Group>
          <aside className={`asset-viewer-mobile-panel ${mobilePanelOpen ? "open" : ""}`}>{panel}</aside>
        </div>
      )}
      {!fullDetailsOpen ? <AssetFilmstrip assets={contextAvailable ? contextAssets : [asset]} currentId={asset.id} onNavigate={onNavigate} /> : null}
    </section>
  );
}

function AssetMediaViewer({ detail, url }: { detail: AssetDetail; url?: string }) {
  const asset = detail.asset;
  const content = detail.current_version?.content;
  if (!url && !content) return <div className="asset-viewer-empty">{i18nText("auto.db5171ecfdc1", {}, "asset-library")}</div>;
  if (asset.media_type === "image" && url) {
    return (
      <TransformWrapper centerOnInit minScale={0.1} maxScale={8} smooth={false} wheel={{ step: 0.04 }}>
        {({ zoomIn, zoomOut, resetTransform, centerView }) => <>
          <div className="asset-image-tools">
            <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label={i18nText("workspace.zoomOut", {}, "asset-library")} onClick={() => zoomOut()}><Minus /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.zoomOut", {}, "asset-library")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label={i18nText("workspace.zoomIn", {}, "asset-library")} onClick={() => zoomIn()}><ZoomIn /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.zoomIn", {}, "asset-library")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label={i18nText("workspace.fitWindow", {}, "asset-library")} onClick={() => centerView(1)}><Maximize2 /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.fitWindow", {}, "asset-library")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label={i18nText("workspace.originalSize", {}, "asset-library")} onClick={() => resetTransform()}><RotateCcw /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.originalSize", {}, "asset-library")}</TooltipContent></Tooltip>
          </div>
          <TransformComponent wrapperClass="asset-image-transform" contentClass="asset-image-transform-content"><img src={url} alt={asset.display_name} /></TransformComponent>
        </>}
      </TransformWrapper>
    );
  }
  if (asset.media_type === "video" && url) return <video className="asset-viewer-video" controls src={url} />;
  if (asset.media_type === "audio" && url) return <div className="asset-viewer-audio"><div className="asset-audio-poster"><Info /><strong>{asset.display_name}</strong><span>{formatDuration(asset.duration_seconds)}</span></div><audio controls src={url} /></div>;
  if ((asset.media_type === "pdf" || asset.media_type === "document") && url) return <iframe className="asset-viewer-document" src={url} title={asset.display_name} />;
  if (["text", "prompt", "prompt_template"].includes(asset.media_type)) return <pre className="asset-viewer-text">{formatTextContent(content)}</pre>;
  if (asset.media_type === "model_3d") return <div className="asset-viewer-model"><Info /><strong>{asset.display_name}</strong><span>{i18nText("workspace.modelPosterOnly", {}, "asset-library")}</span>{url ? <img src={url} alt="" /> : null}</div>;
  return url ? <Button onClick={() => triggerDownload(url, asset.display_name)}><Download />{i18nText("workspace.download", {}, "asset-library")}</Button> : <div className="asset-viewer-empty">{i18nText("auto.db5171ecfdc1", {}, "asset-library")}</div>;
}

function AssetViewerPanel({ detail, panelSearch, onPanelSearchChange, onSearchSubmit, relationCount, usageCount, onOpenFullDetails }: {
  detail: AssetDetail;
  panelSearch: string;
  onPanelSearchChange: (value: string) => void;
  onSearchSubmit: () => void;
  relationCount: number;
  usageCount: number;
  onOpenFullDetails: () => void;
}) {
  const asset = detail.asset;
  return (
    <div className="asset-viewer-panel-content">
      <form className="asset-viewer-panel-search" onSubmit={(event) => { event.preventDefault(); onSearchSubmit(); }}><Search /><Input value={panelSearch} onChange={(event) => onPanelSearchChange(event.target.value)} placeholder={i18nText("workspace.searchCurrentContext", {}, "asset-library")} aria-label={i18nText("workspace.searchCurrentContext", {}, "asset-library")} /></form>
      <details open><summary>{i18nText("workspace.tagsAndCollections", {}, "asset-library")}</summary><div className="asset-panel-tags">{asset.tags.length ? asset.tags.map((tag) => <span key={tag}>{tag}</span>) : <small>-</small>}</div><small>{detail.collections.map((collection) => collection.name).join(" · ") || "-"}</small></details>
      <details open><summary>{i18nText("workspace.sourceAndUsage", {}, "asset-library")}</summary><dl><dt>{i18nText("auto.d45cb0d88922", {}, "asset-library")}</dt><dd>{getAssetSourceTypeLabel(asset.source_type)}</dd><dt>{i18nText("auto.404fb807649b", {}, "asset-library")}</dt><dd>{relationCount}</dd><dt>{i18nText("auto.8aa619dfde75", {}, "asset-library")}</dt><dd>{usageCount}</dd></dl></details>
      <details open><summary>{i18nText("workspace.basicInfo", {}, "asset-library")}</summary><dl><dt>{i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}</dt><dd>{getAssetMediaTypeLabel(asset.media_type)}</dd><dt>{i18nText("auto.9a60dc99e3e6", {}, "asset-library")}</dt><dd>{asset.format || "-"}</dd><dt>{i18nText("auto.d7b4df1af76d", {}, "asset-library")}</dt><dd>{formatBytes(asset.size_bytes)}</dd><dt>{i18nText("auto.7d61a062b387", {}, "asset-library")}</dt><dd>{asset.width && asset.height ? `${asset.width} × ${asset.height}` : asset.duration_seconds && asset.duration_seconds > 0 ? formatDuration(asset.duration_seconds) : "-"}</dd><dt>{i18nText("auto.e1f31660a02b", {}, "asset-library")}</dt><dd>{formatDateTime(asset.updated_at)}</dd></dl></details>
      <Button variant="outline" className="asset-viewer-full-details-button" onClick={onOpenFullDetails}>{i18nText("workspace.fullDetails", {}, "asset-library")}<ChevronRight /></Button>
    </div>
  );
}

function ViewerNavigationButton({ direction, disabled, contextAvailable, onClick }: { direction: "previous" | "next"; disabled: boolean; contextAvailable: boolean; onClick: () => void }) {
  const label = direction === "previous" ? i18nText("workspace.previousAsset", {}, "asset-library") : i18nText("workspace.nextAsset", {}, "asset-library");
  const title = !contextAvailable ? i18nText("workspace.noBrowseContext", {}, "asset-library") : label;
  return <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" className={`asset-viewer-nav asset-viewer-nav-${direction}`} disabled={disabled} onClick={onClick} aria-label={label}>{direction === "previous" ? <ChevronLeft /> : <ChevronRight />}</Button></TooltipTrigger><TooltipContent>{title}</TooltipContent></Tooltip>;
}

function AssetFilmstrip({ assets, currentId, onNavigate }: { assets: UserAsset[]; currentId: string; onNavigate: (asset: UserAsset) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const virtualizer = useVirtualizer({ count: assets.length, getScrollElement: () => ref.current, estimateSize: () => 88, horizontal: true, overscan: 4 });
  const currentIndex = Math.max(0, assets.findIndex((asset) => asset.id === currentId));
  useEffect(() => virtualizer.scrollToIndex(currentIndex, { align: "center" }), [currentIndex, virtualizer]);
  return (
    <div ref={ref} className="asset-filmstrip"><div className="asset-filmstrip-spacer" style={{ width: virtualizer.getTotalSize() }}>{virtualizer.getVirtualItems().map((item) => <FilmstripItem key={item.key} asset={assets[item.index]} active={assets[item.index]?.id === currentId} style={{ transform: `translateX(${item.start}px)` }} onClick={() => onNavigate(assets[item.index])} />)}</div></div>
  );
}

function FilmstripItem({ asset, active, style, onClick }: { asset: UserAsset; active: boolean; style: React.CSSProperties; onClick: () => void }) {
  const media = useAssetMediaUrl(asset, "thumbnail", true);
  return <button type="button" className={`asset-filmstrip-item ${active ? "active" : ""}`} style={style} onClick={onClick} aria-label={asset.display_name}>{media.data ? <img src={media.data} alt="" /> : <span>{getAssetMediaTypeLabel(asset.media_type)}</span>}</button>;
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}

function formatTextContent(content: Record<string, unknown> | undefined) {
  if (!content) return "";
  const readable = content.text ?? content.content ?? content.prompt ?? content.template;
  return typeof readable === "string" ? readable : JSON.stringify(content, null, 2);
}

function formatDuration(value?: number) {
  if (value === undefined) return "-";
  const minutes = Math.floor(value / 60);
  const seconds = Math.floor(value % 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}

function triggerDownload(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.click();
}
