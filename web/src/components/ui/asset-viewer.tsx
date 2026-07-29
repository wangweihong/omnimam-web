import { useQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { Group, Panel, Separator } from "react-resizable-panels";
import {
  ChevronLeft,
  ChevronRight,
  Download,
  FilePenLine,
  Info,
  LoaderCircle,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RefreshCw,
  Share2,
} from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";

import type { AssetDetail, BusinessError, UserAsset } from "../../shared/api/generated/asset-library-client";
import {
  get_asset,
  get_asset_lineage,
  get_asset_representation_access_url,
  list_asset_references,
  list_asset_relations,
  list_asset_usages,
} from "../../shared/api/generated/asset-library-client";
import {
  formatDateTime,
  getAssetMediaTypeLabel,
  getAssetSourceTypeLabel,
  getLocalizedErrorMessage,
  translate as i18nText,
} from "@/i18n";
import { ApiErrorView } from "../ApiErrorView";
import { ConfirmDialog } from "../ConfirmDialog";
import { useToast } from "../ToastViewport";
import { AssetEditorWorkspace } from "./asset-editor-workspace";
import { getAssetMarkdownSource } from "./asset-markdown";
import { AssetMediaViewer } from "./asset-media-viewer";
import { selectAssetRepresentation, useAssetMediaUrl } from "./asset-browser";
import { AssetStructureView } from "./asset-structure-view";
import { useAssetWorkspaceStore } from "./asset-workspace-state";
import { Button } from "./button";
import { Tabs, TabsList, TabsTrigger } from "./tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

const LazyAssetMarkdownWorkspace = lazy(() => import("./asset-markdown-workspace").then((module) => ({ default: module.AssetMarkdownWorkspace })));

interface AssetViewerProps {
  assetId: string;
  contextAssets: UserAsset[];
  contextAvailable: boolean;
  hasNextPage?: boolean;
  loadingMore?: boolean;
  canReadContent: boolean;
  canReadReferences: boolean;
  canReadRepresentations: boolean;
  canReadStorage: boolean;
  canUpdate: boolean;
  canUpload: boolean;
  onLoadMore: () => void;
  onClose: () => void;
  onNavigate: (asset: UserAsset) => void;
  onOpenFullDetails: (detail: AssetDetail) => void;
}

type ViewerMode = "preview" | "structure";

export function AssetViewer({
  assetId,
  contextAssets,
  contextAvailable,
  hasNextPage,
  loadingMore,
  canReadContent,
  canReadReferences,
  canReadRepresentations,
  canReadStorage,
  canUpdate,
  canUpload,
  onLoadMore,
  onClose,
  onNavigate,
  onOpenFullDetails,
}: AssetViewerProps) {
  const toast = useToast();
  const [mode, setMode] = useState<ViewerMode>("preview");
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorDirty, setEditorDirty] = useState(false);
  const [discardEditorOpen, setDiscardEditorOpen] = useState(false);
  const [mobilePanelOpen, setMobilePanelOpen] = useState(false);
  const pendingViewerActionRef = useRef<(() => void)>();
  const viewerPanelWidth = useAssetWorkspaceStore((state) => state.viewerPanelWidth);
  const viewerPanelCollapsed = useAssetWorkspaceStore((state) => state.viewerPanelCollapsed);
  const setViewerPanelWidth = useAssetWorkspaceStore((state) => state.setViewerPanelWidth);
  const setViewerPanelCollapsed = useAssetWorkspaceStore((state) => state.setViewerPanelCollapsed);
  const detailQuery = useQuery({
    queryKey: ["assets", assetId],
    queryFn: async ({ signal }) => unwrap(await get_asset({ asset_id: assetId }, { signal })),
    enabled: Boolean(assetId),
  });
  const detail = detailQuery.data;
  const asset = detail?.asset;
  const markdownSource = detail ? getAssetMarkdownSource(detail) : undefined;
  const representation = asset && canReadRepresentations && canReadContent
    ? selectAssetRepresentation(detail.representations, asset.media_type)
    : undefined;
  const downloadRepresentation = markdownSource?.kind === "representation"
    ? markdownSource.representation
    : representation;
  const access = useQuery({
    queryKey: ["asset-representations", representation?.id, "access", "inline"],
    queryFn: async ({ signal }) => unwrap(await get_asset_representation_access_url({ representation_id: representation?.id || "", disposition: "inline" }, { signal })),
    enabled: !markdownSource && Boolean(representation?.id && canReadContent),
    staleTime: 5 * 60_000,
  });
  const relations = useQuery({
    queryKey: ["assets", assetId, "relations"],
    queryFn: ({ signal }) => list_asset_relations({ asset_id: assetId, page_num: 0, page_size: 100 }, { signal }).then(unwrap),
    enabled: Boolean(assetId && canReadReferences),
  });
  const lineage = useQuery({
    queryKey: ["assets", assetId, "lineage"],
    queryFn: ({ signal }) => get_asset_lineage({ asset_id: assetId }, { signal }).then(unwrap),
    enabled: Boolean(assetId && canReadReferences),
  });
  const references = useQuery({
    queryKey: ["assets", assetId, "references"],
    queryFn: ({ signal }) => list_asset_references({ asset_id: assetId, page_num: 0, page_size: 100 }, { signal }).then(unwrap),
    enabled: Boolean(assetId && canReadReferences),
  });
  const usages = useQuery({
    queryKey: ["assets", assetId, "usages"],
    queryFn: ({ signal }) => list_asset_usages({ asset_id: assetId, page_num: 0, page_size: 100 }, { signal }).then(unwrap),
    enabled: Boolean(assetId && canReadReferences),
  });
  const currentIndex = contextAvailable ? contextAssets.findIndex((item) => item.id === assetId) : -1;
  const previous = currentIndex > 0 ? contextAssets[currentIndex - 1] : undefined;
  const next = currentIndex >= 0 && currentIndex < contextAssets.length - 1 ? contextAssets[currentIndex + 1] : undefined;
  const canEditMarkdown = markdownSource?.kind === "canonical" ? canUpdate : Boolean(markdownSource && canUpload);

  const requestViewerAction = useCallback((action: () => void) => {
    if (!editorDirty) {
      action();
      return;
    }
    pendingViewerActionRef.current = action;
    setDiscardEditorOpen(true);
  }, [editorDirty]);

  const requestNavigate = useCallback((target: UserAsset) => {
    requestViewerAction(() => onNavigate(target));
  }, [onNavigate, requestViewerAction]);

  useEffect(() => {
    setMode("preview");
    setEditorOpen(false);
    setEditorDirty(false);
    setMobilePanelOpen(false);
  }, [assetId]);

  useEffect(() => {
    if (currentIndex >= contextAssets.length - 3 && hasNextPage && !loadingMore) onLoadMore();
  }, [contextAssets.length, currentIndex, hasNextPage, loadingMore, onLoadMore]);

  useEffect(() => {
    function onKeyDown(event: globalThis.KeyboardEvent) {
      if (event.key === "Escape") {
        if (editorOpen) requestViewerAction(() => setEditorOpen(false));
        else if (mobilePanelOpen) setMobilePanelOpen(false);
        else requestViewerAction(onClose);
        return;
      }
      if (editorOpen || mode !== "preview" || isInteractiveTarget(event.target)) return;
      if (event.key === "ArrowLeft" && previous) requestNavigate(previous);
      if (event.key === "ArrowRight" && next) requestNavigate(next);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [asset?.media_type, editorOpen, mobilePanelOpen, mode, next, onClose, previous, requestNavigate, requestViewerAction]);

  async function download() {
    if (!downloadRepresentation || !canReadContent || !asset) return;
    try {
      const response = unwrap(await get_asset_representation_access_url({ representation_id: downloadRepresentation.id, disposition: "attachment" }));
      triggerDownload(response.access_url, asset.display_name);
    } catch (error) {
      toast.error(i18nText("workspace.downloadFailed", {}, "asset-library"), error);
    }
  }

  if (detailQuery.error) {
    return (
      <div className="asset-viewer">
        <ApiErrorView error={detailQuery.error} title={i18nText("auto.c0d1dddf62f4", {}, "asset-library")} />
        <Button variant="outline" onClick={onClose}>{i18nText("workspace.closeViewer", {}, "asset-library")}</Button>
      </div>
    );
  }
  if (!detail || !asset) {
    return <div className="asset-viewer asset-viewer-loading">{i18nText("workspace.loadingViewer", {}, "asset-library")}</div>;
  }

  const panel = (
    <AssetViewerPanel
      detail={detail}
      relationCount={canReadReferences ? (relations.data?.items.length || 0) + (lineage.data?.edges.length || 0) : undefined}
      usageCount={canReadReferences ? (references.data?.items.length || 0) + (usages.data?.items.length || 0) : undefined}
      onCollapse={() => { setViewerPanelCollapsed(true); setMobilePanelOpen(false); }}
      onOpenFullDetails={() => requestViewerAction(() => onOpenFullDetails(detail))}
    />
  );

  return (
    <>
    <section className="asset-viewer" aria-label={i18nText("workspace.viewer", {}, "asset-library")}>
      <header className="asset-viewer-header">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button className="asset-viewer-header-button" variant="ghost" size="icon" onClick={() => requestViewerAction(onClose)} aria-label={i18nText("workspace.closeViewer", {}, "asset-library")}><ChevronLeft /></Button>
          </TooltipTrigger>
          <TooltipContent>{i18nText("workspace.closeViewer", {}, "asset-library")}</TooltipContent>
        </Tooltip>
        <div className="asset-viewer-title">
          <strong>{asset.display_name}</strong>
          <span className={`asset-viewer-media-badge asset-viewer-media-badge-${asset.media_type}`}>{getAssetMediaTypeLabel(asset.media_type)}</span>
        </div>
        <div className="asset-viewer-header-actions">
          <Tabs value={mode} onValueChange={(value) => requestViewerAction(() => { setEditorOpen(false); setMode(value as ViewerMode); })}>
            <TabsList className="asset-viewer-mode-tabs">
              <TabsTrigger value="preview">{i18nText("workspace.previewView", {}, "asset-library")}</TabsTrigger>
              <TabsTrigger value="structure">{i18nText("workspace.structureView", {}, "asset-library")}</TabsTrigger>
            </TabsList>
          </Tabs>
          <DisabledHeaderAction icon={<Share2 />} label={i18nText("workspace.share", {}, "asset-library")} reason={i18nText("workspace.shareUnavailable", {}, "asset-library")} />
          <HeaderDownloadAction
            disabled={!downloadRepresentation || !canReadContent}
            reason={canReadContent ? i18nText("workspace.previewUnavailable", {}, "asset-library") : i18nText("workspace.contentPermissionRequired", {}, "asset-library")}
            onClick={() => void download()}
          />
          {markdownSource && canEditMarkdown ? (
            <Button className="asset-viewer-header-button" size="sm" type="button" disabled={editorOpen} onClick={() => setEditorOpen(true)}><FilePenLine />{i18nText("workspace.edit", {}, "asset-library")}</Button>
          ) : (
            <DisabledHeaderAction icon={<FilePenLine />} label={i18nText("workspace.edit", {}, "asset-library")} reason={markdownSource ? i18nText("workspace.markdownEditPermissionRequired", {}, "asset-library") : i18nText("workspace.editingUnavailable", {}, "asset-library")} primary />
          )}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button className="asset-viewer-header-button" variant="ghost" size="icon" aria-label={i18nText("workspace.toggleInfo", {}, "asset-library")} onClick={() => {
                const nextCollapsed = !viewerPanelCollapsed;
                setViewerPanelCollapsed(nextCollapsed);
                setMobilePanelOpen(nextCollapsed);
              }}>
                <Info />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{i18nText("workspace.toggleInfo", {}, "asset-library")}</TooltipContent>
          </Tooltip>
        </div>
      </header>

      {mode === "structure" ? (
        <AssetStructureView
          detail={detail}
          canReadReferences={canReadReferences}
          canReadRepresentations={canReadRepresentations}
          canReadStorage={canReadStorage}
        />
      ) : (
        <>
          <div className="asset-viewer-body">
            <Group orientation="horizontal" className="asset-viewer-panels">
              <Panel id="media" minSize="45%" className="asset-viewer-media-panel">
                <div className="asset-viewer-stage">
                  {markdownSource ? (
                    <Suspense fallback={<ViewerMediaState loading title={i18nText("workspace.markdownLoading", {}, "asset-library")} />}>
                      <LazyAssetMarkdownWorkspace
                        detail={detail}
                        source={markdownSource}
                        canReadContent={canReadContent}
                        canReadRepresentations={canReadRepresentations}
                        canUpdate={canUpdate}
                        canUpload={canUpload}
                        editing={editorOpen}
                        onEditingChange={setEditorOpen}
                        onDirtyChange={setEditorDirty}
                        onRequestExit={() => requestViewerAction(() => setEditorOpen(false))}
                      />
                    </Suspense>
                  ) : editorOpen ? (
                    <AssetEditorWorkspace detail={detail} url={access.data?.access_url} onClose={() => setEditorOpen(false)} />
                  ) : access.isLoading && representation ? (
                    <ViewerMediaState loading title={i18nText("workspace.loadingPreview", {}, "asset-library")} />
                  ) : access.error ? (
                    <ViewerMediaState
                      title={i18nText("workspace.previewLoadFailed", {}, "asset-library")}
                      action={<Button variant="outline" size="sm" type="button" onClick={() => void access.refetch()}><RefreshCw />{i18nText("storage.retry", {}, "asset-library")}</Button>}
                    />
                  ) : (
                    <AssetMediaViewer
                      detail={detail}
                      url={access.data?.access_url}
                      mimeType={representation?.mime_type}
                      onEnterEdit={asset.media_type === "image" || asset.media_type === "video" ? () => setEditorOpen(true) : undefined}
                    />
                  )}
                  {!markdownSource && !editorOpen && isEditorMediaType(asset.media_type) && (!["image", "video"].includes(asset.media_type) || !access.data?.access_url) ? (
                    <Button className={`asset-viewer-enter-editor ${asset.media_type === "video" ? "asset-viewer-enter-editor-video" : ""}`} variant="outline" size="sm" type="button" onClick={() => setEditorOpen(true)}>
                      <FilePenLine />{i18nText("workspace.enterEditorMode", {}, "asset-library")}
                    </Button>
                  ) : null}
                  {!editorOpen && asset.media_type !== "video" ? <ViewerNavigationButton direction="previous" asset={previous} contextAvailable={contextAvailable} onNavigate={requestNavigate} /> : null}
                  {!editorOpen && asset.media_type !== "video" ? <ViewerNavigationButton direction="next" asset={next} contextAvailable={contextAvailable} onNavigate={requestNavigate} /> : null}
                  {!editorOpen && viewerPanelCollapsed ? (
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button className="asset-viewer-expand-panel" variant="outline" size="icon" type="button" aria-label={i18nText("workspace.expandInfo", {}, "asset-library")} onClick={() => { setViewerPanelCollapsed(false); setMobilePanelOpen(true); }}>
                          <PanelRightOpen />
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>{i18nText("workspace.expandInfo", {}, "asset-library")}</TooltipContent>
                    </Tooltip>
                  ) : null}
                </div>
              </Panel>
              {!viewerPanelCollapsed ? <Separator className="asset-viewer-resize-handle" /> : null}
              {!viewerPanelCollapsed ? (
                <Panel
                  id="info"
                  defaultSize={`${viewerPanelWidth}px`}
                  minSize="300px"
                  maxSize="560px"
                  groupResizeBehavior="preserve-pixel-size"
                  onResize={(size) => { if (size.inPixels > 0) setViewerPanelWidth(size.inPixels); }}
                  className="asset-viewer-info-panel"
                >
                  {panel}
                </Panel>
              ) : null}
            </Group>
            <aside className={`asset-viewer-mobile-panel ${mobilePanelOpen ? "open" : ""}`}>{panel}</aside>
          </div>
          <AssetFilmstrip assets={contextAvailable ? contextAssets : [asset]} currentId={asset.id} disabled={editorOpen} onNavigate={requestNavigate} />
        </>
      )}
    </section>
    {discardEditorOpen ? <ConfirmDialog title={i18nText("workspace.markdownDiscardTitle", {}, "asset-library")} description={i18nText("workspace.markdownDiscardDescription", {}, "asset-library")} confirmLabel={i18nText("workspace.markdownDiscard", {}, "asset-library")} tone="danger" onCancel={() => { pendingViewerActionRef.current = undefined; setDiscardEditorOpen(false); }} onConfirm={() => {
      const action = pendingViewerActionRef.current;
      pendingViewerActionRef.current = undefined;
      setDiscardEditorOpen(false);
      setEditorDirty(false);
      action?.();
    }} /> : null}
    </>
  );
}

function AssetViewerPanel({ detail, relationCount, usageCount, onCollapse, onOpenFullDetails }: {
  detail: AssetDetail;
  relationCount?: number;
  usageCount?: number;
  onCollapse: () => void;
  onOpenFullDetails: () => void;
}) {
  const asset = detail.asset;
  return (
    <div className="asset-viewer-panel-content">
      <div className="asset-viewer-panel-header">
        <strong>{i18nText("workspace.assetInformation", {}, "asset-library")}</strong>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" type="button" onClick={onCollapse} aria-label={i18nText("workspace.collapseInfo", {}, "asset-library")}><PanelRightClose /></Button>
          </TooltipTrigger>
          <TooltipContent>{i18nText("workspace.collapseInfo", {}, "asset-library")}</TooltipContent>
        </Tooltip>
      </div>
      <div className="asset-viewer-panel-scroll">
        <details open>
          <summary>{i18nText("workspace.basicInfo", {}, "asset-library")}</summary>
          <dl>
            <dt>{i18nText("workspace.informationName", {}, "asset-library")}</dt><dd>{asset.display_name}</dd>
            <dt>{i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}</dt><dd>{getAssetMediaTypeLabel(asset.media_type)}</dd>
            <dt>{i18nText("auto.9a60dc99e3e6", {}, "asset-library")}</dt><dd>{asset.format || "-"}</dd>
            <dt>{i18nText("auto.d7b4df1af76d", {}, "asset-library")}</dt><dd>{formatBytes(asset.size_bytes)}</dd>
            <dt>{i18nText("auto.7d61a062b387", {}, "asset-library")}</dt><dd>{formatDimensionsOrDuration(asset)}</dd>
            <dt>{i18nText("auto.e1f31660a02b", {}, "asset-library")}</dt><dd>{formatDateTime(asset.updated_at)}</dd>
          </dl>
        </details>
        <details open>
          <summary>{i18nText("workspace.tagsAndCollections", {}, "asset-library")}</summary>
          <div className="asset-panel-tags">{asset.tags.length ? asset.tags.map((tag) => <span key={tag}>{tag}</span>) : <small>-</small>}</div>
          <small>{detail.collections.map((collection) => collection.name).join(" · ") || "-"}</small>
        </details>
        <details open>
          <summary>{i18nText("workspace.sourceAndUsage", {}, "asset-library")}</summary>
          <dl>
            <dt>{i18nText("auto.d45cb0d88922", {}, "asset-library")}</dt><dd>{getAssetSourceTypeLabel(asset.source_type)}</dd>
            <dt>{i18nText("auto.404fb807649b", {}, "asset-library")}</dt><dd>{relationCount ?? "-"}</dd>
            <dt>{i18nText("auto.8aa619dfde75", {}, "asset-library")}</dt><dd>{usageCount ?? "-"}</dd>
          </dl>
        </details>
      </div>
      <Button variant="outline" className="asset-viewer-full-details-button" onClick={onOpenFullDetails}>
        {i18nText("workspace.fullDetails", {}, "asset-library")}<ChevronRight />
      </Button>
    </div>
  );
}

function DisabledHeaderAction({ icon, label, reason, primary = false }: { icon: React.ReactNode; label: string; reason: string; primary?: boolean }) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="asset-disabled-action" tabIndex={0}>
          <Button className="asset-viewer-header-button" variant={primary ? "default" : "outline"} size="sm" type="button" disabled aria-disabled="true" aria-label={label}>{icon}{label}</Button>
        </span>
      </TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}

function HeaderDownloadAction({ disabled, reason, onClick }: { disabled: boolean; reason: string; onClick: () => void }) {
  const label = i18nText("workspace.download", {}, "asset-library");
  const button = (
    <Button className="asset-viewer-header-button" variant="outline" size="sm" type="button" disabled={disabled} aria-disabled={disabled || undefined} onClick={onClick} aria-label={label}>
      <Download />{label}
    </Button>
  );
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        {disabled ? <span className="asset-disabled-action" tabIndex={0}>{button}</span> : button}
      </TooltipTrigger>
      <TooltipContent>{disabled ? reason : label}</TooltipContent>
    </Tooltip>
  );
}

