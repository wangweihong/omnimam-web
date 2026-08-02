import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Database, HardDrive } from "lucide-react";
import { useState } from "react";
import type { ReactNode } from "react";

import {
  get_asset_blob,
  get_asset_representation,
  get_storage_backend,
  type AssetRepresentation,
  type BusinessError
} from "../../shared/api/generated/asset-library-client";
import { formatDateTime, getAssetRepresentationTypeLabel, getLocalizedErrorMessage, translate } from "@/i18n";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

interface AssetStorageDetailsProps {
  index: number;
  representation: AssetRepresentation;
  canReadRepresentation: boolean;
  canReadStorage: boolean;
}

export function AssetStorageDetails({ index, representation, canReadRepresentation, canReadStorage }: AssetStorageDetailsProps) {
  const [expanded, setExpanded] = useState(false);
  const canInspect = canReadRepresentation || canReadStorage;
  const representationQuery = useQuery({
    queryKey: ["asset-representations", representation.id],
    queryFn: async () => unwrap(await get_asset_representation({ representation_id: representation.id })),
    enabled: expanded && canReadRepresentation
  });
  const resolvedRepresentation = representationQuery.data || representation;
  const representationReady = !canReadRepresentation || representationQuery.isSuccess;
  const blobQuery = useQuery({
    queryKey: ["asset-blobs", resolvedRepresentation.blob_id],
    queryFn: async () => unwrap(await get_asset_blob({ blob_id: resolvedRepresentation.blob_id || "" })),
    enabled: expanded && canReadStorage && representationReady && Boolean(resolvedRepresentation.blob_id)
  });
  const backendQuery = useQuery({
    queryKey: ["asset-storage-backends", blobQuery.data?.storage_backend_id],
    queryFn: async () => unwrap(await get_storage_backend({ backend_id: blobQuery.data?.storage_backend_id || "" })),
    enabled: expanded && canReadStorage && Boolean(blobQuery.data?.storage_backend_id)
  });
  const toggleLabel = translate(expanded ? "storage.collapse" : "storage.expand", undefined, "asset-library");

  return (
    <div className="asset-storage-details">
      <div className="omni-table-row representation-row">
        <span className="table-sequence-cell">{index + 1}</span>
        <span>{getAssetRepresentationTypeLabel(representation.representation_type)}<small>{representation.id}</small></span>
        <span>{representation.profile} · v{representation.profile_version}</span>
        <span><StatusBadge value={representation.status} /></span>
        <span>{representation.mime_type || representation.format || "-"}</span>
        <span>{representation.retry_count}</span>
        <span>{representation.error_code || "-"}</span>
        <span>{canInspect ? <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="ghost" size="icon-sm" type="button" aria-label={toggleLabel} aria-expanded={expanded} onClick={() => setExpanded((value) => !value)}>
              {expanded ? <ChevronDown /> : <ChevronRight />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>{toggleLabel}</TooltipContent>
        </Tooltip> : "-"}</span>
      </div>
      {expanded ? (
        <div className="asset-storage-chain">
          <StorageSection icon={<Database />} title={translate("storage.representation", undefined, "asset-library")} loading={representationQuery.isLoading} error={representationQuery.error} onRetry={() => void representationQuery.refetch()}>
            <StorageFields fields={[
              ["ID", resolvedRepresentation.id],
              [translate("storage.versionId", undefined, "asset-library"), resolvedRepresentation.asset_version_id],
              [translate("storage.blobId", undefined, "asset-library"), resolvedRepresentation.blob_id || "-"],
              [translate("storage.required", undefined, "asset-library"), formatBoolean(resolvedRepresentation.required)],
              [translate("storage.createdAt", undefined, "asset-library"), formatDateTime(resolvedRepresentation.created_at)],
              [translate("storage.updatedAt", undefined, "asset-library"), formatDateTime(resolvedRepresentation.updated_at)]
            ]} />
            <JsonField label={translate("storage.metadata", undefined, "asset-library")} value={resolvedRepresentation.metadata} />
            {resolvedRepresentation.error_detail ? <JsonField label={translate("storage.errorDetail", undefined, "asset-library")} value={resolvedRepresentation.error_detail} /> : null}
          </StorageSection>

          {canReadStorage ? (
            resolvedRepresentation.blob_id ? (
              <StorageSection icon={<Database />} title="Blob" loading={representationQuery.isLoading || blobQuery.isLoading} error={blobQuery.error} onRetry={() => void blobQuery.refetch()}>
                {blobQuery.data ? <>
                  <StorageFields fields={[
                    ["ID", blobQuery.data.id],
                    [translate("storage.name", undefined, "asset-library"), blobQuery.data.name || "-"],
                    [translate("storage.status", undefined, "asset-library"), <StatusBadge value={blobQuery.data.status} />],
                    [translate("storage.backendId", undefined, "asset-library"), blobQuery.data.storage_backend_id],
                    [translate("storage.objectKey", undefined, "asset-library"), blobQuery.data.object_key],
                    ["MIME", blobQuery.data.mime_type],
                    [translate("storage.size", undefined, "asset-library"), formatBytes(blobQuery.data.size_bytes)],
                    ["SHA256", blobQuery.data.sha256],
                    [translate("storage.createdAt", undefined, "asset-library"), formatDateTime(blobQuery.data.created_at)],
                    [translate("storage.updatedAt", undefined, "asset-library"), formatDateTime(blobQuery.data.updated_at)]
                  ]} />
                  <JsonField label={translate("storage.extend", undefined, "asset-library")} value={blobQuery.data.extend} />
                </> : null}
              </StorageSection>
            ) : <div className="asset-storage-empty">{translate("storage.noBlob", undefined, "asset-library")}</div>
          ) : null}

          {canReadStorage && blobQuery.data ? (
            <StorageSection icon={<HardDrive />} title={translate("storage.backend", undefined, "asset-library")} loading={backendQuery.isLoading} error={backendQuery.error} onRetry={() => void backendQuery.refetch()}>
              {backendQuery.data ? <>
                <StorageFields fields={[
                  ["ID", backendQuery.data.id],
                  [translate("storage.name", undefined, "asset-library"), backendQuery.data.name],
                  [translate("storage.type", undefined, "asset-library"), backendQuery.data.type],
                  [translate("storage.enabled", undefined, "asset-library"), <StatusBadge value={backendQuery.data.enabled} />],
                  [translate("storage.readonly", undefined, "asset-library"), formatBoolean(backendQuery.data.readonly)],
                  [translate("storage.root", undefined, "asset-library"), backendQuery.data.root || "-"],
                  [translate("storage.quota", undefined, "asset-library"), backendQuery.data.quota ? formatBytes(backendQuery.data.quota) : translate("storage.unlimited", undefined, "asset-library")],
                  [translate("storage.createdAt", undefined, "asset-library"), formatDateTime(backendQuery.data.created_at)],
                  [translate("storage.updatedAt", undefined, "asset-library"), formatDateTime(backendQuery.data.updated_at)]
                ]} />
                <JsonField label={translate("storage.config", undefined, "asset-library")} value={backendQuery.data.config} />
                <JsonField label={translate("storage.extend", undefined, "asset-library")} value={backendQuery.data.extend} />
              </> : null}
            </StorageSection>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function StorageSection({ icon, title, loading, error, onRetry, children }: { icon: ReactNode; title: string; loading: boolean; error: unknown; onRetry: () => void; children: ReactNode }) {
  return <section className="asset-storage-section"><header>{icon}<strong>{title}</strong></header>{loading ? <div className="asset-storage-empty">{translate("storage.loading", undefined, "asset-library")}</div> : error ? <div className="asset-storage-error"><span>{getLocalizedErrorMessage(error)}</span><Button variant="outline" size="xs" type="button" onClick={onRetry}>{translate("storage.retry", undefined, "asset-library")}</Button></div> : children}</section>;
}

function StorageFields({ fields }: { fields: Array<[string, ReactNode]> }) {
  return <dl className="asset-storage-fields">{fields.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
}

function JsonField({ label, value }: { label: string; value: unknown }) {
  if (value === undefined || value === null || (typeof value === "object" && Object.keys(value as object).length === 0)) return null;
  return <div className="asset-storage-json"><span>{label}</span><pre>{typeof value === "string" ? value : JSON.stringify(value, null, 2)}</pre></div>;
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}

function formatBoolean(value: boolean) {
  return translate(value ? "storage.yes" : "storage.no", undefined, "asset-library");
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  if (value < 1024 ** 2) return `${(value / 1024).toFixed(1)} KB`;
  if (value < 1024 ** 3) return `${(value / 1024 ** 2).toFixed(1)} MB`;
  return `${(value / 1024 ** 3).toFixed(1)} GB`;
}
