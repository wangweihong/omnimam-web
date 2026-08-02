import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { BusinessError, Collection } from "../../shared/api/generated/asset-library-client";
import { add_collection_items, list_collections } from "../../shared/api/generated/asset-library-client";
import { getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import { ApiErrorView } from "../ApiErrorView";
import { Button } from "./button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { ListTableViewport } from "./list";

export function AssetBatchCollectionDialog({ assetIds, onClose, onSaved }: { assetIds: string[]; onClose: () => void; onSaved: () => void | Promise<void> }) {
  const queryClient = useQueryClient();
  const [selected, setSelected] = useState<Collection>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const collections = useQuery({
    queryKey: ["collections", "asset-batch-selector"],
    queryFn: async ({ signal }) => unwrap(await list_collections({ page_num: 0, page_size: 100 }, { signal }))
  });

  async function submit() {
    if (!selected) return;
    setBusy(true);
    setError(undefined);
    try {
      const result = unwrap(await add_collection_items({ collection_id: selected.id }, {
        items: assetIds.map((assetId, index) => ({ asset_id: assetId, pinned_version_id: null, sort_order: selected.item_count + index }))
      }));
      if (result.fail > 0) throw new Error(i18nText("workspace.collectionBatchFailed", { count: result.fail }, "asset-library"));
      await queryClient.invalidateQueries({ queryKey: ["collections"] });
      await onSaved();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent variant="panel" className="overflow-auto">
        <DialogHeader><DialogTitle>{i18nText("workspace.addToCollection", {}, "asset-library")}</DialogTitle></DialogHeader>
        <ApiErrorView error={collections.error} title={i18nText("workspace.collectionLoadFailed", {}, "asset-library")} />
        <ListTableViewport className="asset-batch-collection-list">
          <div className="omni-table asset-batch-collection-table">
            <div className="table-head asset-batch-collection-row"><span>{i18nText("auto.1aea96c3ba24", {}, "asset-library")}</span><span>{i18nText("auto.9047aa74e9b6", {}, "asset-library")}</span><span>{i18nText("auto.24234e968314", {}, "asset-library")}</span></div>
            {(collections.data?.items || []).map((collection, index) => <button type="button" key={collection.id} className={`omni-table-row asset-batch-collection-row ${selected?.id === collection.id ? "selected" : ""}`} onClick={() => setSelected(collection)}><span className="table-sequence-cell">{index + 1}</span><span><strong>{collection.name}</strong><small>{collection.description || "-"}</small></span><span>{collection.item_count}</span></button>)}
          </div>
        </ListTableViewport>
        {error ? <ApiErrorView error={error} title={i18nText("workspace.collectionBatchFailedTitle", {}, "asset-library")} /> : null}
        <DialogFooter><Button variant="outline" onClick={onClose} disabled={busy}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button><Button onClick={() => void submit()} disabled={busy || !selected}>{i18nText("workspace.addSelectedCount", { count: assetIds.length }, "asset-library")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
