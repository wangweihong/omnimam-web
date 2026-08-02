import { useQuery } from "@tanstack/react-query";
import { ChevronLeft, ChevronRight, Download, FileClock, FileText, LoaderCircle, Search } from "lucide-react";
import { type KeyboardEvent, useEffect, useMemo, useState } from "react";

import { ApiErrorView } from "../ApiErrorView";
import { StatusBadge } from "../StatusBadge";
import { formatDateTime, getStatusLabel, getTaskDisplayName, translate as i18nText } from "@/i18n";
import {
  DAGExecutionEventTypeValues,
  download_task_attempt_logs,
  list_dag_task_group_events,
  list_dag_task_group_timeline,
  list_task_attempt_logs,
  type AtomicTask,
  type DAGExecutionEvent,
  type DAGExecutionEventType,
  type DAGTimelineRow,
  type TaskAttempt,
  type TaskAttemptLog,
  type TaskExecutorSummary,
} from "@/shared/api/generated/task-center-client";
import { queryKeys } from "@/shared/query-keys";
import { Button } from "./button";
import { Input } from "./input";
import { ListPagination, ListTableViewport } from "./list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

const eventPageSize = 20;
const timelinePageSize = 100;

interface NodeContext {
  dagId: string;
  nodeKey: string;
  atomicTaskId?: string;
  attemptId?: string;
}

export function DAGNodeEventsPanel({ dagId, nodeKey, atomicTaskId, attemptId }: NodeContext) {
  const [page, setPage] = useState(0);
  const [eventType, setEventType] = useState<string>("ALL");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  useEffect(() => setPage(0), [nodeKey, atomicTaskId, attemptId, eventType, sortOrder]);
  const params = {
    page_num: page,
    page_size: eventPageSize,
    node_key: nodeKey,
    atomic_task_id: atomicTaskId,
    task_attempt_id: attemptId,
    event_types: eventType === "ALL" ? undefined : eventType,
    sort_order: sortOrder,
  } as const;
  const query = useQuery({
    queryKey: queryKeys.tasks.dagEvents(dagId, params),
    queryFn: () => list_dag_task_group_events({ dag_task_group_id: dagId, ...params }),
    enabled: Boolean(dagId && nodeKey),
  });
  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / eventPageSize));

  return <div className="dag-events-panel">
    <div className="dag-observability-toolbar">
      <Select value={eventType} onValueChange={setEventType}>
        <SelectTrigger size="sm" className="min-w-32 flex-1" aria-label={i18nText("dagWorkbench.eventType", {}, "task-center")}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="ALL">{i18nText("dagWorkbench.allEventTypes", {}, "task-center")}</SelectItem>
          {DAGExecutionEventTypeValues.map((value) => <SelectItem key={value} value={value}>{eventTypeLabel(value)}</SelectItem>)}
        </SelectContent>
      </Select>
      <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as "asc" | "desc")}>
        <SelectTrigger size="sm" className="min-w-32 flex-1" aria-label={i18nText("dagWorkbench.eventOrder", {}, "task-center")}><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="desc">{i18nText("dagWorkbench.newestFirst", {}, "task-center")}</SelectItem>
          <SelectItem value="asc">{i18nText("dagWorkbench.oldestFirst", {}, "task-center")}</SelectItem>
        </SelectContent>
      </Select>
    </div>
    <ApiErrorView error={query.error} title={i18nText("dagWorkbench.eventsLoadError", {}, "task-center")} />
    {query.isFetching && !items.length ? <ObservabilityLoading label={i18nText("dagWorkbench.loadingEvents", {}, "task-center")} /> : null}
    {!query.isFetching && !query.error && !items.length ? <ObservabilityEmpty icon={<FileClock />} label={i18nText("dagWorkbench.noEvents", {}, "task-center")} /> : null}
    {items.length ? <div className="dag-event-list">{items.map((event) => <DAGEventRow key={event.id} event={event} />)}</div> : null}
    {total > eventPageSize ? <ListPagination total={total} itemCount={items.length} pageIndex={Math.min(page, pageCount - 1)} pageSize={eventPageSize} pageCount={pageCount} loading={query.isFetching} pageSizeOptions={[eventPageSize]} onPageChange={setPage} onPageSizeChange={() => undefined} /> : null}
  </div>;
}

