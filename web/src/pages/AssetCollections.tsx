import { useInfiniteQuery, useQueryClient } from "@tanstack/react-query";
import { Archive, ArrowUp, ChevronRight, Download, FolderPlus, Grid2X2, LayoutGrid, List, Minus, Plus, RefreshCw, Trash2, Trees, X } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../components/ToastViewport";
import { AssetBrowser } from "../components/ui/asset-browser";
import { AssetContextMenuItems } from "../components/ui/asset-context-menu-items";
import { AssetDeleteDialog, createSingleDeleteResponse } from "../components/ui/asset-delete-dialog";
import { AssetRenameDialog } from "../components/ui/asset-rename-dialog";
import { clampAssetCardSize, getNextAssetViewMode, useAssetWorkspaceStore, type AssetSortField, type AssetSortOrder } from "../components/ui/asset-workspace-state";
import { Button } from "../components/ui/button";
import {
  AssetQuickDetailPanel,
  CollectionFolderBrowser,
  CollectionFormDialog,
  CollectionTreeDialog,
  CollectionWorkspaceError,
  type CollectionFormValues
} from "../components/ui/collection-workspace";
import {
  canReparentCollection,
  filterAndSortCollectionAssets,
  filterAndSortCollections,
  getCollectionChildren,
  getCollectionDescendantIds,
  getCollectionPath,
  getNextCollectionSort,
  toggleCollectionContentFilter,
  type CollectionContentFilter
} from "../components/ui/collection-workspace-state";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuLabel, ContextMenuSeparator, ContextMenuTrigger } from "../components/ui/context-menu";
import { Input } from "../components/ui/input";
import { Slider } from "../components/ui/slider";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import type { AssetPermissions } from "./Assets";
import {
  create_collection,
  delete_asset,
  delete_collection,
  get_collection,
  list_collections,
  update_asset,
  update_collection,
  type BusinessError,
  type Collection,
  type CollectionItem,
  type UserAsset
} from "../shared/api/generated/asset-library-client";
import { getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import { queryKeys } from "../shared/query-keys";
import pageStyles from "./AssetLibrary.module.css";

type CollectionDialogState =
  | { mode: "create"; parentId: string | null }
  | { mode: "rename"; collection: Collection };

export function AssetCollectionsPage({ permissions }: { permissions: AssetPermissions }) {
  const { collectionId } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const queryClient = useQueryClient();
  const storedViewMode = useAssetWorkspaceStore((state) => state.viewMode);
  const storedCardSize = useAssetWorkspaceStore((state) => state.cardSize);
  const setStoredViewMode = useAssetWorkspaceStore((state) => state.setViewMode);
  const setStoredCardSize = useAssetWorkspaceStore((state) => state.setCardSize);
  const viewMode = parseViewMode(searchParams.get("view"), storedViewMode);
  const cardSize = parseCardSize(searchParams.get("size"), storedCardSize);
  const filter = collectionId ? parseFilter(searchParams.get("filter")) : "all";
  const sortField = parseSortField(searchParams.get("sort"));
  const sortOrder = searchParams.get("order") === "asc" ? "asc" : "desc";
  const queryText = searchParams.get("q") || "";
  const [inputQuery, setInputQuery] = useState(queryText);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [selectionAnchorId, setSelectionAnchorId] = useState<string>();
  const [focusedAssetId, setFocusedAssetId] = useState<string>();
  const [quickAsset, setQuickAsset] = useState<UserAsset>();
  const [treeOpen, setTreeOpen] = useState(false);
  const [dialog, setDialog] = useState<CollectionDialogState>();
  const [dialogBusy, setDialogBusy] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>();
  const [deleteCollectionTarget, setDeleteCollectionTarget] = useState<Collection>();
  const [deleteAssetTarget, setDeleteAssetTarget] = useState<UserAsset>();
  const [renameAssetTarget, setRenameAssetTarget] = useState<UserAsset>();
  const [deleteBusy, setDeleteBusy] = useState(false);
  const [deleteError, setDeleteError] = useState<unknown>();

  const collectionsQuery = useInfiniteQuery({
    queryKey: ["collections", "workspace-tree"],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => unwrap(await list_collections({ page_num: pageParam, page_size: 100, sort_field: "sort_order", sort_order: "asc" }, { signal })),
    getNextPageParam: (lastPage, pages) => pages.reduce((count, page) => count + page.items.length, 0) < lastPage.total ? pages.length : undefined
  });
  useEffect(() => { if (collectionsQuery.hasNextPage && !collectionsQuery.isFetchingNextPage) void collectionsQuery.fetchNextPage(); }, [collectionsQuery.hasNextPage, collectionsQuery.isFetchingNextPage, collectionsQuery.fetchNextPage]);
  const collections = useMemo(() => collectionsQuery.data?.pages.flatMap((page) => page.items) || [], [collectionsQuery.data]);
  const currentCollection = collectionId ? collections.find((collection) => collection.id === collectionId) : undefined;
  const detailQuery = useInfiniteQuery({
    queryKey: ["collections", "workspace-detail", collectionId],
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => unwrap(await get_collection({ collection_id: collectionId || "", page_num: pageParam, page_size: 100 }, { signal })),
    getNextPageParam: (lastPage, pages) => pages.reduce((count, page) => count + page.items.length, 0) < lastPage.total ? pages.length : undefined,
    enabled: Boolean(collectionId)
  });
  useEffect(() => { if (detailQuery.hasNextPage && !detailQuery.isFetchingNextPage) void detailQuery.fetchNextPage(); }, [detailQuery.hasNextPage, detailQuery.isFetchingNextPage, detailQuery.fetchNextPage]);
  const collectionItems = useMemo(() => dedupeItems(detailQuery.data?.pages.flatMap((page) => page.items) || []), [detailQuery.data]);
  const directChildren = useMemo(() => getCollectionChildren(collections, collectionId || null), [collectionId, collections]);
  const visibleChildren = useMemo(
    () => collectionId
      ? filterAndSortCollections(directChildren, queryText, sortField, sortOrder)
      : directChildren.filter((collection) => {
        const normalized = queryText.trim().toLocaleLowerCase();
        return !normalized || `${collection.name} ${collection.description}`.toLocaleLowerCase().includes(normalized);
      }),
    [collectionId, directChildren, queryText, sortField, sortOrder]
  );
  const visibleAssets = useMemo(() => filter === "collections" ? [] : filterAndSortCollectionAssets(collectionItems, queryText, sortField, sortOrder), [collectionItems, filter, queryText, sortField, sortOrder]);
  const visibleFolders = filter === "assets" ? [] : visibleChildren;
  const totalItems = visibleFolders.length + visibleAssets.length;
  const path = useMemo(() => collectionId ? getCollectionPath(collections, collectionId) : [], [collectionId, collections]);
  const nextViewMode = getNextAssetViewMode(viewMode);
  const ViewIcon = viewMode === "list" ? List : viewMode === "small" ? Grid2X2 : LayoutGrid;

  useEffect(() => { setInputQuery(queryText); }, [queryText]);
  useEffect(() => {
    setSelectedIds(new Set());
    setSelectionAnchorId(undefined);
    setQuickAsset(undefined);
  }, [collectionId, queryText, filter]);
  useEffect(() => {
    if (collectionsQuery.error) toast.error(i18nText("collections.loadFailed", {}, "asset-library"), collectionsQuery.error);
  }, [collectionsQuery.error, toast]);

  const updateQuery = useCallback((patch: Record<string, string | undefined>) => {
    const next = new URLSearchParams(searchParams);
    Object.entries(patch).forEach(([key, value]) => { if (!value) next.delete(key); else next.set(key, value); });
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);
  const goToCollection = useCallback((collection?: Collection) => {
    navigate({ pathname: collection ? `/assets/collections/${encodeURIComponent(collection.id)}` : "/assets/collections", search: location.search });
  }, [location.search, navigate]);

  const headerActions = useMemo(() => (
    <>
      <Button variant="outline" type="button" onClick={() => setTreeOpen(true)}><Trees />{i18nText("collections.quickJump", {}, "asset-library")}</Button>
      {permissions.canManageCollections ? <Button type="button" onClick={() => openCreateDialog(collectionId || null)}><Plus />{i18nText("collections.add", {}, "asset-library")}</Button> : null}
    </>
  ), [collectionId, permissions.canManageCollections]);

  function openCreateDialog(parentId: string | null) {
    setDialogError(undefined);
    setDialog({ mode: "create", parentId });
  }

  function openRenameDialog(collection: Collection) {
    setDialogError(undefined);
    setDialog({ mode: "rename", collection });
  }

  function requestDeleteCollection(collection: Collection) {
    const descendants = getCollectionDescendantIds(collections, collection.id);
    if (descendants.size) {
      toast.error(i18nText("collections.cascadePending", {}, "asset-library"), new Error(i18nText("workspace.serverCapabilityPending", {}, "asset-library")));
      return;
    }
    setDeleteError(undefined);
    setDeleteCollectionTarget(collection);
  }

  async function submitCollection(values: CollectionFormValues) {
    if (!dialog) return;
    setDialogBusy(true);
    setDialogError(undefined);
    try {
      if (dialog.mode === "create") {
        const created = unwrap(await create_collection({
          name: values.name,
          description: values.description || undefined,
          parent_collection_id: values.parentId === "__root" ? null : values.parentId,
          color: values.color
        }));
        toast.success(i18nText("collections.created", {}, "asset-library"), created.name);
        setDialog(undefined);
        await invalidateCollections(queryClient);
        goToCollection(created);
      } else {
        const updated = unwrap(await update_collection({ collection_id: dialog.collection.id }, {
          name: values.name,
          description: values.description || undefined,
          color: values.color,
          resource_version: dialog.collection.resource_version
        }));
        toast.success(i18nText("collections.renamed", {}, "asset-library"), updated.name);
        setDialog(undefined);
        await invalidateCollections(queryClient);
      }
    } catch (caught) {
      setDialogError(caught);
    } finally {
      setDialogBusy(false);
    }
  }

  async function confirmDeleteCollection() {
    if (!deleteCollectionTarget) return;
    setDeleteBusy(true);
    setDeleteError(undefined);
    try {
      await unwrap(await delete_collection({ collection_id: deleteCollectionTarget.id }));
      toast.success(i18nText("collections.deleted", {}, "asset-library"), deleteCollectionTarget.name);
      const deletingCurrent = collectionId === deleteCollectionTarget.id;
      setDeleteCollectionTarget(undefined);
      await invalidateCollections(queryClient);
      if (deletingCurrent) goToCollection(deleteCollectionTarget.parent_collection_id ? collections.find((collection) => collection.id === deleteCollectionTarget.parent_collection_id) : undefined);
    } catch (caught) {
      setDeleteError(caught);
    } finally {
      setDeleteBusy(false);
    }
  }

  async function reparentCollection(collection: Collection, parentId: string | null) {
    if (collection.parent_collection_id === parentId) return;
    if (!canReparentCollection(collections, collection.id, parentId)) {
      toast.error(i18nText("collections.invalidHierarchy", {}, "asset-library"), new Error(i18nText("collections.invalidHierarchy", {}, "asset-library")));
      return;
    }
    try {
      await unwrap(await update_collection({ collection_id: collection.id }, { parent_collection_id: parentId, resource_version: collection.resource_version }));
      toast.success(i18nText("collections.moved", {}, "asset-library"), collection.name);
      await invalidateCollections(queryClient);
    } catch (caught) {
      toast.error(i18nText("collections.moveFailed", {}, "asset-library"), caught);
    }
  }

  async function archiveAsset(asset: UserAsset) {
    try {
      await unwrap(await update_asset({ asset_id: asset.id }, { status: "archived", resource_version: asset.resource_version }));
      toast.success(i18nText("auto.943857835a72", {}, "asset-library"), asset.display_name);
      await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
      await invalidateCollections(queryClient);
    } catch (caught) {
      toast.error(i18nText("collections.assetActionFailed", {}, "asset-library"), caught);
    }
  }

  async function deleteAsset(hardDelete: boolean) {
    if (!deleteAssetTarget) throw new Error(i18nText("collections.assetActionFailed", {}, "asset-library"));
    const deleted = unwrap(await delete_asset({ asset_id: deleteAssetTarget.id, hard_delete: hardDelete }));
    return createSingleDeleteResponse(deleteAssetTarget.id, hardDelete, deleted);
  }

  const openFullDetails = (asset: UserAsset) => navigate(`/assets/library/${encodeURIComponent(asset.id)}/details${location.search}`, {
    state: { fromCollection: true, collectionPath: location.pathname + location.search }
  });
  const itemMenu = (asset: UserAsset, runAfterClose: (action: () => void) => void) => <AssetContextMenuItems
    asset={asset}
    canUpdate={permissions.canUpdate}
    canDelete={permissions.canDelete}
    onOpen={openFullDetails}
    onRename={setRenameAssetTarget}
    onArchive={archiveAsset}
    onDelete={setDeleteAssetTarget}
    runAfterClose={runAfterClose}
  />;
  const batchMenu = (
    <>
      <ContextMenuLabel>{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</ContextMenuLabel>
      <ContextMenuSeparator />
      <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Download />{i18nText("collections.batchDownload", {}, "asset-library")}</ContextMenuItem>
      <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Archive />{i18nText("collections.batchMove", {}, "asset-library")}</ContextMenuItem>
      <ContextMenuSeparator />
      <ContextMenuItem disabled variant="destructive" title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Trash2 />{i18nText("collections.batchDelete", {}, "asset-library")}</ContextMenuItem>
    </>
  );

  if (collectionsQuery.error && !collectionsQuery.data) {
    return <section className={pageStyles.collectionState}><PageHeader title={i18nText("collections.pageTitle", {}, "asset-library")} actions={headerActions} /><CollectionWorkspaceError title={i18nText("collections.loadFailed", {}, "asset-library")} onRetry={() => void collectionsQuery.refetch()} /></section>;
  }

  if (collectionId && !currentCollection && !collectionsQuery.isLoading) {
    return <section className={pageStyles.collectionState}><PageHeader title={i18nText("collections.pageTitle", {}, "asset-library")} actions={headerActions} /><div className={pageStyles.browserState}>{i18nText("collections.notFound", {}, "asset-library")}</div></section>;
  }

  return (
    <section className={`${pageStyles.collectionWorkspace} ${quickAsset ? pageStyles.detailOpen : ""}`}>
      <PageHeader title={i18nText("collections.pageTitle", {}, "asset-library")} actions={headerActions} />
      <ContextMenu>
        <ContextMenuTrigger asChild>
          <div className={pageStyles.collectionMain}>
            <nav className={pageStyles.breadcrumb} aria-label={i18nText("collections.breadcrumb", {}, "asset-library")}>
              <button className={pageStyles.breadcrumbLink} type="button" onClick={() => goToCollection()}>{i18nText("collections.libraryRoot", {}, "asset-library")}</button>
              {path.map((collection, index) => <span key={collection.id}><ChevronRight className={pageStyles.breadcrumbSeparator} aria-hidden="true" /><button className={pageStyles.breadcrumbLink} type="button" aria-current={index === path.length - 1 ? "page" : undefined} onClick={() => goToCollection(collection)}>{collection.name}</button></span>)}
              {currentCollection ? <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    type="button"
                    aria-label={i18nText("collections.backToParent", {}, "asset-library")}
                    onClick={() => goToCollection(currentCollection.parent_collection_id ? collections.find((collection) => collection.id === currentCollection.parent_collection_id) : undefined)}
                  >
                    <ArrowUp />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{i18nText("collections.backToParent", {}, "asset-library")}</TooltipContent>
              </Tooltip> : null}
            </nav>
            {currentCollection ? <div className={pageStyles.currentHeader}>
              <span className={pageStyles.currentColor} style={{ background: currentCollection.color || "var(--text-secondary)" }} />
              <div><h2>{currentCollection.name}</h2><small>{i18nText("collections.childAndAssetCount", { children: directChildren.length, assets: collectionItems.length }, "asset-library")}</small></div>
            </div> : null}
            <div className={pageStyles.collectionToolbar}>
              {selectedIds.size ? <div className={pageStyles.batchActions}>
                <strong>{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</strong>
                <Tooltip><TooltipTrigger asChild><span><Button variant="outline" disabled><Download />{i18nText("collections.batchDownload", {}, "asset-library")}</Button></span></TooltipTrigger><TooltipContent>{i18nText("workspace.serverCapabilityPending", {}, "asset-library")}</TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><span><Button variant="outline" disabled><Archive />{i18nText("collections.batchMove", {}, "asset-library")}</Button></span></TooltipTrigger><TooltipContent>{i18nText("workspace.serverCapabilityPending", {}, "asset-library")}</TooltipContent></Tooltip>
                <Tooltip><TooltipTrigger asChild><span><Button variant="danger" disabled><Trash2 />{i18nText("collections.batchDelete", {}, "asset-library")}</Button></span></TooltipTrigger><TooltipContent>{i18nText("workspace.serverCapabilityPending", {}, "asset-library")}</TooltipContent></Tooltip>
                <Button variant="ghost" size="icon-sm" aria-label={i18nText("collections.clearSelection", {}, "asset-library")} onClick={() => setSelectedIds(new Set())}><X /></Button>
              </div> : collectionId ? <div className={pageStyles.filterGroup} role="group" aria-label={i18nText("collections.contentFilter", {}, "asset-library")}>
                {(["collections", "assets"] as const).map((value) => (
                  <Button
                    key={value}
                    className={pageStyles.typeFilter}
                    variant="ghost"
                    size="sm"
                    selected={filter === value}
                    aria-pressed={filter === value}
                    onClick={() => {
                      const nextFilter = toggleCollectionContentFilter(filter, value);
                      updateQuery({ filter: nextFilter === "all" ? undefined : nextFilter });
                    }}
                  >
                    {i18nText(`collections.filter.${value}`, {}, "asset-library")}
                  </Button>
                ))}
              </div> : null}
              <Input className="ml-auto w-[min(320px,100%)] max-[900px]:order-3 max-[900px]:ml-0 max-[900px]:w-full max-[900px]:flex-[1_1_100%]" value={inputQuery} onChange={(event) => setInputQuery(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") updateQuery({ q: inputQuery.trim() || undefined }); }} placeholder={i18nText("collections.searchPlaceholder", {}, "asset-library")} aria-label={i18nText("collections.searchPlaceholder", {}, "asset-library")} />
              {collectionId ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={i18nText("workspace.cycleViewMode", { current: viewMode, next: nextViewMode }, "asset-library")} onClick={() => { setStoredViewMode(nextViewMode); updateQuery({ view: nextViewMode === "small" ? undefined : nextViewMode }); }}><ViewIcon /></Button></TooltipTrigger><TooltipContent>{i18nText("collections.switchView", {}, "asset-library")}</TooltipContent></Tooltip> : null}
              <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={i18nText("auto.32f799ec4eb6", {}, "asset-library")} disabled={collectionsQuery.isFetching || detailQuery.isFetching} onClick={() => { void collectionsQuery.refetch(); if (collectionId) void detailQuery.refetch(); }}><RefreshCw className={collectionsQuery.isFetching || detailQuery.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.32f799ec4eb6", {}, "asset-library")}</TooltipContent></Tooltip>
            </div>
            {!collectionId ? (
              <div className={pageStyles.rootScroll}>
                {collectionsQuery.isLoading ? <div className={pageStyles.browserState}>{i18nText("collections.loading", {}, "asset-library")}</div> : null}
                {!collectionsQuery.isLoading && !visibleFolders.length ? <div className={pageStyles.browserState}>{i18nText("collections.empty", {}, "asset-library")}</div> : null}
                <CollectionFolderBrowser collections={visibleFolders} allCollections={collections} mode="large" root canManage={permissions.canManageCollections} onOpen={goToCollection} onCreateChild={(collection) => openCreateDialog(collection.id)} onRename={openRenameDialog} onDelete={requestDeleteCollection} />
              </div>
            ) : detailQuery.error && !detailQuery.data ? (
              <CollectionWorkspaceError title={i18nText("collections.detailLoadFailed", {}, "asset-library")} onRetry={() => void detailQuery.refetch()} />
            ) : (
              <AssetBrowser
                assets={visibleAssets}
                mode={viewMode}
                cardSize={cardSize}
                sortField={sortField}
                sortOrder={sortOrder}
                sortExplicit
                selectedIds={selectedIds}
                focusedAssetId={focusedAssetId}
                selectionAnchorId={selectionAnchorId}
                queryKey={`${collectionId}:${location.search}`}
                loading={detailQuery.isLoading}
                loadingMore={detailQuery.isFetchingNextPage}
                hasNextPage={detailQuery.hasNextPage}
                nextPageError={detailQuery.isFetchNextPageError ? detailQuery.error : undefined}
                allowControlledPreview={permissions.canReadRepresentations && permissions.canReadContent}
                compactHeader
                beforeItems={<CollectionFolderBrowser collections={visibleFolders} allCollections={collections} mode={viewMode} canManage={permissions.canManageCollections} onOpen={goToCollection} onCreateChild={(collection) => openCreateDialog(collection.id)} onRename={openRenameDialog} onDelete={requestDeleteCollection} />}
                hasNonAssetItems={Boolean(visibleFolders.length)}
                itemIndexOffset={visibleFolders.length}
                onPrimaryClick={setQuickAsset}
                onOpen={openFullDetails}
                onLoadMore={() => void detailQuery.fetchNextPage()}
                onRetryLoadMore={() => void detailQuery.fetchNextPage()}
                onSelectionChange={(ids, anchorId) => { setSelectedIds(ids); setSelectionAnchorId(anchorId); }}
                onFocusedAssetChange={setFocusedAssetId}
                onScrollTopChange={() => undefined}
                onSortChange={(field) => { const next = getNextCollectionSort(sortField, sortOrder, field); updateQuery({ sort: next.sortField, order: next.sortOrder }); }}
                itemMenu={itemMenu}
                batchMenu={batchMenu}
                blankMenu={permissions.canManageCollections ? <ContextMenuItem onSelect={() => openCreateDialog(collectionId)}><FolderPlus />{i18nText("collections.createChild", {}, "asset-library")}</ContextMenuItem> : null}
              />
            )}
            <footer className={pageStyles.workspaceFooter}>
              <span className={pageStyles.loadedSummary}><span>{i18nText("collections.loadedCount", { count: totalItems }, "asset-library")}</span>{selectedIds.size ? <span className={pageStyles.selectedSummary}>{i18nText("workspace.selectedCount", { count: selectedIds.size }, "asset-library")}</span> : null}</span>
              {collectionId && viewMode !== "list" ? <div className={pageStyles.sizeControl}>
                <Button variant="ghost" size="icon-sm" aria-label={i18nText("workspace.smallerCards", {}, "asset-library")} disabled={cardSize <= 96} onClick={() => { const next = Math.max(96, cardSize - 16); setStoredCardSize(next); updateQuery({ size: next === 180 ? undefined : String(next) }); }}><Minus /></Button>
                <Slider className={pageStyles.sizeSlider} min={96} max={480} step={4} value={cardSize} onValueChange={(value) => { setStoredCardSize(value); updateQuery({ size: value === 180 ? undefined : String(value) }); }} aria-label={i18nText("workspace.cardSize", {}, "asset-library")} />
                <Button variant="ghost" size="icon-sm" aria-label={i18nText("workspace.largerCards", {}, "asset-library")} disabled={cardSize >= 480} onClick={() => { const next = Math.min(480, cardSize + 16); setStoredCardSize(next); updateQuery({ size: next === 180 ? undefined : String(next) }); }}><Plus /></Button>
                <output>{cardSize}px</output>
              </div> : null}
            </footer>
          </div>
        </ContextMenuTrigger>
        <ContextMenuContent>{permissions.canManageCollections ? <ContextMenuItem onSelect={() => openCreateDialog(collectionId || null)}><FolderPlus />{collectionId ? i18nText("collections.createChild", {}, "asset-library") : i18nText("collections.add", {}, "asset-library")}</ContextMenuItem> : null}</ContextMenuContent>
      </ContextMenu>
      {quickAsset ? <AssetQuickDetailPanel asset={quickAsset} canReadContent={permissions.canReadContent && permissions.canReadRepresentations} onClose={() => setQuickAsset(undefined)} onOpenDetails={openFullDetails} /> : null}
      <CollectionTreeDialog open={treeOpen} collections={collections} currentId={collectionId} canManage={permissions.canManageCollections} onOpenChange={setTreeOpen} onNavigate={goToCollection} onCreateChild={(collection) => openCreateDialog(collection.id)} onRename={openRenameDialog} onDelete={requestDeleteCollection} onReparent={reparentCollection} />
      {dialog ? <CollectionFormDialog
        title={dialog.mode === "create" ? i18nText("collections.add", {}, "asset-library") : i18nText("collections.rename", {}, "asset-library")}
        collections={dialog.mode === "rename" ? collections.filter((collection) => collection.id !== dialog.collection.id && !getCollectionDescendantIds(collections, dialog.collection.id).has(collection.id)) : collections}
        initial={dialog.mode === "create"
          ? { name: "", description: "", parentId: dialog.parentId || "__root", color: "#64748b" }
          : { name: dialog.collection.name, description: dialog.collection.description, parentId: dialog.collection.parent_collection_id || "__root", color: dialog.collection.color || "#64748b" }}
        lockParent={dialog.mode === "rename"}
        busy={dialogBusy}
        error={dialogError}
        onClose={() => setDialog(undefined)}
        onSubmit={submitCollection}
      /> : null}
      {renameAssetTarget ? <AssetRenameDialog asset={renameAssetTarget} onClose={() => setRenameAssetTarget(undefined)} onSaved={async (updated) => { setRenameAssetTarget(undefined); toast.success(i18nText("workspace.renameSuccess", {}, "asset-library"), updated.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); await invalidateCollections(queryClient); }} /> : null}
      {deleteCollectionTarget ? <ConfirmDialog title={i18nText("collections.delete", {}, "asset-library")} description={i18nText("collections.deleteDescription", { name: deleteCollectionTarget.name }, "asset-library")} confirmLabel={i18nText("collections.delete", {}, "asset-library")} tone="danger" busy={deleteBusy} error={deleteError} onCancel={() => setDeleteCollectionTarget(undefined)} onConfirm={confirmDeleteCollection} /> : null}
      {deleteAssetTarget ? <AssetDeleteDialog items={[{ id: deleteAssetTarget.id, name: deleteAssetTarget.display_name }]} onClose={() => setDeleteAssetTarget(undefined)} onDelete={deleteAsset} onCompleted={async (_result, hardDelete) => {
        toast.success(hardDelete ? i18nText("recycleBin.deleteSuccess", {}, "asset-library") : i18nText("auto.704f0c3b4f7e", {}, "asset-library"), deleteAssetTarget.display_name);
        await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
        await invalidateCollections(queryClient);
      }} /> : null}
    </section>
  );
}

function parseViewMode(value: string | null, fallback: "list" | "small" | "large") {
  return value === "list" || value === "small" || value === "large" ? value : fallback;
}

function parseCardSize(value: string | null, fallback: number) {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? clampAssetCardSize(parsed) : clampAssetCardSize(fallback);
}

function parseFilter(value: string | null): CollectionContentFilter {
  return value === "collections" || value === "assets" ? value : "all";
}

function parseSortField(value: string | null): AssetSortField {
  return value === "display_name" || value === "size_bytes" ? value : "updated_at";
}

function dedupeItems(items: CollectionItem[]) {
  return [...new Map(items.map((item) => [item.id, item])).values()];
}

async function invalidateCollections(queryClient: ReturnType<typeof useQueryClient>) {
  await queryClient.invalidateQueries({ queryKey: ["collections"] });
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
