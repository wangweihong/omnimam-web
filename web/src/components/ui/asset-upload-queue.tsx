import { createSHA256, sha256 } from "hash-wasm";
import { Check, LoaderCircle, Upload, X } from "lucide-react";
import pLimit from "p-limit";
import pRetry from "p-retry";
import { forwardRef, useImperativeHandle, useRef, useState } from "react";
import {
  cancel_asset_upload,
  complete_asset_upload,
  create_asset_uploads,
  upload_asset_content,
  type AssetUploadInitResult,
  type AssetUploadSession,
  type CompleteAssetUploadResponse,
  type UploadedPart,
  type UserAsset
} from "../../shared/api/generated/asset-library-client";
import { ApiError } from "../../shared/api/client";
import { createUUID } from "../../shared/uuid";
import { Button } from "./button";

import { translate as i18nText } from "@/i18n";

type UploadStatus = "hashing" | "queued" | "uploading" | "processing" | "deduplicated" | "completed" | "cancelled" | "failed";

interface UploadEntry {
  key: string;
  file: File;
  sha256?: string;
  progress: number;
  status: UploadStatus;
  uploadId?: string;
  asset?: UserAsset;
  error?: string;
}

interface AssetUploadQueueProps {
  disabled?: boolean;
  targetAssetId?: string;
  onComplete: () => void | Promise<void>;
}

export interface AssetUploadQueueHandle {
  openPicker: () => void;
}

export interface UploadAssetFileVersionOptions {
  file: File;
  targetAssetId: string;
  profileVersion: string;
  signal?: AbortSignal;
  onProgress?: (progress: number) => void;
}

const uploadLimit = pLimit(2);

export const AssetUploadQueue = forwardRef<AssetUploadQueueHandle, AssetUploadQueueProps>(function AssetUploadQueue({ disabled, targetAssetId, onComplete }, ref) {
  const inputRef = useRef<HTMLInputElement>(null);
  const controllers = useRef(new Map<string, AbortController>());
  const [entries, setEntries] = useState<UploadEntry[]>([]);

  useImperativeHandle(ref, () => ({ openPicker: () => { if (!disabled) inputRef.current?.click(); } }), [disabled]);

  const update = (key: string, value: Partial<UploadEntry>) => setEntries((current) => current.map((entry) => entry.key === key ? { ...entry, ...value } : entry));

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const additions: UploadEntry[] = Array.from(files).map((file) => ({ key: createUUID(), file, progress: 0, status: "hashing" }));
    setEntries((current) => [...additions, ...current]);
    const hashed: Array<(UploadEntry & { sha256: string }) | null> = await Promise.all(additions.map((entry) => uploadLimit(async (): Promise<(UploadEntry & { sha256: string }) | null> => {
      try {
        const digest = await hashFile(entry.file, (progress) => update(entry.key, { progress: Math.round(progress * 10) }));
        if (controllers.current.get(entry.key)?.signal.aborted) return null;
        update(entry.key, { sha256: digest, progress: 10, status: "queued" });
        return { ...entry, sha256: digest };
      } catch (error) {
        update(entry.key, { status: "failed", error: errorMessage(error) });
        return null;
      }
    })));
    const ready = hashed.filter((entry): entry is UploadEntry & { sha256: string } => entry !== null);
    if (!ready.length) return;

    try {
      const initialized = unwrapAsset(await create_asset_uploads({
        items: ready.map((entry) => ({
          client_upload_key: entry.key,
          file_name: entry.file.name,
          display_name: entry.file.name,
          size_bytes: entry.file.size,
          sha256: entry.sha256,
          mime_type: entry.file.type || "application/octet-stream",
          target_asset_id: targetAssetId || null
        }))
      }));
      const byKey = new Map(initialized.results.map((result) => [result.client_upload_key, result]));
      await Promise.all(ready.map((entry) => uploadLimit(() => runUpload(entry, byKey.get(entry.key), update, controllers.current))));
      await onComplete();
    } catch (error) {
      ready.forEach((entry) => update(entry.key, { status: "failed", error: errorMessage(error) }));
    } finally {
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function cancel(entry: UploadEntry) {
    const controller = controllers.current.get(entry.key) ?? new AbortController();
    controller.abort();
    controllers.current.set(entry.key, controller);
    if (entry.uploadId) await cancel_asset_upload({ upload_id: entry.uploadId }).catch(() => undefined);
    update(entry.key, { status: "cancelled", error: undefined });
  }

  return (
    <div className="asset-upload-queue">
      <Button type="button" disabled={disabled} title={disabled ? i18nText("workspace.uploadPermissionRequired", {}, "asset-library") : undefined} onClick={() => inputRef.current?.click()}><Upload />{targetAssetId ? i18nText("auto.cc3ba5df835d", {}, "asset-library") : i18nText("auto.5fe936fce9c6", {}, "asset-library")}</Button>
      <input ref={inputRef} type="file" multiple={!targetAssetId} hidden onChange={(event) => void addFiles(event.target.files)} />
      {entries.length ? <div className="asset-upload-items" role="status">{entries.map((entry) => (
        <div className="asset-upload-item" key={entry.key}>
          <span className="asset-upload-icon">{entry.status === "completed" || entry.status === "deduplicated" ? <Check /> : ["hashing", "queued", "uploading", "processing"].includes(entry.status) ? <LoaderCircle className="animate-spin" /> : <Upload />}</span>
          <span><strong>{entry.file.name}</strong><small>{uploadStatusText(entry)}</small></span>
          <progress max={100} value={entry.progress} aria-label={i18nText("auto.9b6288db2854", {
            value0: entry.file.name
          }, "asset-library")} />
          {!["completed", "deduplicated", "cancelled", "failed"].includes(entry.status) ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.723d51e3cf8e", {
            value0: entry.file.name
          }, "asset-library")} title={i18nText("auto.96f93c9f95e4", {}, "asset-library")} onClick={() => void cancel(entry)}><X /></Button> : null}
        </div>
      ))}</div> : null}
    </div>
  );
});

