import { useQuery } from "@tanstack/react-query";
import { useVirtualizer } from "@tanstack/react-virtual";
import { AlertTriangle, ChevronDown, ChevronUp, File, FileAudio, FileImage, FileText, FileVideo } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type DragEvent, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";
import type { AssetRepresentation, BusinessError, UserAsset } from "../../shared/api/generated/asset-library-client";
import { get_asset_representation_access_url, list_asset_representations } from "../../shared/api/generated/asset-library-client";
import { formatDateTime, getActiveLocale, getAssetMediaTypeLabel, getAssetSourceTypeLabel, getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import { cn } from "@/lib/utils";
import { Checkbox } from "./checkbox";
import { ContextMenu, ContextMenuContent, ContextMenuTrigger } from "./context-menu";
import { AssetHoverPreview, useHoverCapableDevice, useHoverPreviewDimensions } from "./asset-hover-preview";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";
import { calculateAssetColumnCount, getAssetListRowHeight, type AssetSortField, type AssetSortOrder, type AssetViewMode } from "./asset-workspace-state";
import cardStyles from "./asset-card.module.css";
import styles from "./asset-browser.module.css";

interface AssetBrowserProps {
  assets: UserAsset[];
  mode: AssetViewMode;
  cardSize: number;
  sortField: AssetSortField;
  sortOrder: AssetSortOrder;
  sortExplicit: boolean;
  selectedMediaType?: UserAsset["media_type"] | "";
  selectedIds: ReadonlySet<string>;
  focusedAssetId?: string;
  selectionAnchorId?: string;
  initialScrollTop?: number;
  queryKey: string;
  active?: boolean;
  loading?: boolean;
  loadingMore?: boolean;
  hasNextPage?: boolean;
  nextPageError?: unknown;
  allowControlledPreview: boolean;
  onOpen: (asset: UserAsset, quick?: boolean) => void;
  onLoadMore: () => void;
  onRetryLoadMore: () => void;
  onSelectionChange: (ids: Set<string>, anchorId?: string) => void;
  onFocusedAssetChange: (id?: string) => void;
  onScrollTopChange: (scrollTop: number) => void;
  onSortChange: (field: AssetSortField) => void;
  itemMenu?: (asset: UserAsset, runAfterClose: (action: () => void) => void) => ReactNode;
  batchMenu?: ReactNode;
  blankMenu?: ReactNode;
  beforeItems?: ReactNode;
  hasNonAssetItems?: boolean;
  compactHeader?: boolean;
  itemIndexOffset?: number;
  onPrimaryClick?: (asset: UserAsset) => void;
  onAssetDragStart?: (asset: UserAsset, event: DragEvent<HTMLElement>) => void;
}

export function AssetBrowser({
  assets,
  mode,
  cardSize,
  sortField,
  sortOrder,
  sortExplicit,
  selectedMediaType,
  selectedIds,
  focusedAssetId,
  selectionAnchorId,
  initialScrollTop = 0,
  queryKey,
  active = true,
  loading,
  loadingMore,
  hasNextPage,
  nextPageError,
  allowControlledPreview,
  onOpen,
  onLoadMore,
  onRetryLoadMore,
  onSelectionChange,
  onFocusedAssetChange,
  onScrollTopChange,
  onSortChange,
  itemMenu,
  batchMenu,
  blankMenu,
  beforeItems,
  hasNonAssetItems = false,
  compactHeader = false,
  itemIndexOffset = 0,
  onPrimaryClick,
  onAssetDragStart
}: AssetBrowserProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const restoredKey = useRef<string>();
  const [containerWidth, setContainerWidth] = useState(0);
  const [menu, setMenu] = useState<{ asset?: UserAsset; batch: boolean; blank?: boolean; x: number; y: number }>();
  const deferredMenuAction = useRef<() => void>();
  const [marquee, setMarquee] = useState<{ startX: number; startY: number; x: number; y: number }>();
  const marqueeBaseSelection = useRef<Set<string>>(new Set());
  const preferredCardWidth = mode === "small" ? Math.min(480, Math.max(280, cardSize * 1.8)) : cardSize;
  const columns = mode === "list" ? 1 : calculateAssetColumnCount(containerWidth - 24, preferredCardWidth);
  const rowCount = Math.ceil(assets.length / columns);
  const gap = 12;
  const actualCardWidth = columns > 0 ? Math.max(96, (containerWidth - 24 - gap * (columns - 1)) / columns) : cardSize;
  const estimateSize = mode === "list" ? getAssetListRowHeight(cardSize) : mode === "small" ? 84 : Math.round(actualCardWidth + gap);
  const virtualizer = useVirtualizer({
    count: rowCount,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => estimateSize,
    overscan: 3,
    enabled: active,
    initialOffset: initialScrollTop
  });
  const virtualRows = virtualizer.getVirtualItems();
  const listMediaType = mode === "list" && (selectedMediaType === "image" || selectedMediaType === "video") ? selectedMediaType : undefined;

  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (!active) {
      restoredKey.current = undefined;
      return;
    }
    if (!node || restoredKey.current === queryKey) return;
    const restore = () => {
      node.scrollTop = initialScrollTop;
      node.dispatchEvent(new Event("scroll"));
      virtualizer.measure();
    };
    restore();
    const frame = requestAnimationFrame(restore);
    restoredKey.current = queryKey;
    return () => cancelAnimationFrame(frame);
  }, [active, initialScrollTop, queryKey, virtualizer]);

  useLayoutEffect(() => {
    const node = scrollRef.current;
    if (!node) return;
    const observer = new ResizeObserver(([entry]) => setContainerWidth(entry.contentRect.width));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const last = virtualRows[virtualRows.length - 1];
    if (last && last.index >= rowCount - 3 && hasNextPage && !loadingMore) onLoadMore();
  }, [hasNextPage, loadingMore, onLoadMore, rowCount, virtualRows]);

  useEffect(() => virtualizer.measure(), [cardSize, columns, mode, virtualizer]);

  const runAfterMenuClose = useCallback((action: () => void) => {
    deferredMenuAction.current = action;
  }, []);

  const visibleIndexes = useMemo(() => new Set(virtualRows.flatMap((row) => Array.from({ length: columns }, (_, offset) => row.index * columns + offset))), [columns, virtualRows]);

  function selectAsset(asset: UserAsset, event: MouseEvent | KeyboardEvent) {
    const index = assets.findIndex((item) => item.id === asset.id);
    const next = new Set(selectedIds);
    if (event.shiftKey && selectionAnchorId) {
      const anchorIndex = assets.findIndex((item) => item.id === selectionAnchorId);
      if (anchorIndex >= 0 && index >= 0) {
        const [start, end] = anchorIndex < index ? [anchorIndex, index] : [index, anchorIndex];
        assets.slice(start, end + 1).forEach((item) => next.add(item.id));
        onSelectionChange(next, selectionAnchorId);
        return;
      }
    }
    if (next.has(asset.id)) next.delete(asset.id); else next.add(asset.id);
    onSelectionChange(next, asset.id);
  }

  function handleClick(asset: UserAsset, event: MouseEvent) {
    onFocusedAssetChange(asset.id);
    if (event.metaKey || event.ctrlKey || event.shiftKey) {
      selectAsset(asset, event);
      setMenu(undefined);
      return;
    }
    onSelectionChange(new Set([asset.id]), asset.id);
    setMenu(undefined);
    onPrimaryClick?.(asset);
  }

  function handleDoubleClick(asset: UserAsset) {
    setMenu(undefined);
    onOpen(asset);
  }

  function handleContextMenu(asset: UserAsset, event: MouseEvent) {
    onFocusedAssetChange(asset.id);
    if (selectedIds.size > 1) {
      setMenu({ batch: true, x: event.clientX, y: event.clientY });
      return;
    }
    if (!selectedIds.has(asset.id)) onSelectionChange(new Set([asset.id]), asset.id);
    setMenu({ asset, batch: false, x: event.clientX, y: event.clientY });
  }

  function handleBrowserContextMenu(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as Element;
    if (target.closest('[data-slot="asset-list-header"], [data-asset-id], [data-collection-id], button')) return;
    setMenu({ batch: false, blank: true, x: event.clientX, y: event.clientY });
  }

  function handlePointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (mode === "list" || event.button !== 0 || (event.target as Element).closest("button, [data-asset-id], [data-collection-id]")) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    marqueeBaseSelection.current = event.shiftKey || event.metaKey || event.ctrlKey ? new Set(selectedIds) : new Set();
    if (!event.shiftKey && !event.metaKey && !event.ctrlKey) onSelectionChange(new Set());
    setMenu(undefined);
    setMarquee({ startX: event.clientX, startY: event.clientY, x: event.clientX, y: event.clientY });
  }

  function handlePointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    if (!marquee) return;
    const next = { ...marquee, x: event.clientX, y: event.clientY };
    const left = Math.min(next.startX, next.x);
    const right = Math.max(next.startX, next.x);
    const top = Math.min(next.startY, next.y);
    const bottom = Math.max(next.startY, next.y);
    const selected = new Set(marqueeBaseSelection.current);
    scrollRef.current?.querySelectorAll<HTMLElement>("[data-asset-id]").forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.left < right && rect.right > left && rect.top < bottom && rect.bottom > top) selected.add(node.dataset.assetId || "");
    });
    selected.delete("");
    onSelectionChange(selected);
    setMarquee(next);
  }

  function handlePointerUp(event: ReactPointerEvent<HTMLDivElement>) {
    if (!marquee) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    setMarquee(undefined);
  }

  function handleKeyDown(asset: UserAsset, event: KeyboardEvent<HTMLElement>) {
    const index = assets.findIndex((item) => item.id === asset.id);
    if (event.key === "Escape") {
      event.preventDefault();
      onSelectionChange(new Set());
      return;
    }
    if (event.key === "Enter") {
      event.preventDefault();
      onOpen(asset);
      return;
    }
    if (event.key === " ") {
      event.preventDefault();
      selectAsset(asset, event);
      return;
    }
    const delta = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : event.key === "ArrowDown" ? columns : event.key === "ArrowUp" ? -columns : 0;
    if (!delta) return;
    event.preventDefault();
    const nextIndex = Math.min(assets.length - 1, Math.max(0, index + delta));
    const nextAsset = assets[nextIndex];
    onFocusedAssetChange(nextAsset?.id);
    virtualizer.scrollToIndex(Math.floor(nextIndex / columns), { align: "auto" });
    requestAnimationFrame(() => scrollRef.current?.querySelector<HTMLElement>(`[data-asset-id="${CSS.escape(nextAsset?.id || "")}"]`)?.focus());
  }

  return (
    <ContextMenu modal={false}>
      <ContextMenuTrigger asChild><div
      ref={scrollRef}
      data-slot="asset-browser"
      className={cn(styles.root, styles[`${mode}Mode`])}
      onScroll={(event) => onScrollTopChange(event.currentTarget.scrollTop)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => setMarquee(undefined)}
      onContextMenu={handleBrowserContextMenu}
      aria-busy={loading || loadingMore}
    >
      <AssetListHeader compact={compactHeader} mode={mode} selectedIds={selectedIds} assets={assets} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} mediaType={listMediaType} onSortChange={onSortChange} onSelectionChange={onSelectionChange} />
      {loading && !assets.length ? <div className={styles.state}>{i18nText("workspace.loading", {}, "asset-library")}</div> : null}
      {!loading && !assets.length && !hasNonAssetItems ? <div className={styles.state}>{i18nText("auto.40aafc8628a1", {}, "asset-library")}</div> : null}
      {beforeItems}
      {assets.length ? (
        <div className={styles.spacer} style={{ height: virtualizer.getTotalSize() }}>
          {virtualRows.map((virtualRow) => {
            const rowAssets = assets.slice(virtualRow.index * columns, virtualRow.index * columns + columns);
            return (
              <div
                key={virtualRow.key}
                data-slot="asset-virtual-row"
                className={styles.row}
                data-index={virtualRow.index}
                ref={virtualizer.measureElement}
                style={{ transform: `translateY(${virtualRow.start}px)`, gridTemplateColumns: mode === "list" ? "1fr" : `repeat(${columns}, minmax(0, 1fr))` }}
              >
                {rowAssets.map((asset, offset) => (
                  <AssetBrowserItem
                    key={asset.id}
                    asset={asset}
                    index={virtualRow.index * columns + offset}
                    mode={mode}
                    selected={selectedIds.has(asset.id)}
                    focused={focusedAssetId === asset.id}
                    visible={visibleIndexes.has(virtualRow.index * columns + offset)}
                    rowHeight={getAssetListRowHeight(cardSize)}
                    listMediaType={listMediaType}
                    compactHeader={compactHeader}
                    displayIndex={itemIndexOffset + virtualRow.index * columns + offset}
                    allowControlledPreview={allowControlledPreview}
                    onClick={handleClick}
                    onDoubleClick={handleDoubleClick}
                    onContextMenu={handleContextMenu}
                    onDragStart={onAssetDragStart}
                    onKeyDown={handleKeyDown}
                    onToggle={(item, checked) => {
                      const next = new Set(selectedIds);
                      if (checked) next.add(item.id); else next.delete(item.id);
                      onSelectionChange(next, item.id);
                    }}
                  />
                ))}
              </div>
            );
          })}
        </div>
      ) : null}
      {nextPageError || loadingMore ? <div className={styles.footer}>{nextPageError ? <button type="button" className={styles.retry} onClick={onRetryLoadMore}>{i18nText("workspace.retryMore", {}, "asset-library")}</button> : <span>{i18nText("workspace.loadingMore", {}, "asset-library")}</span>}</div> : null}
      {marquee ? <span className={styles.marquee} style={{ left: Math.min(marquee.startX, marquee.x), top: Math.min(marquee.startY, marquee.y), width: Math.abs(marquee.x - marquee.startX), height: Math.abs(marquee.y - marquee.startY) }} aria-hidden="true" /> : null}
    </div></ContextMenuTrigger>
      <ContextMenuContent onCloseAutoFocus={(event) => {
        if (!deferredMenuAction.current) return;
        event.preventDefault();
        const action = deferredMenuAction.current;
        deferredMenuAction.current = undefined;
        window.setTimeout(action, 0);
      }}>{menu?.blank ? blankMenu : menu?.batch ? batchMenu : menu?.asset ? itemMenu?.(menu.asset, runAfterMenuClose) : null}</ContextMenuContent>
    </ContextMenu>
  );
}

