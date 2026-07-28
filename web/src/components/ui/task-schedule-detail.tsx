import { type KeyboardEvent, type ReactNode } from "react";
import { CalendarClock, RefreshCw } from "lucide-react";
import { useNavigate } from "react-router-dom";
import cronstrue from "cronstrue";
import "cronstrue/locales/zh_CN";

import type { ScheduleExecution, ScheduleReconcileState, TaskSchedule } from "@omnimam/shared";
import { getActiveLocale, getTaskDisplayName, translate as i18nText } from "@/i18n";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { Card } from "./card";
import { ListPagination, ListShell, ListTableViewport, ListToolbar } from "./list";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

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
  const summary = schedule.summary;
  const latestExecution = schedule.last_execution ?? executions[0];
  const isReconcile = schedule.execution_mode === "RECONCILE";
  const displayTimeZone = getUserTimeZone();

  return (
    <div className="task-schedule-detail">
      <section className="task-schedule-identity" aria-labelledby="task-schedule-name">
        <div className="task-schedule-identity-icon" aria-hidden="true"><CalendarClock /></div>
        <div className="task-schedule-identity-copy">
          <h2 id="task-schedule-name">{scheduleName(schedule)}</h2>
          {schedule.description ? <p>{schedule.description}</p> : null}
          <small title={schedule.id}>{schedule.id}</small>
        </div>
        <div className="task-schedule-identity-badges">
          <StatusBadge value={schedule.status} />
          <span className="task-schedule-mode-badge">{executionModeLabel(schedule.execution_mode)}</span>
          <span className="task-schedule-mode-badge">{managementModeLabel(schedule.management_mode)}</span>
        </div>
      </section>

      <section className="task-schedule-summary-strip" aria-label={t("summaryTitle")}>
        <SummaryMetric label={t("totalTriggered")} value={summary.total_triggered ?? 0} sublabel={t("historicalTotal")} tone="total" />
        <SummaryMetric label={t("success")} value={summary.success ?? 0} sublabel={(summary.failed ?? 0) > 0 ? t("successWithFailures") : t("runningNormally")} tone="good" />
        <SummaryMetric label={t("failed")} value={summary.failed ?? 0} sublabel={(summary.failed ?? 0) > 0 ? t("needsAttention") : t("noFailures")} tone="bad" />
        <SummaryMetric label={t("skipped")} value={summary.skipped_overlap ?? 0} sublabel={t("overlapPolicy")} tone="warning" />
        <SummaryMetric label={t("running")} value={summary.running ?? 0} sublabel={t("currentlyActive")} tone="active" />
        <SummaryMetric label={t("canceled")} value={summary.canceled ?? 0} sublabel={t("historicalTotal")} />
      </section>

      <div className="task-schedule-primary-grid">
        <Card className="task-schedule-panel task-schedule-config-panel">
          <h3>{t("configuration")}</h3>
          <InfoSection title={t("scheduleSettings")} items={scheduleSettingItems(schedule, displayTimeZone)} />
          <InfoSection title={isReconcile ? t("reconcileSpec") : t("targetSettings")} items={executionSettingItems(schedule)} />
          <InfoSection title={t("retentionPolicy")} items={retentionItems(schedule)} />
          <InfoSection title={t("ownership")} items={ownershipItems(schedule, displayTimeZone)} />
          <JsonDetails
            title={isReconcile ? t("reconcileConfig") : t("targetTemplate")}
            value={isReconcile ? schedule.reconcile_spec?.config : schedule.target?.template}
          />
        </Card>

        <Card className="task-schedule-panel task-schedule-latest-panel">
          <h3>{t("latestExecution")}</h3>
          {latestExecution ? <LatestExecution execution={latestExecution} timeZone={displayTimeZone} /> : <EmptyLatestExecution />}
          {isReconcile ? (
            <section className="task-schedule-panel-section">
              <h4>{t("reconcileState")}</h4>
              {reconcileLoading && !reconcileState ? <div className="task-schedule-inline-state">{t("loadingReconcileState")}</div> : null}
              {reconcileError && !reconcileState ? <div className="task-schedule-inline-error" role="status">{t("reconcileStateUnavailable")}</div> : null}
              {reconcileState ? <InfoGrid items={reconcileStateItems(reconcileState, displayTimeZone)} /> : null}
            </section>
          ) : null}
        </Card>
      </div>

      <ListShell className="task-schedule-history-shell">
        <ListToolbar leading={<div className="task-schedule-history-title"><strong>{t("executionHistory")}</strong><span>{t("historyCount", { count: executionTotal })}</span></div>}>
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
          <ExecutionHistoryTable schedule={schedule} executions={executions} selectedExecutionID={selectedExecutionID} displayTimeZone={displayTimeZone} />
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
  return <div className={`task-schedule-summary-metric is-${tone}${value === 0 ? " is-zero" : ""}`}><span className="task-schedule-summary-label">{label}</span><strong>{value}</strong><span className="task-schedule-summary-sublabel">{sublabel}</span></div>;
}

function InfoSection({ title, items }: { title: string; items: InfoItem[] }) {
  return <section className="task-schedule-panel-section"><h4>{title}</h4><InfoGrid items={items} /></section>;
}

function InfoGrid({ items, className }: { items: InfoItem[]; className?: string }) {
  return <div className={`task-schedule-info-grid${className ? ` ${className}` : ""}`}>{items.map((item) => <InfoItemView key={item.label} item={item} />)}</div>;
}

interface InfoItem { label: string; value: ReactNode; mono?: boolean; }

