import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  Background,
  BackgroundVariant,
  Controls,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Boxes, Database, GitBranch, HardDrive, Link2, LockKeyhole, Network } from "lucide-react";

import {
  get_asset_blob,
  get_asset_lineage,
  get_storage_backend,
  list_asset_references,
  list_asset_usages,
  type AssetBlobDetail,
  type AssetDetail,
  type AssetReference,
  type AssetRepresentation,
  type AssetUsage,
  type BusinessError,
  type StorageBackend,
} from "../../shared/api/generated/asset-library-client";
import {
  formatDateTime,
  getAssetMediaTypeLabel,
  getAssetSourceTypeLabel,
  getAssetRepresentationTypeLabel,
  getAssetVersionSourceTypeLabel,
  getLocalizedErrorMessage,
  getStatusLabel,
  translate as i18nText,
} from "@/i18n";
import { Button } from "./button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "./dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

interface AssetStructureViewProps {
  detail: AssetDetail;
  canReadReferences: boolean;
  canReadRepresentations: boolean;
  canReadStorage: boolean;
}

type StructureTab = "hierarchy" | "lineage" | "references";
type StructureNodeData = Record<string, unknown> & {
  label: string;
  caption?: string;
  kind: "asset" | "version" | "representation" | "blob" | "backend" | "reference" | "usage" | "locked";
  record?: unknown;
  representation?: AssetRepresentation;
};
type StructureNode = Node<StructureNodeData, "assetStructure">;

export function AssetStructureView({ detail, canReadReferences, canReadRepresentations, canReadStorage }: AssetStructureViewProps) {
  const [activeTab, setActiveTab] = useState<StructureTab>("hierarchy");
  const [selectedNode, setSelectedNode] = useState<StructureNode>();

  const lineage = useQuery({
    queryKey: ["assets", detail.asset.id, "lineage"],
    queryFn: ({ signal }) => get_asset_lineage({ asset_id: detail.asset.id }, { signal }).then(unwrap),
    enabled: canReadReferences && activeTab === "lineage",
  });
  const references = useQuery({
    queryKey: ["assets", detail.asset.id, "references"],
    queryFn: ({ signal }) => list_asset_references({ asset_id: detail.asset.id, page_num: 0, page_size: 100 }, { signal }).then(unwrap),
    enabled: canReadReferences && activeTab === "references",
  });
  const usages = useQuery({
    queryKey: ["assets", detail.asset.id, "usages"],
    queryFn: ({ signal }) => list_asset_usages({ asset_id: detail.asset.id, page_num: 0, page_size: 100 }, { signal }).then(unwrap),
    enabled: canReadReferences && activeTab === "references",
  });

  const selectedRepresentation = selectedNode?.data.representation;
  const blob = useQuery({
    queryKey: ["asset-blobs", selectedRepresentation?.blob_id],
    queryFn: ({ signal }) => get_asset_blob({ blob_id: selectedRepresentation?.blob_id || "" }, { signal }).then(unwrap),
    enabled: Boolean(canReadStorage && selectedRepresentation?.blob_id && (selectedNode?.data.kind === "blob" || selectedNode?.data.kind === "backend")),
  });
  const backend = useQuery({
    queryKey: ["asset-storage-backends", blob.data?.storage_backend_id],
    queryFn: ({ signal }) => get_storage_backend({ backend_id: blob.data?.storage_backend_id || "" }, { signal }).then(unwrap),
    enabled: Boolean(canReadStorage && selectedNode?.data.kind === "backend" && blob.data?.storage_backend_id),
  });

  const hierarchyFlow = useMemo(
    () => buildHierarchyFlow(detail, canReadRepresentations, canReadStorage),
    [canReadRepresentations, canReadStorage, detail],
  );
  const lineageFlow = useMemo(
    () => buildLineageFlow(detail, lineage.data),
    [detail, lineage.data],
  );
  const referenceFlow = useMemo(
    () => buildReferenceFlow(detail, references.data?.items || [], usages.data?.items || []),
    [detail, references.data?.items, usages.data?.items],
  );

  const activeFlow = activeTab === "hierarchy" ? hierarchyFlow : activeTab === "lineage" ? lineageFlow : referenceFlow;
  const activeQuery = activeTab === "lineage" ? lineage : activeTab === "references" ? combineQueryState(references, usages) : undefined;
  const permissionBlocked = activeTab !== "hierarchy" && !canReadReferences;

  return (
    <section className="asset-structure-view" aria-label={i18nText("workspace.structureView", {}, "asset-library")}>
      <div className="asset-structure-header">
        <span><Network />{i18nText("workspace.assetStructure", {}, "asset-library")}</span>
        <Tabs value={activeTab} onValueChange={(value) => { setActiveTab(value as StructureTab); setSelectedNode(undefined); }}>
          <TabsList>
            <TabsTrigger value="hierarchy" onClick={() => setActiveTab("hierarchy")}><Boxes />{i18nText("workspace.structureHierarchy", {}, "asset-library")}</TabsTrigger>
            <TabsTrigger value="lineage" onClick={() => setActiveTab("lineage")}><GitBranch />{i18nText("workspace.lineage", {}, "asset-library")}</TabsTrigger>
            <TabsTrigger value="references" onClick={() => setActiveTab("references")}><Link2 />{i18nText("workspace.references", {}, "asset-library")}</TabsTrigger>
          </TabsList>
          <TabsContent value="hierarchy" />
          <TabsContent value="lineage" />
          <TabsContent value="references" />
        </Tabs>
      </div>

      {permissionBlocked ? (
        <StructureState icon={<LockKeyhole />} title={i18nText("workspace.referencePermissionRequired", {}, "asset-library")} />
      ) : activeQuery?.isLoading ? (
        <StructureState title={i18nText("workspace.loadingStructure", {}, "asset-library")} />
      ) : activeQuery?.error ? (
        <StructureState
          title={i18nText("workspace.structureLoadFailed", {}, "asset-library")}
          detail={getLocalizedErrorMessage(activeQuery.error)}
          action={<Button variant="outline" size="sm" type="button" onClick={() => void activeQuery.refetch()}>{i18nText("storage.retry", {}, "asset-library")}</Button>}
        />
      ) : activeFlow.nodes.length <= 1 && activeTab !== "hierarchy" ? (
        <StructureState title={activeTab === "lineage" ? i18nText("workspace.noLineage", {}, "asset-library") : i18nText("workspace.noReferences", {}, "asset-library")} />
      ) : (
        <div className="asset-structure-canvas">
          <ReactFlow<StructureNode, Edge>
            nodes={activeFlow.nodes}
            edges={activeFlow.edges}
            nodeTypes={structureNodeTypes}
            fitView
            minZoom={0.2}
            maxZoom={1.8}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable
            onNodeClick={(_, node) => setSelectedNode(node)}
            proOptions={{ hideAttribution: true }}
          >
            <Background variant={BackgroundVariant.Dots} gap={20} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>
      )}

      <StructureNodeDialog
        node={selectedNode}
        canReadStorage={canReadStorage}
        blob={blob.data}
        blobLoading={blob.isLoading}
        blobError={blob.error}
        backend={backend.data}
        backendLoading={backend.isLoading}
        backendError={backend.error}
        onClose={() => setSelectedNode(undefined)}
      />
    </section>
  );
}