export function DAGNodeHoverEvents({ dagId, nodeKey, enabled }: { dagId: string; nodeKey: string; enabled: boolean }) {
  const params = { page_num: 0, page_size: 6, node_key: nodeKey, sort_order: "desc" as const };
  const query = useQuery({
    queryKey: queryKeys.tasks.dagEvents(dagId, { scope: "hover", ...params }),
    queryFn: () => list_dag_task_group_events({ dag_task_group_id: dagId, ...params }),
    enabled: enabled && Boolean(dagId && nodeKey),
    staleTime: 15_000,
  });
  if (!enabled) return null;
  if (query.isFetching && !query.data) return <div className="dag-hover-events-loading"><LoaderCircle className="animate-spin" />{i18nText("dagWorkbench.loadingEvents", {}, "task-center")}</div>;
  if (query.error) return <span className="dag-hover-events-error">{i18nText("dagWorkbench.eventsUnavailable", {}, "task-center")}</span>;
  const items = query.data?.items ?? [];
  if (!items.length) return <span className="dag-hover-events-empty">{i18nText("dagWorkbench.noRecentEvents", {}, "task-center")}</span>;
  return <div className="dag-hover-events">{items.map((event) => <div key={event.id}><span>{formatDateTime(event.occurred_at)}</span><strong>{eventTypeLabel(event.event_type)}</strong></div>)}</div>;
}

