import { RefreshCw } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { ApiErrorView } from "@/components/ApiErrorView";
import { StatusBadge } from "@/components/StatusBadge";
import {
  list_provider_capabilities,
  type ProviderCapability,
} from "@/shared/api/generated/application-platform-client";
import {
  isManuallySelectableProviderCapability,
} from "@/shared/provider-capability-policy";
import { translate as i18nText } from "@/i18n";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { LoadingState } from "@/components/ui/loading-state";
import { ListPagination, ListSearchField, ListShell, ListTableViewport, ListToolbar } from "@/components/ui/list";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

const pageSizes = [10, 20, 50, 100];

function ProviderCapabilitySelectorDialog({
  engineTypeID,
  selectedID,
  includeSystemManaged = false,
  onCancel,
  onConfirm,
}: {
  engineTypeID: string;
  selectedID?: string;
  includeSystemManaged?: boolean;
  onCancel: () => void;
  onConfirm: (capability: ProviderCapability) => void;
}) {
  const [items, setItems] = useState<ProviderCapability[]>([]);
  const [draftSelectedID, setDraftSelectedID] = useState(selectedID || "");
  const [keyword, setKeyword] = useState("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = await list_provider_capabilities({
        page_num: 0,
        page_size: 200,
        keyword: keyword.trim() || undefined,
        application_engine_type_id: engineTypeID,
        availability: "available",
        sort_field: "name",
        sort_order: "asc",
      });
      setItems((response.items || []).filter((capability) => isSelectableCapability(capability, includeSystemManaged)));
      setPageNum(0);
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [engineTypeID, includeSystemManaged]);

  const pageCount = Math.max(1, Math.ceil(items.length / pageSize));
  const currentPage = Math.min(pageNum, pageCount - 1);
  const pageItems = useMemo(
    () => items.slice(currentPage * pageSize, currentPage * pageSize + pageSize),
    [items, currentPage, pageSize],
  );
  const selected = items.find((capability) => capability.id === draftSelectedID);

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="provider-capability-selector-dialog" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{i18nText("providerCapability.selectEngineCapability", {}, "application-platform")}</DialogTitle>
        </DialogHeader>
        <ApiErrorView error={error} title={i18nText("providerCapability.loadSelectionFailed", {}, "application-platform")} />
        <ListShell>
          <ListToolbar leading={<strong>{i18nText("providerCapability.availableForEngineType", { engineType: engineTypeID }, "application-platform")}</strong>}>
            <ListSearchField
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                void load();
              }}
              placeholder={i18nText("auto.3a4360b74233", {}, "application-platform")}
              aria-label={i18nText("auto.3e63740c50de", {}, "application-platform")}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="outline" size="icon" type="button" aria-label={i18nText("providerCapability.refreshSelection", {}, "application-platform")} disabled={loading} onClick={() => void load()}>
                  <RefreshCw className={loading ? "is-spinning" : undefined} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{i18nText("providerCapability.refreshSelection", {}, "application-platform")}</TooltipContent>
            </Tooltip>
          </ListToolbar>
          <ListTableViewport>
            <div className="omni-table provider-capability-selector-table" aria-label={i18nText("providerCapability.engineCapabilityList", {}, "application-platform")} aria-busy={loading}>
              <div className="table-head provider-capability-selector-row">
                <span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span>
                <span />
                <span>{i18nText("auto.245cb3737921", {}, "application-platform")}</span>
                <span>Revision</span>
                <span>{i18nText("providerCapability.kind", {}, "application-platform")}</span>
                <span>{i18nText("providerCapability.bindingPolicy", {}, "application-platform")}</span>
                <span>{i18nText("auto.2f633c646a6f", {}, "application-platform")}</span>
                <span>Operation</span>
              </div>
              {pageItems.map((capability, index) => {
                const checked = capability.id === draftSelectedID;
                return (
                  <div
                    className={`omni-table-row provider-capability-selector-row clickable${checked ? " is-selected" : ""}`}
                    key={capability.id}
                    role="button"
                    tabIndex={0}
                    aria-pressed={checked}
                    onClick={() => setDraftSelectedID(capability.id)}
                    onKeyDown={(event) => {
                      if (event.key !== "Enter" && event.key !== " ") return;
                      event.preventDefault();
                      setDraftSelectedID(capability.id);
                    }}
                  >
                    <span className="table-sequence-cell">{index + 1}</span>
                    <span className="provider-capability-selection-cell" onClick={(event) => event.stopPropagation()}>
                      <Checkbox
                        checked={checked}
                        aria-label={i18nText("providerCapability.selectCapabilityNamed", { name: capability.name }, "application-platform")}
                        onCheckedChange={() => setDraftSelectedID(checked ? "" : capability.id)}
                      />
                    </span>
                    <span><strong>{capability.name}</strong><small>{capability.id}</small></span>
                    <span>{capability.revision}</span>
                    <span><StatusBadge value={capability.kind} /></span>
                    <span><StatusBadge value={capability.binding_policy} /></span>
                    <span>{capability.models.length}</span>
                    <span>{capability.operations.length}</span>
                  </div>
                );
              })}
              {loading ? <LoadingState variant="row" inTable>{i18nText("auto.e62d54a8a125", {}, "application-platform")}</LoadingState> : null}
              {!loading && pageItems.length === 0 ? <EmptyState variant="row" inTable>{i18nText("providerCapability.noBindableCapabilities", {}, "application-platform")}</EmptyState> : null}
            </div>
          </ListTableViewport>
          <ListPagination
            total={items.length}
            itemCount={pageItems.length}
            pageIndex={currentPage}
            pageSize={pageSize}
            pageCount={pageCount}
            loading={loading}
            pageSizeOptions={pageSizes}
            onPageChange={setPageNum}
            onPageSizeChange={(value) => {
              setPageSize(value);
              setPageNum(0);
            }}
          />
        </ListShell>
        <DialogFooter>
          <Button variant="outline" type="button" onClick={onCancel}>{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
          <Button type="button" disabled={!selected} onClick={() => selected && onConfirm(selected)}>
            {i18nText("providerCapability.confirmSelection", {}, "application-platform")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function isSelectableCapability(capability: ProviderCapability, includeSystemManaged: boolean) {
  if (isManuallySelectableProviderCapability(capability)) return true;
  return includeSystemManaged
    && capability.availability === "available"
    && capability.binding_policy === "required_immutable"
    && capability.kind === "engine_binding";
}

export { ProviderCapabilitySelectorDialog };
