import { zodResolver } from "@hookform/resolvers/zod";
import { AlertCircle, ChevronDown, ChevronRight, ChevronsDownUp, ChevronsUpDown, CornerUpLeft, Eye, Folder, FolderPlus, Pencil, Plus, RefreshCw, Trash2, X } from "lucide-react";
import { useEffect, useMemo, useState, type CSSProperties, type DragEvent, type KeyboardEvent } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { Collection, UserAsset } from "../../shared/api/generated/asset-library-client";
import { formatDateTime, getAssetMediaTypeLabel, translate as i18nText } from "@/i18n";
import { cn } from "@/lib/utils";
import { AssetHoverPreview } from "./asset-hover-preview";
import type { AssetViewMode } from "./asset-workspace-state";
import { Button } from "./button";
import { ContextMenu, ContextMenuContent, ContextMenuItem, ContextMenuSeparator, ContextMenuTrigger } from "./context-menu";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { FormGrid, FormGridItem, FormSection } from "./form-layout";
import { Input } from "./input";
import { Label } from "./label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Textarea } from "./textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { buildCollectionTree, getCollectionPath, type CollectionTreeNode } from "./collection-workspace-state";

export function CollectionFolderBrowser({
  collections,
  allCollections,
  mode,
  root = false,
  canManage,
  onOpen,
  onCreateChild,
  onRename,
  onDelete
}: {
  collections: Collection[];
  allCollections: Collection[];
  mode: AssetViewMode;
  root?: boolean;
  canManage: boolean;
  onOpen: (collection: Collection) => void;
  onCreateChild: (collection: Collection) => void;
  onRename: (collection: Collection) => void;
  onDelete: (collection: Collection) => void;
}) {
  const childCount = (id: string) => allCollections.filter((collection) => collection.parent_collection_id === id).length;
  return (
    <div className={cn(root ? "collection-root-grid" : "collection-folder-grid", !root && `collection-folder-grid-${mode}`)}>
      {collections.map((collection, index) => (
        <ContextMenu key={collection.id}>
          <ContextMenuTrigger asChild>
            <article
              className={cn("collection-folder-card", root && "collection-root-card", !root && `collection-folder-card-${mode}`)}
              data-collection-id={collection.id}
              role="button"
              tabIndex={0}
              onDoubleClick={() => onOpen(collection)}
              onKeyDown={(event: KeyboardEvent<HTMLElement>) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onOpen(collection); } }}
            >
              {mode === "list" && !root ? <>
                <span className="collection-folder-selection-spacer" aria-hidden="true" />
                <span className="table-sequence-cell">{index + 1}</span>
                <span className="collection-folder-list-identity">
                  <span className="collection-folder-icon" style={{ "--collection-color": collection.color || "var(--muted-strong)" } as CSSProperties}><Folder aria-hidden="true" /></span>
                  <span className="collection-folder-copy">
                    <strong title={collection.name}>{collection.name}</strong>
                    <small>{i18nText("collections.childAndAssetCount", { children: childCount(collection.id), assets: collection.item_count }, "asset-library")}</small>
                  </span>
                </span>
                <span>{formatDateTime(collection.updated_at)}</span>
                <span>-</span>
              </> : <>
                <span className="collection-folder-icon" style={{ "--collection-color": collection.color || "var(--muted-strong)" } as CSSProperties}><Folder aria-hidden="true" /></span>
                <span className="collection-folder-copy">
                  <strong title={collection.name}>{collection.name}</strong>
                  <small>{i18nText("collections.childAndAssetCount", { children: childCount(collection.id), assets: collection.item_count }, "asset-library")}</small>
                </span>
              </>}
            </article>
          </ContextMenuTrigger>
          <ContextMenuContent>
            <CollectionContextMenuItems collection={collection} canManage={canManage} onOpen={onOpen} onCreateChild={onCreateChild} onRename={onRename} onDelete={onDelete} />
          </ContextMenuContent>
        </ContextMenu>
      ))}
    </div>
  );
}

