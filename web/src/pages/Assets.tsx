import { zodResolver } from "@hookform/resolvers/zod";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, Archive, ArchiveRestore, BookmarkPlus, Boxes, Download, Grid2X2, LayoutGrid, List, Minus, MoreHorizontal, Pencil, Plus, RefreshCw, RotateCcw, Save, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { AssetBrowser } from "../components/ui/asset-browser";
import { AssetBatchCollectionDialog } from "../components/ui/asset-batch-collection-dialog";
import { AssetStorageDetails } from "../components/ui/asset-storage-details";
import { AssetTable } from "../components/ui/asset-table";
import { AssetViewer } from "../components/ui/asset-viewer";
import { assetWorkspaceQueryKey, getNextAssetSort, getNextAssetViewMode, parseAssetWorkspaceQuery, serializeAssetWorkspaceQuery, useAssetWorkspaceStore, type AssetWorkspaceQuery } from "../components/ui/asset-workspace-state";
import { AssetUploadQueue, type AssetUploadQueueHandle } from "../components/ui/asset-upload-queue";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { ContextMenuItem, ContextMenuLabel, ContextMenuSeparator } from "../components/ui/context-menu";
import { Dialog, DialogContent, DialogFooter as DialogActions, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { FormGrid, FormGridItem, FormSection } from "../components/ui/form-layout";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListPagination, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Slider } from "../components/ui/slider";
import { Switch } from "../components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import {
  add_asset_tags,
  add_collection_items,
  batch_apply_asset_labels,
  create_asset,
  create_asset_version,
  create_collection,
  delete_asset,
  delete_asset_tag,
  get_asset,
  get_asset_lineage,
  get_asset_representation_access_url,
  get_collection,
  list_artifacts,
  list_asset_references,
  list_asset_representations,
  list_asset_relations,
  list_asset_usages,
  list_assets,
  list_collections,
  permanently_delete_asset,
  register_artifact,
  replace_asset_labels,
  restore_asset,
  set_current_asset_version,
  delete_collection_item,
  update_collection_item,
  update_asset,
  type Artifact,
  type AssetDetail,
  type AssetRepresentation,
  type BusinessError,
  type Collection,
  type CollectionItem,
  type MediaType,
  type SourceType,
  type UserAsset
} from "../shared/api/generated/asset-library-client";
import { queryKeys } from "../shared/query-keys";

import {
  formatDateTime,
  getArtifactProducerTypeLabel,
  getAssetMediaTypeLabel,
  getAssetRepresentationTypeLabel,
  getAssetSourceTypeLabel,
  getAssetVersionSourceTypeLabel,
  getLocalizedErrorMessage,
  getStatusLabel,
  translate as i18nText
} from "@/i18n";

export interface AssetPermissions {
  canCreate: boolean;
  canUpload: boolean;
  canUpdate: boolean;
  canDelete: boolean;
  canManageLabels: boolean;
  canReadArtifacts: boolean;
  canRegisterArtifacts: boolean;
  canDeleteArtifacts: boolean;
  canReadCollections: boolean;
  canManageCollections: boolean;
  canReadRepresentations: boolean;
  canReadContent: boolean;
  canReadReferences: boolean;
  canReadStorage: boolean;
}

const pageSizes = [10, 20, 50, 100];
const mediaTypes: MediaType[] = ["image", "video", "audio", "text", "document", "model_3d", "prompt", "prompt_template", "pdf", "other"];
const sourceTypes: SourceType[] = ["upload", "canvas_output", "application_output"];

