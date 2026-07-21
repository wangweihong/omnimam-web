import { RefreshCw } from "lucide-react";
import { useEffect, useState } from "react";

import { ApiErrorView } from "../ApiErrorView";
import {
  list_engine_instances,
  list_application_engine_types,
  type EngineInstanceSummary,
} from "../../shared/api/generated/application-platform-client";
import { Button } from "./button";
import { EngineInstanceTable, type EngineInstanceSelectionMode } from "./engine-instance-table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import {
  ListPagination,
  ListSearchField,
  ListSelectFilter,
  ListShell,
  ListTableViewport,
  ListToolbar,
} from "./list";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { useTranslation } from "react-i18next";

const pageSizes = [10, 20, 50, 100];

function EngineInstanceSelectorDialog({
  engineTypeID,
  title,
  selectionMode = "single",
  selectedIDs,
  allowClear = false,
  selectableIDs,
  getDisabledReason,
  onCancel,
  onConfirm,
  onClear,
}: {
  engineTypeID?: string;
  title: string;
  selectionMode?: Exclude<EngineInstanceSelectionMode, "none">;
  selectedIDs: string[];
  allowClear?: boolean;
  selectableIDs?: readonly string[];
  getDisabledReason?: (engine: EngineInstanceSummary) => string | undefined;
  onCancel: () => void;
  onConfirm: (selectedIDs: string[], selectedEngines: EngineInstanceSummary[]) => void;
  onClear?: () => void;
}) {
  const { t } = useTranslation("common");
  const [engines, setEngines] = useState<EngineInstanceSummary[]>([]);
  const [engineTypes, setEngineTypes] = useState<Array<{ id: string; name: string }>>([]);
  const [engineTypeFilter, setEngineTypeFilter] = useState("");
  const [draftSelectedIDs, setDraftSelectedIDs] = useState(() => new Set(selectedIDs));
  const [selectedEngineRecords, setSelectedEngineRecords] = useState(() => new Map<string, EngineInstanceSummary>());
  const [keyword, setKeyword] = useState("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load(nextPage = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const response = await list_engine_instances({
        page_num: nextPage,
        page_size: pageSize,
        keyword: keyword || undefined,
        application_engine_type_id: engineTypeID || engineTypeFilter || undefined,
        sort_field: "name",
        sort_order: "asc",
      });
      setEngines(response.items || []);
      setTotal(response.total || 0);
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [pageNum, pageSize, engineTypeID, engineTypeFilter]);

  useEffect(() => {
    if (engineTypeID) return;
    list_application_engine_types({ page_num: 0, page_size: 100 })
      .then((response) => setEngineTypes(response.items || []))
      .catch(() => setEngineTypes([]));
  }, [engineTypeID]);

  useEffect(() => {
    setSelectedEngineRecords((current) => {
      const next = new Map(current);
      engines.forEach((engine) => {
        if (draftSelectedIDs.has(engine.id)) next.set(engine.id, engine);
      });
      return next;
    });
  }, [engines, draftSelectedIDs]);

  function disabledReason(engine: EngineInstanceSummary) {
    const reason = getDisabledReason?.(engine);
    if (reason) return reason;
    if (selectableIDs && !selectableIDs.includes(engine.id)) return t("engine.incompatible");
    return undefined;
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="engine-instance-selector-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ApiErrorView error={error} title={t("engine.loadFailed")} />
        <ListShell className="engine-instance-selector-list">
          <ListToolbar leading={<strong>{selectionMode === "multiple" ? t("engine.selected", { count: draftSelectedIDs.size }) : t("engine.list")}</strong>}>
            <ListSearchField
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                pageNum === 0 ? void load(0) : setPageNum(0);
              }}
              placeholder={t("engine.searchPlaceholder")}
              aria-label={t("engine.search")}
            />
            {!engineTypeID ? <ListSelectFilter label={t("engine.type")} value={engineTypeFilter || "__all"} onValueChange={(value) => { setEngineTypeFilter(value === "__all" ? "" : value); setPageNum(0); }} options={[["__all", t("engine.allTypes")], ...engineTypes.map((type) => [type.id, type.name] as [string, string])]} /> : null}
            <Tooltip>
              <TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={t("engine.refresh")} disabled={loading} onClick={() => void load(pageNum)}><RefreshCw /></Button></TooltipTrigger>
              <TooltipContent>{t("engine.refresh")}</TooltipContent>
            </Tooltip>
          </ListToolbar>
          <ListTableViewport>
            <EngineInstanceTable
              engines={engines}
              loading={loading}
              ariaLabel={t("engine.availableList")}
              emptyText={t("engine.noAvailable")}
              selectionMode={selectionMode}
              selectedIDs={draftSelectedIDs}
              getDisabledReason={disabledReason}
              onSelectionChange={(next) => {
                setDraftSelectedIDs(next);
                setSelectedEngineRecords((current) => {
                  const records = new Map(current);
                  engines.forEach((engine) => {
                    if (next.has(engine.id)) records.set(engine.id, engine);
                  });
                  return records;
                });
              }}
            />
          </ListTableViewport>
          <ListPagination
            total={total}
            itemCount={engines.length}
            pageIndex={pageNum}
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
          {allowClear ? <Button variant="outline" type="button" onClick={() => onClear?.()}>{t("engine.automatic")}</Button> : null}
          <Button variant="outline" type="button" onClick={onCancel}>
            {t("actions.cancel")}
          </Button>
          <Button type="button" disabled={selectionMode === "single" && draftSelectedIDs.size !== 1} onClick={() => {
            const ids = [...draftSelectedIDs];
            onConfirm(ids, ids.map((id) => selectedEngineRecords.get(id)).filter((engine): engine is EngineInstanceSummary => Boolean(engine)));
          }}>{t("actions.confirm")}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { EngineInstanceSelectorDialog };
