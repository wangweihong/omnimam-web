import { type KeyboardEvent, type ReactNode } from "react";
import { CalendarClock, RefreshCw } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import cronstrue from "cronstrue";
import "cronstrue/locales/zh_CN";

import type { ScheduleExecution, ScheduleReconcileState, TaskSchedule } from "@omnimam/shared";
import { getActiveLocale, getStatusLabel, getTaskDisplayName, translate as i18nText } from "@/i18n";
import { cn } from "@/lib/utils";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { Card } from "./card";
import { EmptyState } from "./empty-state";
import { ListPagination, ListShell, ListTableViewport, ListToolbar } from "./list";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import styles from "./task-schedule-detail.module.css";

interface TaskScheduleDetailProps {
  schedule: TaskSchedule;
  executions: ScheduleExecution[];
  executionTotal: number;
  pageIndex: number;
  pageSize: number;
  pageCount: number;
  historyLoading: boolean;
  selectedExecutionID?: string | null;
  reconcileState: ScheduleReconcileState | null;
  reconcileLoading: boolean;
  reconcileError: unknown;
  pageSizeOptions: readonly number[];
  onRefreshHistory: () => void;
  onPageChange: (pageIndex: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

export function TaskScheduleDetail({
  schedule,
  executions,
  executionTotal,
  pageIndex,
  pageSize,
  pageCount,
  historyLoading,
  selectedExecutionID,
  reconcileState,
  reconcileLoading,
  reconcileError,
  pageSizeOptions,
  onRefreshHistory,
  onPageChange,
  onPageSizeChange,
}: TaskScheduleDetailProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const summary = schedule.summary;
  const selectedExecution = selectedExecutionID ? executions.find((execution) => execution.id === selectedExecutionID) : undefined;
  const latestExecution = selectedExecution ?? schedule.last_execution ?? executions[0];
  const engineHealthResults = parseEngineHealthResults(latestExecution?.reconcile_summary?.summary);
  const isReconcile = schedule.execution_mode === "RECONCILE";
  const displayTimeZone = getUserTimeZone();
  const selectExecution = (executionID: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("execution_id", executionID);
    setSearchParams(next, { replace: true });
  };

  return (
    <div className={styles.root}>
      <section className={styles.identity} aria-labelledby="task-schedule-name">
        <div className={styles.identityIcon} aria-hidden="true"><CalendarClock /></div>
        <div className={styles.identityCopy}>
          <h2 className={styles.identityTitle} id="task-schedule-name">{scheduleName(schedule)}</h2>
          {schedule.description ? <p className={styles.identityDescription}>{schedule.description}</p> : null}
        </div>
        <div className={styles.identityBadges}>
          <StatusBadge value={schedule.status} />
          <span className={styles.modeBadge}>{executionModeLabel(schedule.execution_mode)}</span>
          <span className={styles.modeBadge}>{managementModeLabel(schedule.management_mode)}</span>
        </div>
      </section>

      <section className={styles.summaryStrip} aria-label={t("summaryTitle")}>
        <SummaryMetric label={t("totalTriggered")} value={summary.total_triggered ?? 0} sublabel={t("historicalTotal")} tone="total" />
        <SummaryMetric label={t("success")} value={summary.success ?? 0} sublabel={(summary.failed ?? 0) > 0 ? t("successWithFailures") : t("runningNormally")} tone="good" />
        <SummaryMetric label={t("failed")} value={summary.failed ?? 0} sublabel={(summary.failed ?? 0) > 0 ? t("needsAttention") : t("noFailures")} tone="bad" />
        <SummaryMetric label={t("skipped")} value={summary.skipped_overlap ?? 0} sublabel={t("overlapPolicy")} tone="warning" />
        <SummaryMetric label={t("running")} value={summary.running ?? 0} sublabel={t("currentlyActive")} tone="active" />
        <SummaryMetric label={t("canceled")} value={summary.canceled ?? 0} sublabel={t("historicalTotal")} />
      </section>

      <div className={styles.primaryGrid}>
        <Card className={styles.panel}>
          <h3 className={styles.panelTitle}>{t("configuration")}</h3>
          <InfoSection title={t("scheduleSettings")} items={scheduleSettingItems(schedule, displayTimeZone)} />
          <InfoSection title={isReconcile ? t("reconcileSpec") : t("targetSettings")} items={executionSettingItems(schedule)} />
          <InfoSection title={t("retentionPolicy")} items={retentionItems(schedule)} />
          <InfoSection title={t("ownership")} items={ownershipItems(schedule, displayTimeZone)} />
          <JsonDetails
            title={isReconcile ? t("reconcileConfig") : t("targetTemplate")}
            value={isReconcile ? schedule.reconcile_spec?.config : schedule.target?.template}
          />
        </Card>

        <Card className={styles.panel}>
          <h3 className={cn(styles.panelTitle, styles.latestPanelTitle)}>{t("latestExecution")}</h3>
          {latestExecution ? <LatestExecution execution={latestExecution} timeZone={displayTimeZone} hideSummaryJSON={engineHealthResults !== null} /> : <EmptyLatestExecution />}
          {isReconcile ? (
            <section className={styles.panelSection}>
              <h4 className={cn(styles.panelSectionTitle, styles.latestSectionTitle)}>{t("reconcileState")}</h4>
              {reconcileLoading && !reconcileState ? <div className={styles.inlineState}>{t("loadingReconcileState")}</div> : null}
              {reconcileError && !reconcileState ? <div className={styles.inlineError} role="status">{t("reconcileStateUnavailable")}</div> : null}
              {reconcileState ? <InfoGrid items={reconcileStateItems(reconcileState, displayTimeZone)} /> : null}
            </section>
          ) : null}
        </Card>
      </div>

      {engineHealthResults ? <EngineHealthResults execution={latestExecution!} results={engineHealthResults} timeZone={displayTimeZone} /> : null}

      <ListShell>
        <ListToolbar leading={<div className={styles.historyTitle}><strong>{t("executionHistory")}</strong><span className={styles.historyCount}>{t("historyCount", { count: executionTotal })}</span></div>}>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="ghost" size="icon" type="button" aria-label={t("refreshHistory")} disabled={historyLoading} onClick={onRefreshHistory}>
                <RefreshCw className={historyLoading ? "animate-spin" : undefined} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{t("refreshHistory")}</TooltipContent>
          </Tooltip>
        </ListToolbar>
        <ListTableViewport>
          <ExecutionHistoryTable schedule={schedule} executions={executions} selectedExecutionID={selectedExecutionID} displayTimeZone={displayTimeZone} onSelectExecution={selectExecution} />
        </ListTableViewport>
        <ListPagination
          total={executionTotal}
          itemCount={executions.length}
          pageIndex={pageIndex}
          pageSize={pageSize}
          pageCount={pageCount}
          loading={historyLoading}
          pageSizeOptions={pageSizeOptions}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
        />
      </ListShell>
    </div>
  );
}

function SummaryMetric({ label, value, sublabel, tone = "neutral" }: { label: string; value: number; sublabel: string; tone?: "neutral" | "total" | "good" | "bad" | "warning" | "active" }) {
  const toneClass = { neutral: undefined, total: styles.toneTotal, good: styles.toneGood, bad: styles.toneBad, warning: styles.toneWarning, active: styles.toneActive }[tone];
  return <div className={cn(styles.summaryMetric, toneClass, value === 0 && styles.zeroValue)}><span className={styles.summaryLabel}>{label}</span><strong>{value}</strong><span className={styles.summarySublabel}>{sublabel}</span></div>;
}

function InfoSection({ title, items }: { title: string; items: InfoItem[] }) {
  return <section className={styles.panelSection}><h4 className={styles.panelSectionTitle}>{title}</h4><InfoGrid items={items} /></section>;
}

function InfoGrid({ items, className }: { items: InfoItem[]; className?: string }) {
  return <div className={cn(styles.infoGrid, className)}>{items.map((item) => <InfoItemView key={item.label} item={item} />)}</div>;
}

interface InfoItem { label: string; value: ReactNode; mono?: boolean; }

function InfoItemView({ item }: { item: InfoItem }) {
  return <div className={styles.infoItem}><span className={styles.infoLabel}>{item.label}</span><strong className={cn(styles.infoValue, item.mono && styles.monoValue)} title={typeof item.value === "string" ? item.value : undefined}>{item.value}</strong></div>;
}

function LatestExecution({ execution, timeZone, hideSummaryJSON }: { execution: ScheduleExecution; timeZone: string; hideSummaryJSON: boolean }) {
  const baseItems: InfoItem[] = [
    { label: t("executionID"), value: execution.id, mono: true },
    { label: t("status"), value: <StatusBadge className="w-fit" value={execution.status} /> },
    { label: t("scheduledAt"), value: formatScheduleDateTime(execution.scheduled_at, timeZone) },
    { label: t("triggeredAt"), value: formatScheduleDateTime(execution.triggered_at, timeZone) },
    { label: t("completedAt"), value: formatScheduleDateTime(execution.completed_at, timeZone) },
  ];
  const summary = execution.reconcile_summary;
  const targetItems: InfoItem[] = execution.execution_mode === "RECONCILE" && summary ? [
    { label: t("scanned"), value: summary.scanned },
    { label: t("findings"), value: summary.findings },
    { label: t("actionsCreated"), value: summary.actions_created },
    { label: t("deferred"), value: summary.deferred },
    { label: t("duration"), value: formatMilliseconds(summary.duration_ms) },
    { label: t("checkpointAdvanced"), value: booleanLabel(summary.checkpoint_advanced) },
    { label: t("cycleCompleted"), value: booleanLabel(summary.cycle_completed) },
  ] : [
    { label: t("targetType"), value: execution.target_summary?.type || execution.target_type || "-" },
    { label: t("targetName"), value: targetName(execution) },
    { label: t("targetID"), value: execution.target_id || "-", mono: true },
  ];

  return <>
    <section className={cn(styles.panelSection, styles.latestSection)}>
      <InfoGrid className={styles.latestGrid} items={[...baseItems, ...targetItems, { label: t("reason"), value: execution.reason || "-" }]} />
    </section>
    {hideSummaryJSON ? null : <JsonDetails title={t("executionSummary")} value={summary?.summary} />}
  </>;
}

interface EngineHealthResult {
  id: string;
  name: string;
  engineType: string;
  result: "SUCCESS" | "FAILED" | "DEFERRED";
  healthStatus: string;
  previousHealthStatus: string;
  changed: boolean;
  checkedAt: string;
  failureSummary: string;
}

interface EngineHealthResultSet {
  items: EngineHealthResult[];
  total: number;
  truncated: boolean;
}

function EngineHealthResults({ execution, results, timeZone }: { execution: ScheduleExecution; results: EngineHealthResultSet; timeZone: string }) {
  const countText = results.truncated || results.total !== results.items.length
    ? t("instanceResultsVisibleCount", { visible: results.items.length, total: results.total })
    : t("instanceResultsCount", { count: results.total });
  return (
    <ListShell>
      <ListToolbar leading={<div className={styles.historyTitle}><strong>{t("instanceResults")}</strong><span className={styles.historyCount}>{countText}</span></div>} />
      <ListTableViewport>
        <div className={styles.instanceTable}>
          <div className={cn("table-head", styles.instanceRow)}><span>{t("sequence")}</span><span>{t("instance")}</span><span>{t("engineType")}</span><span>{t("checkResult")}</span><span>{t("healthStatus")}</span><span>{t("checkedAt")}</span><span>{t("failureReason")}</span></div>
          {results.items.map((item, index) => <EngineHealthResultRow key={item.id || `${item.name}-${index}`} item={item} index={index} timeZone={timeZone} />)}
        </div>
      </ListTableViewport>
    </ListShell>
  );
}

function EngineHealthResultRow({ item, index, timeZone }: { item: EngineHealthResult; index: number; timeZone: string }) {
  const resultTone = item.result === "FAILED" ? "bad" : item.result === "SUCCESS" ? "good" : "muted";
  const resultLabel = item.result === "FAILED" ? t("checkFailed") : item.result === "SUCCESS" ? t("checkSucceeded") : t("checkDeferred");
  const healthStatus = <StatusBadge value={item.healthStatus} />;
  return (
    <div className={cn(styles.dataRow, styles.instanceRow)}>
      <span className="table-sequence-cell">{index + 1}</span>
      <span><strong>{item.name || "-"}</strong></span>
      <span>{item.engineType || "-"}</span>
      <span><StatusBadge tone={resultTone} label={resultLabel} /></span>
      <span>{item.changed ? <Tooltip><TooltipTrigger asChild><span tabIndex={0}>{healthStatus}</span></TooltipTrigger><TooltipContent>{t("previousHealthStatus", { status: getStatusLabel(item.previousHealthStatus) })}</TooltipContent></Tooltip> : healthStatus}</span>
      <span>{formatScheduleDateTime(item.checkedAt, timeZone)}</span>
      <span className={item.failureSummary ? styles.instanceFailure : undefined} title={item.failureSummary}>{item.failureSummary || "-"}</span>
    </div>
  );
}

function EmptyLatestExecution() {
  return <div className={styles.empty}><CalendarClock aria-hidden="true" /><strong>{t("noLatestExecution")}</strong></div>;
}

function JsonDetails({ title, value }: { title: string; value: unknown }) {
  if (!isVisibleJSON(value)) return null;
  return <details className={styles.jsonDetails}><summary>{title}</summary><pre>{JSON.stringify(value, null, 2)}</pre></details>;
}

function ExecutionHistoryTable({ schedule, executions, selectedExecutionID, displayTimeZone, onSelectExecution }: { schedule: TaskSchedule; executions: ScheduleExecution[]; selectedExecutionID?: string | null; displayTimeZone: string; onSelectExecution: (executionID: string) => void }) {
  const isReconcile = schedule.execution_mode === "RECONCILE";
  const className = cn(styles.historyTable, isReconcile ? styles.reconcileTable : styles.materializedTable);
  return (
    <div className={className}>
      {isReconcile ? <ReconcileHistoryHeader /> : <MaterializedHistoryHeader />}
      {executions.length === 0 ? <EmptyState variant="row" inTable>{t("noHistory")}</EmptyState> : executions.map((execution, index) => (
        isReconcile
          ? <ReconcileHistoryRow key={execution.id} execution={execution} index={index} selected={execution.id === selectedExecutionID} timeZone={displayTimeZone} onSelect={() => onSelectExecution(execution.id)} />
          : <MaterializedHistoryRow key={execution.id} execution={execution} index={index} selected={execution.id === selectedExecutionID} timeZone={displayTimeZone} />
      ))}
    </div>
  );
}

function ReconcileHistoryHeader() {
  return <div className={cn("table-head", styles.historyRow)}><span>{t("sequence")}</span><span>{t("executionID")}</span><span>{t("status")}</span><span>{t("scheduledAt")}</span><span>{t("scanned")}</span><span>{t("findings")}</span><span>{t("actionsCreated")}</span><span>{t("duration")}</span><span>{t("checkpointAdvanced")}</span><span>{t("cycleCompleted")}</span><span>{t("completedAt")}</span><span>{t("reason")}</span></div>;
}

function ReconcileHistoryRow({ execution, index, selected, timeZone, onSelect }: { execution: ScheduleExecution; index: number; selected: boolean; timeZone: string; onSelect: () => void }) {
  const summary = execution.reconcile_summary;
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); onSelect(); }
  };
  return (
    <div className={cn(styles.dataRow, styles.historyRow, styles.interactiveRow, selected && styles.selectedRow)} role="button" tabIndex={0} onClick={onSelect} onKeyDown={onKeyDown}>
      <span className="table-sequence-cell">{index + 1}</span>
      <ExecutionIdentity execution={execution} />
      <span><StatusBadge value={execution.status} /></span>
      <span>{formatScheduleDateTime(execution.scheduled_at, timeZone)}</span>
      <span>{summary?.scanned ?? "-"}</span>
      <span>{summary?.findings ?? "-"}</span>
      <span>{summary?.actions_created ?? "-"}</span>
      <span>{formatMilliseconds(summary?.duration_ms)}</span>
      <span>{summary ? booleanLabel(summary.checkpoint_advanced) : "-"}</span>
      <span>{summary ? booleanLabel(summary.cycle_completed) : "-"}</span>
      <span>{formatScheduleDateTime(execution.completed_at, timeZone)}</span>
      <ReasonCell reason={execution.reason} />
    </div>
  );
}

