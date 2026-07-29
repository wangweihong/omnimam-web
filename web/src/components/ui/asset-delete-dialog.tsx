import { AlertTriangle, CheckCircle2, XCircle } from "lucide-react";
import { useState } from "react";

import { useToast } from "../ToastViewport";
import { getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import type { BatchDeleteAssetsResponse, PermanentDeleteResult, UserAsset } from "@/shared/api/generated/asset-library-client";
import { Button } from "./button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { Label } from "./label";
import { Switch } from "./switch";

export interface AssetDeleteItem {
  id: string;
  name: string;
}

export function createSingleDeleteResponse(id: string, hardDelete: boolean, deleted: UserAsset | PermanentDeleteResult): BatchDeleteAssetsResponse {
  return {
    total: 1,
    success: 1,
    fail: 0,
    results: [{
      id,
      success: true,
      hard_delete: hardDelete,
      asset: hardDelete ? null : deleted as UserAsset,
      permanent_delete: hardDelete ? deleted as PermanentDeleteResult : null,
    }],
  };
}

export function AssetDeleteDialog({
  items,
  scope = "items",
  permanent = false,
  onClose,
  onDelete,
  onCompleted,
}: {
  items: AssetDeleteItem[];
  scope?: "items" | "trash";
  permanent?: boolean;
  onClose: () => void;
  onDelete: (hardDelete: boolean) => Promise<BatchDeleteAssetsResponse>;
  onCompleted?: (result: BatchDeleteAssetsResponse, hardDelete: boolean) => void | Promise<void>;
}) {
  const toast = useToast();
  const [hardDelete, setHardDelete] = useState(permanent);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [result, setResult] = useState<BatchDeleteAssetsResponse>();
  const [itemNames] = useState(() => new Map(items.map((item) => [item.id, item.name])));
  const exceedsLimit = scope === "items" && items.length > 200;
  const isBatch = scope === "trash" || items.length > 1;

  async function submit() {
    if (exceedsLimit) return;
    setBusy(true);
    setError(undefined);
    try {
      const response = await onDelete(hardDelete);
      setResult(response);
      await onCompleted?.(response, hardDelete);
      if (!isBatch && response.fail === 0) onClose();
    } catch (caught) {
      setError(caught);
      toast.show(
        "error",
        i18nText("deleteDialog.deleteFailed", {}, "asset-library"),
        getLocalizedErrorMessage(caught),
      );
    } finally {
      setBusy(false);
    }
  }

  const title = result
    ? i18nText("deleteDialog.resultTitle", {}, "asset-library")
    : scope === "trash"
      ? i18nText("deleteDialog.emptyTrashTitle", {}, "asset-library")
      : permanent && items.length > 1
        ? i18nText("deleteDialog.permanentBatchTitle", { count: items.length }, "asset-library")
        : permanent
          ? i18nText("deleteDialog.permanentTitle", {}, "asset-library")
      : items.length > 1
        ? i18nText("deleteDialog.batchTitle", { count: items.length }, "asset-library")
        : i18nText("deleteDialog.singleTitle", {}, "asset-library");
  const description = scope === "trash"
    ? i18nText("deleteDialog.emptyTrashDescription", {}, "asset-library")
    : permanent && items.length > 1
      ? i18nText("deleteDialog.permanentBatchDescription", { count: items.length }, "asset-library")
      : permanent
        ? i18nText("deleteDialog.permanentDescription", { name: items[0]?.name || "-" }, "asset-library")
    : items.length > 1
      ? i18nText("deleteDialog.batchDescription", { count: items.length }, "asset-library")
      : i18nText("deleteDialog.singleDescription", { name: items[0]?.name || "-" }, "asset-library");

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent className="asset-delete-dialog" showCloseButton={!busy}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {!result ? <DialogDescription>{description}</DialogDescription> : null}
        </DialogHeader>

        {result ? (
          <div className="asset-delete-result" aria-live="polite">
            <div className="asset-delete-result-summary">
              <strong>{i18nText("deleteDialog.resultSummary", { total: result.total, success: result.success, fail: result.fail }, "asset-library")}</strong>
            </div>
            <div className="asset-delete-result-list" role="list">
              {result.results.map((item) => (
                <div className={`asset-delete-result-row ${item.success ? "is-success" : "is-failure"}`} key={item.id} role="listitem">
                  {item.success ? <CheckCircle2 aria-hidden="true" /> : <XCircle aria-hidden="true" />}
                  <span>
                    <strong>{itemNames.get(item.id) || item.id}</strong>
                    <small>{item.success
                      ? i18nText(item.hard_delete ? "deleteDialog.permanentlyDeleted" : "deleteDialog.movedToTrash", {}, "asset-library")
                      : getLocalizedErrorMessage(item.error, "errors.requestFailed")}</small>
                  </span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <>
            {!permanent && scope === "items" ? (
              <div className={`asset-delete-mode ${hardDelete ? "is-hard-delete" : ""}`}>
                <div>
                  <Label htmlFor="asset-hard-delete">{i18nText("deleteDialog.hardDeleteLabel", {}, "asset-library")}</Label>
                  <small>{i18nText("deleteDialog.hardDeleteDescription", {}, "asset-library")}</small>
                </div>
                <Switch id="asset-hard-delete" checked={hardDelete} onCheckedChange={setHardDelete} disabled={busy} />
              </div>
            ) : (
              <div className="asset-delete-warning">
                <AlertTriangle aria-hidden="true" />
                <span>{i18nText("deleteDialog.permanentWarning", {}, "asset-library")}</span>
              </div>
            )}
            {hardDelete && !permanent ? (
              <div className="asset-delete-warning">
                <AlertTriangle aria-hidden="true" />
                <span>{i18nText("deleteDialog.permanentWarning", {}, "asset-library")}</span>
              </div>
            ) : null}
            {exceedsLimit ? <div className="asset-delete-error" role="alert">{i18nText("deleteDialog.limitExceeded", {}, "asset-library")}</div> : null}
            {error ? <div className="asset-delete-error" role="alert">{getLocalizedErrorMessage(error)}</div> : null}
          </>
        )}

        <DialogFooter>
          {result ? (
            <Button type="button" onClick={onClose}>{i18nText("deleteDialog.close", {}, "asset-library")}</Button>
          ) : (
            <>
              <Button variant="outline" type="button" onClick={onClose} disabled={busy}>{i18nText("deleteDialog.cancel", {}, "asset-library")}</Button>
              <Button variant="destructive" type="button" onClick={() => void submit()} disabled={busy || exceedsLimit || (scope === "items" && items.length === 0)}>
                {busy
                  ? i18nText("deleteDialog.deleting", {}, "asset-library")
                  : hardDelete
                    ? i18nText("deleteDialog.deletePermanently", {}, "asset-library")
                    : i18nText("deleteDialog.moveToTrash", {}, "asset-library")}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