function buildHierarchyFlow(detail: AssetDetail, canReadRepresentations: boolean, canReadStorage: boolean) {
  const nodes: StructureNode[] = [
    structureNode("asset", detail.asset.display_name, getAssetMediaTypeLabel(detail.asset.media_type), "asset", 0, 0, detail.asset),
  ];
  const edges: Edge[] = [];
  const versions = detail.versions.length ? detail.versions : detail.current_version ? [detail.current_version] : [];
  let versionY = 0;

  versions.forEach((version) => {
    const versionId = `version:${version.id}`;
    nodes.push(structureNode(versionId, `v${version.version_no}`, version.status, "version", 260, versionY, version));
    edges.push(structureEdge(`asset:${version.id}`, "asset", versionId));

    if (!canReadRepresentations) {
      const lockedId = `representations-locked:${version.id}`;
      nodes.push(structureNode(lockedId, i18nText("workspace.representationsRestricted", {}, "asset-library"), undefined, "locked", 520, versionY));
      edges.push(structureEdge(`version-locked:${version.id}`, versionId, lockedId));
      versionY += 180;
      return;
    }

    const representations = detail.representations.filter((item) => item.asset_version_id === version.id);
    representations.forEach((representation, representationIndex) => {
      const y = versionY + representationIndex * 112;
      const representationId = `representation:${representation.id}`;
      nodes.push(structureNode(
        representationId,
        getAssetRepresentationTypeLabel(representation.representation_type),
        representation.status,
        "representation",
        520,
        y,
        representation,
        representation,
      ));
      edges.push(structureEdge(`version-representation:${representation.id}`, versionId, representationId));

      if (!representation.blob_id) return;
      const blobId = `blob:${representation.id}`;
      const backendId = `backend:${representation.id}`;
      nodes.push(structureNode(
        blobId,
        canReadStorage ? "Blob" : i18nText("workspace.storageRestricted", {}, "asset-library"),
        canReadStorage ? undefined : i18nText("workspace.adminOnly", {}, "asset-library"),
        canReadStorage ? "blob" : "locked",
        780,
        y,
        undefined,
        representation,
      ));
      nodes.push(structureNode(
        backendId,
        canReadStorage ? i18nText("workspace.storageBackend", {}, "asset-library") : i18nText("workspace.storageBackendRestricted", {}, "asset-library"),
        canReadStorage ? undefined : i18nText("workspace.adminOnly", {}, "asset-library"),
        canReadStorage ? "backend" : "locked",
        1040,
        y,
        undefined,
        representation,
      ));
      edges.push(structureEdge(`representation-blob:${representation.id}`, representationId, blobId));
      edges.push(structureEdge(`blob-backend:${representation.id}`, blobId, backendId));
    });
    versionY += Math.max(180, representations.length * 112 + 40);
  });

  return { nodes, edges };
}