function parseEngineHealthResults(value: unknown): EngineHealthResultSet | null {
  if (!isRecord(value) || !Array.isArray(value.engine_instances)) return null;
  const items = value.engine_instances.flatMap((entry) => {
    if (!isRecord(entry)) return [];
    const failureSummary = stringValue(entry.failure_summary);
    const deferred = entry.deferred === true;
    return [{
      id: stringValue(entry.id),
      name: stringValue(entry.name),
      engineType: stringValue(entry.application_engine_type_id),
      result: deferred ? "DEFERRED" as const : failureSummary ? "FAILED" as const : "SUCCESS" as const,
      healthStatus: stringValue(entry.health_status) || "unknown",
      previousHealthStatus: stringValue(entry.previous_health_status) || "unknown",
      changed: entry.changed === true,
      checkedAt: stringValue(entry.checked_at),
      failureSummary,
    }];
  });
  const total = typeof value.engine_instances_total === "number" && Number.isFinite(value.engine_instances_total)
    ? Math.max(0, Math.trunc(value.engine_instances_total))
    : items.length;
  return { items, total, truncated: value.engine_instances_truncated === true };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value : "";
}

function MaterializedHistoryHeader() {
  return <div className={cn("table-head", styles.historyRow)}><span>{t("sequence")}</span><span>{t("executionID")}</span><span>{t("status")}</span><span>{t("scheduledAt")}</span><span>{t("target")}</span><span>{t("triggeredAt")}</span><span>{t("completedAt")}</span><span>{t("reason")}</span></div>;
}

