import { zodResolver } from "@hookform/resolvers/zod";
import { useInfiniteQuery, useQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, BookmarkPlus, Boxes, Download, Grid2X2, LayoutGrid, List, Minus, MoreHorizontal, Plus, RefreshCw, RotateCcw, Save, SlidersHorizontal, Trash2, Upload } from "lucide-react";
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { z } from "zod";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { AssetBrowser, selectAssetRepresentation } from "../components/ui/asset-browser";
import { AssetBatchCollectionDialog } from "../components/ui/asset-batch-collection-dialog";
import { AssetContextMenuItems } from "../components/ui/asset-context-menu-items";
import { AssetDeleteDialog, createSingleDeleteResponse } from "../components/ui/asset-delete-dialog";
import { AssetRenameDialog as SharedAssetRenameDialog } from "../components/ui/asset-rename-dialog";
import { getAssetMarkdownSource, type AssetMarkdownSource } from "../components/ui/asset-markdown";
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import {
  add_asset_tags,
  batch_apply_asset_labels,
  batch_delete_assets,
  create_asset,
  create_asset_version,
  delete_asset,
  delete_asset_tag,
  empty_asset_trash,
  get_asset,
  get_artifact,
  get_asset_lineage,
  get_asset_representation_access_url,
  list_artifacts,
  list_asset_references,
  list_asset_representations,
  list_asset_relations,
  list_asset_usages,
  list_assets,
  register_artifact,
  replace_asset_labels,
  restore_asset,
  set_current_asset_version,
  update_asset,
  type Artifact,
  type AssetDetail,
  type AssetRepresentation,
  type BatchDeleteAssetsResponse,
  type BusinessError,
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
const LazyAssetMarkdownWorkspace = lazy(() => import("../components/ui/asset-markdown-workspace").then((module) => ({ default: module.AssetMarkdownWorkspace })));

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
  const [batchDeleteOpen, setBatchDeleteOpen] = useState(false);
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
  const selectedAssets = useMemo(() => assets.filter((asset) => selectedIds.has(asset.id)), [assets, selectedIds]);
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

  async function deleteOne(asset: UserAsset, hardDelete: boolean) {
    const deleted = unwrap(await delete_asset({ asset_id: asset.id, hard_delete: hardDelete }));
    return createSingleDeleteResponse(asset.id, hardDelete, deleted);
  }

  async function completeDelete(result: BatchDeleteAssetsResponse, hardDelete: boolean) {
    const failedIds = result.results.filter((item) => !item.success).map((item) => item.id);
    setSelectedIdList(failedIds);
    setSelectionAnchorId(failedIds[0]);
    const message = result.fail > 0
      ? i18nText("recycleBin.deletePartial", { success: result.success, fail: result.fail }, "asset-library")
      : hardDelete
        ? i18nText("recycleBin.deleteSuccess", {}, "asset-library")
        : i18nText("auto.704f0c3b4f7e", {}, "asset-library");
    if (result.fail > 0) toast.show("error", message);
    else toast.success(message);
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

  const itemMenu = useCallback((asset: UserAsset, runAfterClose: (action: () => void) => void) => <AssetContextMenuItems
    asset={asset}
    canUpdate={permissions.canUpdate}
    canDelete={permissions.canDelete}
    onOpen={openAsset}
    onRename={setRenameTarget}
    onArchive={archive}
    onDelete={setDeleteTarget}
    runAfterClose={runAfterClose}
  />, [permissions, openAsset]);

  const batchMenu = <>
    <ContextMenuLabel>{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</ContextMenuLabel>
    <ContextMenuSeparator />
    <ContextMenuItem disabled={!permissions.canManageLabels} onSelect={() => setBatchOpen(true)}><BookmarkPlus />{i18nText("auto.22639aa0957c", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled={!permissions.canManageCollections || !permissions.canReadCollections} onSelect={() => setCollectionOpen(true)}><Boxes />{i18nText("workspace.addToCollection", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Download />{i18nText("workspace.download", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Save />{i18nText("workspace.backup", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Archive />{i18nText("auto.816bb347a036", {}, "asset-library")}</ContextMenuItem>
    <ContextMenuSeparator />
    <ContextMenuItem disabled={!permissions.canDelete || selectedIds.size === 0} variant="destructive" onSelect={() => setBatchDeleteOpen(true)}><Trash2 />{i18nText("auto.fc11bfa9bff8", {}, "asset-library")}</ContextMenuItem>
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
        {selectedIds.size > 0 ? <div className="asset-workspace-secondary-toolbar"><div className="asset-batch-actions"><strong>{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</strong><Button variant="outline" size="sm" type="button" disabled={!permissions.canManageLabels} onClick={() => setBatchOpen(true)}><BookmarkPlus />{i18nText("auto.22639aa0957c", {}, "asset-library")}</Button><Button variant="outline" size="sm" type="button" disabled={!permissions.canManageCollections || !permissions.canReadCollections} onClick={() => setCollectionOpen(true)}><Boxes />{i18nText("workspace.addToCollection", {}, "asset-library")}</Button><Button variant="destructive" size="sm" type="button" disabled={!permissions.canDelete} onClick={() => setBatchDeleteOpen(true)}><Trash2 />{i18nText("auto.fc11bfa9bff8", {}, "asset-library")}</Button></div></div> : null}
        <div className="asset-type-tabs" role="group" aria-label={i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}>{mediaTypes.map((mediaType) => <Button key={mediaType} className={workspaceQuery.mediaType === mediaType ? "asset-type-filter is-active" : "asset-type-filter"} variant="ghost" size="sm" aria-pressed={workspaceQuery.mediaType === mediaType} onClick={() => updateWorkspaceQuery({ mediaType: workspaceQuery.mediaType === mediaType ? "" : mediaType })}>{getAssetMediaTypeLabel(mediaType)}</Button>)}<Button variant={advancedOpen ? "secondary" : "ghost"} size="sm" onClick={() => setAdvancedOpen((value) => !value)}><SlidersHorizontal />{i18nText("workspace.moreFilters", {}, "asset-library")}</Button><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" className="asset-view-cycle" aria-label={i18nText("workspace.cycleViewMode", { current: currentViewLabel, next: nextViewLabel }, "asset-library")} onClick={() => updateWorkspaceQuery({ viewMode: nextViewMode })}><ViewModeIcon /></Button></TooltipTrigger><TooltipContent>{i18nText("workspace.cycleViewMode", { current: currentViewLabel, next: nextViewLabel }, "asset-library")}</TooltipContent></Tooltip><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={i18nText("auto.298875ee0a2d", {}, "asset-library")} disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.298875ee0a2d", {}, "asset-library")}</TooltipContent></Tooltip></div>
        {advancedOpen ? <div className="asset-advanced-filters"><Input value={inputSelector} onChange={(event) => setInputSelector(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") updateWorkspaceQuery({ selector: inputSelector.trim() }); }} placeholder={i18nText("auto.115a548eb0cb", {}, "asset-library")} /><ListSelectFilter label={i18nText("auto.d45cb0d88922", {}, "asset-library")} value={workspaceQuery.sourceType || "__all"} onValueChange={(value) => updateWorkspaceQuery({ sourceType: value === "__all" ? "" : value as SourceType })} options={[["__all", i18nText("auto.ae766d0c5861", {}, "asset-library")], ...sourceTypes.map((value) => [value, getAssetSourceTypeLabel(value)] as const)]} /><ListSelectFilter label={i18nText("auto.7cbaa0975c90", {}, "asset-library")} value={workspaceQuery.status} onValueChange={(value) => updateWorkspaceQuery({ status: value as AssetWorkspaceQuery["status"] })} options={[["active", getStatusLabel("active")], ["archived", getStatusLabel("archived")]]} /></div> : null}
        <AssetBrowser assets={assets} mode={workspaceQuery.viewMode} cardSize={workspaceQuery.cardSize} sortField={workspaceQuery.sortField} sortOrder={workspaceQuery.sortOrder} sortExplicit={workspaceQuery.sortExplicit} selectedMediaType={workspaceQuery.mediaType} selectedIds={selectedIds} focusedAssetId={focusedAssetId} selectionAnchorId={selectionAnchorId} queryKey={querySignature} initialScrollTop={scrollByQuery[querySignature]} active={!assetId} loading={query.isLoading} loadingMore={query.isFetchingNextPage} hasNextPage={query.hasNextPage} nextPageError={query.isFetchNextPageError ? query.error : undefined} allowControlledPreview={permissions.canReadRepresentations && permissions.canReadContent} onOpen={openAsset} onLoadMore={() => void query.fetchNextPage()} onRetryLoadMore={() => void query.fetchNextPage()} onSortChange={(field) => updateWorkspaceQuery(getNextAssetSort(workspaceQuery, field))} onSelectionChange={(ids, anchorId) => { setSelectedIdList([...ids]); setSelectionAnchorId(anchorId); }} onFocusedAssetChange={setFocusedAssetId} onScrollTopChange={(scrollTop) => setScrollTop(querySignature, scrollTop)} itemMenu={itemMenu} batchMenu={batchMenu} blankMenu={<ContextMenuItem disabled={!permissions.canUpload} onSelect={() => uploadQueueRef.current?.openPicker()}><Upload />{i18nText("auto.5fe936fce9c6", {}, "asset-library")}</ContextMenuItem>} />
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
      {assetId ? <AssetViewer assetId={assetId} contextAssets={assets} contextAvailable={contextAvailable} hasNextPage={query.hasNextPage} loadingMore={query.isFetchingNextPage} canReadContent={permissions.canReadContent} canReadReferences={permissions.canReadReferences} canReadRepresentations={permissions.canReadRepresentations} canReadStorage={permissions.canReadStorage} canUpdate={permissions.canUpdate} canUpload={permissions.canUpload} onLoadMore={() => void query.fetchNextPage()} onClose={() => navigate({ pathname: "/assets/library", search: location.search }, { replace: true })} onNavigate={navigateViewer} onOpenFullDetails={(detail) => navigate({ pathname: `/assets/library/${encodeURIComponent(detail.asset.id)}/details`, search: location.search }, { state: { fromAssetLibrary: contextAvailable } })} /> : null}
      {canonicalOpen ? <CanonicalAssetDialog onClose={() => setCanonicalOpen(false)} onCreated={async (asset) => { setCanonicalOpen(false); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); openAsset(asset); }} /> : null}
      {batchOpen ? <BatchLabelsDialog assetIds={[...selectedIds]} onClose={() => setBatchOpen(false)} onSaved={async () => { setBatchOpen(false); clearSelection(); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
      {collectionOpen ? <AssetBatchCollectionDialog assetIds={[...selectedIds]} onClose={() => setCollectionOpen(false)} onSaved={async () => { setCollectionOpen(false); clearSelection(); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
      {renameTarget ? <SharedAssetRenameDialog asset={renameTarget} onClose={() => setRenameTarget(undefined)} onSaved={async (updated) => { setRenameTarget(undefined); toast.success(i18nText("workspace.renameSuccess", {}, "asset-library"), updated.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
      {deleteTarget ? <AssetDeleteDialog items={[{ id: deleteTarget.id, name: deleteTarget.display_name }]} onClose={() => setDeleteTarget(undefined)} onDelete={(hardDelete) => deleteOne(deleteTarget, hardDelete)} onCompleted={completeDelete} /> : null}
      {batchDeleteOpen ? <AssetDeleteDialog items={selectedAssets.map((asset) => ({ id: asset.id, name: asset.display_name }))} onClose={() => setBatchDeleteOpen(false)} onDelete={async (hardDelete) => unwrap(await batch_delete_assets({ items: selectedAssets.map((asset) => ({ id: asset.id })), hard_delete: hardDelete }))} onCompleted={completeDelete} /> : null}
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
  const [confirm, setConfirm] = useState(false);
  const [metadataOpen, setMetadataOpen] = useState(false);
  const [detailTab, setDetailTab] = useState("overview");
  const [markdownEditing, setMarkdownEditing] = useState(false);
  const [markdownDirty, setMarkdownDirty] = useState(false);
  const [discardMarkdownOpen, setDiscardMarkdownOpen] = useState(false);
  const pendingDetailActionRef = useRef<(() => void)>();
  const query = useQuery({ queryKey: queryKeys.assets.detail(assetId), queryFn: async () => unwrap(await get_asset({ asset_id: assetId })), enabled: Boolean(assetId) && !detailOverride });
  const detail = detailOverride || query.data;
  const asset = detail?.asset;
  const relations = useQuery({ queryKey: ["assets", assetId, "relations"], queryFn: async () => unwrap(await list_asset_relations({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const lineage = useQuery({ queryKey: ["assets", assetId, "lineage"], queryFn: async () => unwrap(await get_asset_lineage({ asset_id: assetId })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const references = useQuery({ queryKey: ["assets", assetId, "references"], queryFn: async () => unwrap(await list_asset_references({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const usages = useQuery({ queryKey: ["assets", assetId, "usages"], queryFn: async () => unwrap(await list_asset_usages({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) && permissions.canReadReferences });
  const markdownSource = detail ? getAssetMarkdownSource(detail) : undefined;
  const previewRepresentation = asset ? selectAssetRepresentation(detail?.representations ?? [], asset.media_type) : undefined;
  const access = useQuery({ queryKey: ["asset-representations", previewRepresentation?.id, "access", "inline"], queryFn: async () => unwrap(await get_asset_representation_access_url({ representation_id: previewRepresentation?.id || "", disposition: "inline" })), enabled: !markdownSource && Boolean(previewRepresentation?.id) && permissions.canReadRepresentations && permissions.canReadContent });
  const collectionPath = (location.state as { collectionPath?: string } | null)?.collectionPath;

  const requestDetailAction = useCallback((action: () => void) => {
    if (!markdownDirty) {
      action();
      return;
    }
    pendingDetailActionRef.current = action;
    setDiscardMarkdownOpen(true);
  }, [markdownDirty]);

  useEffect(() => {
    setDetailTab("overview");
    setMarkdownEditing(false);
    setMarkdownDirty(false);
  }, [assetId]);

  const headerActions = useMemo(() => (
    <div className="page-actions">
      <Button variant="outline" type="button" onClick={() => requestDetailAction(() => collectionPath
        ? navigate(collectionPath)
        : navigate({ pathname: `/assets/library/${encodeURIComponent(assetId)}`, search: location.search }, { state: location.state })
      )}>{collectionPath ? i18nText("collections.backToLibrary", {}, "asset-library") : i18nText("workspace.backToViewer", {}, "asset-library")}</Button>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.0b65e096ae73", {}, "asset-library")} onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          </Button>
        </TooltipTrigger>
        <TooltipContent>{i18nText("auto.0b65e096ae73", {}, "asset-library")}</TooltipContent>
      </Tooltip>
    </div>
  ), [assetId, collectionPath, location.search, location.state, navigate, query.isFetching, query.refetch, requestDetailAction]);

  async function setCurrent(versionId: string) {
    if (!asset) return;
    await unwrap(await set_current_asset_version({ asset_id: asset.id, version_id: versionId }));
    toast.success(i18nText("auto.9dbb77ac3af0", {}, "asset-library"), asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) });
  }

  async function remove(hardDelete: boolean) {
    if (!asset) throw new Error(i18nText("auto.c0d1dddf62f4", {}, "asset-library"));
    const deleted = unwrap(await delete_asset({ asset_id: asset.id, hard_delete: hardDelete }));
    return createSingleDeleteResponse(asset.id, hardDelete, deleted);
  }

  return (
    <section className={`asset-library-page ${embedded ? "asset-full-details-embedded" : ""}`}>
      {!embedded ? <PageHeader title={i18nText("auto.7733e1bc9627", {}, "asset-library")} actions={headerActions} /> : null}
      <ApiErrorView error={query.error} title={i18nText("auto.c0d1dddf62f4", {}, "asset-library")} />
      {asset && detail ? <div className="task-detail-layout asset-detail-layout">
        <Card className="task-detail-control"><h3>{asset.display_name}</h3><StatusBadge value={asset.status} /><AssetDetailField label="ID" value={asset.id} /><AssetDetailField label={i18nText("auto.8c6d7bf6dd88", {}, "asset-library")} value={getAssetMediaTypeLabel(asset.media_type)} /><AssetDetailField label={i18nText("auto.9a60dc99e3e6", {}, "asset-library")} value={asset.format || "-"} /><AssetDetailField label={i18nText("auto.7f9c901bdb7e", {}, "asset-library")} value={asset.current_version ? `v${asset.current_version.version_no} · ${getStatusLabel(asset.current_version.status)}` : asset.current_version_id || "-"} /><AssetDetailField label={i18nText("auto.598524b99e7d", {}, "asset-library")} value={formatDate(asset.created_at)} /><AssetDetailField label={i18nText("auto.e1f31660a02b", {}, "asset-library")} value={formatDate(asset.updated_at)} /><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" type="button"><MoreHorizontal />{i18nText("auto.731be8aead12", {}, "asset-library")}</Button></DropdownMenuTrigger><DropdownMenuContent align="start">{permissions.canUpdate ? <DropdownMenuItem onSelect={() => requestDetailAction(() => setMetadataOpen(true))}>{i18nText("auto.84c7eef6bf17", {}, "asset-library")}</DropdownMenuItem> : null}<DropdownMenuSeparator />{permissions.canDelete ? <DropdownMenuItem variant="destructive" onSelect={() => requestDetailAction(() => setConfirm(true))}><Trash2 />{i18nText("auto.a55aeedc116e", {}, "asset-library")}</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu></Card>
        <div className="task-detail-main"><Tabs value={detailTab} onValueChange={(value) => requestDetailAction(() => setDetailTab(value))}><TabsList variant="line"><TabsTrigger value="overview">{i18nText("auto.043d7c3f2b35", {}, "asset-library")}</TabsTrigger><TabsTrigger value="versions">{i18nText("auto.35f4d7e8bded", {}, "asset-library")}</TabsTrigger>{permissions.canReadReferences ? <TabsTrigger value="relations">{i18nText("auto.404fb807649b", {}, "asset-library")}</TabsTrigger> : null}{permissions.canReadReferences ? <TabsTrigger value="usages">{i18nText("auto.8aa619dfde75", {}, "asset-library")}</TabsTrigger> : null}<TabsTrigger value="technical">{i18nText("auto.58812aed1f32", {}, "asset-library")}</TabsTrigger>{permissions.canReadRepresentations || permissions.canReadStorage ? <TabsTrigger value="processing">{i18nText("auto.784b1ad4f86b", {}, "asset-library")}</TabsTrigger> : null}</TabsList>
          <TabsContent value="overview"><div className="asset-detail-tab"><Card className="task-detail-section"><h3>{i18nText("auto.8cb5d864f25a", {}, "asset-library")}</h3><AssetPreview detail={detail} markdownSource={markdownSource} accessUrl={access.data?.access_url} permissions={permissions} markdownEditing={markdownEditing} onMarkdownEditingChange={setMarkdownEditing} onMarkdownDirtyChange={setMarkdownDirty} onRequestMarkdownExit={() => requestDetailAction(() => setMarkdownEditing(false))} /></Card><Card className="task-detail-section"><h3>{i18nText("auto.77dfdd413f32", {}, "asset-library")}</h3><div className="task-detail-grid"><AssetDetailField label={i18nText("auto.e3e99d16e7b9", {}, "asset-library")} value={asset.description || "-"} /><AssetDetailField label={i18nText("auto.d45cb0d88922", {}, "asset-library")} value={getAssetSourceTypeLabel(asset.source_type)} /><AssetDetailField label={i18nText("auto.d7b4df1af76d", {}, "asset-library")} value={formatBytes(asset.size_bytes)} /><AssetDetailField label={i18nText("auto.7d61a062b387", {}, "asset-library")} value={asset.width && asset.height ? `${asset.width} × ${asset.height}` : "-"} /><AssetDetailField label={i18nText("auto.7f2762a3cca4", {}, "asset-library")} value={Object.keys(asset.labels).length ? JSON.stringify(asset.labels) : "-"} /><AssetDetailField label="Tags" value={asset.tags.join(", ") || "-"} /></div></Card>{permissions.canUpload ? <Card className="task-detail-section"><h3>{i18nText("auto.a64b16577b07", {}, "asset-library")}</h3><AssetUploadQueue targetAssetId={asset.id} onComplete={() => queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) })} /></Card> : null}</div></TabsContent>
          <TabsContent value="versions"><VersionTable detail={detail} canUpdate={permissions.canUpdate} onSetCurrent={(id) => void setCurrent(id)} /></TabsContent>
          {permissions.canReadReferences ? <TabsContent value="relations"><SimpleDataTable title={i18nText("auto.404fb807649b", {}, "asset-library")} items={relations.data?.items ?? []} /><SimpleDataTable title={i18nText("auto.8cfd90eef984", {}, "asset-library")} items={lineage.data?.edges ?? []} /></TabsContent> : null}
          {permissions.canReadReferences ? <TabsContent value="usages"><SimpleDataTable title={i18nText("auto.8aa619dfde75", {}, "asset-library")} items={usages.data?.items ?? []} /><SimpleDataTable title={i18nText("auto.e7219b30a2dd", {}, "asset-library")} items={references.data?.items ?? []} /></TabsContent> : null}
          <TabsContent value="technical"><Card className="task-detail-section"><h3>{i18nText("auto.58812aed1f32", {}, "asset-library")}</h3><pre>{JSON.stringify({ sha256: asset.sha256, reference_count: asset.reference_count, resource_version: asset.resource_version, current_version: detail.current_version }, null, 2)}</pre></Card></TabsContent>
          {permissions.canReadRepresentations || permissions.canReadStorage ? <TabsContent value="processing"><RepresentationTable representations={detail.representations} canReadRepresentation={permissions.canReadRepresentations} canReadStorage={permissions.canReadStorage} /></TabsContent> : null}
        </Tabs></div>
      </div> : null}
      {confirm && asset ? <AssetDeleteDialog items={[{ id: asset.id, name: asset.display_name }]} onClose={() => setConfirm(false)} onDelete={remove} onCompleted={async (_result, hardDelete) => {
        toast.success(hardDelete ? i18nText("recycleBin.deleteSuccess", {}, "asset-library") : i18nText("auto.704f0c3b4f7e", {}, "asset-library"), asset.display_name);
        await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
        navigate(hardDelete ? "/assets/library" : "/assets/recycle-bin");
      }} /> : null}
      {metadataOpen && asset ? <AssetMetadataDialog asset={asset} onClose={() => setMetadataOpen(false)} onSaved={async () => { setMetadataOpen(false); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) }); }} /> : null}
      {discardMarkdownOpen ? <ConfirmDialog title={i18nText("workspace.markdownDiscardTitle", {}, "asset-library")} description={i18nText("workspace.markdownDiscardDescription", {}, "asset-library")} confirmLabel={i18nText("workspace.markdownDiscard", {}, "asset-library")} tone="danger" onCancel={() => { pendingDetailActionRef.current = undefined; setDiscardMarkdownOpen(false); }} onConfirm={() => {
        const action = pendingDetailActionRef.current;
        pendingDetailActionRef.current = undefined;
        setDiscardMarkdownOpen(false);
        setMarkdownDirty(false);
        action?.();
      }} /> : null}
    </section>
  );
}

export function ArtifactsPage({ permissions }: { permissions: AssetPermissions }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [searchParams] = useSearchParams();
  const [pageNum, setPageNum] = useState(0);
  const [processing, setProcessing] = useState("");
  const [registration, setRegistration] = useState("");
  const [registering, setRegistering] = useState<Artifact | null>(null);
  const focusedArtifactId = searchParams.get("keyword")?.trim() || "";
  const listQuery = useQuery({
    queryKey: [...queryKeys.artifacts.root, "list", { pageNum, processing, registration }],
    queryFn: async () => unwrap(await list_artifacts({
      page_num: pageNum,
      page_size: 20,
      processing_status: (processing || undefined) as Artifact["processing_status"] | undefined,
      registration_status: (registration || undefined) as Artifact["registration_status"] | undefined
    })),
    placeholderData: (previous) => previous,
    enabled: !focusedArtifactId
  });
  const focusedQuery = useQuery({
    queryKey: queryKeys.artifacts.detail(focusedArtifactId),
    queryFn: async () => unwrap(await get_artifact({ artifact_id: focusedArtifactId })),
    enabled: Boolean(focusedArtifactId)
  });
  const query = focusedArtifactId ? focusedQuery : listQuery;
  const items = focusedArtifactId
    ? (focusedQuery.data ? [focusedQuery.data] : [])
    : (listQuery.data?.items ?? []);
  const total = focusedArtifactId ? items.length : (listQuery.data?.total ?? 0);
  const pageCount = focusedArtifactId ? 1 : Math.max(1, Math.ceil(total / 20));

  return (
    <section className="asset-library-page">
      <PageHeader title={i18nText("auto.19c1971142f5", {}, "asset-library")} />
      <ApiErrorView error={query.error} title={i18nText("auto.bf12823068b3", {}, "asset-library")} />
      <ListShell>
        <ListToolbar>
          {!focusedArtifactId ? (
            <>
              <ListSelectFilter
                label={i18nText("auto.289e694b32f4", {}, "asset-library")}
                value={processing || "__all"}
                onValueChange={(value) => {
                  setProcessing(value === "__all" ? "" : value);
                  setPageNum(0);
                }}
                options={[
                  ["__all", i18nText("auto.34c94345aa31", {}, "asset-library")],
                  ["created", getStatusLabel("created")],
                  ["transferring", getStatusLabel("transferring")],
                  ["processing", getStatusLabel("processing")],
                  ["ready", getStatusLabel("ready")],
                  ["failed", getStatusLabel("failed")]
                ]}
              />
              <ListSelectFilter
                label={i18nText("auto.5c50173d05bd", {}, "asset-library")}
                value={registration || "__all"}
                onValueChange={(value) => {
                  setRegistration(value === "__all" ? "" : value);
                  setPageNum(0);
                }}
                options={[
                  ["__all", i18nText("auto.34c94345aa31", {}, "asset-library")],
                  ["pending", getStatusLabel("pending")],
                  ["registered", getStatusLabel("registered")],
                  ["failed", getStatusLabel("failed")]
                ]}
              />
            </>
          ) : null}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                size="icon"
                type="button"
                aria-label={i18nText("auto.7cccef159f6b", {}, "asset-library")}
                onClick={() => void query.refetch()}
                disabled={query.isFetching}
              >
                <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{i18nText("auto.7cccef159f6b", {}, "asset-library")}</TooltipContent>
          </Tooltip>
        </ListToolbar>
        <ListTableViewport>
          <div className="table artifact-table">
            <div className="table-head artifact-row">
              <span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span>
              <span>{i18nText("auto.42d3c978568f", {}, "asset-library")}</span>
              <span>{i18nText("auto.d45cb0d88922", {}, "asset-library")}</span>
              <span>{i18nText("auto.289e694b32f4", {}, "asset-library")}</span>
              <span>{i18nText("auto.5c50173d05bd", {}, "asset-library")}</span>
              <span>{i18nText("auto.8cb5d864f25a", {}, "asset-library")}</span>
              <span>{i18nText("auto.e1f31660a02b", {}, "asset-library")}</span>
              <span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span>
            </div>
            {items.length ? items.map((artifact, index) => (
              <div className="table-row artifact-row" key={artifact.id}>
                <span className="table-sequence-cell">{index + 1}</span>
                <span><strong>{artifact.output_key}</strong><small>{artifact.id} · #{artifact.sequence}</small></span>
                <span>
                  {artifact.producer?.name || getArtifactProducerTypeLabel(artifact.producer_type)}
                  <small>{artifact.producer ? `${getArtifactProducerTypeLabel(artifact.producer.type)} · ${getStatusLabel(artifact.producer.status)}` : artifact.producer_id}</small>
                </span>
                <span><StatusBadge value={artifact.processing_status} /></span>
                <span><StatusBadge value={artifact.registration_status} /></span>
                <span>{artifact.preview_available ? i18nText("auto.0607527995f6", {}, "asset-library") : "-"}</span>
                <span>{formatDate(artifact.updated_at)}</span>
                <span className="task-actions">
                  {artifact.application_run_id ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label={i18nText("auto.ee94fe026d8b", {}, "asset-library")}
                      title={i18nText("auto.ee94fe026d8b", {}, "asset-library")}
                      onClick={() => navigate(`/applications/runs/${encodeURIComponent(artifact.application_run_id || "")}`)}
                    >
                      <MoreHorizontal />
                    </Button>
                  ) : artifact.atomic_task_id ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label={i18nText("auto.af50b791966b", {}, "asset-library")}
                      title={i18nText("auto.af50b791966b", {}, "asset-library")}
                      onClick={() => navigate(`/task-center/atomic/${encodeURIComponent(artifact.atomic_task_id || "")}`)}
                    >
                      <MoreHorizontal />
                    </Button>
                  ) : null}
                  {permissions.canRegisterArtifacts && artifact.processing_status === "ready" && artifact.registration_status !== "registered" ? (
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label={i18nText("auto.d23995a6c3ea", {}, "asset-library")}
                      title={i18nText("auto.d23995a6c3ea", {}, "asset-library")}
                      onClick={() => setRegistering(artifact)}
                    >
                      <Save />
                    </Button>
                  ) : null}
                </span>
              </div>
            )) : (
              <div className="table-row task-empty-row">{i18nText("auto.bc21f53d8f96", {}, "asset-library")}</div>
            )}
          </div>
        </ListTableViewport>
        <ListPagination
          total={total}
          itemCount={items.length}
          pageIndex={focusedArtifactId ? 0 : pageNum}
          pageSize={20}
          pageCount={pageCount}
          loading={query.isFetching}
          pageSizeOptions={pageSizes}
          onPageChange={focusedArtifactId ? () => undefined : setPageNum}
          onPageSizeChange={() => undefined}
        />
      </ListShell>
      {registering ? (
        <ArtifactRegisterDialog
          artifact={registering}
          onClose={() => setRegistering(null)}
          onSaved={async (asset) => {
            setRegistering(null);
            toast.success(i18nText("auto.63a97c49ecfe", {}, "asset-library"), asset.display_name);
            await queryClient.invalidateQueries({ queryKey: queryKeys.artifacts.root });
            navigate(`/assets/library/${encodeURIComponent(asset.id)}`);
          }}
        />
      ) : null}
    </section>
  );
}

export function RecycleBinPage({ permissions }: { permissions: AssetPermissions }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [deleteTargets, setDeleteTargets] = useState<UserAsset[]>([]);
  const [emptyOpen, setEmptyOpen] = useState(false);
  const query = useQuery({
    queryKey: [...queryKeys.assets.lists, { status: "deleted", pageNum, pageSize }],
    queryFn: async () => unwrap(await list_assets({ page_num: pageNum, page_size: pageSize, status: "deleted", sort_field: "updated_at", sort_order: "desc" })),
    placeholderData: (previous) => previous,
  });
  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const selectedAssets = items.filter((asset) => selectedIds.has(asset.id));

  useEffect(() => {
    if (pageNum >= pageCount) setPageNum(pageCount - 1);
  }, [pageCount, pageNum]);

  async function restore(asset: UserAsset) {
    try {
      await unwrap(await restore_asset({ asset_id: asset.id }));
      setSelectedIds((current) => new Set([...current].filter((id) => id !== asset.id)));
      toast.success(i18nText("recycleBin.restoreSuccess", {}, "asset-library"), asset.display_name);
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
    } catch (error) {
      toast.error(i18nText("recycleBin.restoreFailed", {}, "asset-library"), error);
    }
  }

  async function deleteSelected() {
    return unwrap(await batch_delete_assets({ items: deleteTargets.map((asset) => ({ id: asset.id })), hard_delete: true }));
  }

  async function completeDelete(result: BatchDeleteAssetsResponse, emptyTrash: boolean) {
    const failedIds = new Set(result.results.filter((item) => !item.success).map((item) => item.id));
    setSelectedIds(emptyTrash ? new Set() : failedIds);
    const message = result.fail > 0
      ? i18nText("recycleBin.deletePartial", { success: result.success, fail: result.fail }, "asset-library")
      : emptyTrash
        ? i18nText("recycleBin.emptySuccess", {}, "asset-library")
        : i18nText("recycleBin.deleteSuccess", {}, "asset-library");
    if (result.fail > 0) toast.show("error", message);
    else toast.success(message);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
  }

  return (
    <section className="asset-library-page">
      <PageHeader title={i18nText("auto.e712de648d3e", {}, "asset-library")} />
      <ApiErrorView error={query.error} title={i18nText("auto.f63ce6e8716a", {}, "asset-library")} />
      <ListShell>
        <ListToolbar leading={selectedIds.size > 0 ? (
          <div className="recycle-bin-batch-actions">
            <strong>{i18nText("recycleBin.selectedCount", { count: selectedIds.size }, "asset-library")}</strong>
            <Button variant="destructive" size="sm" type="button" disabled={!permissions.canDelete} onClick={() => setDeleteTargets(selectedAssets)}><Trash2 />{i18nText("recycleBin.batchDelete", {}, "asset-library")}</Button>
          </div>
        ) : null}>
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("recycleBin.refresh", {}, "asset-library")} onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("recycleBin.refresh", {}, "asset-library")}</TooltipContent></Tooltip>
          {permissions.canDelete ? <Button variant="destructive" type="button" disabled={total === 0} title={total === 0 ? i18nText("recycleBin.emptyTrashDisabled", {}, "asset-library") : undefined} onClick={() => setEmptyOpen(true)}><Trash2 />{i18nText("recycleBin.emptyTrash", {}, "asset-library")}</Button> : null}
        </ListToolbar>
        <AssetTable assets={items} selectedIds={selectedIds} onSelectionChange={permissions.canDelete ? setSelectedIds : undefined} onOpen={() => undefined} actions={(asset) => <>
          {permissions.canDelete ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.616172e03e8b", { value0: asset.display_name }, "asset-library")} onClick={() => void restore(asset)}><RotateCcw /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.d14372512e76", {}, "asset-library")}</TooltipContent></Tooltip> : null}
          {permissions.canDelete ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.ae340fd514c4", { value0: asset.display_name }, "asset-library")} onClick={() => setDeleteTargets([asset])}><Trash2 /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.65839d94028d", {}, "asset-library")}</TooltipContent></Tooltip> : null}
        </>} />
        <ListPagination total={total} itemCount={items.length} pageIndex={pageNum} pageSize={pageSize} pageCount={pageCount} loading={query.isFetching} pageSizeOptions={pageSizes} onPageChange={(nextPage) => { setSelectedIds(new Set()); setPageNum(nextPage); }} onPageSizeChange={(nextSize) => { setSelectedIds(new Set()); setPageSize(nextSize); setPageNum(0); }} />
      </ListShell>
      {deleteTargets.length > 0 ? <AssetDeleteDialog items={deleteTargets.map((asset) => ({ id: asset.id, name: asset.display_name }))} permanent onClose={() => setDeleteTargets([])} onDelete={deleteSelected} onCompleted={(result) => completeDelete(result, false)} /> : null}
      {emptyOpen ? <AssetDeleteDialog items={items.map((asset) => ({ id: asset.id, name: asset.display_name }))} scope="trash" permanent onClose={() => setEmptyOpen(false)} onDelete={async () => unwrap(await empty_asset_trash())} onCompleted={(result) => completeDelete(result, true)} /> : null}
    </section>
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

function VersionTable({ detail, canUpdate, onSetCurrent }: { detail: AssetDetail; canUpdate: boolean; onSetCurrent: (versionId: string) => void }) { return <Card className="task-detail-section"><h3>{i18nText("auto.f365c2b7424a", {}, "asset-library")}</h3><ListTableViewport><div className="table asset-version-table"><div className="table-head asset-version-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.35f4d7e8bded", {}, "asset-library")}</span><span>{i18nText("auto.7cbaa0975c90", {}, "asset-library")}</span><span>{i18nText("auto.d45cb0d88922", {}, "asset-library")}</span><span>{i18nText("auto.840743ce291a", {}, "asset-library")}</span><span>{i18nText("auto.598524b99e7d", {}, "asset-library")}</span><span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span></div>{detail.versions.map((version, index) => <div className="table-row asset-version-row" key={version.id}><span className="table-sequence-cell">{index + 1}</span><span>v{version.version_no}<small>{version.id}</small></span><span><StatusBadge value={version.status} /></span><span>{getAssetVersionSourceTypeLabel(version.source_type)}</span><span>{version.completed_count}/{version.expected_count}{i18nText("auto.35560f289cc3", {}, "asset-library")}{version.failed_count}</span><span>{formatDate(version.created_at)}</span><span>{version.id === detail.asset.current_version_id ? i18nText("auto.6ff394f07161", {}, "asset-library") : canUpdate ? <Button variant="link" size="xs" type="button" onClick={() => onSetCurrent(version.id)}>{i18nText("auto.2034f412ff9b", {}, "asset-library")}</Button> : "-"}</span></div>)}</div></ListTableViewport></Card>; }
function RepresentationTable({ representations, canReadRepresentation, canReadStorage }: { representations: AssetRepresentation[]; canReadRepresentation: boolean; canReadStorage: boolean }) { return <Card className="task-detail-section"><h3>{i18nText("terminology.representation", {}, "asset-library")}</h3><ListTableViewport><div className="table representation-table"><div className="table-head representation-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.8c6d7bf6dd88", {}, "asset-library")}</span><span>{i18nText("terminology.profile", {}, "asset-library")}</span><span>{i18nText("auto.7cbaa0975c90", {}, "asset-library")}</span><span>{i18nText("auto.9a60dc99e3e6", {}, "asset-library")}</span><span>{i18nText("auto.ce7a1de12681", {}, "asset-library")}</span><span>{i18nText("auto.ec1f6cb316a7", {}, "asset-library")}</span><span>{i18nText("auto.b0e7cb527d96", {}, "asset-library")}</span></div>{representations.map((item, index) => <AssetStorageDetails key={item.id} index={index} representation={item} canReadRepresentation={canReadRepresentation} canReadStorage={canReadStorage} />)}</div></ListTableViewport></Card>; }
function AssetPreview({
  detail,
  markdownSource,
  accessUrl,
  permissions,
  markdownEditing,
  onMarkdownEditingChange,
  onMarkdownDirtyChange,
  onRequestMarkdownExit,
}: {
  detail: AssetDetail;
  markdownSource?: AssetMarkdownSource;
  accessUrl?: string;
  permissions: AssetPermissions;
  markdownEditing: boolean;
  onMarkdownEditingChange: (editing: boolean) => void;
  onMarkdownDirtyChange: (dirty: boolean) => void;
  onRequestMarkdownExit: () => void;
}) {
  const asset = detail.asset;
  if (markdownSource) {
    return (
      <Suspense fallback={<div className="asset-preview-empty">{i18nText("workspace.markdownLoading", {}, "asset-library")}</div>}>
        <LazyAssetMarkdownWorkspace
          detail={detail}
          source={markdownSource}
          canReadContent={permissions.canReadContent}
          canReadRepresentations={permissions.canReadRepresentations}
          canUpdate={permissions.canUpdate}
          canUpload={permissions.canUpload}
          editing={markdownEditing}
          showEditAction
          onEditingChange={onMarkdownEditingChange}
          onDirtyChange={onMarkdownDirtyChange}
          onRequestExit={onRequestMarkdownExit}
        />
      </Suspense>
    );
  }
  if (!accessUrl) return <div className="asset-preview-empty">{i18nText("auto.db5171ecfdc1", {}, "asset-library")}</div>;
  if (asset.media_type === "image") return <img className="asset-detail-preview" src={accessUrl} alt={asset.display_name} />;
  if (asset.media_type === "video") return <video className="asset-detail-preview" controls src={accessUrl} />;
  if (asset.media_type === "audio") return <audio controls src={accessUrl} />;
  if (asset.media_type === "pdf" || asset.media_type === "document") return <iframe className="asset-detail-document" src={accessUrl} title={asset.display_name} />;
  return <div className="asset-preview-download"><Button type="button" onClick={() => triggerDownload(accessUrl, asset.display_name)}><Download />{i18nText("auto.1853ba125268", {}, "asset-library")}</Button></div>;
}
function SimpleDataTable({ title, items }: { title: string; items: unknown[] }) { return <Card className="task-detail-section"><h3>{title}</h3>{items.length ? <pre>{JSON.stringify(items, null, 2)}</pre> : <div className="task-empty-row">{i18nText("auto.4aced54927ba", {}, "asset-library")}</div>}</Card>; }
function AssetDetailField({ label, value }: { label: string; value: ReactNode }) { return <div className="task-detail-item"><span>{label}</span><strong>{value}</strong></div>; }
function FormField({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) { return <div className="form-field"><Label>{label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className="form-error">{error}</span> : null}</div>; }
function unwrap<T>(value: T | BusinessError): T { if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value)); return value as T; }
function parseObject(value: string) { const parsed = JSON.parse(value || "{}"); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(i18nText("auto.a95722e135aa", {}, "asset-library")); return parsed as Record<string, unknown>; }
function splitTags(value?: string) { return [...new Set((value || "").split(",").map((item) => item.trim()).filter(Boolean))]; }
function formatDate(value: string) { return formatDateTime(value); }
function formatBytes(value: number) { if (value < 1024) return `${value} B`; if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`; if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`; return `${(value / 1024 ** 3).toFixed(1)} GB`; }
function triggerDownload(url: string, name: string) { const link = document.createElement("a"); link.href = url; link.download = name; link.rel = "noopener"; link.click(); }
