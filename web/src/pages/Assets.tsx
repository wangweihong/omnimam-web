import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, ArchiveRestore, Download, Grid2X2, LayoutGrid, List, MoreHorizontal, Plus, RefreshCw, RotateCcw, Save, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { AssetTable, type AssetViewMode } from "../components/ui/asset-table";
import { AssetUploadQueue } from "../components/ui/asset-upload-queue";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Dialog, DialogContent, DialogFooter as DialogActions, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../components/ui/dropdown-menu";
import { FormGrid, FormGridItem, FormSection } from "../components/ui/form-layout";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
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
}

const pageSizes = [10, 20, 50, 100];
const mediaTypes: MediaType[] = ["image", "video", "audio", "text", "document", "model_3d", "prompt", "prompt_template", "pdf", "other"];
const sourceTypes: SourceType[] = ["upload", "canvas_output", "application_output"];

interface AssetListFilters {
  keyword: string;
  selector: string;
  naturalLanguage: string;
  mediaType: string;
  sourceType: string;
  status: "active" | "archived" | "deleted";
  sortField: "display_name" | "size_bytes" | "media_type" | "format" | "created_at" | "updated_at";
  sortOrder: "asc" | "desc";
  pageNum: number;
  pageSize: number;
}

export function Assets({ permissions }: { permissions: AssetPermissions }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [inputKeyword, setInputKeyword] = useState("");
  const [filters, setFilters] = useState<AssetListFilters>({ keyword: "", selector: "", naturalLanguage: "", mediaType: "", sourceType: "", status: "active", sortField: "updated_at", sortOrder: "desc", pageNum: 0, pageSize: 20 });
  const [viewMode, setViewMode] = useState<AssetViewMode>("list");
  const [selectedIds, setSelectedIds] = useState(new Set<string>());
  const [canonicalOpen, setCanonicalOpen] = useState(false);
  const [batchOpen, setBatchOpen] = useState(false);
  const query = useQuery({
    queryKey: [...queryKeys.assets.lists, filters],
    queryFn: async () => unwrap(await list_assets({
      page_num: filters.pageNum,
      page_size: filters.pageSize,
      keyword: filters.keyword || undefined,
      selector: filters.selector || undefined,
      natural_language_query: filters.naturalLanguage || undefined,
      media_type: (filters.mediaType || undefined) as MediaType | undefined,
      source_type: (filters.sourceType || undefined) as SourceType | undefined,
      status: filters.status,
      sort_field: filters.sortField,
      sort_order: filters.sortOrder
    })),
    placeholderData: (previous) => previous
  });
  const assets = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / filters.pageSize));

  async function archive(asset: UserAsset) {
    await unwrap(await update_asset({ asset_id: asset.id }, { status: "archived", resource_version: asset.resource_version }));
    toast.success("已归档素材", asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
  }

  async function remove(asset: UserAsset) {
    await unwrap(await delete_asset({ asset_id: asset.id }));
    toast.success("已移入回收站", asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root });
  }

  return (
    <section className="asset-library-page">
      <PageHeader title="素材库 / 全部素材" />
      <ApiErrorView error={query.error} title="无法加载素材" />
      <ListShell>
        <ListToolbar leading={selectedIds.size ? <div className="asset-batch-actions"><strong>已选 {selectedIds.size} 项</strong><Button variant="outline" type="button" disabled={!permissions.canManageLabels} onClick={() => setBatchOpen(true)}>设置标签</Button><Button variant="outline" type="button" disabled title="等待正式批量归档 API">批量归档</Button><Button variant="destructive" type="button" disabled title="等待正式批量删除 API">批量删除</Button></div> : undefined}>
          <ListSearchField value={inputKeyword} onChange={(event) => setInputKeyword(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") setFilters((current) => ({ ...current, keyword: inputKeyword.trim(), pageNum: 0 })); }} placeholder="搜索素材" aria-label="搜索素材" />
          <ListSelectFilter label="类型" value={filters.mediaType || "__all"} onValueChange={(value) => setFilters((current) => ({ ...current, mediaType: value === "__all" ? "" : value, pageNum: 0 }))} options={[["__all", "全部类型"], ...mediaTypes.map((value) => [value, value] as const)]} />
          <ListSelectFilter label="来源" value={filters.sourceType || "__all"} onValueChange={(value) => setFilters((current) => ({ ...current, sourceType: value === "__all" ? "" : value, pageNum: 0 }))} options={[["__all", "全部来源"], ...sourceTypes.map((value) => [value, value] as const)]} />
          <ListSelectFilter label="状态" value={filters.status} onValueChange={(value) => setFilters((current) => ({ ...current, status: value as AssetListFilters["status"], pageNum: 0 }))} options={[["active", "活跃"], ["archived", "已归档"]]} />
          <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新素材列表" disabled={query.isFetching} onClick={() => void query.refetch()}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>刷新素材列表</TooltipContent></Tooltip>
          <div className="asset-view-switch" role="group" aria-label="素材视图"><Button variant={viewMode === "list" ? "secondary" : "ghost"} size="icon-sm" type="button" aria-label="列表视图" title="列表视图" onClick={() => setViewMode("list")}><List /></Button><Button variant={viewMode === "small" ? "secondary" : "ghost"} size="icon-sm" type="button" aria-label="小图标视图" title="小图标视图" onClick={() => setViewMode("small")}><Grid2X2 /></Button><Button variant={viewMode === "large" ? "secondary" : "ghost"} size="icon-sm" type="button" aria-label="大图标视图" title="大图标视图" onClick={() => setViewMode("large")}><LayoutGrid /></Button></div>
          {permissions.canCreate ? <Button type="button" onClick={() => setCanonicalOpen(true)}><Plus />新建文本素材</Button> : null}
          {permissions.canUpload ? <AssetUploadQueue onComplete={() => queryClient.invalidateQueries({ queryKey: queryKeys.assets.root })} /> : null}
        </ListToolbar>
        <div className="asset-advanced-filters"><Input value={filters.selector} onChange={(event) => setFilters((current) => ({ ...current, selector: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters((current) => ({ ...current, pageNum: 0 })); }} placeholder="Selector" aria-label="素材 selector" /><Input value={filters.naturalLanguage} onChange={(event) => setFilters((current) => ({ ...current, naturalLanguage: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") setFilters((current) => ({ ...current, pageNum: 0 })); }} placeholder="自然语言搜索" aria-label="自然语言搜索" /><ListSelectFilter label="排序" value={`${filters.sortField}:${filters.sortOrder}`} onValueChange={(value) => { const [sortField, sortOrder] = value.split(":") as [AssetListFilters["sortField"], AssetListFilters["sortOrder"]]; setFilters((current) => ({ ...current, sortField, sortOrder, pageNum: 0 })); }} options={[["updated_at:desc", "最近更新"], ["created_at:desc", "最近创建"], ["display_name:asc", "名称升序"], ["size_bytes:desc", "大小降序"]]} /></div>
        <AssetTable assets={assets} mode={viewMode} selectedIds={selectedIds} onSelectionChange={setSelectedIds} onOpen={(asset) => navigate(`/assets/library/${encodeURIComponent(asset.id)}`)} actions={(asset) => <AssetRowActions asset={asset} permissions={permissions} onArchive={() => void archive(asset)} onDelete={() => void remove(asset)} />} />
        <ListPagination total={total} itemCount={assets.length} pageIndex={Math.min(filters.pageNum, pageCount - 1)} pageSize={filters.pageSize} pageCount={pageCount} loading={query.isFetching} pageSizeOptions={pageSizes} onPageChange={(pageNum) => setFilters((current) => ({ ...current, pageNum }))} onPageSizeChange={(pageSize) => setFilters((current) => ({ ...current, pageSize, pageNum: 0 }))} />
      </ListShell>
      {canonicalOpen ? <CanonicalAssetDialog onClose={() => setCanonicalOpen(false)} onCreated={async (asset) => { setCanonicalOpen(false); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); navigate(`/assets/library/${encodeURIComponent(asset.id)}`); }} /> : null}
      {batchOpen ? <BatchLabelsDialog assetIds={[...selectedIds]} onClose={() => setBatchOpen(false)} onSaved={async () => { setBatchOpen(false); setSelectedIds(new Set()); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }} /> : null}
    </section>
  );
}

export function AssetDetailPage({ permissions }: { permissions: AssetPermissions }) {
  const { assetId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<"delete" | null>(null);
  const [metadataOpen, setMetadataOpen] = useState(false);
  const query = useQuery({ queryKey: queryKeys.assets.detail(assetId), queryFn: async () => unwrap(await get_asset({ asset_id: assetId })), enabled: Boolean(assetId) });
  const detail = query.data;
  const asset = detail?.asset;
  const relations = useQuery({ queryKey: ["assets", assetId, "relations"], queryFn: async () => unwrap(await list_asset_relations({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) });
  const lineage = useQuery({ queryKey: ["assets", assetId, "lineage"], queryFn: async () => unwrap(await get_asset_lineage({ asset_id: assetId })), enabled: Boolean(assetId) });
  const references = useQuery({ queryKey: ["assets", assetId, "references"], queryFn: async () => unwrap(await list_asset_references({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) });
  const usages = useQuery({ queryKey: ["assets", assetId, "usages"], queryFn: async () => unwrap(await list_asset_usages({ asset_id: assetId, page_num: 0, page_size: 100 })), enabled: Boolean(assetId) });
  const previewRepresentation = selectPreviewRepresentation(detail?.representations ?? []);
  const access = useQuery({ queryKey: ["asset-representations", previewRepresentation?.id, "access", "inline"], queryFn: async () => unwrap(await get_asset_representation_access_url({ representation_id: previewRepresentation?.id || "", disposition: "inline" })), enabled: Boolean(previewRepresentation?.id) });
  const headerActions = useMemo(() => (
    <div className="page-actions">
      <Button variant="outline" type="button" onClick={() => navigate("/assets/library")}>返回素材库</Button>
      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline" size="icon" type="button" aria-label="刷新素材详情" onClick={() => void query.refetch()} disabled={query.isFetching}>
            <RefreshCw className={query.isFetching ? "animate-spin" : ""} />
          </Button>
        </TooltipTrigger>
        <TooltipContent>刷新素材详情</TooltipContent>
      </Tooltip>
    </div>
  ), [navigate, query.isFetching, query.refetch]);

  async function setCurrent(versionId: string) {
    if (!asset) return;
    await unwrap(await set_current_asset_version({ asset_id: asset.id, version_id: versionId }));
    toast.success("已切换当前版本", asset.display_name);
    await queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) });
  }

  async function remove() {
    if (!asset) return;
    await unwrap(await delete_asset({ asset_id: asset.id }));
    toast.success("已移入回收站", asset.display_name);
    navigate("/assets/recycle-bin");
  }

  return (
    <section className="asset-library-page">
      <PageHeader title="素材库 / 素材详情" actions={headerActions} />
      <ApiErrorView error={query.error} title="无法加载素材详情" />
      {asset && detail ? <div className="task-detail-layout asset-detail-layout">
        <Card className="task-detail-control"><h3>{asset.display_name}</h3><StatusBadge value={asset.status} /><AssetDetailField label="ID" value={asset.id} /><AssetDetailField label="类型" value={asset.media_type} /><AssetDetailField label="格式" value={asset.format || "-"} /><AssetDetailField label="当前版本" value={asset.current_version ? `v${asset.current_version.version_no} · ${asset.current_version.status}` : asset.current_version_id || "-"} /><AssetDetailField label="创建时间" value={formatDate(asset.created_at)} /><AssetDetailField label="更新时间" value={formatDate(asset.updated_at)} /><DropdownMenu><DropdownMenuTrigger asChild><Button variant="outline" type="button"><MoreHorizontal />更多操作</Button></DropdownMenuTrigger><DropdownMenuContent align="start">{permissions.canUpdate ? <DropdownMenuItem onSelect={() => setMetadataOpen(true)}>编辑元数据</DropdownMenuItem> : null}<DropdownMenuSeparator />{permissions.canDelete ? <DropdownMenuItem variant="destructive" onSelect={() => setConfirm("delete")}><Trash2 />移入回收站</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu></Card>
        <div className="task-detail-main"><Tabs defaultValue="overview"><TabsList variant="line"><TabsTrigger value="overview">概览</TabsTrigger><TabsTrigger value="versions">版本</TabsTrigger><TabsTrigger value="relations">来源关系</TabsTrigger><TabsTrigger value="usages">使用位置</TabsTrigger><TabsTrigger value="technical">技术信息</TabsTrigger><TabsTrigger value="processing">处理记录</TabsTrigger></TabsList>
          <TabsContent value="overview"><div className="asset-detail-tab"><Card className="task-detail-section"><h3>预览</h3><AssetPreview asset={asset} accessUrl={access.data?.access_url} /></Card><Card className="task-detail-section"><h3>元数据</h3><div className="task-detail-grid"><AssetDetailField label="描述" value={asset.description || "-"} /><AssetDetailField label="来源" value={asset.source_type} /><AssetDetailField label="大小" value={formatBytes(asset.size_bytes)} /><AssetDetailField label="尺寸" value={asset.width && asset.height ? `${asset.width} × ${asset.height}` : "-"} /><AssetDetailField label="标签" value={Object.keys(asset.labels).length ? JSON.stringify(asset.labels) : "-"} /><AssetDetailField label="Tags" value={asset.tags.join(", ") || "-"} /></div></Card>{permissions.canUpload ? <Card className="task-detail-section"><h3>追加版本</h3><AssetUploadQueue targetAssetId={asset.id} onComplete={() => queryClient.invalidateQueries({ queryKey: queryKeys.assets.detail(asset.id) })} /></Card> : null}</div></TabsContent>
          <TabsContent value="versions"><VersionTable detail={detail} canUpdate={permissions.canUpdate} onSetCurrent={(id) => void setCurrent(id)} /></TabsContent>
          <TabsContent value="relations"><SimpleDataTable title="来源关系" items={relations.data?.items ?? []} /><SimpleDataTable title="血缘" items={lineage.data?.edges ?? []} /></TabsContent>
          <TabsContent value="usages"><SimpleDataTable title="使用位置" items={usages.data?.items ?? []} /><SimpleDataTable title="引用" items={references.data?.items ?? []} /></TabsContent>
          <TabsContent value="technical"><Card className="task-detail-section"><h3>技术信息</h3><pre>{JSON.stringify({ sha256: asset.sha256, reference_count: asset.reference_count, resource_version: asset.resource_version, current_version: detail.current_version }, null, 2)}</pre></Card></TabsContent>
          <TabsContent value="processing"><RepresentationTable representations={detail.representations} /></TabsContent>
        </Tabs></div>
      </div> : null}
      {confirm === "delete" ? <ConfirmDialog title="移入回收站" description={`确认将“${asset?.display_name || assetId}”移入回收站？`} confirmLabel="移入回收站" tone="danger" onCancel={() => setConfirm(null)} onConfirm={remove} /> : null}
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
  return <section className="asset-library-page"><PageHeader title="素材库 / 任务制品" /><ApiErrorView error={query.error} title="无法加载任务制品" /><ListShell><ListToolbar><ListSelectFilter label="处理" value={processing || "__all"} onValueChange={(value) => { setProcessing(value === "__all" ? "" : value); setPageNum(0); }} options={[["__all", "全部"], ["created", "created"], ["transferring", "transferring"], ["processing", "processing"], ["ready", "ready"], ["failed", "failed"]]} /><ListSelectFilter label="登记" value={registration || "__all"} onValueChange={(value) => { setRegistration(value === "__all" ? "" : value); setPageNum(0); }} options={[["__all", "全部"], ["pending", "pending"], ["registered", "registered"], ["failed", "failed"]]} /><Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新任务制品" onClick={() => void query.refetch()} disabled={query.isFetching}><RefreshCw className={query.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>刷新任务制品</TooltipContent></Tooltip></ListToolbar><ListTableViewport><div className="table artifact-table"><div className="table-head artifact-row"><span>序号</span><span>输出</span><span>来源</span><span>处理</span><span>登记</span><span>预览</span><span>更新时间</span><span>操作</span></div>{items.length ? items.map((artifact, index) => <div className="table-row artifact-row" key={artifact.id}><span className="table-sequence-cell">{index + 1}</span><span><strong>{artifact.output_key}</strong><small>{artifact.id} · #{artifact.sequence}</small></span><span>{artifact.producer?.name || artifact.producer_type}<small>{artifact.producer ? `${artifact.producer.type} · ${artifact.producer.status}` : artifact.producer_id}</small></span><span><StatusBadge value={artifact.processing_status} /></span><span><StatusBadge value={artifact.registration_status} /></span><span>{artifact.preview_available ? "已就绪" : "-"}</span><span>{formatDate(artifact.updated_at)}</span><span className="task-actions">{artifact.application_run_id ? <Button variant="ghost" size="icon-sm" type="button" aria-label="查看应用运行" title="查看应用运行" onClick={() => navigate(`/applications/runs/${encodeURIComponent(artifact.application_run_id || "")}`)}><MoreHorizontal /></Button> : artifact.atomic_task_id ? <Button variant="ghost" size="icon-sm" type="button" aria-label="查看原子任务" title="查看原子任务" onClick={() => navigate(`/task-center/atomic/${encodeURIComponent(artifact.atomic_task_id || "")}`)}><MoreHorizontal /></Button> : null}{permissions.canRegisterArtifacts && artifact.processing_status === "ready" && artifact.registration_status !== "registered" ? <Button variant="ghost" size="icon-sm" type="button" aria-label="登记为素材" title="登记为素材" onClick={() => setRegistering(artifact)}><Save /></Button> : null}</span></div>) : <div className="table-row task-empty-row">暂无任务制品</div>}</div></ListTableViewport><ListPagination total={total} itemCount={items.length} pageIndex={pageNum} pageSize={20} pageCount={pageCount} loading={query.isFetching} pageSizeOptions={pageSizes} onPageChange={setPageNum} onPageSizeChange={() => undefined} /></ListShell>{registering ? <ArtifactRegisterDialog artifact={registering} onClose={() => setRegistering(null)} onSaved={async (asset) => { setRegistering(null); toast.success("Artifact 已登记", asset.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.artifacts.root }); navigate(`/assets/library/${encodeURIComponent(asset.id)}`); }} /> : null}</section>;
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
    toast.success(versionId ? "已固定素材版本" : "已改为跟随当前版本", item.asset?.display_name || item.asset_id);
    await queryClient.invalidateQueries({ queryKey: ["collections", selectedId] });
  }
  async function removeItem(item: CollectionItem) {
    await unwrap(await delete_collection_item({ collection_id: item.collection_id, item_id: item.id }));
    await queryClient.invalidateQueries({ queryKey: ["collections", selectedId] });
  }

  return <section className="asset-library-page"><PageHeader title="素材库 / Collection" /><ApiErrorView error={collections.error} title="无法加载 Collection" /><div className="collection-layout"><ListShell><ListToolbar>{permissions.canManageCollections ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />新建 Collection</Button> : null}</ListToolbar><ListTableViewport><div className="table collection-table"><div className="table-head collection-row"><span>序号</span><span>名称</span><span>父级</span><span>素材数</span></div>{(collections.data?.items ?? []).map((collection, index) => <div className={`table-row collection-row ${selectedId === collection.id ? "selected" : ""}`} key={collection.id} role="button" tabIndex={0} onClick={() => setSelectedId(collection.id)}><span className="table-sequence-cell">{index + 1}</span><span><strong>{collection.name}</strong><small>{collection.id}</small></span><span>{collection.parent_collection?.name || (collection.depth ? `第 ${collection.depth + 1} 层` : "根级")}</span><span>{collection.item_count}</span></div>)}</div></ListTableViewport></ListShell><div className="collection-detail"><Card className="task-detail-section"><h3>{selectedCollection?.name || "选择 Collection"}</h3>{selectedCollection ? <div className="page-actions">{permissions.canManageCollections ? <Button type="button" onClick={() => setAddOpen(true)}><Plus />加入素材</Button> : null}<Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新 Collection" onClick={() => void detail.refetch()}><RefreshCw /></Button></TooltipTrigger><TooltipContent>刷新 Collection</TooltipContent></Tooltip></div> : null}</Card>{selectedCollection ? <Card className="task-detail-section"><h3>成员</h3><ListTableViewport><div className="table collection-item-table"><div className="table-head collection-item-row"><span>序号</span><span>素材</span><span>版本策略</span><span>角色</span><span>排序</span><span>操作</span></div>{(detail.data?.items ?? []).map((item, index) => <div className="table-row collection-item-row" key={item.id}><span className="table-sequence-cell">{index + 1}</span><span><strong>{item.asset?.display_name || item.asset_id}</strong><small>{item.asset_id}</small></span><span>{item.pinned_version ? `固定 v${item.pinned_version.version_no} · ${item.pinned_version.status}` : item.pinned_version_id ? `固定 ${item.pinned_version_id}` : "跟随当前版本"}</span><span>{item.role || "-"}</span><span>{item.sort_order}</span><span className="task-actions">{permissions.canManageCollections ? <><Button variant="ghost" size="icon-sm" type="button" aria-label="上移" title="上移" onClick={() => void move(item, -1)}><ArrowUp /></Button><Button variant="ghost" size="icon-sm" type="button" aria-label="下移" title="下移" onClick={() => void move(item, 1)}><ArrowDown /></Button><Button variant="ghost" size="icon-sm" type="button" aria-label="切换固定版本" title="切换固定版本" onClick={() => void togglePinned(item)}><Save /></Button><Button variant="ghost" size="icon-sm" type="button" aria-label="移出 Collection" title="移出 Collection" onClick={() => void removeItem(item)}><Trash2 /></Button></> : null}</span></div>)}</div></ListTableViewport></Card> : null}</div></div>{createOpen ? <CollectionCreateDialog collections={collections.data?.items ?? []} onClose={() => setCreateOpen(false)} onCreated={async (collection) => { setCreateOpen(false); setSelectedId(collection.id); await queryClient.invalidateQueries({ queryKey: ["collections"] }); }} /> : null}{addOpen && selectedCollection ? <CollectionAddDialog collection={selectedCollection} onClose={() => setAddOpen(false)} onSaved={async () => { setAddOpen(false); await queryClient.invalidateQueries({ queryKey: ["collections"] }); }} /> : null}</section>;
}

export function RecycleBinPage({ permissions }: { permissions: AssetPermissions }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<UserAsset | null>(null);
  const query = useQuery({ queryKey: [...queryKeys.assets.lists, { status: "deleted" }], queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 100, status: "deleted", sort_field: "updated_at", sort_order: "desc" })) });
  async function restore(asset: UserAsset) { await unwrap(await restore_asset({ asset_id: asset.id })); toast.success("已恢复素材", asset.display_name); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }
  async function permanent() { if (!confirm) return; await unwrap(await permanently_delete_asset({ asset_id: confirm.id })); toast.success("已永久删除素材", confirm.display_name); setConfirm(null); await queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }); }
  return <section className="asset-library-page"><PageHeader title="素材库 / 回收站" /><ApiErrorView error={query.error} title="无法加载回收站" /><ListShell><ListToolbar><Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新回收站" onClick={() => void query.refetch()}><RefreshCw /></Button></TooltipTrigger><TooltipContent>刷新回收站</TooltipContent></Tooltip></ListToolbar><AssetTable assets={query.data?.items ?? []} onOpen={() => undefined} actions={(asset) => <>{permissions.canDelete ? <Button variant="ghost" size="icon-sm" type="button" aria-label={`恢复 ${asset.display_name}`} title="恢复素材" onClick={() => void restore(asset)}><RotateCcw /></Button> : null}{permissions.canDelete ? <Button variant="ghost" size="icon-sm" type="button" aria-label={`永久删除 ${asset.display_name}`} title="永久删除" onClick={() => setConfirm(asset)}><Trash2 /></Button> : null}</>} /></ListShell>{confirm ? <ConfirmDialog title="永久删除素材" description={`永久删除“${confirm.display_name}”及不再被引用的 Blob？此操作不可撤销；存在阻塞引用时服务端会拒绝。`} confirmLabel="永久删除" tone="danger" onCancel={() => setConfirm(null)} onConfirm={permanent} /> : null}</section>;
}

function AssetRowActions({ asset, permissions, onArchive, onDelete }: { asset: UserAsset; permissions: AssetPermissions; onArchive: () => void; onDelete: () => void }) {
  return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`操作素材 ${asset.display_name}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{permissions.canUpdate && asset.status === "active" ? <DropdownMenuItem onSelect={onArchive}><ArchiveRestore />归档</DropdownMenuItem> : null}<DropdownMenuSeparator />{permissions.canDelete ? <DropdownMenuItem variant="destructive" onSelect={onDelete}><Trash2 />移入回收站</DropdownMenuItem> : null}</DropdownMenuContent></DropdownMenu>;
}

const canonicalSchema = z.object({ display_name: z.string().trim().min(1, "请输入名称"), media_type: z.enum(["text", "prompt", "prompt_template"]), content: z.string().trim().min(1, "请输入内容"), description: z.string().optional(), tags: z.string().optional() });
type CanonicalValues = z.infer<typeof canonicalSchema>;

function CanonicalAssetDialog({ onClose, onCreated }: { onClose: () => void; onCreated: (asset: UserAsset) => void | Promise<void> }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  const form = useForm<CanonicalValues>({ resolver: zodResolver(canonicalSchema), defaultValues: { display_name: "", media_type: "text", content: "", description: "", tags: "" } });
  async function submit(values: CanonicalValues) { setBusy(true); setError(null); try { const result = unwrap(await create_asset({ display_name: values.display_name, description: values.description || undefined, media_type: values.media_type, canonical_content: { text: values.content }, tags: splitTags(values.tags) })); await onCreated(result.asset); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>新建文本素材</DialogTitle></DialogHeader><form className="asset-dialog-form" onSubmit={form.handleSubmit((values) => void submit(values))}><FormSection><FormGrid><FormField label="名称" required error={form.formState.errors.display_name?.message}><Input {...form.register("display_name")} /></FormField><FormField label="类型" required><Select value={form.watch("media_type")} onValueChange={(value) => form.setValue("media_type", value as CanonicalValues["media_type"])}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="text">text</SelectItem><SelectItem value="prompt">prompt</SelectItem><SelectItem value="prompt_template">prompt_template</SelectItem></SelectContent></Select></FormField><FormGridItem span="full"><FormField label="内容" required error={form.formState.errors.content?.message}><Textarea rows={10} {...form.register("content")} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="描述"><Textarea {...form.register("description")} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Tags"><Input {...form.register("tags")} placeholder="逗号分隔" /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title="创建素材失败" /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose} disabled={busy}>取消</Button><Button type="submit" disabled={busy}>{busy ? "创建中..." : "创建素材"}</Button></DialogActions></form></DialogContent></Dialog>;
}

function BatchLabelsDialog({ assetIds, onClose, onSaved }: { assetIds: string[]; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [labels, setLabels] = useState("{}"); const [tags, setTags] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null); const [result, setResult] = useState<unknown>(null);
  async function submit() { setBusy(true); setError(null); try { const response = unwrap(await batch_apply_asset_labels({ items: assetIds.map((id) => ({ id })), labels_to_upsert: parseObject(labels), tags_to_add: splitTags(tags) })); setResult(response); if (response.fail === 0) await onSaved(); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>批量设置标签</DialogTitle></DialogHeader><FormSection><FormGrid><FormGridItem span="full"><FormField label="Labels JSON"><Textarea value={labels} onChange={(event) => setLabels(event.target.value)} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Tags"><Input value={tags} onChange={(event) => setTags(event.target.value)} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title="批量设置失败" /> : null}{result ? <pre>{JSON.stringify(result, null, 2)}</pre> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose} disabled={busy}>取消</Button><Button type="button" onClick={() => void submit()} disabled={busy}>应用到 {assetIds.length} 项</Button></DialogActions></DialogContent></Dialog>;
}

function AssetMetadataDialog({ asset, onClose, onSaved }: { asset: UserAsset; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [name, setName] = useState(asset.display_name); const [description, setDescription] = useState(asset.description || ""); const [labels, setLabels] = useState(JSON.stringify(asset.labels, null, 2)); const [tags, setTags] = useState(asset.tags.join(", ")); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  async function submit() { setBusy(true); setError(null); try { const updated = unwrap(await update_asset({ asset_id: asset.id }, { display_name: name.trim(), description: description.trim() || undefined, resource_version: asset.resource_version })); await unwrap(await replace_asset_labels({ asset_id: asset.id }, { labels: parseObject(labels) })); const desired = splitTags(tags); const remove = asset.tags.filter((tag) => !desired.includes(tag)); if (desired.length) await unwrap(await add_asset_tags({ asset_id: asset.id }, { tags: desired })); await Promise.all(remove.map((tag) => delete_asset_tag({ asset_id: asset.id, tag_id: tag }))); void updated; await onSaved(); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>编辑素材元数据</DialogTitle></DialogHeader><FormSection><FormGrid><FormField label="名称" required><Input value={name} onChange={(event) => setName(event.target.value)} /></FormField><FormGridItem span="full"><FormField label="描述"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Labels"><Textarea value={labels} onChange={(event) => setLabels(event.target.value)} /></FormField></FormGridItem><FormGridItem span="full"><FormField label="Tags"><Input value={tags} onChange={(event) => setTags(event.target.value)} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title="保存失败" /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>取消</Button><Button type="button" onClick={() => void submit()} disabled={busy || !name.trim()}>保存</Button></DialogActions></DialogContent></Dialog>;
}

function ArtifactRegisterDialog({ artifact, onClose, onSaved }: { artifact: Artifact; onClose: () => void; onSaved: (asset: UserAsset) => void | Promise<void> }) {
  const [mode, setMode] = useState<"create_asset" | "append_version">("create_asset"); const [name, setName] = useState(artifact.output_key); const [assetKeyword, setAssetKeyword] = useState(""); const [selectedAsset, setSelectedAsset] = useState<UserAsset | null>(null); const [note, setNote] = useState(""); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  const assets = useQuery({ queryKey: [...queryKeys.assets.lists, "selector", assetKeyword], queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 20, keyword: assetKeyword || undefined, status: "active" })), enabled: mode === "append_version" });
  async function submit() { setBusy(true); setError(null); try { const response = unwrap(await register_artifact({ artifact_id: artifact.id }, mode === "create_asset" ? { mode, name: name.trim(), profile_version: artifact.processing_profile_version } : { mode, asset_id: selectedAsset?.id, version_note: note || undefined, profile_version: artifact.processing_profile_version })); await onSaved(response.asset); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>登记 Artifact</DialogTitle></DialogHeader><FormSection><FormGrid><FormField label="登记方式" required><Select value={mode} onValueChange={(value) => setMode(value as typeof mode)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="create_asset">创建新素材</SelectItem><SelectItem value="append_version">追加已有素材版本</SelectItem></SelectContent></Select></FormField>{mode === "create_asset" ? <FormField label="素材名称" required><Input value={name} onChange={(event) => setName(event.target.value)} /></FormField> : <FormGridItem span="full"><FormField label="选择素材" required><Input value={assetKeyword} onChange={(event) => setAssetKeyword(event.target.value)} placeholder="搜索素材" /><div className="asset-selector-list"><AssetTable assets={assets.data?.items ?? []} mode="list" onOpen={setSelectedAsset} /></div>{selectedAsset ? <small>已选择：{selectedAsset.display_name}</small> : null}</FormField><FormField label="版本说明"><Input value={note} onChange={(event) => setNote(event.target.value)} /></FormField></FormGridItem>}</FormGrid></FormSection>{error ? <ApiErrorView error={error} title="登记失败" /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>取消</Button><Button type="button" onClick={() => void submit()} disabled={busy || (mode === "create_asset" ? !name.trim() : !selectedAsset)}>登记</Button></DialogActions></DialogContent></Dialog>;
}

function CollectionCreateDialog({ collections, onClose, onCreated }: { collections: Collection[]; onClose: () => void; onCreated: (collection: Collection) => void | Promise<void> }) {
  const [name, setName] = useState(""); const [description, setDescription] = useState(""); const [parentId, setParentId] = useState("__root"); const [color, setColor] = useState("#64748b"); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  async function submit() { setBusy(true); setError(null); try { await onCreated(unwrap(await create_collection({ name: name.trim(), description: description.trim() || undefined, parent_collection_id: parentId === "__root" ? null : parentId, color }))); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent><DialogHeader><DialogTitle>新建 Collection</DialogTitle></DialogHeader><FormSection><FormGrid><FormField label="名称" required><Input value={name} onChange={(event) => setName(event.target.value)} /></FormField><FormField label="父 Collection"><Select value={parentId} onValueChange={setParentId}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="__root">根层级</SelectItem>{collections.map((item) => <SelectItem key={item.id} value={item.id}>{item.name}</SelectItem>)}</SelectContent></Select></FormField><FormField label="颜色"><Input type="color" value={color} onChange={(event) => setColor(event.target.value)} /></FormField><FormGridItem fullWidth><FormField label="描述"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></FormField></FormGridItem></FormGrid></FormSection>{error ? <ApiErrorView error={error} title="创建 Collection 失败" /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>取消</Button><Button type="button" onClick={() => void submit()} disabled={busy || !name.trim()}>创建</Button></DialogActions></DialogContent></Dialog>;
}

function CollectionAddDialog({ collection, onClose, onSaved }: { collection: Collection; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const [keyword, setKeyword] = useState(""); const [selected, setSelected] = useState(new Set<string>()); const [pinVersion, setPinVersion] = useState(false); const [busy, setBusy] = useState(false); const [error, setError] = useState<unknown>(null);
  const assets = useQuery({ queryKey: [...queryKeys.assets.lists, "collection-selector", keyword], queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 20, keyword: keyword || undefined, status: "active" })) });
  async function submit() { setBusy(true); setError(null); try { const byId = new Map((assets.data?.items ?? []).map((item) => [item.id, item])); const response = unwrap(await add_collection_items({ collection_id: collection.id }, { items: [...selected].map((assetId, index) => ({ asset_id: assetId, pinned_version_id: pinVersion ? byId.get(assetId)?.current_version_id : null, sort_order: collection.item_count + index })) })); if (response.fail > 0) setError(new Error(`${response.fail} 项加入失败`)); else await onSaved(); } catch (err) { setError(err); } finally { setBusy(false); } }
  return <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}><DialogContent className="asset-selector-dialog"><DialogHeader><DialogTitle>加入 Collection</DialogTitle></DialogHeader><Input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索素材" /><div className="asset-selector-list"><AssetTable assets={assets.data?.items ?? []} selectedIds={selected} onSelectionChange={setSelected} onOpen={(asset) => setSelected((current) => { const next = new Set(current); if (next.has(asset.id)) next.delete(asset.id); else next.add(asset.id); return next; })} /></div><div className="form-switch-row"><span><strong>固定当前版本</strong><small>关闭时 Collection 始终跟随素材当前版本</small></span><Switch checked={pinVersion} onCheckedChange={setPinVersion} /></div>{error ? <ApiErrorView error={error} title="加入 Collection 失败" /> : null}<DialogActions><Button variant="outline" type="button" onClick={onClose}>取消</Button><Button type="button" onClick={() => void submit()} disabled={busy || selected.size === 0}>加入 {selected.size} 项</Button></DialogActions></DialogContent></Dialog>;
}

function VersionTable({ detail, canUpdate, onSetCurrent }: { detail: AssetDetail; canUpdate: boolean; onSetCurrent: (versionId: string) => void }) { return <Card className="task-detail-section"><h3>版本历史</h3><ListTableViewport><div className="table asset-version-table"><div className="table-head asset-version-row"><span>序号</span><span>版本</span><span>状态</span><span>来源</span><span>处理计数</span><span>创建时间</span><span>操作</span></div>{detail.versions.map((version, index) => <div className="table-row asset-version-row" key={version.id}><span className="table-sequence-cell">{index + 1}</span><span>v{version.version_no}<small>{version.id}</small></span><span><StatusBadge value={version.status} /></span><span>{version.source_type}</span><span>{version.completed_count}/{version.expected_count} · 失败 {version.failed_count}</span><span>{formatDate(version.created_at)}</span><span>{version.id === detail.asset.current_version_id ? "当前" : canUpdate ? <Button variant="link" size="xs" type="button" onClick={() => onSetCurrent(version.id)}>设为当前</Button> : "-"}</span></div>)}</div></ListTableViewport></Card>; }
function RepresentationTable({ representations }: { representations: AssetRepresentation[] }) { return <Card className="task-detail-section"><h3>Representation</h3><ListTableViewport><div className="table representation-table"><div className="table-head representation-row"><span>序号</span><span>类型</span><span>Profile</span><span>状态</span><span>格式</span><span>重试</span><span>错误</span></div>{representations.map((item, index) => <div className="table-row representation-row" key={item.id}><span className="table-sequence-cell">{index + 1}</span><span>{item.representation_type}<small>{item.id}</small></span><span>{item.profile} · v{item.profile_version}</span><span><StatusBadge value={item.status} /></span><span>{item.mime_type || item.format || "-"}</span><span>{item.retry_count}</span><span>{item.error_code || "-"}</span></div>)}</div></ListTableViewport></Card>; }
function AssetPreview({ asset, accessUrl }: { asset: UserAsset; accessUrl?: string }) { if (!accessUrl) return <div className="asset-preview-empty">暂无可用 Representation</div>; if (asset.media_type === "image") return <img className="asset-detail-preview" src={accessUrl} alt={asset.display_name} />; if (asset.media_type === "video") return <video className="asset-detail-preview" controls src={accessUrl} />; if (asset.media_type === "audio") return <audio controls src={accessUrl} />; if (asset.media_type === "pdf" || asset.media_type === "document") return <iframe className="asset-detail-document" src={accessUrl} title={asset.display_name} />; return <div className="asset-preview-download"><Button type="button" onClick={() => triggerDownload(accessUrl, asset.display_name)}><Download />下载内容</Button></div>; }
function SimpleDataTable({ title, items }: { title: string; items: unknown[] }) { return <Card className="task-detail-section"><h3>{title}</h3>{items.length ? <pre>{JSON.stringify(items, null, 2)}</pre> : <div className="task-empty-row">暂无数据</div>}</Card>; }
function AssetDetailField({ label, value }: { label: string; value: ReactNode }) { return <div className="task-detail-item"><span>{label}</span><strong>{value}</strong></div>; }
function FormField({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) { return <div className="form-field"><Label>{label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className="form-error">{error}</span> : null}</div>; }
function selectPreviewRepresentation(items: AssetRepresentation[]) { return ["preview", "thumbnail", "playback", "original"].map((type) => items.find((item) => item.representation_type === type && item.status === "ready")).find(Boolean); }
function unwrap<T>(value: T | BusinessError): T { if (value && typeof value === "object" && "code" in value) throw new Error((value as BusinessError).messages?.["zh-CN"] || (value as BusinessError).message); return value as T; }
function parseObject(value: string) { const parsed = JSON.parse(value || "{}"); if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Labels 必须是 JSON object"); return parsed as Record<string, unknown>; }
function splitTags(value?: string) { return [...new Set((value || "").split(",").map((item) => item.trim()).filter(Boolean))]; }
function formatDate(value: string) { return new Date(value).toLocaleString(); }
function formatBytes(value: number) { if (value < 1024) return `${value} B`; if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`; if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`; return `${(value / 1024 ** 3).toFixed(1)} GB`; }
function triggerDownload(url: string, name: string) { const link = document.createElement("a"); link.href = url; link.download = name; link.rel = "noopener"; link.click(); }