function MaterializedHistoryRow({ execution, index, selected, timeZone }: { execution: ScheduleExecution; index: number; selected: boolean; timeZone: string }) {
  const navigate = useNavigate();
  const targetPath = scheduleTargetPath(execution);
  const open = targetPath ? () => navigate(targetPath) : undefined;
  const onKeyDown = open ? (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
  } : undefined;
  return (
    <div className={cn(styles.dataRow, styles.historyRow, open && styles.interactiveRow, selected && styles.selectedRow)} role={open ? "button" : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={onKeyDown}>
      <span className="table-sequence-cell">{index + 1}</span>
      <ExecutionIdentity execution={execution} />
      <span><StatusBadge value={execution.status} /></span>
      <span>{formatScheduleDateTime(execution.scheduled_at, timeZone)}</span>
      <span><strong>{targetName(execution)}</strong></span>
      <span>{formatScheduleDateTime(execution.triggered_at, timeZone)}</span>
      <span>{formatScheduleDateTime(execution.completed_at, timeZone)}</span>
      <ReasonCell reason={execution.reason} />
    </div>
  );
}

function ExecutionIdentity({ execution }: { execution: ScheduleExecution }) {
  return <span><strong className={styles.monoValue}>{execution.id}</strong></span>;
}

function ReasonCell({ reason }: { reason?: string }) {
  return <span className={reason ? styles.historyReason : undefined} title={reason}>{reason || "-"}</span>;
}

function scheduleSettingItems(schedule: TaskSchedule, displayTimeZone: string): InfoItem[] {
  return [
    { label: t("triggerType"), value: schedule.trigger_type },
    {
      label: schedule.trigger_type === "CRON" ? t("cronExpression") : t("runAt"),
      value: schedule.trigger_type === "CRON"
        ? <CronExpressionValue expression={schedule.cron_expression} scheduleTimeZone={schedule.time_zone} />
        : formatScheduleDateTime(schedule.run_at, displayTimeZone),
    },
    { label: t("scheduleTimeZone"), value: schedule.time_zone || "UTC" },
    { label: t("displayTimeZone"), value: displayTimeZone },
    { label: t("nextTrigger"), value: formatScheduleDateTime(schedule.next_trigger_at, displayTimeZone) },
    { label: t("systemKey"), value: schedule.system_key || "-", mono: true },
    { label: t("resourceVersion"), value: schedule.resource_version },
  ];
}

function CronExpressionValue({ expression, scheduleTimeZone }: { expression?: string; scheduleTimeZone: string }) {
  if (!expression) return <>-</>;
  return (
    <span className={styles.cronValue}>
      <code className={styles.cronCode}>{expression}</code>
      <small className={styles.cronDescription}>（{describeCron(expression)} · {scheduleTimeZone || "UTC"}）</small>
    </span>
  );
}

function executionSettingItems(schedule: TaskSchedule): InfoItem[] {
  if (schedule.execution_mode === "RECONCILE") {
    const spec = schedule.reconcile_spec;
    return [
      { label: t("reconcileName"), value: spec?.display_name || spec?.reconcile_ref || "-" },
      { label: t("reconcileRef"), value: spec?.reconcile_ref || "-", mono: true },
      { label: t("maxParallelism"), value: spec?.max_parallelism ?? "-" },
      { label: t("maxItemsPerRun"), value: spec?.max_items_per_run ?? "-" },
      { label: t("perItemTimeout"), value: formatSeconds(spec?.per_item_timeout_seconds) },
      { label: t("overallTimeout"), value: formatSeconds(spec?.overall_timeout_seconds) },
    ];
  }
  return [
    { label: t("targetType"), value: schedule.target_summary?.type || schedule.target?.type || "-" },
    { label: t("targetName"), value: schedule.target_summary ? getTaskDisplayName({ name: schedule.target_summary.name, nameI18n: schedule.target_summary.name_i18n }) : "-" },
    { label: t("targetFunction"), value: schedule.target_summary?.function_ref || "-", mono: true },
    { label: t("targetTaskCount"), value: schedule.target_summary?.task_count ?? "-" },
  ];
}

function retentionItems(schedule: TaskSchedule): InfoItem[] {
  const retention = schedule.history_retention;
  return [
    { label: t("successRetention"), value: t("countUnit", { count: retention.success_count }) },
    { label: t("failureRetention"), value: t("countUnit", { count: retention.failure_count }) },
    { label: t("failureDuration"), value: formatSeconds(retention.failure_duration_seconds) },
    { label: t("skippedRetention"), value: t("countUnit", { count: retention.skipped_count }) },
    { label: t("runtimeRetention"), value: formatSeconds(retention.runtime_retention_seconds) },
  ];
}

function ownershipItems(schedule: TaskSchedule, displayTimeZone: string): InfoItem[] {
  return [
    { label: t("project"), value: schedule.project_id },
    { label: t("namespace"), value: schedule.namespace },
    { label: t("createdBy"), value: schedule.created_by || "-" },
    { label: t("createdAt"), value: formatScheduleDateTime(schedule.created_at, displayTimeZone) },
    { label: t("updatedAt"), value: formatScheduleDateTime(schedule.updated_at, displayTimeZone) },
  ];
}

function reconcileStateItems(state: ScheduleReconcileState, timeZone: string): InfoItem[] {
  return [
    { label: t("lastStartedAt"), value: formatScheduleDateTime(state.last_started_at, timeZone) },
    { label: t("lastCompletedAt"), value: formatScheduleDateTime(state.last_completed_at, timeZone) },
    { label: t("checkpointAge"), value: formatSeconds(state.checkpoint_age_seconds) },
    { label: t("consecutiveFailures"), value: state.consecutive_failures },
    { label: t("totalRuns"), value: state.total_runs },
    { label: t("totalScanned"), value: state.total_scanned },
    { label: t("totalFindings"), value: state.total_findings },
    { label: t("totalActionsCreated"), value: state.total_actions_created },
    { label: t("stateUpdatedAt"), value: formatScheduleDateTime(state.updated_at, timeZone) },
  ];
}

function scheduleTargetPath(execution: ScheduleExecution) {
  if (!execution.target_id || !execution.target_type) return "";
  const view = execution.target_type === "ATOMIC_TASK" ? "atomic" : execution.target_type === "TASK_GROUP" ? "groups" : "dags";
  return `/task-center/${view}/${encodeURIComponent(execution.target_id)}`;
}

function scheduleName(schedule: TaskSchedule) {
  return getTaskDisplayName({ name: schedule.name || "-", nameI18n: schedule.name_i18n });
}

function targetName(execution: ScheduleExecution) {
  return execution.target_summary
    ? getTaskDisplayName({ name: execution.target_summary.name, nameI18n: execution.target_summary.name_i18n })
    : t("targetUnavailable");
}

function executionModeLabel(mode: TaskSchedule["execution_mode"]) {
  return mode === "RECONCILE" ? t("reconcileMode") : t("materializedMode");
}

function managementModeLabel(mode: TaskSchedule["management_mode"]) {
  return mode === "SYSTEM" ? t("systemSchedule") : t("userSchedule");
}

function formatMilliseconds(value?: number) {
  if (value === undefined) return "-";
  return value < 1000 ? `${value} ms` : `${(value / 1000).toFixed(2)} s`;
}

function formatScheduleDateTime(value: string | null | undefined, timeZone: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  try {
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone: timeZone || "UTC",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      hourCycle: "h23",
    }).formatToParts(date);
    const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value || "";
    return `${part("year")}/${part("month")}/${part("day")} ${part("hour")}:${part("minute")}:${part("second")}`;
  } catch {
    return String(value);
  }
}