function buildLineageFlow(detail: AssetDetail, lineage?: { nodes: typeof detail.asset[]; edges: Array<{ id: string; source_asset_id: string; target_asset_id: string; relation_type: string }> }) {
  if (!lineage?.nodes.length) return { nodes: [structureNode("asset", detail.asset.display_name, undefined, "asset", 0, 0, detail.asset)], edges: [] };
  const nodes = lineage.nodes.map((asset, index) => structureNode(`lineage:${asset.id}`, asset.display_name, getAssetMediaTypeLabel(asset.media_type), "asset", 0, index * 180, asset));
  const edges = lineage.edges.map((edge) => ({
    ...structureEdge(`lineage-edge:${edge.id}`, `lineage:${edge.source_asset_id}`, `lineage:${edge.target_asset_id}`),
    label: edge.relation_type,
  }));
  return { nodes, edges };
}

function buildReferenceFlow(detail: AssetDetail, references: AssetReference[], usages: AssetUsage[]) {
  const nodes: StructureNode[] = [structureNode("asset", detail.asset.display_name, undefined, "asset", 420, 160, detail.asset)];
  const edges: Edge[] = [];
  const referencedSources = new Set<string>();

  references.forEach((reference, index) => {
    const id = `reference:${reference.id}`;
    referencedSources.add(referenceSourceKey(reference));
    nodes.push(structureNode(
      id,
      getReferenceSourceLabel(reference.source_type, reference.source_label),
      getReferenceCaption(reference.source_type, reference.source_label, reference.version_policy),
      "reference",
      0,
      index * 120,
      reference,
    ));
    edges.push(structureEdge(`reference-edge:${reference.id}`, id, "asset"));
  });
  usages.filter((usage) => !referencedSources.has(referenceSourceKey(usage))).forEach((usage, index) => {
    const id = `usage:${usage.source_type}:${usage.source_id}:${index}`;
    nodes.push(structureNode(
      id,
      getReferenceSourceLabel(usage.source_type, usage.source_label),
      getUsageCaption(usage.source_type, usage.source_label),
      "usage",
      840,
      index * 120,
      usage,
    ));
    edges.push(structureEdge(`usage-edge:${usage.source_type}:${usage.source_id}:${index}`, "asset", id));
  });

  return { nodes, edges };
}

function referenceSourceKey(value: Pick<AssetReference, "source_type" | "source_id"> | Pick<AssetUsage, "source_type" | "source_id">) {
  return `${value.source_type}:${value.source_id}`;
}

function getReferenceSourceLabel(sourceType: string, sourceLabel?: string) {
  return isGenericReferenceLabel(sourceLabel)
    ? getReferenceSourceTypeLabel(sourceType)
    : sourceLabel || getReferenceSourceTypeLabel(sourceType);
}

function getReferenceCaption(sourceType: string, sourceLabel?: string, versionPolicy?: AssetReference["version_policy"]) {
  const parts = [
    isGenericReferenceLabel(sourceLabel)
      ? i18nText("workspace.referenceDetails.outputField", { name: sourceLabel }, "asset-library")
      : sourceLabel ? getReferenceSourceTypeLabel(sourceType) : undefined,
    versionPolicy ? i18nText(`workspace.nodeDetails.${versionPolicy}`, {}, "asset-library") : undefined,
  ];
  return parts.filter(Boolean).join(" · ");
}