function AssetListHeader({ compact, mode, selectedIds, assets, sortField, sortOrder, sortExplicit, mediaType, onSortChange, onSelectionChange }: {
  compact: boolean;
  mode: AssetViewMode;
  selectedIds: ReadonlySet<string>;
  assets: UserAsset[];
  sortField: AssetSortField;
  sortOrder: AssetSortOrder;
  sortExplicit: boolean;
  mediaType?: "image" | "video";
  onSortChange: (field: AssetSortField) => void;
  onSelectionChange: (ids: Set<string>, anchorId?: string) => void;
}) {
  const allSelected = assets.length > 0 && assets.every((asset) => selectedIds.has(asset.id));
  const someSelected = assets.some((asset) => selectedIds.has(asset.id));
  const selection = <Checkbox checked={someSelected && !allSelected ? "indeterminate" : allSelected} onCheckedChange={(checked) => onSelectionChange(checked === true ? new Set(assets.map((asset) => asset.id)) : new Set())} aria-label={i18nText("workspace.selectLoaded", {}, "asset-library")} />;
  if (compact) {
    return (
      <div data-slot="asset-list-header" className={cn(styles.header, mode === "list" ? styles.compactColumns : styles.compactGridHeader)} role="row">
        <span role="columnheader" className={styles.compactSelectAll}>{selection}</span>
        {mode === "list" ? <span role="columnheader">{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span> : null}
        <SortableAssetHeader field="display_name" label={i18nText("workspace.nameColumn", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
        <SortableAssetHeader field="updated_at" label={i18nText("auto.e1f31660a02b", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
        <SortableAssetHeader field="size_bytes" label={i18nText("auto.d7b4df1af76d", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
      </div>
    );
  }
  return (
    <div data-slot="asset-list-header" className={cn(styles.header, styles.columns, mediaType && styles.withMediaMetadata)} role="row">
      <span role="columnheader">{selection}</span>
      <span role="columnheader">{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span>
      <SortableAssetHeader field="display_name" label={i18nText("workspace.nameColumn", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
      <SortableAssetHeader field="media_type" label={i18nText("workspace.mediaTypeColumn", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
      <span role="columnheader">{i18nText("workspace.mediaFormatColumn", {}, "asset-library")}</span>
      <SortableAssetHeader field="size_bytes" label={i18nText("workspace.capacityColumn", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
      {mediaType ? <span role="columnheader">{i18nText("workspace.dimensionsColumn", {}, "asset-library")}</span> : null}
      {mediaType === "image" ? <span role="columnheader">{i18nText("workspace.pixelCountColumn", {}, "asset-library")}</span> : null}
      {mediaType === "video" ? <span role="columnheader">{i18nText("workspace.durationColumn", {}, "asset-library")}</span> : null}
      <span role="columnheader">{i18nText("auto.d45cb0d88922", {}, "asset-library")}</span>
      <SortableAssetHeader field="updated_at" label={i18nText("auto.e1f31660a02b", {}, "asset-library")} sortField={sortField} sortOrder={sortOrder} sortExplicit={sortExplicit} onSortChange={onSortChange} />
    </div>
  );
}

function SortableAssetHeader({ field, label, sortField, sortOrder, sortExplicit, onSortChange }: {
  field: AssetSortField;
  label: string;
  sortField: AssetSortField;
  sortOrder: AssetSortOrder;
  sortExplicit: boolean;
  onSortChange: (field: AssetSortField) => void;
}) {
  const active = sortExplicit && sortField === field;
  const nextAction = !active ? i18nText("workspace.sortDescending", { field: label }, "asset-library") : sortOrder === "desc" ? i18nText("workspace.sortAscending", { field: label }, "asset-library") : i18nText("workspace.restoreDefaultSort", {}, "asset-library");
  return (
    <span role="columnheader" aria-sort={active ? sortOrder === "desc" ? "descending" : "ascending" : "none"}>
      <button type="button" className={cn(styles.sortButton, active && styles.active)} onClick={() => onSortChange(field)} aria-label={nextAction} title={nextAction}>{label}<span className={styles.sortIndicator} aria-hidden="true"><ChevronUp className={active && sortOrder === "asc" ? styles.selected : undefined} /><ChevronDown className={active && sortOrder === "desc" ? styles.selected : undefined} /></span></button>
    </span>
  );
}

function AssetBrowserItem({ asset, index, displayIndex, mode, selected, focused, visible, rowHeight, listMediaType, compactHeader, allowControlledPreview, onClick, onDoubleClick, onContextMenu, onDragStart, onKeyDown, onToggle }: {
  asset: UserAsset;
  index: number;
  displayIndex: number;
  mode: AssetViewMode;
  selected: boolean;
  focused: boolean;
  visible: boolean;
  rowHeight: number;
  listMediaType?: "image" | "video";
  compactHeader: boolean;
  allowControlledPreview: boolean;
  onClick: (asset: UserAsset, event: MouseEvent) => void;
  onDoubleClick: (asset: UserAsset, event: MouseEvent) => void;
  onContextMenu: (asset: UserAsset, event: MouseEvent) => void;
  onDragStart?: (asset: UserAsset, event: DragEvent<HTMLElement>) => void;
  onKeyDown: (asset: UserAsset, event: KeyboardEvent<HTMLElement>) => void;
  onToggle: (asset: UserAsset, checked: boolean) => void;
}) {
  const hoverCapable = useHoverCapableDevice();
  const [hoverOpen, setHoverOpen] = useState(false);
  const [aspectRatio, setAspectRatio] = useState(asset.width && asset.height ? asset.width / asset.height : asset.media_type === "video" ? 16 / 9 : 1);
  const focusOpenTimer = useRef<number>();
  const focusCloseTimer = useRef<number>();
  const dimensions = useHoverPreviewDimensions(aspectRatio, hoverOpen);
  const thumbnail = useAssetMediaUrl(asset, "thumbnail", visible && allowControlledPreview);
  const closeHoverNow = useCallback(() => {
    if (focusOpenTimer.current !== undefined) window.clearTimeout(focusOpenTimer.current);
    if (focusCloseTimer.current !== undefined) window.clearTimeout(focusCloseTimer.current);
    focusOpenTimer.current = undefined;
    focusCloseTimer.current = undefined;
    setHoverOpen(false);
  }, []);
  const openFromFocus = useCallback(() => {
    if (!hoverCapable) return;
    if (focusCloseTimer.current !== undefined) window.clearTimeout(focusCloseTimer.current);
    if (focusOpenTimer.current !== undefined) window.clearTimeout(focusOpenTimer.current);
    focusOpenTimer.current = window.setTimeout(() => setHoverOpen(true), 200);
  }, [hoverCapable]);
  const closeFromFocus = useCallback(() => {
    if (focusOpenTimer.current !== undefined) window.clearTimeout(focusOpenTimer.current);
    if (focusCloseTimer.current !== undefined) window.clearTimeout(focusCloseTimer.current);
    focusCloseTimer.current = window.setTimeout(() => setHoverOpen(false), 120);
  }, []);
  useEffect(() => closeHoverNow, [closeHoverNow]);
  useEffect(() => {
    closeHoverNow();
  }, [allowControlledPreview, asset.id, closeHoverNow, visible]);
  const abnormal = asset.thumbnail_status === "failed" || asset.preview_status === "failed" || asset.current_version?.status === "failed" || asset.current_version?.status === "ready_with_warnings";
  const itemProps = {
    className: cn(cardStyles.root, cardStyles[mode], selected && cardStyles.selected, focused && cardStyles.focused),
    "data-slot": "asset-card",
    "data-view-mode": mode,
    "data-asset-id": asset.id,
    role: "button",
    tabIndex: focused || (!focused && index === 0) ? 0 : -1,
    "aria-selected": selected,
    onClick: (event: MouseEvent<HTMLElement>) => { closeHoverNow(); onClick(asset, event); },
    onDoubleClick: (event: MouseEvent<HTMLElement>) => { closeHoverNow(); onDoubleClick(asset, event); },
    onContextMenu: (event: MouseEvent<HTMLElement>) => { closeHoverNow(); onContextMenu(asset, event); },
    draggable: Boolean(onDragStart),
    onDragStart: (event: DragEvent<HTMLElement>) => onDragStart?.(asset, event),
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => { if (["Enter", " ", "Escape"].includes(event.key)) closeHoverNow(); onKeyDown(asset, event); },
    onFocus: () => openFromFocus(),
    onBlur: (event: FocusEvent<HTMLElement>) => { if (!event.currentTarget.contains(event.relatedTarget)) closeFromFocus(); }
  } as const;

  let item: ReactNode;
  if (mode === "list") {
    if (compactHeader) {
      item = (
        <article {...itemProps} className={cn(itemProps.className, styles.compactColumns)} style={{ minHeight: rowHeight }}>
          <span onClick={(event) => { closeHoverNow(); event.stopPropagation(); }}><Checkbox checked={selected} onCheckedChange={(checked) => onToggle(asset, checked === true)} aria-label={i18nText("auto.f3452b96c799", { value0: asset.display_name }, "asset-library")} /></span>
          <span className="table-sequence-cell">{displayIndex + 1}</span>
          <span className={cardStyles.identity}><HoverCardTrigger asChild><span className={cardStyles.thumbnailTrigger}><AssetMedia asset={asset} url={thumbnail.data || undefined} /></span></HoverCardTrigger><span><strong>{asset.display_name}</strong><small>{asset.format || "-"}</small></span></span>
          <span>{formatDateTime(asset.updated_at)}</span>
          <span>{formatBytes(asset.size_bytes)}</span>
        </article>
      );
    } else {
    item = (
      <article {...itemProps} className={cn(itemProps.className, styles.columns, listMediaType && styles.withMediaMetadata)} style={{ minHeight: rowHeight }}>
        <span onClick={(event) => { closeHoverNow(); event.stopPropagation(); }}><Checkbox checked={selected} onCheckedChange={(checked) => onToggle(asset, checked === true)} aria-label={i18nText("auto.f3452b96c799", { value0: asset.display_name }, "asset-library")} /></span>
        <span className="table-sequence-cell">{displayIndex + 1}</span>
        <span className={cardStyles.identity}><HoverCardTrigger asChild><span className={cardStyles.thumbnailTrigger}><AssetMedia asset={asset} url={thumbnail.data || undefined} /></span></HoverCardTrigger><span><strong>{asset.display_name}</strong></span></span>
        <span>{getAssetMediaTypeLabel(asset.media_type)}</span>
        <span>{asset.format || "-"}</span>
        <span>{formatBytes(asset.size_bytes)}</span>
        {listMediaType ? <span>{formatDimensions(asset)}</span> : null}
        {listMediaType === "image" ? <span>{formatPixelCount(asset)}</span> : null}
        {listMediaType === "video" ? <span>{asset.duration_seconds === undefined ? "-" : formatDuration(asset.duration_seconds)}</span> : null}
        <span>{getAssetSourceTypeLabel(asset.source_type)}</span>
        <span>{formatDateTime(asset.updated_at)}</span>
      </article>
    );
    }
  } else if (mode === "small") {
    item = (
      <article {...itemProps}>
        <HoverCardTrigger asChild><div data-slot="asset-card-preview" className={cn(cardStyles.preview, cardStyles.smallPreview)}>
          <AssetMedia asset={asset} url={thumbnail.data || undefined} />
          {abnormal ? <span className={cardStyles.warning} title={i18nText("workspace.previewUnavailable", {}, "asset-library")}><AlertTriangle /></span> : null}
        </div></HoverCardTrigger>
        <div data-slot="asset-card-copy" className={cardStyles.smallCopy}>
          <strong title={asset.display_name}>{asset.display_name}</strong>
          {asset.media_type === "image" || asset.media_type === "video" ? <span className={cardStyles.mediaMetadata}>{formatSmallAssetMediaMetadata(asset)}</span> : null}
          <span>{formatBytes(asset.size_bytes)}</span>
          <span>{formatDateTime(asset.updated_at)}</span>
        </div>
      </article>
    );
  } else {
    item = (
      <article {...itemProps}>
        <HoverCardTrigger asChild><div data-slot="asset-card-preview" className={cardStyles.preview}>
          <AssetMedia asset={asset} url={thumbnail.data || undefined} />
          {abnormal ? <span className={cardStyles.warning} title={i18nText("workspace.previewUnavailable", {}, "asset-library")}><AlertTriangle /></span> : null}
          <span className={cardStyles.name} title={asset.display_name}>{asset.display_name}</span>
        </div></HoverCardTrigger>
      </article>
    );
  }

  return (
    <HoverCard open={hoverCapable && hoverOpen} onOpenChange={(open) => setHoverOpen(hoverCapable && open)} openDelay={200} closeDelay={120}>
      {item}
      <HoverCardContent
        data-slot="asset-hover-preview"
        className={cardStyles.hoverCard}
        side={mode === "list" ? "top" : "right"}
        align="center"
        sideOffset={10}
        collisionPadding={12}
        avoidCollisions
        style={{ width: dimensions.width, height: dimensions.height }}
      >
        <AssetHoverPreview
          asset={asset}
          open={hoverOpen}
          allowControlledPreview={allowControlledPreview}
          thumbnailUrl={thumbnail.data || undefined}
          onAspectRatioChange={setAspectRatio}
        />
      </HoverCardContent>
    </HoverCard>
  );
}

function AssetMedia({ asset, url }: { asset: UserAsset; url?: string }) {
  const [failedUrl, setFailedUrl] = useState<string>();
  if (!url || failedUrl === url) return <span className={cardStyles.mediaFallback}>{mediaIcon(asset.media_type)}</span>;
  return <img src={url} alt="" loading="lazy" decoding="async" onError={() => setFailedUrl(url)} />;
}

export function useAssetMediaUrl(asset: UserAsset, type: "thumbnail" | "preview" | "playback", enabled: boolean) {
  return useQuery({
    queryKey: ["asset-media-url", asset.current_version_id, type],
    enabled: enabled && Boolean(asset.current_version_id),
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => {
      const representations = unwrap(await list_asset_representations({ asset_version_id: asset.current_version_id || "" }, { signal }));
      const candidates = type === "preview" ? ["preview", "thumbnail", "original"] : type === "playback" ? ["playback", "preview"] : ["thumbnail"];
      const representation = candidates.map((candidate) => representations.items.find((item) => item.representation_type === candidate && item.status === "ready")).find(Boolean);
      if (!representation) return null;
      const access = unwrap(await get_asset_representation_access_url({ representation_id: representation.id, disposition: "inline" }, { signal }));
      return access.access_url;
    }
  });
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}

function mediaIcon(mediaType: UserAsset["media_type"]) {
  if (mediaType === "image") return <FileImage aria-hidden="true" />;
  if (mediaType === "video") return <FileVideo aria-hidden="true" />;
  if (mediaType === "audio") return <FileAudio aria-hidden="true" />;
  if (["text", "prompt", "prompt_template", "document", "pdf"].includes(mediaType)) return <FileText aria-hidden="true" />;
  return <File aria-hidden="true" />;
}

function formatSmallAssetMediaMetadata(asset: UserAsset) {
  const dimensions = formatDimensions(asset);
  if (asset.media_type === "video") return `${dimensions} · ${asset.duration_seconds === undefined ? "-" : formatDuration(asset.duration_seconds)}`;
  return dimensions;
}

function formatDimensions(asset: UserAsset) {
  return asset.width && asset.height ? `${asset.width} × ${asset.height}` : "-";
}

function formatPixelCount(asset: UserAsset) {
  if (!asset.width || !asset.height) return "-";
  const value = new Intl.NumberFormat(getActiveLocale(), { maximumFractionDigits: 0 }).format(asset.width * asset.height / 1_000_000);
  return i18nText("workspace.pixelCountValue", { value }, "asset-library");
}

function formatDuration(seconds: number) {
  const totalSeconds = Math.max(0, Math.floor(seconds));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const remaining = totalSeconds % 60;
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}

export function selectAssetRepresentation(items: AssetRepresentation[], mediaType: UserAsset["media_type"]) {
  const order = mediaType === "video" || mediaType === "audio" ? ["playback", "preview", "original"] : ["preview", "canonical", "original", "thumbnail"];
  return order.map((type) => items.find((item) => item.representation_type === type && item.status === "ready")).find(Boolean);
}