export function Assets({ permissions }: { permissions: AssetPermissions }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { assetId } = useParams();
  const [, setSearchParams] = useSearchParams();
  const toast = useToast();
  const queryClient = useQueryClient();
  const uploadQueueRef = useRef<AssetUploadQueueHandle>(null);
  const storedViewMode = useAssetWorkspaceStore((state) => state.viewMode);
  const storedCardSize = useAssetWorkspaceStore((state) => state.cardSize);
  const selectedIdList = useAssetWorkspaceStore((state) => state.selectedIds);
  const focusedAssetId = useAssetWorkspaceStore((state) => state.focusedAssetId);
  const selectionAnchorId = useAssetWorkspaceStore((state) => state.selectionAnchorId);
  const scrollByQuery = useAssetWorkspaceStore((state) => state.scrollByQuery);
  const setStoredViewMode = useAssetWorkspaceStore((state) => state.setViewMode);
  const setStoredCardSize = useAssetWorkspaceStore((state) => state.setCardSize);
  const setSelectedIdList = useAssetWorkspaceStore((state) => state.setSelectedIds);
  const setFocusedAssetId = useAssetWorkspaceStore((state) => state.setFocusedAssetId);
  const setSelectionAnchorId = useAssetWorkspaceStore((state) => state.setSelectionAnchorId);
  const setScrollTop = useAssetWorkspaceStore((state) => state.setScrollTop);
  const clearSelection = useAssetWorkspaceStore((state) => state.clearSelection);
  const workspaceQuery = useMemo(() => parseAssetWorkspaceQuery(location.search, { viewMode: storedViewMode, cardSize: storedCardSize }), [location.search, storedCardSize, storedViewMode]);
  const querySignature = useMemo(() => assetWorkspaceQueryKey(workspaceQuery), [workspaceQuery]);
  const [inputQuery, setInputQuery] = useState(workspaceQuery.query);
  const [inputSelector, setInputSelector] = useState(workspaceQuery.selector);
  const [advancedOpen, setAdvancedOpen] = useState(Boolean(workspaceQuery.selector));
  const [canonicalOpen, setCanonicalOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const [collectionOpen, setCollectionOpen] = useState(false);
  const [renameTarget, setRenameTarget] = useState<UserAsset>();
  const [deleteTarget, setDeleteTarget] = useState<UserAsset>();
  const selectedIds = useMemo(() => new Set(selectedIdList), [selectedIdList]);
  const query = useInfiniteQuery({
    queryKey: [...queryKeys.assets.lists, querySignature],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => unwrap(await list_assets({
      page_num: pageParam,
      page_size: 100,
      keyword: workspaceQuery.searchMode === "keyword" ? workspaceQuery.query || undefined : undefined,
      selector: workspaceQuery.selector || undefined,
      natural_language_query: workspaceQuery.searchMode === "semantic" ? workspaceQuery.query || undefined : undefined,
      media_type: workspaceQuery.mediaType || undefined,
      source_type: workspaceQuery.sourceType || undefined,
      status: workspaceQuery.status,
      sort_field: workspaceQuery.sortField,
      sort_order: workspaceQuery.sortOrder
    }, { signal })),
    getNextPageParam: (lastPage, pages) => pages.reduce((count, page) => count + page.items.length, 0) < lastPage.total ? pages.length : undefined
  });
  const assets = useMemo(() => {
    const byId = new Map<string, UserAsset>();
    query.data?.pages.forEach((page) => page.items.forEach((asset) => byId.set(asset.id, asset)));
    return [...byId.values()];
  }, [query.data]);
  const total = query.data?.pages[0]?.total ?? 0;
  const contextAvailable = Boolean((location.state as { fromAssetLibrary?: boolean } | null)?.fromAssetLibrary);
  const nextViewMode = getNextAssetViewMode(workspaceQuery.viewMode);
  const ViewModeIcon = workspaceQuery.viewMode === "list" ? List : workspaceQuery.viewMode === "small" ? Grid2X2 : LayoutGrid;
  const currentViewLabel = workspaceQuery.viewMode === "list" ? i18nText("auto.dbf93bf066e6", {}, "asset-library") : workspaceQuery.viewMode === "small" ? i18nText("auto.a523e9057f59", {}, "asset-library") : i18nText("auto.acb0cc2e8625", {}, "asset-library");
  const nextViewLabel = nextViewMode === "list" ? i18nText("auto.dbf93bf066e6", {}, "asset-library") : nextViewMode === "small" ? i18nText("auto.a523e9057f59", {}, "asset-library") : i18nText("auto.acb0cc2e8625", {}, "asset-library");

  useEffect(() => { setInputQuery(workspaceQuery.query); setInputSelector(workspaceQuery.selector); }, [workspaceQuery.query, workspaceQuery.selector]);
  useEffect(() => { clearSelection(); }, [clearSelection, querySignature]);
  useEffect(() => {
    if (query.error && !query.isFetchNextPageError) {
      toast.error(i18nText("auto.c9a29094f0f7", {}, "asset-library"), query.error);
    }
  }, [query.error, query.isFetchNextPageError, toast]);

  const updateWorkspaceQuery = useCallback((patch: Partial<AssetWorkspaceQuery>) => {
    const next = { ...workspaceQuery, ...patch };
    if (patch.viewMode) setStoredViewMode(patch.viewMode);
    if (patch.cardSize !== undefined) setStoredCardSize(patch.cardSize);
    setSearchParams(serializeAssetWorkspaceQuery(next), { replace: true, state: location.state });
  }, [location.state, setSearchParams, setStoredCardSize, setStoredViewMode, workspaceQuery]);

  async function archive(asset: UserAsset) {
    await unwrap(await update_asset({ asset_id: asset.id }, { status: "archived", resource_version: asset.resource_version }));
    toast.success(i18nText("auto.943857835a72", {}, "asset-library"), asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
  }

  async function remove(asset: UserAsset) {
    await unwrap(await delete_asset({ asset_id: asset.id }));
    toast.success(i18nText("auto.704f0c3b4f7e", {}, "asset-library"), asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
  }

  function openAsset(asset: UserAsset) {
    setFocusedAssetId(asset.id);
    navigate({ pathname: `/assets/library/${encodeURIComponent(asset.id)}`, search: location.search }, { state: { fromAssetLibrary: true } });
  }

  function navigateViewer(asset: UserAsset) {
    setFocusedAssetId(asset.id);
    navigate({ pathname: `/assets/library/${encodeURIComponent(asset.id)}`, search: location.search }, { replace: true, state: { fromAssetLibrary: contextAvailable } });
  }

  const itemMenu = useCallback((asset: UserAsset) => <>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Download />{i18nText("workspace.download", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Save />{i18nText("workspace.backup", {}, "asset-library")}</ContextMenuItem>
    {permissions.canUpdate && asset.status === "active" ? <ContextMenuItem onMouseDown={() => setRenameTarget(asset)} onSelect={() => setRenameTarget(asset)}><Pencil />{i18nText("workspace.renameAsset", {}, "asset-library")}</ContextMenuItem> : null}
    {permissions.canUpdate && asset.status === "active" ? <ContextMenuItem onSelect={() => void archive(asset)}><ArchiveRestore />{i18nText("auto.fbd3f74cc826", {}, "asset-library")}</ContextMenuItem> : null}
    <ContextMenuSeparator />
    {permissions.canDelete ? <ContextMenuItem variant="destructive" onSelect={() => setDeleteTarget(asset)}><Trash2 />{i18nText("auto.a55aeedc116e", {}, "asset-library")}</ContextMenuItem> : null}
  </>, [permissions]);

  const batchMenu = <>
    <ContextMenuLabel>{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</ContextMenuLabel>
    <ContextMenuSeparator />
    <ContextMenuItem disabled={!permissions.canManageLabels} onSelect={() => setBatchOpen(true)}><BookmarkPlus />{i18nText("auto.22639aa0957c", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled={!permissions.canManageCollections || !permissions.canReadCollections} onSelect={() => setCollectionOpen(true)}><Boxes />{i18nText("workspace.addToCollection", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Download />{i18nText("workspace.download", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Save />{i18nText("workspace.backup", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Archive />{i18nText("auto.816bb347a036", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem disabled variant="destructive" title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Trash2 />{i18nText("auto.a55aeedc116e", {}, "asset-library")}</ContextMenuItem>
  </>;

  return (
    <section className={`asset-workspace ${assetId ? "viewer-open" : ""}`}>
      <div className="asset-workspace-browser">
        <div className="asset-workspace-primary-toolbar">
          <div className="asset-search-control">
            <Select value={workspaceQuery.searchMode} onValueChange={(value) => updateWorkspaceQuery({ searchMode: value as AssetWorkspaceQuery["searchMode"], query: "" })}><SelectTrigger aria-label={i18nText("workspace.searchMode", {}, "asset-library")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="keyword">{i18nText("workspace.keywordSearch", {}, "asset-library")}</SelectItem><SelectItem value="semantic">{i18nText("workspace.semanticSearch", {}, "asset-library")}</SelectItem></SelectContent></Select>
            <Input value={inputQuery} onChange={(event) => setInputQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") updateWorkspaceQuery({ query: inputQuery.trim() }); }} placeholder={i18nText("workspace.searchPlaceholder", {}, "asset-library")} aria-label={i18nText("workspace.searchPlaceholder", {}, "asset-library")} />
          </div>
          <div className="asset-workspace-create-actions"><AssetUploadQueue ref={uploadQueueRef} disabled={!permissions.canUpload} onComplete={() => queryClient.invalidateQueries({ queryKey: queryKeys.assets.root })} />{permissions.canCreate ? <Button type="button" onClick={() => setCanonicalOpen(true)}><Plus />{i18nText("auto.59ccb052c143", {}, "asset-library")}</Button> : null}</div>
        </div>
        <div className="asset-type-tabs" role="group" aria-label={i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}>{mediaTypes.map((mediaType) => <Button key={mediaType} className={workspaceQuery.mediaType === mediaType ? "asset-type-filter is-active" : "asset-type-filter"} variant="ghost" size="sm" aria-pressed={workspaceQuery.mediaType === mediaType} onClick={() => updateWorkspaceQuery({ mediaType: workspaceQuery.mediaType === mediaType ? "" : mediaType })}>{getAssetMediaTypeLabel(mediaType)}</Button>)}<Button variant={advancedOpen ? "secondary" : "ghost"} size="sm" onClick={() => setAdvancedOpen((value) => !value)}><SlidersHorizontal />{i18nText("workspace.moreFilters", {}, "asset-library")}</Button><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" className="asset-view-cycle" aria-label={i18nText("workspace.cycleViewMode", { current: currentViewLabel, next: nextViewLabel }, "asset-library")} onClick={() => updateWorkspaceQuery({ viewMode: nextViewMode })}><ViewModeIcon /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.cycleViewMode", { current: currentViewLabel, next: nextViewLabel }, "asset-library")}</TooltipContent></Tooltip><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={i18nText("auto.298875ee0a2d", {}, "asset-library")} disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.298875ee0a2d", {}, "asset-library")}</TooltipContent></Tooltip></div>
        {advancedOpen ? <div className="asset-advanced-filters"><Input value={inputSelector} onChange={(event) => setInputSelector(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") updateWorkspaceQuery({ selector: inputSelector.trim() }); }} placeholder={i18nText("auto.115a548eb0cb", {}, "asset-library")} /><ListSelectFilter label={i18nText("auto.d45cb0d88922", {}, "asset-library")} value={workspaceQuery.sourceType || "__all"} onValueChange={(value) => updateWorkspaceQuery({ sourceType: value === "__all" ? "" : value as SourceType })} options={[["__all", i18nText("auto.ae766d0c5861", {}, "asset-library")], ...sourceTypes.map((value) => [value, getAssetSourceTypeLabel(value)] as const)]} /><ListSelectFilter label={i18nText("auto.7cbaa0975c90", {}, "asset-library")} value={workspaceQuery.status} onValueChange={(value) => updateWorkspaceQuery({ status: value as AssetWorkspaceQuery["status"] })} options={[["active", getStatusLabel("active")], ["archived", getStatusLabel("archived")]]} /></div> : null}
        <AssetBrowser assets={assets} mode={workspaceQuery.viewMode} cardSize={workspaceQuery.cardSize} sortField={workspaceQuery.sortField} sortOrder={workspaceQuery.sortOrder} sortExplicit={workspaceQuery.sortExplicit} selectedMediaType={workspaceQuery.mediaType} selectedIds={selectedIds} focusedAssetId={focusedAssetId} selectionAnchorId={selectionAnchorId} queryKey={querySignature} initialScrollTop={scrollByQuery[querySignature]} loading={query.isLoading} loadingMore={query.isFetchingNextPage} hasNextPage={query.hasNextPage} nextPageError={query.isFetchNextPageError ? query.error : undefined} allowControlledPreview={permissions.canReadRepresentations && permissions.canReadContent} onOpen={openAsset} onLoadMore={() => void query.fetchNextPage()} onRetryLoadMore={() => void query.fetchNextPage()} onSortChange={(field) => updateWorkspaceQuery(getNextAssetSort(workspaceQuery, field))} onSelectionChange={(ids, anchorId) => { setSelectedIdList([...ids]); setSelectionAnchorId(anchorId); }} onFocusedAssetChange={setFocusedAssetId} onScrollTopChange={(scrollTop) => setScrollTop(querySignature, scrollTop)} itemMenu={itemMenu} batchMenu={batchMenu} blankMenu={<ContextMenuItem disabled={!permissions.canUpload} onSelect={() => uploadQueueRef.current?.openPicker()}><Upload />{i18nText("auto.5fe936fce9c6", {}, "asset-library")}</ContextMenuItem>} />
        <footer className="asset-workspace-footer">
          <span className="asset-loaded-summary"><span>{query.isFetchingNextPage ? i18nText("workspace.loadingMore", {}, "asset-library") : i18nText("workspace.loadedCount", { count: assets.length, total }, "asset-library")}</span>{selectedIds.size ? <span className="asset-selected-summary">{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</span> : null}</span>
          <div className="asset-size-control">
            <Button variant="ghost" size="icon-sm" aria-label={i18nText("workspace.smallerCards", {}, "asset-library")} title={i18nText("workspace.smallerCards", {}, "asset-library")} disabled={workspaceQuery.cardSize <= 96} onClick={() => updateWorkspaceQuery({ cardSize: workspaceQuery.cardSize - 16 })}><Minus /></Button>
            <Slider min={96} max={480} step={4} value={workspaceQuery.cardSize} aria-label={i18nText("workspace.cardSize", {}, "asset-library")} onValueChange={(cardSize) => updateWorkspaceQuery({ cardSize })} />
            <Button variant="ghost" size="icon-sm" aria-label={i18nText("workspace.largerCards", {}, "asset-library")} title={i18nText("workspace.largerCards", {}, "asset-library")} disabled={workspaceQuery.cardSize >= 480} onClick={() => updateWorkspaceQuery({ cardSize: workspaceQuery.cardSize + 16 })}><Plus /></Button>
            <output aria-live="polite">{workspaceQuery.cardSize}px</output>
          </div>
        </footer>
      </div>
      {assetId ? <AssetViewer assetId={assetId} contextAssets={assets} contextAvailable={contextAvailable} hasNextPage={query.hasNextPage} loadingMore={query.isFetchingNextPage} canReadContent={permissions.canReadContent} canReadReferences={permissions.canReadReferences} canReadRepresentations={permissions.canReadRepresentations} canReadStorage={permissions.canReadStorage} onLoadMore={() => void query.fetchNextPage()} onClose={() => navigate({ pathname: "/assets/library", search: location.search }, { replace: true })} onNavigate={navigateViewer} onOpenFullDetails={(detail) => navigate({ pathname: `/assets/library/${encodeURIComponent(detail.asset.id)}/details`, search: location.search }, { state: { fromAssetLibrary: contextAvailable } })} /> : null}
      {canonicalOpen ? <CanonicalAssetDialog onClose={() => setCanonicalOpen(false)} onCreated={async (asset) => { setCanonicalOpen(false); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); openAsset(asset); }} /> : null}
      {batchOpen ? <BatchLabelsDialog assetIds={[...selectedIds]} onClose={() => setBatchOpen(false)} onSaved={async () => { setBatchOpen(false); clearSelection(); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
      {collectionOpen ? <AssetBatchCollectionDialog assetIds={[...selectedIds]} onClose={() => setCollectionOpen(false)} onSaved={async () => { setCollectionOpen(false); clearSelection(); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
      {renameTarget ? <AssetRenameDialog asset={renameTarget} onClose={() => setRenameTarget(undefined)} onSaved={async (updated) => { setRenameTarget(undefined); toast.success(i18nText("workspace.renameSuccess", {}, "asset-library"), updated.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
      {deleteTarget ? <ConfirmDialog title={i18nText("auto.a55aeedc116e", {}, "asset-library")} description={i18nText("auto.bdb6208818ea", { value0: deleteTarget.display_name }, "asset-library")} confirmLabel={i18nText("auto.a55aeedc116e", {}, "asset-library")} tone="danger" onCancel={() => setDeleteTarget(undefined)} onConfirm={async () => { await remove(deleteTarget); setDeleteTarget(undefined); }} /> : null}
    </section>
  );
}

export function AssetDetailPage({ permissions, assetId: assetIdProp, detailOverride, embedded = false }: { permissions: AssetPermissions; assetId?: string; detailOverride?: AssetDetail; embedded?: boolean }) {
  const { assetId: routeAssetId = "" } = useParams();
  const assetId = assetIdProp || routeAssetId;
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<"delete" | null>(null);
  const [metadataOpen, setMetadataOpen] = useState(false);
  const query = useQuery({ queryKey: queryKeys.assets.detail(assetId), queryFn: async () => unwrap(await get_asset({ asset_id: assetId })), enabled: Boolean(assetId) && !detailOverride });
  const detail = detailOverride || query.data;
  const asset = detail?.asset;
  const relations = useQuery({ queryKey: ["assets", assetId, "relations"], queryFn: async () => unwrap(await list_asset_relations({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const lineage = useQuery({ queryKey: ["assets", assetId, "lineage"], queryFn: async () => unwrap(await get_asset_lineage({ asset_id: assetId })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const references = useQuery({ queryKey: ["assets", assetId, "references"], queryFn: async () => unwrap(await list_asset_references({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const usages = useQuery({ queryKey: ["assets", assetId, "usages"], queryFn: async () => unwrap(await list_asset_usages({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const previewRepresentation = selectPreviewRepresentation(detail?.representations ?? []);
  const access = useQuery({ queryKey: ["asset-representations", previewRepresentation?.id, "access", "inline"], queryFn: async () => unwrap(await get_asset_representation_access_url({ representation_id: previewRepresentation?.id || "", disposition: "inline" })), enabled: Boolean(previewRepresentation?.id) && permissions.canReadRepresentations && permissions.canReadContent });
  const headerActions = useMemo(() => (
    <div className="page-actions">
      <Button variant="outline" type="button" onClick={() => navigate({ pathname: `/assets/library/${encodeURIComponent(assetId)}`, search: location.search }, { state: location.state })}>{i18nText("workspace.backToViewer", {}, "asset-library")}</Button>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.0b65e096ae73", {}, "asset-library")} onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{i18nText("auto.0b65e096ae73", {}, "asset-library")}</TooltipContent>
      </Tooltip>
    </div>
  ), [assetId, location.search, location.state, navigate, query.isFetching, query.refetch]);

  async function setCurrent(versionId: string) {
    if (!asset) return;
    await unwrap(await set_current_asset_version({ asset_id: asset.id, version_id: versionId }));
    toast.success(i18nText("auto.9dbb77ac3af0", {}, "asset-library"), asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) });
  }

  async function remove() {
    if (!asset) return;
    await unwrap(await delete_asset({ asset_id: asset.id }));
    toast.success(i18nText("auto.704f0c3b4f7e", {}, "asset-library"), asset.display_name);
    navigate("/assets/recycle-bin");
  }

  return (
    <section className={`asset-library-page ${embedded ? "asset-full-details-embedded" : ""}`}>
      {!embedded ? <PageHeader title={i18nText("auto.7733e1bc9627", {}, "asset-library")} actions={headerActions} /> : null}
      <ApiErrorView error={query.error} title={i18nText("auto.c0d1dddf62f4", {}, "asset-library")} />
      {asset && detail ? <div className="task-detail-layout asset-detail-layout">
        <Card className="task-detail-control"><h3>{asset.display_name}</h3><StatusBadge value={asset.status} /><AssetDetailField label="ID" value={asset.id} /><AssetDetailField label={i18nText("auto.8c6d7bf6dd88", {}, "asset-library")} value={getAssetMediaTypeLabel(asset.media_type)} /><AssetDetailField label={i18nText("auto.9a60dc99e3e6", {}, "asset-library")} value={asset.format || "-"} /><AssetDetailField label={i18nText("auto.7f9c901bdb7e", {}, "asset-library")} value={asset.current_version ? `v${asset.current_version.version_no} · ${getStatusLabel(asset.current_version.status)}` : asset.current_version_id || "-"} /><AssetDetailField label={i18nText("auto.598524b99e7d", {}, "asset-library")} value={formatDate(asset.created_at)} /><AssetDetailField label={i18nText("auto.e1f31660a02b", {}, "asset-library")} value={formatDate(asset.updated_at)} /><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" type="button"><MoreHorizontal />{i18nText("auto.731be8aead12", {}, "asset-library")}</Button></DropdownMenuTrigger><DropdownMenuContent align="start">{permissions.canUpdate ? <DropdownMenuItem onSelect={() => setMetadataOpen(true)}>{i18nText("auto.84c7eef6bf17", {}, "asset-library")}</DropdownMenuItem> : null}<DropdownMenuSeparator />{permissions.canDelete ? <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}><Trash2 />{i18nText("auto.a55aeedc116e", {}, "asset-library")}</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu></Card>
        <div className="task-detail-main"><Tabs defaultValue="overview"><TabsList variant="line"><TabsTrigger value="overview">{i18nText("auto.043d7c3f2b35", {}, "asset-library")}</TabsTrigger><TabsTrigger value="versions">{i18nText("auto.35f4d7e8bded", {}, "asset-library")}</TabsTrigger>{permissions.canReadReferences ? <TabsTrigger value="relations">{i18nText("auto.404fb807649b", {}, "asset-library")}</TabsTrigger> : null}{permissions.canReadReferences ? <TabsTrigger value="usages">{i18nText("auto.8aa619dfde75", {}, "asset-library")}</TabsTrigger> : null}<TabsTrigger value="technical">{i18nText("auto.58812aed1f32", {}, "asset-library")}</TabsTrigger>{permissions.canReadRepresentations || permissions.canReadStorage ? <TabsTrigger value="processing">{i18nText("auto.784b1ad4f86b", {}, "asset-library")}</TabsTrigger> : null}</TabsList>
          <TabsContent value="overview"><div className="asset-detail-tab"><Card className="task-detail-section"><h3>{i18nText("auto.8cb5d864f25a", {}, "asset-library")}</h3><AssetPreview asset={asset} accessUrl={access.data?.access_url} /></Card><Card className="task-detail-section"><h3>{i18nText("auto.77dfdd413f32", {}, "asset-library")}</h3><div className="task-detail-grid"><AssetDetailField label={i18nText("auto.e3e99d16e7b9", {}, "asset-library")} value={asset.description || "-"} /><AssetDetailField label={i18nText("auto.d45cb0d88922", {}, "asset-library")} value={getAssetSourceTypeLabel(asset.source_type)} /><AssetDetailField label={i18nText("auto.d7b4df1af76d", {}, "asset-library")} value={formatBytes(asset.size_bytes)} /><AssetDetailField label={i18nText("auto.7d61a062b387", {}, "asset-library")} value={asset.width && asset.height ? `${asset.width} × ${asset.height}` : "-"} /><AssetDetailField label={i18nText("auto.7f2762a3cca4", {}, "asset-library")} value={Object.keys(asset.labels).length ? JSON.stringify(asset.labels) : "-"} /><AssetDetailField label="Tags" value={asset.tags.join(", ") || "-"} /></div></Card>{permissions.canUpload ? <Card className="task-detail-section"><h3>{i18nText("auto.a64b16577b07", {}, "asset-library")}</h3><AssetUploadQueue targetAssetId={asset.id} onComplete={() => queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) })} /></Card> : null}</div></TabsContent>
          <TabsContent value="versions"><VersionTable detail={detail} canUpdate={permissions.canUpdate} onSetCurrent={(id) => void setCurrent(id)} /></TabsContent>
          {permissions.canReadReferences ? <TabsContent value="relations"><SimpleDataTable title={i18nText("auto.404fb807649b", {}, "asset-library")} items={relations.data?.items ?? []} /><SimpleDataTable title={i18nText("auto.8cfd90eef984", {}, "asset-library")} items={lineage.data?.edges ?? []} /></TabsContent> : null}
          {permissions.canReadReferences ? <TabsContent value="usages"><SimpleDataTable title={i18nText("auto.8aa619dfde75", {}, "asset-library")} items={usages.data?.items ?? []} /><SimpleDataTable title={i18nText("auto.e7219b30a2dd", {}, "asset-library")} items={references.data?.items ?? []} /></TabsContent> : null}
          <TabsContent value="technical"><Card className="task-detail-section"><h3>{i18nText("auto.58812aed1f32", {}, "asset-library")}</h3><pre>{JSON.stringify({ sha256: asset.sha256, reference_count: asset.reference_count, resource_version: asset.resource_version, current_version: detail.current_version }, null, 2)}</pre></Card></TabsContent>
          {permissions.canReadRepresentations || permissions.canReadStorage ? <TabsContent value="processing"><RepresentationTable representations={detail.representations} canReadRepresentation={permissions.canReadRepresentations} canReadStorage={permissions.canReadStorage} /></TabsContent> : null}
        </Tabs></div>
      </div> : null}
      {confirm === "delete" ? <ConfirmDialog title={i18nText("auto.a55aeedc116e", {}, "asset-library")} description={i18nText("auto.bdb6208818ea", {
        value0: asset?.display_name || assetId
      }, "asset-library")} confirmLabel={i18nText("auto.a55aeedc116e", {}, "asset-library")} tone="danger" onCancel={() => setConfirm(null)} onConfirm={remove} /> : null}
      {metadataOpen && asset ? <AssetMetadataDialog asset={asset} onClose={() => setMetadataOpen(false)} onSaved={async () => { setMetadataOpen(false); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) }); }} /> : null}
    </section>
  );
}

export function ArtifactsPage({ permissions }: { permissions: AssetPermissions }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [pageNum, setPageNum] = useState(0);
  const [processing, setProcessing] = useState("");
  const [registration, setRegistration] = useState("");
  const [registering, setRegistering] = useState<Artifact | null>(null);
  const query = useQuery({ queryKey: [...queryKeys.artifacts.root, "list", { pageNum, processing, registration }], queryFn: async () => unwrap(await list_artifacts({ page_num: pageNum, page_size: 20, processing_status: (processing || undefined) as Artifact["processing_status"] | undefined, registration_status: (registration || undefined) as Artifact["registration_status"] | undefined })), placeholderData: (previous) => previous });
  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / 20));
  return <section className="asset-library-page"><PageHeader title={i18nText("auto.19c1971142f5", {}, "asset-library")} /><ApiErrorView error={query.error} title={i18nText("auto.bf12823068b3", {}, "asset-library")} /><ListShell><ListToolbar><ListSelectFilter label={i18nText("auto.289e694b32f4", {}, "asset-library")} value={processing || "__all"} onValueChange={(value) => { setProcessing(value === "__all" ? "" : value); setPageNum(0); }} options={[["__all", i18nText("auto.34c94345aa31", {}, "asset-library")], ["created", getStatusLabel("created")], ["transferring", getStatusLabel("transferring")], ["processing", getStatusLabel("processing")], ["ready", getStatusLabel("ready")], ["failed", getStatusLabel("failed")]]} /><ListSelectFilter label={i18nText("auto.5c50173d05bd", {}, "asset-library")} value={registration || "__all"} onValueChange={(value) => { setRegistration(value === "__all" ? "" : value); setPageNum(0); }} options={[["__all", i18nText("auto.34c94345aa31", {}, "asset-library")], ["pending", getStatusLabel("pending")], ["registered", getStatusLabel("registered")], ["failed", getStatusLabel("failed")]]} /><Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.7cccef159f6b", {}, "asset-library")} onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.7cccef159f6b", {}, "asset-library")}</TooltipContent></Tooltip></ListToolbar><ListTableViewport><div className="table artifact-table"><div className="table-head artifact-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.42d3c978568f", {}, "asset-library")}</span><span>{i18nText("auto.d45cb0d88922", {}, "asset-library")}</span><span>{i18nText("auto.289e694b32f4", {}, "asset-library")}</span><span>{i18nText("auto.5c50173d05bd", {}, "asset-library")}</span><span>{i18nText("auto.8cb5d864f25a", {}, "asset-library")}</span><span>{i18nText("auto.e1f31660a02b", {}, "asset-library")}</span><span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span></div>{items.length ? items.map((artifact, index) => <div className="table-row artifact-row" key={artifact.id}><span className="table-sequence-cell">{index + 1}</span><span><strong>{artifact.output_key}</strong><small>{artifact.id} · #{artifact.sequence}</small></span><span>{artifact.producer?.name || getArtifactProducerTypeLabel(artifact.producer_type)}<small>{artifact.producer ? `${getArtifactProducerTypeLabel(artifact.producer.type)} · ${getStatusLabel(artifact.producer.status)}` : artifact.producer_id}</small></span><span><StatusBadge value={artifact.processing_status} /></span><span><StatusBadge value={artifact.registration_status} /></span><span>{artifact.preview_available ? i18nText("auto.0607527995f6", {}, "asset-library") : "-"}</span><span>{formatDate(artifact.updated_at)}</span><span className="task-actions">{artifact.application_run_id ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.ee94fe026d8b", {}, "asset-library")} title={i18nText("auto.ee94fe026d8b", {}, "asset-library")} onClick={() => navigate(`/applications/runs/${encodeURIComponent(artifact.application_run_id || "")}`)}><MoreHorizontal /></Button> : artifact.atomic_task_id ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.af50b791966b", {}, "asset-library")} title={i18nText("auto.af50b791966b", {}, "asset-library")} onClick={() => navigate(`/task-center/atomic/${encodeURIComponent(artifact.atomic_task_id || "")}`)}><MoreHorizontal /></Button> : null}{permissions.canRegisterArtifacts && artifact.processing_status === "ready" && artifact.registration_status !== "registered" ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.d23995a6c3ea", {}, "asset-library")} title={i18nText("auto.d23995a6c3ea", {}, "asset-library")} onClick={() => setRegistering(artifact)}><Save /></Button> : null}</span></div>) : <div className="table-row task-empty-row">{i18nText("auto.bc21f53d8f96", {}, "asset-library")}</div>}</div></ListTableViewport><ListPagination total={total} itemCount={items.length} pageIndex={pageNum} pageSize={20} pageCount={pageCount} loading={query.isFetching} pageSizeOptions={pageSizes} onPageChange={setPageNum} onPageSizeChange={() => undefined} /></ListShell>{registering ? <ArtifactRegisterDialog artifact={registering} onClose={() => setRegistering(null)} onSaved={async (asset) => { setRegistering(null); toast.success(i18nText("auto.63a97c49ecfe", {}, "asset-library"), asset.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.artifacts.root }); navigate(`/assets/library/${encodeURIComponent(asset.id)}`); }} /> : null}</section>;
}

export function CollectionsPage({ permissions }: { permissions: AssetPermissions }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const collections = useQuery({ queryKey: ["collections", "list"], queryFn: async () => unwrap(await list_collections({ page_num: 0, page_size: 100, sort_field: "sort_order", sort_order: "asc" })) });
  const selectedCollection = collections.data?.items.find((item) => item.id === selectedId);
  const detail = useQuery({ queryKey: ["collections", selectedId], queryFn: async () => unwrap(await get_collection({ collection_id: selectedId, page_num: 0, page_size: 100 })), enabled: Boolean(selectedId) });

  async function move(item: CollectionItem, direction: -1 | 1) {
    await unwrap(await update_collection_item({ collection_id: item.collection_id, item_id: item.id }, { sort_order: Math.max(0, item.sort_order + direction) }));
    await queryClient.invalidateQueries({ queryKey: ["collections", selectedId] });
  }
  async function togglePinned(item: CollectionItem) {
    const versionId = item.pinned_version_id ? null : item.asset?.current_version_id;
    await unwrap(await update_collection_item({ collection_id: item.collection_id, item_id: item.id }, { pinned_version_id: versionId || null }));
    toast.success(versionId ? i18nText("auto.6321ec4e0037", {}, "asset-library") : i18nText("auto.d2cd966bbd19", {}, "asset-library"), item.asset?.display_name || item.asset_id);
    await queryClient.invalidateQueries({ queryKey: ["collections", selectedId] });
  }
  async function removeItem(item: CollectionItem) {
    await unwrap(await delete_collection_item({ collection_id: item.collection_id, item_id: item.id }));
    await queryClient.invalidateQueries({ queryKey: ["collections", selectedId] });
  }

  return (
    <section className="asset-library-page"><PageHeader title={i18nText("auto.d3e217efe1b6", {}, "asset-library")} /><ApiErrorView error={collections.error} title={i18nText("auto.1fbfdcb34813", {}, "asset-library")} /><div className="collection-layout"><ListShell><ListToolbar>{permissions.canManageCollections ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{i18nText("auto.ebd18050bf32", {}, "asset-library")}</Button> : null}</ListToolbar><ListTableViewport><div className="table collection-table"><div className="table-head collection-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.9047aa74e9b6", {}, "asset-library")}</span><span>{i18nText("auto.18fad0c1d3b3", {}, "asset-library")}</span><span>{i18nText("auto.24234e968314", {}, "asset-library")}</span></div>{(collections.data?.items ?? []).map((collection, index) => <div className={`table-row collection-row ${selectedId === collection.id ? "selected" : ""}`} key={collection.id} role="button" tabIndex={0} onClick={() => setSelectedId(collection.id)}><span className="table-sequence-cell">{index + 1}</span><span><strong>{collection.name}</strong><small>{collection.id}</small></span><span>{collection.parent_collection?.name || (collection.depth ? i18nText("auto.670b3a6333a1", {
      value0: collection.depth + 1
    }, "asset-library") : i18nText("auto.4a83c363ef5f", {}, "asset-library"))}</span><span>{collection.item_count}</span></div>)}</div></ListTableViewport></ListShell><div className="collection-detail"><Card className="task-detail-section"><h3>{selectedCollection?.name || i18nText("auto.050aaf174097", {}, "asset-library")}</h3>{selectedCollection ? <div className="page-actions">{permissions.canManageCollections ? <Button type="button" onClick={() => setAddOpen(true)}><Plus />{i18nText("auto.c38c20621d99", {}, "asset-library")}</Button> : null}<Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.32f799ec4eb6", {}, "asset-library")} onClick={() => void detail.refetch()}><RefreshCw /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.32f799ec4eb6", {}, "asset-library")}</TooltipContent></Tooltip></div> : null}</Card>{selectedCollection ? <Card className="task-detail-section"><h3>{i18nText("auto.9cc7a2d1d1ec", {}, "asset-library")}</h3><ListTableViewport><div className="table collection-item-table"><div className="table-head collection-item-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.49300f58097c", {}, "asset-library")}</span><span>{i18nText("auto.8f32611cfe37", {}, "asset-library")}</span><span>{i18nText("auto.f697db61a04d", {}, "asset-library")}</span><span>{i18nText("auto.5bc36cb29f27", {}, "asset-library")}</span><span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span></div>{(detail.data?.items ?? []).map((item, index) => <div className="table-row collection-item-row" key={item.id}><span className="table-sequence-cell">{index + 1}</span><span><strong>{item.asset?.display_name || item.asset_id}</strong><small>{item.asset_id}</small></span><span>{item.pinned_version ? i18nText("auto.9f6b066d0414", {
      value0: item.pinned_version.version_no,
      value1: item.pinned_version.status
    }, "asset-library") : item.pinned_version_id ? i18nText("auto.e43e05602f03", {
      value0: item.pinned_version_id
    }, "asset-library") : i18nText("auto.e7cc2ddf2938", {}, "asset-library")}</span><span>{item.role || "-"}</span><span>{item.sort_order}</span><span className="task-actions">{permissions.canManageCollections ? <><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.57b1e5578215", {}, "asset-library")} title={i18nText("auto.57b1e5578215", {}, "asset-library")} onClick={() => void move(item, -1)}><ArrowUp /></Button><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.b4c0f2314852", {}, "asset-library")} title={i18nText("auto.b4c0f2314852", {}, "asset-library")} onClick={() => void move(item, 1)}><ArrowDown /></Button><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.d3afe8081b8f", {}, "asset-library")} title={i18nText("auto.d3afe8081b8f", {}, "asset-library")} onClick={() => void togglePinned(item)}><Save /></Button><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.d5274d963f1a", {}, "asset-library")} title={i18nText("auto.d5274d963f1a", {}, "asset-library")} onClick={() => void removeItem(item)}><Trash2 /></Button></> : null}</span></div>)}</div></ListTableViewport></Card> : null}</div></div>{createOpen ? <CollectionCreateDialog collections={collections.data?.items ?? []} onClose={() => setCreateOpen(false)} onCreated={async (collection) => { setCreateOpen(false); setSelectedId(collection.id); await queryClient.invalidateQueries({ queryKey: ["collections"] }); }} /> : null}{addOpen && selectedCollection ? <CollectionAddDialog collection={selectedCollection} onClose={() => setAddOpen(false)} onSaved={async () => { setAddOpen(false); await queryClient.invalidateQueries({ queryKey: ["collections"] }); }} /> : null}</section>
  );
}

export function RecycleBinPage({ permissions }: { permissions: AssetPermissions }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<UserAsset | null>(null);
  const query = useQuery({ queryKey: [...queryKeys.assets.lists, { status: "deleted" }], queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 100, status: "deleted", sort_field: "updated_at", sort_order: "desc" })) });
  async function restore(asset: UserAsset) { await unwrap(await restore_asset({ asset_id: asset.id })); toast.success(i18nText("auto.390d0ae62994", {}, "asset-library"), asset.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }
  async function permanent() { if (!confirm) return; await unwrap(await permanently_delete_asset({ asset_id: confirm.id })); toast.success(i18nText("auto.4a92f57e7fd7", {}, "asset-library"), confirm.display_name); setConfirm(null); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }
  return (
    <section className="asset-library-page"><PageHeader title={i18nText("auto.e712de648d3e", {}, "asset-library")} /><ApiErrorView error={query.error} title={i18nText("auto.f63ce6e8716a", {}, "asset-library")} /><ListShell><ListToolbar><Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.a3ef307fb83c", {}, "asset-library")} onClick={() => void query.refetch()}><RefreshCw /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.a3ef307fb83c", {}, "asset-library")}</TooltipContent></Tooltip></ListToolbar><AssetTable assets={query.data?.items ?? []} onOpen={() => undefined} actions={(asset) => <>{permissions.canDelete ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.616172e03e8b", {
      value0: asset.display_name
    }, "asset-library")} title={i18nText("auto.d14372512e76", {}, "asset-library")} onClick={() => void restore(asset)}><RotateCcw /></Button> : null}{permissions.canDelete ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.ae340fd514c4", {
      value0: asset.display_name
    }, "asset-library")} title={i18nText("auto.65839d94028d", {}, "asset-library")} onClick={() => setConfirm(asset)}><Trash2 /></Button> : null}</>} /></ListShell>{confirm ? <ConfirmDialog title={i18nText("auto.faea96e03aa5", {}, "asset-library")} description={i18nText("auto.0b75c392a474", {
      value0: confirm.display_name
    }, "asset-library")} confirmLabel={i18nText("auto.65839d94028d", {}, "asset-library")} tone="danger" onCancel={() => setConfirm(null)} onConfirm={permanent} /> : null}</section>
  );
}

function createCanonicalSchema() {
  return z.object({
    display_name: z.string().trim().min(1, i18nText("validation.nameRequired", {}, "asset-library")),
    media_type: z.enum(["text", "prompt", "prompt_template"]),
    content: z.string().trim().min(1, i18nText("validation.contentRequired", {}, "asset-library")),
    description: z.string().optional(),
    tags: z.string().optional()
  });
}
type CanonicalSchema = ReturnType<typeof createCanonicalSchema>;
type CanonicalValues = z.infer<CanonicalSchema>;

function createAssetRenameSchema() {
  return z.object({
    display_name: z.string().trim().min(1, i18nText("validation.nameRequired", {}, "asset-library")).max(255, i18nText("workspace.nameTooLong", {}, "asset-library"))
  });
}
type AssetRenameValues = z.infer<ReturnType<typeof createAssetRenameSchema>>;

function AssetRenameDialog({ asset, onClose, onSaved }: { asset: UserAsset; onClose: () => void; onSaved: (asset: UserAsset) => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const form = useForm<AssetRenameValues>({ resolver: zodResolver(createAssetRenameSchema()), defaultValues: { display_name: asset.display_name } });

  async function submit(values: AssetRenameValues) {
    setBusy(true);
    setError(null);
    try {
      const updated = unwrap(await update_asset({ asset_id: asset.id }, { display_name: values.display_name, resource_version: asset.resource_version }));
      await onSaved(updated);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{i18nText("workspace.renameAsset", {}, "asset-library")}</DialogTitle></DialogHeader><form className="asset-dialog-form" onSubmit={form.handleSubmit((values) => void submit(values))}><FormSection><FormGrid><FormGridItem span="full"><FormField label={i18nText("workspace.assetName", {}, "asset-library")} required error={form.formState.errors.display_name?.message}><Input autoFocus maxLength={255} {...form.register("display_name")} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title={i18nText("workspace.renameFailed", {}, "asset-library")} /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose} disabled={busy}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="submit" disabled={busy || !form.formState.isDirty}>{busy ? i18nText("auto.0e2e200ab72f", {}, "asset-library") : i18nText("auto.7fda6fb4084b", {}, "asset-library")}</Button></DialogActions></form></DialogContent></Dialog>;
}

function CanonicalAssetDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (asset: UserAsset) => void | Promise<void> }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  const form = useForm<CanonicalValues>({ resolver: zodResolver(createCanonicalSchema()), defaultValues: { display_name: "", media_type: "text", content: "", description: "", tags: "" } });
  async function submit(values: CanonicalValues) { setBusy(true); setError(null); try { const result = unwrap(await create_asset({ display_name: values.display_name, description: values.description || undefined, media_type: values.media_type, canonical_content: { text: values.content }, tags: splitTags(values.tags) })); await onCreated(result.asset); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{i18nText("auto.59ccb052c143", {}, "asset-library")}</DialogTitle></DialogHeader><form className="asset-dialog-form" onSubmit={form.handleSubmit((values) => void submit(values))}><FormSection><FormGrid><FormField label={i18nText("auto.9047aa74e9b6", {}, "asset-library")} required error={form.formState.errors.display_name?.message}><Input {...form.register("display_name")} /></FormField><FormField label={i18nText("auto.8c6d7bf6dd88", {}, "asset-library")} required><Select value={form.watch("media_type")} onValueChange={(value) => form.setValue("media_type", value as CanonicalValues["media_type"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="text">{getAssetMediaTypeLabel("text")}</SelectItem><SelectItem value="prompt">{getAssetMediaTypeLabel("prompt")}</SelectItem><SelectItem value="prompt_template">{getAssetMediaTypeLabel("prompt_template")}</SelectItem></SelectContent></Select></FormField><FormGridItem span="full"><FormField label={i18nText("auto.4227f20356ec", {}, "asset-library")} required error={form.formState.errors.content?.message}><Textarea rows={10} {...form.register("content")} /></FormField></FormGridItem><FormGridItem span="full"><FormField label={i18nText("auto.e3e99d16e7b9", {}, "asset-library")}><Textarea {...form.register("description")} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Tags"><Input {...form.register("tags")} placeholder={i18nText("auto.c65f15bb42db", {}, "asset-library")} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title={i18nText("auto.8166fdcf2a60", {}, "asset-library")} /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose} disabled={busy}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="submit" disabled={busy}>{busy ? i18nText("auto.0e2e200ab72f", {}, "asset-library") : i18nText("auto.3a7afc0e29c5", {}, "asset-library")}</Button></DialogActions></form></DialogContent></Dialog>;
}

function BatchLabelsDialog({ assetIds, onClose, onSaved }: { assetIds: string[]; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [labels, setLabels] = useState("{}"); const [tags, setTags] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null); const [result, setResult] = useState<unknown>(null);
  async function submit() { setBusy(true); setError(null); try { const response = unwrap(await batch_apply_asset_labels({ items: assetIds.map((id) => ({ id })), labels_to_upsert: parseObject(labels), tags_to_add: splitTags(tags) })); setResult(response); if (response.fail === 0) await onSaved(); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{i18nText("auto.53a0f9d75f2c", {}, "asset-library")}</DialogTitle></DialogHeader><FormSection><FormGrid><FormGridItem span="full"><FormField label="Labels JSON"><Textarea value={labels} onChange={(event) => setLabels(event.target.value)} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Tags"><Input value={tags} onChange={(event) => setTags(event.target.value)} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title={i18nText("auto.eb0810700b9c", {}, "asset-library")} /> : null}{result ? <pre>{JSON.stringify(result, null, 2)}</pre> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose} disabled={busy}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="button" onClick={() => void submit()} disabled={busy}>{i18nText("auto.136f125439e9", {}, "asset-library")}{assetIds.length}{i18nText("auto.fd1c7f261650", {}, "asset-library")}</Button></DialogActions></DialogContent></Dialog>;
}

function AssetMetadataDialog({ asset, onClose, onSaved }: { asset: UserAsset; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [name, setName] = useState(asset.display_name); const [description, setDescription] = useState(asset.description || ""); const [labels, setLabels] = useState(JSON.stringify(asset.labels, null, 2)); const [tags, setTags] = useState(asset.tags.join(", ")); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  async function submit() { setBusy(true); setError(null); try { const updated = unwrap(await update_asset({ asset_id: asset.id }, { display_name: name.trim(), description: description.trim() || undefined, resource_version: asset.resource_version })); await unwrap(await replace_asset_labels({ asset_id: asset.id }, { labels: parseObject(labels) })); const desired = splitTags(tags); const remove = asset.tags.filter((tag) => !desired.includes(tag)); if (desired.length) await unwrap(await add_asset_tags({ asset_id: asset.id }, { tags: desired })); await Promise.all(remove.map((tag) => delete_asset_tag({ asset_id: asset.id, tag_id: tag }))); void updated; await onSaved(); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{i18nText("auto.0f3bea04a1c8", {}, "asset-library")}</DialogTitle></DialogHeader><FormSection><FormGrid><FormField label={i18nText("auto.9047aa74e9b6", {}, "asset-library")} required><Input value={name} onChange={(event) => setName(event.target.value)} /></FormField><FormGridItem span="full"><FormField label={i18nText("auto.e3e99d16e7b9", {}, "asset-library")}><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Labels"><Textarea value={labels} onChange={(event) => setLabels(event.target.value)} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Tags"><Input value={tags} onChange={(event) => setTags(event.target.value)} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title={i18nText("auto.4c8be87611d3", {}, "asset-library")} /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="button" onClick={() => void submit()} disabled={busy || !name.trim()}>{i18nText("auto.7fda6fb4084b", {}, "asset-library")}</Button></DialogActions></DialogContent></Dialog>;
}

function ArtifactRegisterDialog({ artifact, onClose, onSaved }: { artifact: Artifact; onClose: () => void; onSaved: (asset: UserAsset) => void | Promise<void> }) {
  const [mode, setMode] = useState<"create_asset" | "append_version">("create_asset"); const [name, setName] = useState(artifact.output_key); const [assetKeyword, setAssetKeyword] = useState(""); const [selectedAsset, setSelectedAsset] = useState<UserAsset | null>(null); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  const assets = useQuery({ queryKey: [...queryKeys.assets.lists, "selector", assetKeyword], queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 20, keyword: assetKeyword || undefined, status: "active" })), enabled: mode === "append_version" });
  async function submit() { setBusy(true); setError(null); try { const response = unwrap(await register_artifact({ artifact_id: artifact.id }, mode === "create_asset" ? { mode, name: name.trim(), profile_version: artifact.processing_profile_version } : { mode, asset_id: selectedAsset?.id, version_note: note || undefined, profile_version: artifact.processing_profile_version })); await onSaved(response.asset); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{i18nText("auto.a9b737fe58e4", {}, "asset-library")}</DialogTitle></DialogHeader><FormSection><FormGrid><FormField label={i18nText("auto.3a2841afa83d", {}, "asset-library")} required><Select value={mode} onValueChange={(value) => setMode(value as typeof mode)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="create_asset">{i18nText("auto.649217c533d4", {}, "asset-library")}</SelectItem><SelectItem value="append_version">{i18nText("auto.f36faf28432c", {}, "asset-library")}</SelectItem></SelectContent></Select></FormField>{mode === "create_asset" ? <FormField label={i18nText("auto.c9f2d3d2c5cf", {}, "asset-library")} required><Input value={name} onChange={(event) => setName(event.target.value)} /></FormField> : <FormGridItem span="full"><FormField label={i18nText("auto.c161dc6f247b", {}, "asset-library")} required><Input value={assetKeyword} onChange={(event) => setAssetKeyword(event.target.value)} placeholder={i18nText("auto.e064d810de1f", {}, "asset-library")} /><div className="asset-selector-list"><AssetTable assets={assets.data?.items ?? []} mode="list" onOpen={setSelectedAsset} /></div>{selectedAsset ? <small>{i18nText("auto.5a85272cedd9", {}, "asset-library")}{selectedAsset.display_name}</small> : null}</FormField><FormField label={i18nText("auto.9576ec27fc6d", {}, "asset-library")}><Input value={note} onChange={(event) => setNote(event.target.value)} /></FormField></FormGridItem>}</FormGrid></FormSection>{error ? <ApiErrorView error={error} title={i18nText("auto.e2c91d7d2dc8", {}, "asset-library")} /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="button" onClick={() => void submit()} disabled={busy || (mode === "create_asset" ? !name.trim() : !selectedAsset)}>{i18nText("auto.5c50173d05bd", {}, "asset-library")}</Button></DialogActions></DialogContent></Dialog>;
}

function CollectionCreateDialog({ collections, onClose, onCreated }: { collections: Collection[]; onClose: () => void; onCreated: (collection: Collection) => void | Promise<void> }) {
  const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [parentId, setParentId] = useState("__root"); const [color, setColor] = useState("#64748b"); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  async function submit() { setBusy(true); setError(null); try { await onCreated(unwrap(await create_collection({ name: name.trim(), description: description.trim() || undefined, parent_collection_id: parentId === "__root" ? null : parentId, color }))); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>{i18nText("auto.ebd18050bf32", {}, "asset-library")}</DialogTitle></DialogHeader><FormSection><FormGrid><FormField label={i18nText("auto.9047aa74e9b6", {}, "asset-library")} required><Input value={name} onChange={(event) => setName(event.target.value)} /></FormField><FormField label={i18nText("auto.039a4361ceb5", {}, "asset-library")}><Select value={parentId} onValueChange={setParentId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="__root">{i18nText("auto.61a007bc0f2e", {}, "asset-library")}</SelectItem>{collections.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></FormField><FormField label={i18nText("auto.54da9d1daa4b", {}, "asset-library")}><Input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></FormField><FormGridItem fullWidth><FormField label={i18nText("auto.e3e99d16e7b9", {}, "asset-library")}><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title={i18nText("auto.6e47f2930fb5", {}, "asset-library")} /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="button" onClick={() => void submit()} disabled={busy || !name.trim()}>{i18nText("auto.883109cf9901", {}, "asset-library")}</Button></DialogActions></DialogContent></Dialog>;
}

function CollectionAddDialog({ collection, onClose, onSaved }: { collection: Collection; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [keyword, setKeyword] = useState(""); const [selected, setSelected] = useState(new Set<string>()); const [pinVersion, setPinVersion] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  const assets = useQuery({ queryKey: [...queryKeys.assets.lists, "collection-selector", keyword], queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 20, keyword: keyword || undefined, status: "active" })) });
  async function submit() { setBusy(true); setError(null); try { const byId = new Map((assets.data?.items ?? []).map((item) => [item.id, item])); const response = unwrap(await add_collection_items({ collection_id: collection.id }, { items: [...selected].map((assetId, index) => ({ asset_id: assetId, pinned_version_id: pinVersion ? byId.get(assetId)?.current_version_id : null, sort_order: collection.item_count + index })) })); if (response.fail > 0) setError(new Error(i18nText("auto.f74209bb18fc", {
    value0: response.fail
  }, "asset-library"))); else await onSaved(); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent className="asset-selector-dialog"><DialogHeader><DialogTitle>{i18nText("auto.531569aaaf1c", {}, "asset-library")}</DialogTitle></DialogHeader><Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder={i18nText("auto.e064d810de1f", {}, "asset-library")} /><div className="asset-selector-list"><AssetTable assets={assets.data?.items ?? []} selectedIds={selected} onSelectionChange={setSelected} onOpen={(asset) => setSelected((current) => { const next = new Set(current); if (next.has(asset.id)) next.delete(asset.id); else next.add(asset.id); return next; })} /></div><div className="form-switch-row"><span><strong>{i18nText("auto.4c01a27871e3", {}, "asset-library")}</strong><small>{i18nText("auto.8447e716e645", {}, "asset-library")}</small></span><Switch checked={pinVersion} onCheckedChange={setPinVersion} /></div>{error ? <ApiErrorView error={error} title={i18nText("auto.28fb1273e6c7", {}, "asset-library")} /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button type="button" onClick={() => void submit()} disabled={busy || selected.size === 0}>{i18nText("auto.99afb6d8657a", {}, "asset-library")}{selected.size}{i18nText("auto.fd1c7f261650", {}, "asset-library")}</Button></DialogActions></DialogContent></Dialog>;
}

function VersionTable({ detail, canUpdate, onSetCurrent }: { detail: AssetDetail; canUpdate: boolean; onSetCurrent: (versionId: string) => void }) { return <Card className="task-detail-section"><h3>{i18nText("auto.f365c2b7424a", {}, "asset-library")}</h3><ListTableViewport><div className="table asset-version-table"><div className="table-head asset-version-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.35f4d7e8bded", {}, "asset-library")}</span><span>{i18nText("auto.7cbaa0975c90", {}, "asset-library")}</span><span>{i18nText("auto.d45cb0d88922", {}, "asset-library")}</span><span>{i18nText("auto.840743ce291a", {}, "asset-library")}</span><span>{i18nText("auto.598524b99e7d", {}, "asset-library")}</span><span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span></div>{detail.versions.map((version, index) => <div className="table-row asset-version-row" key={version.id}><span className="table-sequence-cell">{index + 1}</span><span>v{version.version_no}<small>{version.id}</small></span><span><StatusBadge value={version.status} /></span><span>{getAssetVersionSourceTypeLabel(version.source_type)}</span><span>{version.completed_count}/{version.expected_count}{i18nText("auto.35560f289cc3", {}, "asset-library")}{version.failed_count}</span><span>{formatDate(version.created_at)}</span><span>{version.id === detail.asset.current_version_id ? i18nText("auto.6ff394f07161", {}, "asset-library") : canUpdate ? <Button variant="link" size="xs" type="button" onClick={() => onSetCurrent(version.id)}>{i18nText("auto.2034f412ff9b", {}, "asset-library")}</Button> : "-"}</span></div>)}</div></ListTableViewport></Card>; }
function RepresentationTable({ representations, canReadRepresentation, canReadStorage }: { representations: AssetRepresentation[]; canReadRepresentation: boolean; canReadStorage: boolean }) { return <Card className="task-detail-section"><h3>{i18nText("terminology.representation", {}, "asset-library")}</h3><ListTableViewport><div className="table representation-table"><div className="table-head representation-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}</span><span>{i18nText("terminology.profile", {}, "asset-library")}</span><span>{i18nText("auto.7cbaa0975c90", {}, "asset-library")}</span><span>{i18nText("auto.9a60dc99e3e6", {}, "asset-library")}</span><span>{i18nText("auto.ce7a1de12681", {}, "asset-library")}</span><span>{i18nText("auto.ec1f6cb316a7", {}, "asset-library")}</span><span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span></div>{representations.map((item, index) => <AssetStorageDetails key={item.id} index={index} representation={item} canReadRepresentation={canReadRepresentation} canReadStorage={canReadStorage} />)}</div></ListTableViewport></Card>; }
function AssetPreview({ asset, accessUrl }: { asset: UserAsset; accessUrl?: string }) { if (!accessUrl) return <div className="asset-preview-empty">{i18nText("auto.db5171ecfdc1", {}, "asset-library")}</div>; if (asset.media_type === "image") return <img className="asset-detail-preview" src={accessUrl} alt={asset.display_name} />; if (asset.media_type === "video") return <video className="asset-detail-preview" controls src={accessUrl} />; if (asset.media_type === "audio") return <audio controls src={accessUrl} />; if (asset.media_type === "pdf" || asset.media_type === "document") return <iframe className="asset-detail-document" src={accessUrl} title={asset.display_name} />; return <div className="asset-preview-download"><Button type="button" onClick={() => triggerDownload(accessUrl, asset.display_name)}><Download />{i18nText("auto.1853ba125268", {}, "asset-library")}</Button></div>; }
function SimpleDataTable({ title, items }: { title: string; items: unknown[] }) { return <Card className="task-detail-section"><h3>{title}</h3>{items.length ? <pre>{JSON.stringify(items, null, 2)}</pre> : <div className="task-empty-row">{i18nText("auto.4aced54927ba", {}, "asset-library")}</div>}</Card>; }
function AssetDetailField({ label, value }: { label: string; value: ReactNode }) { return <div className="task-detail-item"><span>{label}</span><strong>{value}</strong></div>; }
function FormField({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) { return <div className="form-field"><Label>{label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className="form-error">{error}</span> : null}</div>; }
function selectPreviewRepresentation(items: AssetRepresentation[]) { return ["preview", "thumbnail", "playback", "original"].map((type) => items.find((item) => item.representation_type === type && item.status === "ready")).find(Boolean); }
function unwrap<T>(value: T | BusinessError): T { if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value)); return value as T; }
function parseObject(value: string) { const parsed = JSON.parse(value || "{}"); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(i18nText("auto.a95722e135aa", {}, "asset-library")); return parsed as Record<string, unknown>; }
function splitTags(value?: string) { return [...new Set((value || "").split(",").map((item) => item.trim()).filter(Boolean))]; }
function formatDate(value: string) { return formatDateTime(value); }
function formatBytes(value: number) { if (value < 1024) return `${value} B`; if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`; if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`; return `${(value / 1024 ** 3).toFixed(1)} GB`; }
function triggerDownload(url: string, name: string) { const link = document.createElement("a"); link.href = url; link.download = name; link.rel = "noopener"; link.click(); }