function getUserTimeZone() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function describeCron(expression: string) {
  try {
    const locale = getActiveLocale() === "zh-CN" ? "zh_CN" : "en";
    const description = cronstrue.toString(expression, {
      locale,
      use24HourTimeFormat: true,
      throwExceptionOnParseError: true,
    });
    if (locale !== "zh_CN") return description;

    const verboseDescription = cronstrue.toString(expression, {
      locale,
      use24HourTimeFormat: true,
      throwExceptionOnParseError: true,
      verbose: true,
    });
    const dailySuffix = `, ${t("cronEveryDay")}`;
    const atPrefix = t("cronAtPrefix");
    const isDailyTime = verboseDescription.startsWith(atPrefix) && verboseDescription.endsWith(dailySuffix);
    const time = isDailyTime ? verboseDescription.slice(atPrefix.length, -dailySuffix.length) : "";
    return isDailyTime ? t("cronDailyAt", { time }) : description;
  } catch {
    return t("cronDescriptionUnavailable");
  }
}

function formatSeconds(value?: number) {
  if (value === undefined) return "-";
  if (value >= 86400 && value % 86400 === 0) return t("days", { count: value / 86400 });
  if (value >= 3600 && value % 3600 === 0) return t("hours", { count: value / 3600 });
  if (value >= 60 && value % 60 === 0) return t("minutes", { count: value / 60 });
  return t("seconds", { count: value });
}

function booleanLabel(value: boolean) { return value ? t("yes") : t("no"); }

function isVisibleJSON(value: unknown) {
  return Boolean(value && typeof value === "object" && Object.keys(value as object).length > 0);
}

function t(key: string, values?: Record<string, unknown>) {
  return i18nText(`scheduleDetail.${key}`, values || {}, "task-center");
}
