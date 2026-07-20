import { createSHA256, sha256 } from "hash-wasm";
import { Check, LoaderCircle, Upload, X } from "lucide-react";
import pLimit from "p-limit";
import pRetry from "p-retry";
import { useRef, useState } from "react";
import {
  cancel_asset_upload,
  complete_asset_upload,
  create_asset_uploads,
  upload_asset_content,
  type AssetUploadInitResult,
  type AssetUploadSession,
  type UploadedPart,
  type UserAsset
} from "../../shared/api/generated/asset-library-client";
import { ApiError } from "../../shared/api/client";
import { Button } from "./button";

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

const uploadLimit = pLimit(2);

export function AssetUploadQueue({ disabled, targetAssetId, onComplete }: AssetUploadQueueProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const controllers = useRef(new Map<string, AbortController>());
  const [entries, setEntries] = useState<UploadEntry[]>([]);

  const update = (key: string, value: Partial<UploadEntry>) => setEntries((current) => current.map((entry) => entry.key === key ? { ...entry, ...value } : entry));

  async function addFiles(files: FileList | null) {
    if (!files?.length) return;
    const additions: UploadEntry[] = Array.from(files).map((file) => ({ key: crypto.randomUUID(), file, progress: 0, status: "hashing" }));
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
      <Button type="button" disabled={disabled} onClick={() => inputRef.current?.click()}><Upload />{targetAssetId ? "上传新版本" : "上传文件"}</Button>
      <input ref={inputRef} type="file" multiple={!targetAssetId} hidden onChange={(event) => void addFiles(event.target.files)} />
      {entries.length ? <div className="asset-upload-items" role="status">{entries.map((entry) => (
        <div className="asset-upload-item" key={entry.key}>
          <span className="asset-upload-icon">{entry.status === "completed" || entry.status === "deduplicated" ? <Check /> : ["hashing", "queued", "uploading", "processing"].includes(entry.status) ? <LoaderCircle className="animate-spin" /> : <Upload />}</span>
          <span><strong>{entry.file.name}</strong><small>{uploadStatusText(entry)}</small></span>
          <progress max={100} value={entry.progress} aria-label={`${entry.file.name} 上传进度`} />
          {!["completed", "deduplicated", "cancelled", "failed"].includes(entry.status) ? <Button variant="ghost" size="icon-sm" type="button" aria-label={`取消上传 ${entry.file.name}`} title="取消上传" onClick={() => void cancel(entry)}><X /></Button> : null}
        </div>
      ))}</div> : null}
    </div>
  );
}

async function runUpload(
  entry: UploadEntry & { sha256: string },
  initialized: AssetUploadInitResult | undefined,
  update: (key: string, value: Partial<UploadEntry>) => void,
  controllers: Map<string, AbortController>
) {
  if (!initialized) throw new Error("服务端未返回上传会话");
  if (controllers.get(entry.key)?.signal.aborted) {
    update(entry.key, { status: "cancelled" });
    return;
  }
  if (initialized.error) throw new ApiError(200, initialized.error);
  if (initialized.deduplicated && initialized.existing_asset) {
    update(entry.key, { status: "deduplicated", progress: 100, asset: initialized.existing_asset });
    return;
  }
  if (!initialized.upload) throw new Error("服务端未创建上传会话");
  const controller = controllers.get(entry.key) ?? new AbortController();
  controllers.set(entry.key, controller);
  update(entry.key, { status: "uploading", uploadId: initialized.upload.id });
  try {
    let session = initialized.upload;
    if (session.upload_mode === "single") {
      session = await retryUpload(() => upload_asset_content({ upload_id: session.id }, entry.file, { signal: controller.signal }));
      update(entry.key, { progress: 92 });
    } else {
      session = await uploadParts(entry, session, controller, update);
    }
    update(entry.key, { status: "processing", progress: 96 });
    const result = unwrapAsset(await retryUpload(() => complete_asset_upload(
      { upload_id: session.id },
      { sha256: entry.sha256, parts: session.upload_mode === "chunked" ? session.uploaded_parts : undefined },
      { signal: controller.signal }
    )));
    update(entry.key, { status: result.deduplicated ? "deduplicated" : "completed", progress: 100, asset: result.asset });
  } catch (error) {
    if (controller.signal.aborted) update(entry.key, { status: "cancelled" });
    else update(entry.key, { status: "failed", error: errorMessage(error) });
  } finally {
    controllers.delete(entry.key);
  }
}

async function uploadParts(entry: UploadEntry & { sha256: string }, initial: AssetUploadSession, controller: AbortController, update: (key: string, value: Partial<UploadEntry>) => void) {
  const count = Math.ceil(entry.file.size / initial.chunk_size_bytes);
  const completed = new Set(initial.uploaded_parts.map((part) => part.part_number));
  let session = initial;
  for (let index = 0; index < count; index += 1) {
    if (controller.signal.aborted) throw new DOMException("Upload cancelled", "AbortError");
    const partNumber = index + 1;
    if (!completed.has(partNumber)) {
      const start = index * initial.chunk_size_bytes;
      const end = Math.min(entry.file.size, start + initial.chunk_size_bytes);
      const blob = entry.file.slice(start, end);
      const partDigest = await sha256(new Uint8Array(await blob.arrayBuffer()));
      session = await retryUpload(() => upload_asset_content({
        upload_id: initial.id,
        part_number: partNumber,
        part_sha256: partDigest,
        content_range: `bytes ${start}-${end - 1}/${entry.file.size}`
      }, blob, { signal: controller.signal }));
    }
    update(entry.key, { progress: 10 + Math.round(((index + 1) / count) * 82) });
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
  return ({ hashing: "正在计算 SHA256", queued: "等待上传", uploading: `上传中 ${entry.progress}%`, processing: "正在创建素材版本", deduplicated: "服务端已去重", completed: "上传完成", cancelled: "已取消", failed: "上传失败" } as const)[entry.status];
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : "上传失败";
}