async function runUpload(
  entry: UploadEntry & { sha256: string },
  initialized: AssetUploadInitResult | undefined,
  update: (key: string, value: Partial<UploadEntry>) => void,
  controllers: Map<string, AbortController>
) {
  if (!initialized) throw new Error(i18nText("auto.1e1791bbc17b", {}, "asset-library"));
  if (controllers.get(entry.key)?.signal.aborted) {
    update(entry.key, { status: "cancelled" });
    return;
  }
  if (initialized.error) throw new ApiError(200, initialized.error);
  if (initialized.deduplicated && initialized.existing_asset) {
    update(entry.key, { status: "deduplicated", progress: 100, asset: initialized.existing_asset });
    return;
  }
  if (!initialized.upload) throw new Error(i18nText("auto.49b8550faf93", {}, "asset-library"));
  const controller = controllers.get(entry.key) ?? new AbortController();
  controllers.set(entry.key, controller);
  update(entry.key, { status: "uploading", uploadId: initialized.upload.id });
  try {
    const session = initialized.upload;
    const result = await uploadInitializedAssetFile(
      entry.file,
      entry.sha256,
      session,
      controller.signal,
      (progress) => update(entry.key, { progress, status: progress >= 96 ? "processing" : "uploading" }),
    );
    update(entry.key, { status: result.deduplicated ? "deduplicated" : "completed", progress: 100, asset: result.asset });
  } catch (error) {
    if (controller.signal.aborted) update(entry.key, { status: "cancelled" });
    else update(entry.key, { status: "failed", error: errorMessage(error) });
  } finally {
    controllers.delete(entry.key);
  }
}

export async function uploadAssetFileVersion({
  file,
  targetAssetId,
  profileVersion,
  signal,
  onProgress,
}: UploadAssetFileVersionOptions): Promise<CompleteAssetUploadResponse> {
  const digest = await hashFile(file, (progress) => onProgress?.(Math.round(progress * 10)));
  const clientUploadKey = createUUID();
  const initializedResponse = unwrapAsset(await create_asset_uploads({
    items: [{
      client_upload_key: clientUploadKey,
      file_name: file.name,
      display_name: file.name,
      size_bytes: file.size,
      sha256: digest,
      mime_type: file.type || "text/markdown;charset=UTF-8",
      target_asset_id: targetAssetId,
      profile_version: profileVersion,
    }],
  }));
  const initialized = initializedResponse.results.find((result) => result.client_upload_key === clientUploadKey);
  if (!initialized) throw new Error(i18nText("auto.1e1791bbc17b", {}, "asset-library"));
  if (initialized.error) throw new ApiError(200, initialized.error);
  if (initialized.deduplicated || !initialized.upload) {
    throw new Error(i18nText("workspace.markdownVersionNotCreated", {}, "asset-library"));
  }
  if (signal?.aborted) {
    await cancel_asset_upload({ upload_id: initialized.upload.id }).catch(() => undefined);
    throw new DOMException("Upload cancelled", "AbortError");
  }

  try {
    return await uploadInitializedAssetFile(file, digest, initialized.upload, signal, onProgress);
  } catch (error) {
    if (signal?.aborted) await cancel_asset_upload({ upload_id: initialized.upload.id }).catch(() => undefined);
    throw error;
  }
}

