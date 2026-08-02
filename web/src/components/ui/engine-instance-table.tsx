import { Copy } from "lucide-react";
import type { KeyboardEvent, ReactNode } from "react";

import type { EngineInstanceSummary } from "../../shared/api/generated/application-platform-client";
import { StatusBadge } from "../StatusBadge";
import { useToast } from "../ToastViewport";
import { Button } from "./button";
import { Checkbox } from "./checkbox";
import { EmptyState } from "./empty-state";
import { LoadingState } from "./loading-state";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { useTranslation } from "react-i18next";

type EngineInstanceSelectionMode = "none" | "single" | "multiple";

interface EngineInstanceTableProps {
  engines: EngineInstanceSummary[];
  loading?: boolean;
  ariaLabel?: string;
  emptyText?: string;
  selectionMode?: EngineInstanceSelectionMode;
  selectedIDs?: ReadonlySet<string>;
  getDisabledReason?: (engine: EngineInstanceSummary) => string | undefined;
  onSelectionChange?: (selectedIDs: Set<string>) => void;
  onRowClick?: (engine: EngineInstanceSummary) => void;
  renderActions?: (engine: EngineInstanceSummary) => ReactNode;
}

function EngineInstanceTable({
  engines,
  loading = false,
  ariaLabel,
  emptyText,
  selectionMode = "none",
  selectedIDs = new Set<string>(),
  getDisabledReason,
  onSelectionChange,
  onRowClick,
  renderActions,
}: EngineInstanceTableProps) {
  const { t } = useTranslation("common");
  const toast = useToast();
  const selectableEngines = engines.filter((engine) => !getDisabledReason?.(engine));
  const selectedOnPage = selectableEngines.filter((engine) => selectedIDs.has(engine.id));
  const allOnPageSelected = selectableEngines.length > 0 && selectedOnPage.length === selectableEngines.length;
  const someOnPageSelected = selectedOnPage.length > 0 && !allOnPageSelected;
  const rowClassName = [
    "engine-instance-row",
    selectionMode !== "none" ? "has-selection" : "",
    renderActions ? "has-actions" : "",
  ].filter(Boolean).join(" ");

  async function copyEngineID(engine: EngineInstanceSummary) {
    try {
      await navigator.clipboard.writeText(engine.id);
      toast.success(t("engine.copiedId"), engine.id);
    } catch (error) {
      toast.error(t("engine.copyIdFailed"), error);
    }
  }

  function toggle(engine: EngineInstanceSummary) {
    if (getDisabledReason?.(engine)) return;
    if (selectionMode !== "none") {
      const next = new Set(selectedIDs);
      if (next.has(engine.id)) next.delete(engine.id);
      else if (selectionMode === "single") {
        next.clear();
        next.add(engine.id);
      } else next.add(engine.id);
      onSelectionChange?.(next);
    }
  }

  function activate(engine: EngineInstanceSummary) {
    if (selectionMode === "none") onRowClick?.(engine);
    else toggle(engine);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>, engine: EngineInstanceSummary) {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    activate(engine);
  }

  function togglePage() {
    const next = new Set(selectedIDs);
    if (allOnPageSelected) selectableEngines.forEach((engine) => next.delete(engine.id));
    else selectableEngines.forEach((engine) => next.add(engine.id));
    onSelectionChange?.(next);
  }

  return (
    <div className="omni-table application-platform-table engine-instance-table" aria-label={ariaLabel || t("engine.list")}>
      <div className={`table-head ${rowClassName}`}>
        <span>{t("list.sequence")}</span>
        {selectionMode === "multiple" ? (
          <span className="engine-instance-selection-cell">
            <Checkbox
              checked={allOnPageSelected ? true : someOnPageSelected ? "indeterminate" : false}
              aria-label={t("engine.selectPage")}
              disabled={selectableEngines.length === 0}
              onCheckedChange={togglePage}
            />
          </span>
        ) : selectionMode === "single" ? <span className="engine-instance-selection-cell" /> : null}
        <span>{t("engine.name")}</span><span>{t("engine.endpoint")}</span><span>{t("engine.type")}</span><span>{t("engine.enabled")}</span><span>{t("engine.health")}</span><span>{t("engine.catalog")}</span><span>{t("engine.region")}</span>
        {renderActions ? <span>{t("list.actions")}</span> : null}
      </div>
      {engines.map((engine, index) => {
        const disabledReason = getDisabledReason?.(engine);
        const selected = selectedIDs.has(engine.id);
        const interactive = Boolean(onRowClick || selectionMode !== "none");
        return (
          <div
            className={`omni-table-row ${rowClassName}${interactive ? " clickable" : ""}${selected ? " is-selected" : ""}${disabledReason ? " is-disabled" : ""}`}
            key={engine.id}
            role={interactive ? "button" : undefined}
            tabIndex={interactive && !disabledReason ? 0 : undefined}
            aria-disabled={disabledReason ? true : undefined}
            aria-pressed={selectionMode !== "none" ? selected : undefined}
            title={disabledReason}
            onClick={() => activate(engine)}
            onKeyDown={(event) => handleKeyDown(event, engine)}
          >
            <span className="table-sequence-cell">{index + 1}</span>
            {selectionMode !== "none" ? (
              <span className="engine-instance-selection-cell" onClick={(event) => event.stopPropagation()}>
                <Checkbox
                  checked={selected}
                  aria-label={t("engine.select", { name: engine.name })}
                  disabled={Boolean(disabledReason)}
                  onCheckedChange={() => toggle(engine)}
                />
              </span>
            ) : null}
            <span>
              <span className="flex min-w-0 items-center gap-1">
                <strong>{engine.name}</strong>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button
                      className="size-6 shrink-0 text-muted-foreground"
                      variant="ghost"
                      size="icon-sm"
                      type="button"
                      aria-label={t("engine.copyId", { name: engine.name })}
                      onClick={(event) => {
                        event.stopPropagation();
                        void copyEngineID(engine);
                      }}
                    >
                      <Copy size={13} />
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent><span className="font-mono">{engine.id}</span></TooltipContent>
                </Tooltip>
              </span>
              {disabledReason ? <small className="engine-instance-disabled-reason">{disabledReason}</small> : engine.description ? <small>{engine.description}</small> : null}
            </span>
            <span title={engine.base_url}>{engine.base_url}</span>
            <span>{engine.application_engine_type_id}</span>
            <span><StatusBadge value={engine.enabled ? "enabled" : "disabled"} /></span>
            <span><StatusBadge value={engine.health_status} /></span>
            <span title={engine.object_info_refreshed_at || undefined}>{formatObjectInfoStatus(engine)}</span>
            <span>{engine.region || "-"}</span>
            {renderActions ? <span className="task-actions" onClick={(event) => event.stopPropagation()}>{renderActions(engine)}</span> : null}
          </div>
        );
      })}
      {loading ? <LoadingState variant="row" inTable>{t("engine.loading")}</LoadingState> : null}
      {!loading && engines.length === 0 ? <EmptyState variant="row" inTable>{emptyText || t("engine.empty")}</EmptyState> : null}
    </div>
  );
}

function formatObjectInfoStatus(engine: EngineInstanceSummary) {
  if (engine.application_engine_type_id !== "comfyui") return "-";
  if (!engine.object_info_available) return <StatusBadge value="missing" />;
  return <StatusBadge value={engine.object_info_stale ? "stale" : "available"} />;
}

export { EngineInstanceTable };
export type { EngineInstanceSelectionMode, EngineInstanceTableProps };