function getUsageCaption(sourceType: string, sourceLabel?: string) {
  return isGenericReferenceLabel(sourceLabel)
    ? i18nText("workspace.referenceDetails.usagePosition", { name: sourceLabel }, "asset-library")
    : getReferenceSourceTypeLabel(sourceType);
}

function getReferenceSourceTypeLabel(sourceType: string) {
  return i18nText(`workspace.referenceDetails.sourceTypes.${sourceType || "unknown"}`, {}, "asset-library");
}

function isGenericReferenceLabel(value?: string) {
  return Boolean(value && /^(image|images|output|outputs|result|results|file|files|video|videos|audio|audios)$/i.test(value.trim()));
}

function structureNode(id: string, label: string, caption: string | undefined, kind: StructureNodeData["kind"], x: number, y: number, record?: unknown, representation?: AssetRepresentation): StructureNode {
  return {
    id,
    type: "assetStructure",
    position: { x, y },
    className: `asset-structure-node asset-structure-node-${kind}`,
    data: { label, caption, kind, record, representation },
  };
}

function structureEdge(id: string, source: string, target: string): Edge {
  return {
    id,
    source,
    target,
    type: "smoothstep",
    markerEnd: { type: MarkerType.ArrowClosed },
  };
}

function StructureNodeDialog({ node, canReadStorage, blob, blobLoading, blobError, backend, backendLoading, backendError, onClose }: {
  node?: StructureNode;
  canReadStorage: boolean;
  blob?: AssetBlobDetail;
  blobLoading: boolean;
  blobError: unknown;
  backend?: StorageBackend;
  backendLoading: boolean;
  backendError: unknown;
  onClose: () => void;
}) {
  if (!node) return null;
  const kind = node.data.kind;
  const storageRecord = kind === "blob" ? blob : kind === "backend" ? backend : undefined;
  const storageLoading = kind === "blob" ? blobLoading : kind === "backend" ? backendLoading || blobLoading : false;
  const storageError = kind === "blob" ? blobError : kind === "backend" ? backendError || blobError : undefined;
  const record = storageRecord || node.data.record;

  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="asset-structure-dialog">
        <DialogHeader>
          <DialogTitle>{node.data.label}</DialogTitle>
        </DialogHeader>
        {kind === "locked" || ((kind === "blob" || kind === "backend") && !canReadStorage) ? (
          <StructureState icon={<LockKeyhole />} title={i18nText("workspace.storagePermissionRequired", {}, "asset-library")} />
        ) : storageLoading ? (
          <StructureState title={i18nText("storage.loading", {}, "asset-library")} />
        ) : storageError ? (
          <StructureState title={getLocalizedErrorMessage(storageError)} />
        ) : record ? (
          <StructureRecord kind={kind} value={record} />
        ) : (
          <StructureState title={i18nText("workspace.noNodeDetails", {}, "asset-library")} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function StructureRecord({ kind, value }: { kind: StructureNodeData["kind"]; value: unknown }) {
  const fields = getStructureRecordFields(kind, value);
  return (
    <dl className="asset-structure-record">
      {fields.map((field) => (
        <div key={field.label}>
          <dt>{field.label}</dt>
          <dd>{field.truncate && typeof field.value === "string" ? <OverflowTooltip value={field.value} /> : field.value}</dd>
        </div>
      ))}
    </dl>
  );
}

function StructureFlowNode({ data }: NodeProps<StructureNode>) {
  const Icon = data.kind === "asset"
    ? Boxes
    : data.kind === "version"
      ? GitBranch
      : data.kind === "backend"
        ? HardDrive
        : data.kind === "reference" || data.kind === "usage"
          ? Link2
          : data.kind === "locked"
            ? LockKeyhole
            : Database;
  return (
    <div className="asset-structure-node-content">
      <Handle type="target" position={Position.Left} />
      <span><Icon aria-hidden="true" /><OverflowTooltip value={data.label} as="strong" /></span>
      {data.caption ? <small>{data.caption}</small> : null}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const structureNodeTypes: NodeTypes = { assetStructure: StructureFlowNode };

function StructureState({ icon, title, detail, action }: { icon?: React.ReactNode; title: string; detail?: string; action?: React.ReactNode }) {
  return (
    <div className="asset-structure-state">
      {icon}
      <strong>{title}</strong>
      {detail ? <span>{detail}</span> : null}
      {action}
    </div>
  );
}

function combineQueryState(first: { isLoading: boolean; error: unknown; refetch: () => unknown }, second: { isLoading: boolean; error: unknown; refetch: () => unknown }) {
  return {
    isLoading: first.isLoading || second.isLoading,
    error: first.error || second.error,
    refetch: () => { void first.refetch(); void second.refetch(); },
  };
}

function getStructureRecordFields(kind: StructureNodeData["kind"], value: unknown): Array<{ label: string; value: React.ReactNode; truncate?: boolean }> {
  const record = value as Record<string, unknown>;
  const text = (key: string) => i18nText(`workspace.nodeDetails.${key}`, {}, "asset-library");
  const field = (key: string, fieldValue: unknown, truncate = false) => ({
    label: text(key),
    value: typeof fieldValue === "string" || typeof fieldValue === "number" ? fieldValue : "-",
    truncate,
  });
  const date = (fieldValue: unknown) => typeof fieldValue === "string" ? formatDateTime(fieldValue) : "-";
  const yesNo = (fieldValue: unknown) => i18nText(fieldValue ? "storage.yes" : "storage.no", {}, "asset-library");

  switch (kind) {
    case "asset":
      return [
        field("name", record.display_name, true),
        field("mediaType", getAssetMediaTypeLabel(String(record.media_type ?? ""))),
        field("status", getStatusLabel(String(record.status ?? ""))),
        field("source", getAssetSourceTypeLabel(String(record.source_type ?? ""))),
        field("size", formatBytes(Number(record.size_bytes) || 0)),
        field("createdAt", date(record.created_at)),
        field("updatedAt", date(record.updated_at)),
      ];
    case "version":
      return [
        field("version", `v${record.version_no ?? "-"}`),
        field("status", getStatusLabel(String(record.status ?? ""))),
        field("source", getAssetVersionSourceTypeLabel(String(record.source_type ?? ""))),
        field("profileVersion", record.profile_version),
        field("progress", `${record.completed_count ?? 0} / ${record.expected_count ?? 0}`),
        field("failedCount", record.failed_count ?? 0),
        field("note", record.version_note || "-"),
        field("createdAt", date(record.created_at)),
        field("updatedAt", date(record.updated_at)),
      ];
    case "representation":
      return [
        field("representationType", getAssetRepresentationTypeLabel(String(record.representation_type ?? ""))),
        field("status", getStatusLabel(String(record.status ?? ""))),
        field("format", record.format || "-"),
        field("mimeType", record.mime_type || "-"),
        field("profile", record.profile || "-"),
        field("profileVersion", record.profile_version || "-"),
        field("required", yesNo(record.required)),
        field("retryCount", record.retry_count ?? 0),
        field("error", record.error_detail || record.error_code || "-"),
        field("createdAt", date(record.created_at)),
        field("updatedAt", date(record.updated_at)),
      ];
    case "blob":
      return [
        field("name", record.name || "-", true),
        field("status", getStatusLabel(String(record.status ?? ""))),
        field("mimeType", record.mime_type || "-"),
        field("size", formatBytes(Number(record.size_bytes) || 0)),
        field("description", record.description || "-"),
        field("createdAt", date(record.created_at)),
        field("updatedAt", date(record.updated_at)),
      ];
    case "backend":
      return [
        field("name", record.name || "-", true),
        field("type", getStorageBackendTypeLabel(record.type)),
        field("description", record.description || "-"),
        field("enabled", yesNo(record.enabled)),
        field("readonly", yesNo(record.readonly)),
        field("quota", Number(record.quota) > 0 ? formatBytes(Number(record.quota)) : i18nText("storage.unlimited", {}, "asset-library")),
        field("createdAt", date(record.created_at)),
        field("updatedAt", date(record.updated_at)),
      ];
    case "reference":
      return [
        field("outputField", record.source_label || "-", true),
        field("sourceType", getReferenceSourceTypeLabel(String(record.source_type ?? "unknown"))),
        field("versionPolicy", text(String(record.version_policy ?? "unknown"))),
        field("createdAt", date(record.created_at)),
      ];
    case "usage":
      return [
        field("usagePosition", record.source_label || "-", true),
        field("sourceType", getReferenceSourceTypeLabel(String(record.source_type ?? "unknown"))),
      ];
    default:
      return [];
  }
}

function OverflowTooltip({ value, as = "span" }: { value: string; as?: "span" | "strong" }) {
  const Trigger = as;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Trigger className="asset-structure-truncated" tabIndex={0}>{value}</Trigger>
      </TooltipTrigger>
      <TooltipContent>{value}</TooltipContent>
    </Tooltip>
  );
}

function getStorageBackendTypeLabel(value: unknown) {
  const type = typeof value === "string" ? value : "unknown";
  return i18nText(`storageBackendTypes.${type}`, {}, "asset-library");
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