function ViewerMediaState({ title, loading = false, action }: { title: string; loading?: boolean; action?: React.ReactNode }) {
  return (
    <div className="asset-viewer-media-state" role="status">
      {loading ? <LoaderCircle className="animate-spin" /> : null}
      <strong>{title}</strong>
      {action}
    </div>
  );
}

function ViewerNavigationButton({ direction, asset, contextAvailable, onNavigate }: {
  direction: "previous" | "next";
  asset?: UserAsset;
  contextAvailable: boolean;
  onNavigate: (asset: UserAsset) => void;
}) {
  if (!asset) return null;
  const label = direction === "previous" ? i18nText("workspace.previousAsset", {}, "asset-library") : i18nText("workspace.nextAsset", {}, "asset-library");
  const title = !contextAvailable ? i18nText("workspace.noBrowseContext", {}, "asset-library") : label;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button variant="outline" size="icon" className={`asset-viewer-nav asset-viewer-nav-${direction}`} onClick={() => onNavigate(asset)} aria-label={label}>
          {direction === "previous" ? <ChevronLeft /> : <ChevronRight />}
        </Button>
      </TooltipTrigger>
      <TooltipContent>{title}</TooltipContent>
    </Tooltip>
  );
}

function AssetFilmstrip({ assets, currentId, disabled, onNavigate }: { assets: UserAsset[]; currentId: string; disabled: boolean; onNavigate: (asset: UserAsset) => void }) {
  const ref = useRef<HTMLDivElement>(null);
  const wheelUnlockTimerRef = useRef<number>();
  const wheelLockedRef = useRef(false);
  const virtualizer = useVirtualizer({ count: assets.length, getScrollElement: () => ref.current, estimateSize: () => 88, horizontal: true, overscan: 4 });
  const currentIndex = Math.max(0, assets.findIndex((asset) => asset.id === currentId));
  useEffect(() => virtualizer.scrollToIndex(currentIndex, { align: "center" }), [currentIndex, virtualizer]);
  useEffect(() => () => window.clearTimeout(wheelUnlockTimerRef.current), []);

  function handleWheel(event: React.WheelEvent<HTMLDivElement>) {
    if (disabled || wheelLockedRef.current) return;
    const delta = Math.abs(event.deltaY) >= Math.abs(event.deltaX) ? event.deltaY : event.deltaX;
    if (Math.abs(delta) < 4) return;
    const target = assets[currentIndex + (delta > 0 ? 1 : -1)];
    if (!target) return;

    event.preventDefault();
    wheelLockedRef.current = true;
    window.clearTimeout(wheelUnlockTimerRef.current);
    wheelUnlockTimerRef.current = window.setTimeout(() => {
      wheelLockedRef.current = false;
    }, 180);
    onNavigate(target);
  }

  return (
    <div ref={ref} className="asset-filmstrip" aria-disabled={disabled || undefined} onWheel={handleWheel}>
      <div className="asset-filmstrip-spacer" style={{ width: virtualizer.getTotalSize() }}>
        {virtualizer.getVirtualItems().map((item) => (
          <FilmstripItem
            key={item.key}
            asset={assets[item.index]}
            active={assets[item.index]?.id === currentId}
            disabled={disabled}
            style={{ transform: `translateX(${item.start}px)` }}
            onClick={() => onNavigate(assets[item.index])}
          />
        ))}
      </div>
    </div>
  );
}