async function uploadInitializedAssetFile(
  file: File,
  sha256Digest: string,
  initial: AssetUploadSession,
  signal?: AbortSignal,
  onProgress?: (progress: number) => void,
): Promise<CompleteAssetUploadResponse> {
  let session = initial;
  if (session.upload_mode === "single") {
    session = await retryUpload(() => upload_asset_content({ upload_id: session.id }, file, { signal }));
    onProgress?.(92);
  } else {
    session = await uploadParts(file, session, signal, onProgress);
  }
  onProgress?.(96);
  return unwrapAsset(await retryUpload(() => complete_asset_upload(
    { upload_id: session.id },
    { sha256: sha256Digest, parts: session.upload_mode === "chunked" ? session.uploaded_parts : undefined },
    { signal }
  )));
}

async function uploadParts(file: File, initial: AssetUploadSession, signal?: AbortSignal, onProgress?: (progress: number) => void) {
  const count = Math.ceil(file.size / initial.chunk_size_bytes);
  const completed = new Set(initial.uploaded_parts.map((part) => part.part_number));
  let session = initial;
  for (let index = 0; index < count; index += 1) {
    if (signal?.aborted) throw new DOMException("Upload cancelled", "AbortError");
    const partNumber = index + 1;
    if (!completed.has(partNumber)) {
      const start = index * initial.chunk_size_bytes;
      const end = Math.min(file.size, start + initial.chunk_size_bytes);
      const blob = file.slice(start, end);
      const partDigest = await sha256(new Uint8Array(await blob.arrayBuffer()));
      session = await retryUpload(() => upload_asset_content({
        upload_id: initial.id,
        part_number: partNumber,
        part_sha256: partDigest,
        content_range: `bytes ${start}-${end - 1}/${file.size}`
      }, blob, { signal }));
    }
    onProgress?.(10 + Math.round(((index + 1) / count) * 82));
  }
  return session;
}

export async function hashFile(file: File, onProgress: (progress: number) => void) {
  const hasher = await createSHA256();
  hasher.init();
  const chunkSize = 4 * 1024 * 1024;
  for (let offset = 0; offset < file.size; offset += chunkSize) {
    const chunk = new Uint8Array(await file.slice(offset, Math.min(file.size, offset + chunkSize)).arrayBuffer());
    hasher.update(chunk);
    onProgress(Math.min(1, (offset + chunk.byteLength) / Math.max(1, file.size)));
  }
  return hasher.digest("hex");
}

async function retryUpload<T>(operation: () => Promise<T>) {
  return pRetry(async () => unwrapAsset(await operation()), {
    retries: 2,
    shouldRetry: ({ error }) => !(error instanceof DOMException && error.name === "AbortError") && (!(error instanceof ApiError) || error.retryable)
  });
}

function unwrapAsset<T>(value: T): Exclude<T, { code: string }> {
  if (value && typeof value === "object" && "code" in value) throw new ApiError(200, value as never);
  return value as Exclude<T, { code: string }>;
}

function uploadStatusText(entry: UploadEntry) {
  if (entry.error) return entry.error;
  return ({ hashing: i18nText("auto.97944531fc62", {}, "asset-library"), queued: i18nText("auto.dceb62183d35", {}, "asset-library"), uploading: i18nText("auto.abce9423eeaa", {
    value0: entry.progress
  }, "asset-library"), processing: i18nText("auto.74f28ee653b2", {}, "asset-library"), deduplicated: i18nText("auto.c916dd386b16", {}, "asset-library"), completed: i18nText("auto.7592b50af0b9", {}, "asset-library"), cancelled: i18nText("auto.0907223a8760", {}, "asset-library"), failed: i18nText("auto.f9fff5b0f88b", {}, "asset-library") } as const)[entry.status];
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : i18nText("auto.f9fff5b0f88b", {}, "asset-library");
}