export function CollectionContextMenuItems({
  collection,
  canManage,
  onOpen,
  onCreateChild,
  onRename,
  onDelete
}: {
  collection: Collection;
  canManage: boolean;
  onOpen: (collection: Collection) => void;
  onCreateChild: (collection: Collection) => void;
  onRename: (collection: Collection) => void;
  onDelete: (collection: Collection) => void;
}) {
  return (
    <>
      <ContextMenuItem onSelect={() => onOpen(collection)}><Eye />{i18nText("collections.open", {}, "asset-library")}</ContextMenuItem>
      {canManage ? <ContextMenuItem onSelect={() => onCreateChild(collection)}><FolderPlus />{i18nText("collections.createChild", {}, "asset-library")}</ContextMenuItem> : null}
      {canManage ? <ContextMenuItem onSelect={() => onRename(collection)}><Pencil />{i18nText("collections.rename", {}, "asset-library")}</ContextMenuItem> : null}
      {canManage ? <><ContextMenuSeparator /><ContextMenuItem variant="destructive" onSelect={() => onDelete(collection)}><Trash2 />{i18nText("collections.delete", {}, "asset-library")}</ContextMenuItem></> : null}
    </>
  );
}

export function AssetQuickDetailPanel({ asset, canReadContent, onClose, onOpenDetails }: { asset: UserAsset; canReadContent: boolean; onClose: () => void; onOpenDetails: (asset: UserAsset) => void }) {
  return (
    <aside className="collection-asset-detail" aria-label={i18nText("collections.quickDetails", {}, "asset-library")}>
      <header>
        <div><strong>{asset.display_name}</strong><small>{getAssetMediaTypeLabel(asset.media_type)}</small></div>
        <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={i18nText("collections.closeDetails", {}, "asset-library")} onClick={onClose}><X /></Button></TooltipTrigger><TooltipContent>{i18nText("collections.closeDetails", {}, "asset-library")}</TooltipContent></Tooltip>
      </header>
      <div className="collection-asset-detail-preview">
        <AssetHoverPreview asset={asset} open allowControlledPreview={canReadContent} onAspectRatioChange={() => undefined} />
      </div>
      <dl>
        <div><dt>{i18nText("auto.9a60dc99e3e6", {}, "asset-library")}</dt><dd>{asset.format || "-"}</dd></div>
        <div><dt>{i18nText("auto.d7b4df1af76d", {}, "asset-library")}</dt><dd>{formatBytes(asset.size_bytes)}</dd></div>
        <div><dt>{i18nText("auto.7d61a062b387", {}, "asset-library")}</dt><dd>{asset.width && asset.height ? `${asset.width} × ${asset.height}` : "-"}</dd></div>
        <div><dt>{i18nText("auto.e1f31660a02b", {}, "asset-library")}</dt><dd>{formatDateTime(asset.updated_at)}</dd></div>
      </dl>
      <footer><Button type="button" onClick={() => onOpenDetails(asset)}>{i18nText("workspace.fullDetails", {}, "asset-library")}</Button></footer>
    </aside>
  );
}

const collectionSchema = z.object({
  name: z.string().trim().min(1, i18nText("validation.nameRequired", {}, "asset-library")).max(255),
  description: z.string().max(2000).optional(),
  parentId: z.string(),
  color: z.string().max(64)
});
export type CollectionFormValues = z.infer<typeof collectionSchema>;