export function DAGAttemptLogsPanel({ task, attempt }: { task: AtomicTask | null; attempt: TaskAttempt | null }) {
  const [draftKeyword, setDraftKeyword] = useState("");
  const [keyword, setKeyword] = useState("");
  const [level, setLevel] = useState("ALL");
  const [source, setSource] = useState("ALL");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const [cursor, setCursor] = useState<string | undefined>();
  const [direction, setDirection] = useState<"forward" | "backward">("forward");
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<unknown>(null);

  useEffect(() => { setCursor(undefined); setDirection("forward"); }, [attempt?.id, keyword, level, source, sortOrder]);
  const filters = {
    keyword: keyword || undefined,
    levels: level === "ALL" ? undefined : level,
    sources: source === "ALL" ? undefined : source,
    sort_order: sortOrder,
  } as const;
  const params = {
    atomic_task_id: task?.id || "",
    task_attempt_id: attempt?.id || "",
    page_size: 100,
    cursor,
    direction,
    ...filters,
  };
  const query = useQuery({
    queryKey: queryKeys.tasks.attemptLogs(task?.id || "", attempt?.id || "", params),
    queryFn: () => list_task_attempt_logs(params),
    enabled: Boolean(task?.id && attempt?.id),
  });
  const items = query.data?.items ?? [];

  function submitSearch() {
    if (draftKeyword === keyword) void query.refetch();
    else setKeyword(draftKeyword.trim());
  }

  async function downloadLogs() {
    if (!task || !attempt) return;
    setDownloading(true);
    setDownloadError(null);
    try {
      const text = await download_task_attempt_logs({ atomic_task_id: task.id, task_attempt_id: attempt.id, ...filters });
      downloadText(text, `${safeFileName(getTaskDisplayName({ name: task.name || task.id, nameI18n: task.name_i18n }))}-attempt-${attempt.attempt_no}.log`);
    } catch (error) {
      setDownloadError(error);
    } finally {
      setDownloading(false);
    }
  }

  if (!task || !attempt) return <ObservabilityEmpty icon={<FileText />} label={i18nText("dagWorkbench.selectAttemptForLogs", {}, "task-center")} />;
  return <div className="dag-logs-panel">
    <div className="dag-selected-attempt-summary">
      <div><strong>{i18nText("dagWorkbench.attemptNumber", { count: attempt.attempt_no }, "task-center")}</strong><StatusBadge value={attempt.status} /></div>
      {attempt.executor ? <span>{attempt.executor.display_name} · {executorTypeLabel(attempt.executor.type)}</span> : null}
    </div>
    <div className="dag-observability-toolbar dag-log-toolbar">
      <div className="dag-log-search">
        <Input value={draftKeyword} onChange={(event) => setDraftKeyword(event.target.value)} onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === "Enter") submitSearch(); }} placeholder={i18nText("dagWorkbench.searchLogs", {}, "task-center")} aria-label={i18nText("dagWorkbench.searchLogs", {}, "task-center")} />
        <IconButton label={i18nText("dagWorkbench.searchLogs", {}, "task-center")} onClick={submitSearch}><Search /></IconButton>
      </div>
      <Select value={level} onValueChange={setLevel}><SelectTrigger size="sm" className="min-w-26" aria-label={i18nText("dagWorkbench.logLevel", {}, "task-center")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">{i18nText("dagWorkbench.allLogLevels", {}, "task-center")}</SelectItem><SelectItem value="INFO">INFO</SelectItem><SelectItem value="WARN">WARN</SelectItem><SelectItem value="ERROR">ERROR</SelectItem></SelectContent></Select>
      <Select value={source} onValueChange={setSource}><SelectTrigger size="sm" className="min-w-26" aria-label={i18nText("dagWorkbench.logSource", {}, "task-center")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="ALL">{i18nText("dagWorkbench.allLogSources", {}, "task-center")}</SelectItem><SelectItem value="LIFECYCLE">{i18nText("dagWorkbench.lifecycleLog", {}, "task-center")}</SelectItem><SelectItem value="WORKER">Worker</SelectItem></SelectContent></Select>
      <Select value={sortOrder} onValueChange={(value) => setSortOrder(value as "asc" | "desc")}><SelectTrigger size="sm" className="min-w-26" aria-label={i18nText("dagWorkbench.logOrder", {}, "task-center")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="asc">{i18nText("dagWorkbench.oldestFirst", {}, "task-center")}</SelectItem><SelectItem value="desc">{i18nText("dagWorkbench.newestFirst", {}, "task-center")}</SelectItem></SelectContent></Select>
      <IconButton label={i18nText("dagWorkbench.downloadLogs", {}, "task-center")} disabled={downloading} onClick={() => void downloadLogs()}>{downloading ? <LoaderCircle className="animate-spin" /> : <Download />}</IconButton>
    </div>
    <ApiErrorView error={query.error || downloadError} title={query.error ? i18nText("dagWorkbench.logsLoadError", {}, "task-center") : i18nText("dagWorkbench.logsDownloadError", {}, "task-center")} />
    {query.isFetching && !items.length ? <ObservabilityLoading label={i18nText("dagWorkbench.loadingLogs", {}, "task-center")} /> : null}
    {!query.isFetching && !query.error && !items.length ? <ObservabilityEmpty icon={<FileText />} label={i18nText("dagWorkbench.noLogs", {}, "task-center")} /> : null}
    {items.length ? <ListTableViewport><div className="omni-table dag-log-table"><div className="table-head dag-log-table-row"><span>{i18nText("dagWorkbench.sequence", {}, "task-center")}</span><span>{i18nText("dagWorkbench.occurredAt", {}, "task-center")}</span><span>{i18nText("dagWorkbench.logLevel", {}, "task-center")}</span><span>{i18nText("dagWorkbench.logSource", {}, "task-center")}</span><span>{i18nText("dagWorkbench.logMessage", {}, "task-center")}</span></div>{items.map((log) => <DAGLogRow key={`${log.sequence}-${log.occurred_at}`} log={log} />)}</div></ListTableViewport> : null}
    <div className="dag-log-cursors">
      <IconButton label={i18nText("dagWorkbench.previousLogs", {}, "task-center")} disabled={!query.data?.previous_cursor || query.isFetching} onClick={() => { setCursor(query.data?.previous_cursor || undefined); setDirection("backward"); }}><ChevronLeft /></IconButton>
      <span>{i18nText("dagWorkbench.logCount", { count: query.data?.total ?? 0 }, "task-center")}</span>
      <IconButton label={i18nText("dagWorkbench.nextLogs", {}, "task-center")} disabled={!query.data?.next_cursor || query.isFetching} onClick={() => { setCursor(query.data?.next_cursor || undefined); setDirection("forward"); }}><ChevronRight /></IconButton>
    </div>
  </div>;
}

export function DAGExactTimeline({ dagId, active, onSelect }: { dagId: string; active: boolean; onSelect: (nodeKey: string, taskId: string) => void }) {
  const [page, setPage] = useState(0);
  const params = { page_num: page, page_size: timelinePageSize };
  const query = useQuery({
    queryKey: queryKeys.tasks.dagTimeline(dagId, params),
    queryFn: () => list_dag_task_group_timeline({ dag_task_group_id: dagId, ...params }),
    enabled: active && Boolean(dagId),
  });
  const rows = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / timelinePageSize));
  const domain = useMemo(() => timelineDomain(rows), [rows]);
  return <section className="dag-timeline-view is-exact">
    <ApiErrorView error={query.error} title={i18nText("dagWorkbench.timelineLoadError", {}, "task-center")} />
    {query.isFetching && !rows.length ? <ObservabilityLoading label={i18nText("dagWorkbench.loadingTimeline", {}, "task-center")} /> : null}
    {!query.isFetching && !query.error && !rows.length ? <ObservabilityEmpty icon={<FileClock />} label={i18nText("dagWorkbench.noTimeline", {}, "task-center")} /> : null}
    {rows.length ? <><header><span>{i18nText("dagWorkbench.node", {}, "task-center")}</span><span>{formatDateTime(new Date(domain.min).toISOString())}</span><span>{formatDateTime(new Date(domain.max).toISOString())}</span></header>{rows.map((row) => <TimelineRow key={row.atomic_task_id} row={row} domain={domain} onSelect={onSelect} />)}</> : null}
    {total > timelinePageSize ? <ListPagination total={total} itemCount={rows.length} pageIndex={Math.min(page, pageCount - 1)} pageSize={timelinePageSize} pageCount={pageCount} loading={query.isFetching} pageSizeOptions={[timelinePageSize]} onPageChange={setPage} onPageSizeChange={() => undefined} /> : null}
  </section>;
}