function InfoItemView({ item }: { item: InfoItem }) {
  return <div className="task-schedule-info-item"><span>{item.label}</span><strong className={item.mono ? "is-mono" : undefined} title={typeof item.value === "string" ? item.value : undefined}>{item.value}</strong></div>;
}

function LatestExecution({ execution, timeZone }: { execution: ScheduleExecution; timeZone: string }) {
  const baseItems: InfoItem[] = [
    { label: t("executionID"), value: execution.id, mono: true },
    { label: t("status"), value: <StatusBadge value={execution.status} /> },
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
    <section className="task-schedule-panel-section task-schedule-latest-section">
      <InfoGrid className="task-schedule-latest-grid" items={[...baseItems, ...targetItems, { label: t("reason"), value: execution.reason || "-" }]} />
    </section>
    <JsonDetails title={t("executionSummary")} value={summary?.summary} />
  </>;
}

function EmptyLatestExecution() {
  return <div className="task-schedule-empty"><CalendarClock aria-hidden="true" /><strong>{t("noLatestExecution")}</strong></div>;
}

function JsonDetails({ title, value }: { title: string; value: unknown }) {
  if (!isVisibleJSON(value)) return null;
  return <details className="task-schedule-json"><summary>{title}</summary><pre>{JSON.stringify(value, null, 2)}</pre></details>;
}

function ExecutionHistoryTable({ schedule, executions, selectedExecutionID, displayTimeZone }: { schedule: TaskSchedule; executions: ScheduleExecution[]; selectedExecutionID?: string | null; displayTimeZone: string }) {
  const isReconcile = schedule.execution_mode === "RECONCILE";
  const className = `table task-schedule-history-table ${isReconcile ? "is-reconcile" : "is-materialized"}`;
  return (
    <div className={className}>
      {isReconcile ? <ReconcileHistoryHeader /> : <MaterializedHistoryHeader />}
      {executions.length === 0 ? <div className="table-row task-empty-row">{t("noHistory")}</div> : executions.map((execution, index) => (
        isReconcile
          ? <ReconcileHistoryRow key={execution.id} execution={execution} index={index} selected={execution.id === selectedExecutionID} timeZone={displayTimeZone} />
          : <MaterializedHistoryRow key={execution.id} execution={execution} index={index} selected={execution.id === selectedExecutionID} timeZone={displayTimeZone} />
      ))}
    </div>
  );
}

function ReconcileHistoryHeader() {
  return <div className="table-head task-schedule-history-row"><span>{t("sequence")}</span><span>{t("executionID")}</span><span>{t("status")}</span><span>{t("scheduledAt")}</span><span>{t("scanned")}</span><span>{t("findings")}</span><span>{t("actionsCreated")}</span><span>{t("duration")}</span><span>{t("checkpointAdvanced")}</span><span>{t("cycleCompleted")}</span><span>{t("completedAt")}</span><span>{t("reason")}</span></div>;
}

function ReconcileHistoryRow({ execution, index, selected, timeZone }: { execution: ScheduleExecution; index: number; selected: boolean; timeZone: string }) {
  const summary = execution.reconcile_summary;
  return (
    <div className={`table-row task-schedule-history-row${selected ? " selected" : ""}`}>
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

function MaterializedHistoryHeader() {
  return <div className="table-head task-schedule-history-row"><span>{t("sequence")}</span><span>{t("executionID")}</span><span>{t("status")}</span><span>{t("scheduledAt")}</span><span>{t("target")}</span><span>{t("triggeredAt")}</span><span>{t("completedAt")}</span><span>{t("reason")}</span></div>;
}

function MaterializedHistoryRow({ execution, index, selected, timeZone }: { execution: ScheduleExecution; index: number; selected: boolean; timeZone: string }) {
  const navigate = useNavigate();
  const targetPath = scheduleTargetPath(execution);
  const open = targetPath ? () => navigate(targetPath) : undefined;
  const onKeyDown = open ? (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); }
  } : undefined;
  return (
    <div className={`table-row task-schedule-history-row${open ? " clickable" : ""}${selected ? " selected" : ""}`} role={open ? "button" : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={onKeyDown}>
      <span className="table-sequence-cell">{index + 1}</span>
      <ExecutionIdentity execution={execution} />
      <span><StatusBadge value={execution.status} /></span>
      <span>{formatScheduleDateTime(execution.scheduled_at, timeZone)}</span>
      <span><strong>{targetName(execution)}</strong><small>{execution.target_summary?.type || execution.target_type || t("targetUnavailable")}</small></span>
      <span>{formatScheduleDateTime(execution.triggered_at, timeZone)}</span>
      <span>{formatScheduleDateTime(execution.completed_at, timeZone)}</span>
      <ReasonCell reason={execution.reason} />
    </div>
  );
}

function ExecutionIdentity({ execution }: { execution: ScheduleExecution }) {
  return <span title={execution.id}><strong className="is-mono">{execution.id}</strong><small>{execution.execution_mode}</small></span>;
}

function ReasonCell({ reason }: { reason?: string }) {
  return <span className={reason ? "task-schedule-history-reason" : undefined} title={reason}>{reason || "-"}</span>;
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
    <span className="task-schedule-cron-value">
      <code>{expression}</code>
      <small className="task-schedule-cron-description">（{describeCron(expression)} · {scheduleTimeZone || "UTC"}）</small>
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
  return getTaskDisplayName({ name: schedule.name || schedule.id, nameI18n: schedule.name_i18n });
}

function targetName(execution: ScheduleExecution) {
  return execution.target_summary
    ? getTaskDisplayName({ name: execution.target_summary.name, nameI18n: execution.target_summary.name_i18n })
    : execution.target_id || t("targetUnavailable");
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