export function CollectionFormDialog({
  title,
  collections,
  initial,
  lockParent = false,
  busy,
  error,
  onClose,
  onSubmit
}: {
  title: string;
  collections: Collection[];
  initial: CollectionFormValues;
  lockParent?: boolean;
  busy: boolean;
  error?: unknown;
  onClose: () => void;
  onSubmit: (values: CollectionFormValues) => void | Promise<void>;
}) {
  const form = useForm<CollectionFormValues>({ resolver: zodResolver(collectionSchema), defaultValues: initial });
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent variant="panel" className="overflow-auto">
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        <form className="asset-dialog-form" onSubmit={form.handleSubmit((values) => void onSubmit(values))}>
          <FormSection>
            <FormGrid>
              <div className="form-field">
                <Label htmlFor="collection-name">{i18nText("auto.9047aa74e9b6", {}, "asset-library")}<span className="required-mark" aria-hidden="true">*</span></Label>
                <Input id="collection-name" autoFocus maxLength={255} {...form.register("name")} />
                {form.formState.errors.name?.message ? <small className="field-error">{form.formState.errors.name.message}</small> : null}
              </div>
              <div className="form-field">
                <Label>{i18nText("auto.039a4361ceb5", {}, "asset-library")}</Label>
                <Select disabled={lockParent} value={form.watch("parentId")} onValueChange={(value) => form.setValue("parentId", value, { shouldDirty: true })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__root">{i18nText("auto.61a007bc0f2e", {}, "asset-library")}</SelectItem>
                    {collections.map((collection) => <SelectItem key={collection.id} value={collection.id}>{collection.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="form-field">
                <Label htmlFor="collection-color">{i18nText("auto.54da9d1daa4b", {}, "asset-library")}</Label>
                <Input id="collection-color" type="color" {...form.register("color")} />
              </div>
              <FormGridItem span="full">
                <div className="form-field">
                  <Label htmlFor="collection-description">{i18nText("auto.e3e99d16e7b9", {}, "asset-library")}</Label>
                  <Textarea id="collection-description" maxLength={2000} {...form.register("description")} />
                </div>
              </FormGridItem>
            </FormGrid>
          </FormSection>
          {error ? <div className="dialog-inline-error" role="alert">{String(error instanceof Error ? error.message : error)}</div> : null}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose} disabled={busy}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button>
            <Button type="submit" disabled={busy}>{i18nText("auto.7fda6fb4084b", {}, "asset-library")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function CollectionTreeDialog({
  open,
  collections,
  currentId,
  canManage,
  onOpenChange,
  onNavigate,
  onCreateChild,
  onRename,
  onDelete,
  onReparent
}: {
  open: boolean;
  collections: Collection[];
  currentId?: string;
  canManage: boolean;
  onOpenChange: (open: boolean) => void;
  onNavigate: (collection: Collection) => void;
  onCreateChild: (collection: Collection) => void;
  onRename: (collection: Collection) => void;
  onDelete: (collection: Collection) => void;
  onReparent: (collection: Collection, parentId: string | null) => void | Promise<void>;
}) {
  const tree = useMemo(() => buildCollectionTree(collections), [collections]);
  const currentPathIds = useMemo(() => currentId ? getCollectionPath(collections, currentId).map((collection) => collection.id) : [], [collections, currentId]);
  const [expanded, setExpanded] = useState<Set<string>>(new Set(currentPathIds));
  const [draggedId, setDraggedId] = useState<string>();
  const allIds = useMemo(() => collections.map((collection) => collection.id), [collections]);
  useEffect(() => {
    if (!open) return;
    setExpanded((value) => new Set([...value, ...currentPathIds]));
  }, [currentPathIds, open]);
  const expandAll = () => setExpanded(new Set(allIds));
  const collapseAll = () => setExpanded(new Set());
  const renderNode = (node: CollectionTreeNode) => {
    const isExpanded = expanded.has(node.collection.id);
    return (
      <div className="collection-tree-node" key={node.collection.id}>
        <div
          className={cn("collection-tree-row", currentId === node.collection.id && "active")}
          draggable={canManage}
          onDragStart={(event) => { setDraggedId(node.collection.id); event.dataTransfer.effectAllowed = "move"; }}
          onDragEnd={() => setDraggedId(undefined)}
          onDragOver={(event) => { if (canManage && draggedId && draggedId !== node.collection.id) event.preventDefault(); }}
          onDrop={(event) => { event.preventDefault(); const dragged = collections.find((collection) => collection.id === draggedId); if (dragged) void onReparent(dragged, node.collection.id); setDraggedId(undefined); }}
        >
          <Button variant="ghost" size="icon-xs" disabled={!node.children.length} aria-label={isExpanded ? i18nText("collections.collapseNode", { name: node.collection.name }, "asset-library") : i18nText("collections.expandNode", { name: node.collection.name }, "asset-library")} onClick={() => setExpanded((value) => { const next = new Set(value); if (next.has(node.collection.id)) next.delete(node.collection.id); else next.add(node.collection.id); return next; })}>
            {isExpanded ? <ChevronDown /> : <ChevronRight />}
          </Button>
          <button type="button" className="collection-tree-name" onClick={() => { onNavigate(node.collection); onOpenChange(false); }}><span style={{ "--collection-color": node.collection.color || "var(--muted-strong)" } as CSSProperties} /><strong>{node.collection.name}</strong><small>{node.collection.item_count}</small></button>
          {canManage ? <div className="collection-tree-actions">
            <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-xs" aria-label={i18nText("collections.createChild", {}, "asset-library")} onClick={() => { onOpenChange(false); onCreateChild(node.collection); }}><Plus /></Button></TooltipTrigger><TooltipContent>{i18nText("collections.createChild", {}, "asset-library")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-xs" aria-label={i18nText("collections.rename", {}, "asset-library")} onClick={() => { onOpenChange(false); onRename(node.collection); }}><Pencil /></Button></TooltipTrigger><TooltipContent>{i18nText("collections.rename", {}, "asset-library")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-xs" aria-label={i18nText("collections.delete", {}, "asset-library")} onClick={() => { onOpenChange(false); onDelete(node.collection); }}><Trash2 /></Button></TooltipTrigger><TooltipContent>{i18nText("collections.delete", {}, "asset-library")}</TooltipContent></Tooltip>
          </div> : null}
        </div>
        {isExpanded && node.children.length ? <div className="collection-tree-children">{node.children.map(renderNode)}</div> : null}
      </div>
    );
  };
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="collection-tree-dialog">
        <DialogHeader><DialogTitle>{i18nText("collections.treeTitle", {}, "asset-library")}</DialogTitle></DialogHeader>
        <div className="collection-tree-toolbar">
          <Button variant="outline" size="sm" onClick={expandAll}><ChevronsUpDown />{i18nText("collections.expandAll", {}, "asset-library")}</Button>
          <Button variant="outline" size="sm" onClick={collapseAll}><ChevronsDownUp />{i18nText("collections.collapseAll", {}, "asset-library")}</Button>
        </div>
        {canManage ? <div className="collection-tree-root-drop" onDragOver={(event: DragEvent<HTMLDivElement>) => { if (draggedId) event.preventDefault(); }} onDrop={(event) => { event.preventDefault(); const dragged = collections.find((collection) => collection.id === draggedId); if (dragged) void onReparent(dragged, null); setDraggedId(undefined); }}><CornerUpLeft />{i18nText("collections.moveToRoot", {}, "asset-library")}</div> : null}
        <div className="collection-tree-scroll">{tree.map(renderNode)}</div>
      </DialogContent>
    </Dialog>
  );
}

export function CollectionWorkspaceError({ title, onRetry }: { title: string; onRetry: () => void }) {
  return (
    <div className="collection-workspace-error" role="alert">
      <AlertCircle aria-hidden="true" />
      <strong>{title}</strong>
      <Button variant="outline" type="button" onClick={onRetry}><RefreshCw />{i18nText("auto.ce7a1de12681", {}, "asset-library")}</Button>
    </div>
  );
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}