function DAGEventRow({ event }: { event: DAGExecutionEvent }) {
  return <div className="dag-event-row"><span className="dag-event-marker" aria-hidden="true" /><div><span>{formatDateTime(event.occurred_at)}</span><strong>{eventTypeLabel(event.event_type)}</strong>{event.message ? <p>{event.message}</p> : null}{event.error ? <p className="is-error">{event.error.code || event.error.message || event.error.detail}</p> : null}</div>{event.status ? <StatusBadge value={event.status} /> : null}</div>;
}

function DAGLogRow({ log }: { log: TaskAttemptLog }) {
  return <div className={`omni-table-row dag-log-table-row is-${log.level.toLocaleLowerCase()}`}><span>{log.sequence}</span><span>{formatDateTime(log.occurred_at)}</span><span>{log.level}</span><span>{log.source}</span><span>{log.message}</span></div>;
}

function TimelineRow({ row, domain, onSelect }: { row: DAGTimelineRow; domain: { min: number; max: number }; onSelect: (nodeKey: string, taskId: string) => void }) {
  const range = Math.max(1, domain.max - domain.min);
  const helper = `${getStatusLabel(row.status)}${row.complete ? "" : ` · ${i18nText("dagWorkbench.partialTimeline", {}, "task-center")}`}`;
  return <Tooltip><TooltipTrigger asChild><button type="button" className="dag-timeline-row" onClick={() => onSelect(row.node_key, row.atomic_task_id)}><span><strong>{getTaskDisplayName({ name: row.atomic_task_name, nameI18n: row.atomic_task_name_i18n })}</strong></span><span className="dag-timeline-track">{row.segments.map((segment, index) => {
    const start = Date.parse(segment.started_at);
    const end = segment.completed_at ? Date.parse(segment.completed_at) : domain.max;
    return <i key={`${segment.phase}-${segment.attempt_no ?? 0}-${index}`} className={`is-${segment.phase.toLocaleLowerCase().replace(/_/g, "-")}${segment.complete ? "" : " is-incomplete"}`} style={{ left: `${((start - domain.min) / range) * 100}%`, width: `${Math.max(0.8, ((end - start) / range) * 100)}%` }} title={`${timelinePhaseLabel(segment.phase)} · ${formatDateTime(segment.started_at)} - ${formatDateTime(segment.completed_at ?? undefined)}`} />;
  })}</span></button></TooltipTrigger><TooltipContent>{helper}</TooltipContent></Tooltip>;
}

function timelineDomain(rows: DAGTimelineRow[]) {
  const values = rows.flatMap((row) => row.segments.flatMap((segment) => [Date.parse(segment.started_at), segment.completed_at ? Date.parse(segment.completed_at) : Date.now()])).filter(Number.isFinite);
  const min = values.length ? Math.min(...values) : Date.now();
  const max = values.length ? Math.max(...values) : min + 1;
  return { min, max: Math.max(min + 1, max) };
}

function eventTypeLabel(value: DAGExecutionEventType) { return i18nText(`dagWorkbench.eventTypes.${value}`, {}, "task-center"); }
function executorTypeLabel(value: TaskExecutorSummary["type"]) { return i18nText(`dagWorkbench.executorTypes.${value}`, {}, "task-center"); }
function timelinePhaseLabel(value: DAGTimelineRow["segments"][number]["phase"]) { return i18nText(`dagWorkbench.timelinePhases.${value}`, {}, "task-center"); }
function safeFileName(value: string) { return value.replace(/[^a-zA-Z0-9._-]+/g, "-").replace(/^-+|-+$/g, "") || "task"; }
function downloadText(value: string, fileName: string) { const url = URL.createObjectURL(new Blob([value], { type: "text/plain;charset=UTF-8" })); const link = document.createElement("a"); link.href = url; link.download = fileName; link.click(); URL.revokeObjectURL(url); }

function ObservabilityLoading({ label }: { label: string }) { return <div className="dag-inspector-loading"><LoaderCircle className="animate-spin" />{label}</div>; }
function ObservabilityEmpty({ icon, label }: { icon: React.ReactNode; label: string }) { return <div className="dag-inspector-empty compact">{icon}{label}</div>; }
function IconButton({ label, disabled, onClick, children }: { label: string; disabled?: boolean; onClick: () => void; children: React.ReactNode }) { return <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={label} disabled={disabled} onClick={onClick}>{children}</Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>; }