function FilmstripItem({ asset, active, disabled, style, onClick }: { asset: UserAsset; active: boolean; disabled: boolean; style: React.CSSProperties; onClick: () => void }) {
  const media = useAssetMediaUrl(asset, "thumbnail", true);
  const showsPlayBadge = asset.media_type === "audio" || asset.media_type === "video";
  return (
    <button type="button" className={`asset-filmstrip-item ${active ? "active" : ""}`} style={style} onClick={onClick} aria-label={asset.display_name} disabled={disabled}>
      {media.data ? <img src={media.data} alt="" /> : <span className="asset-filmstrip-fallback">{getAssetMediaTypeLabel(asset.media_type)}</span>}
      {showsPlayBadge ? <span className="asset-filmstrip-play-badge" aria-hidden="true"><Play /></span> : null}
      <span className="asset-filmstrip-name">{asset.display_name}</span>
    </button>
  );
}

function isEditorMediaType(mediaType: UserAsset["media_type"]) {
  return mediaType === "image" || mediaType === "video" || mediaType === "audio" || mediaType === "document" || mediaType === "pdf";
}

function formatDimensionsOrDuration(asset: UserAsset) {
  if (asset.width && asset.height) return `${asset.width} × ${asset.height}`;
  if (asset.duration_seconds && asset.duration_seconds > 0) return formatDuration(asset.duration_seconds);
  return "-";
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

function isInteractiveTarget(target: EventTarget | null) {
  return target instanceof HTMLElement && Boolean(target.closest("button, input, textarea, select, a, [role='slider'], [contenteditable='true']"));
}

function triggerDownload(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.click();
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
