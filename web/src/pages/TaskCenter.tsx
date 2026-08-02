import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ArrowLeft, Ban, CalendarClock, CirclePlay, LoaderCircle, MoreHorizontal, Pause, Pencil, Play, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { Link, useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { z } from "zod";
import {
  cancel_atomic_task,
  cancel_dag_task_group,
  cancel_task_group,
  delete_task_schedule,
  get_atomic_task,
  get_dag_task_group,
  get_task_group,
  get_task_schedule,
  get_task_schedule_reconcile_state,
  list_atomic_task_attempts,
  list_atomic_tasks,
  list_dag_task_group_tasks,
  list_dag_task_groups,
  list_task_group_tasks,
  list_task_groups,
  list_task_schedule_executions,
  list_task_schedules,
  pause_task_schedule,
  resume_task_schedule,
  run_task_schedule,
  retry_atomic_task,
  retry_dag_task_group,
  retry_task_group,
  update_task_schedule,
  type AtomicTask,
  type AtomicTaskSummary,
  type AtomicTaskStatus,
  type DAGTaskGroup,
  type DAGTaskGroupDetail,
  type GroupStatus,
  type TaskOutput,
  type ScheduleExecution,
  type ScheduleSourceSummary,
  type TaskAttempt,
  type TaskGroup,
  type TaskOwnerSummary,
  type TaskSchedule,
  type TaskScheduleExecutionMode,
  type TaskScheduleStatus,
} from "@omnimam/shared";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { DAGRunWorkbench } from "../components/ui/dag-run-workbench";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { EmptyState } from "../components/ui/empty-state";
import { LoadingState } from "../components/ui/loading-state";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "../components/ui/dropdown-menu";
import { FormGrid, FormGridItem, FormSection } from "../components/ui/form-layout";
import { IconButton } from "../components/ui/icon-button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import {
  BatchActionBar,
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListFilterBar,
  ListPage,
  ListPagination as ListSystemPagination,
  ListSearch,
  ListSelectFilter as ListSystemSelectFilter,
  ListToolbar as ListSystemToolbar,
  type DataTableColumn,
  type RowAction,
  type SortState,
} from "../components/ui/list-system";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { TaskScheduleDetail } from "../components/ui/task-schedule-detail";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { queryKeys } from "../shared/query-keys";
import { createUUID } from "../shared/uuid";

import { formatDateTime, getAssetRepresentationTypeLabel, getLocalizedErrorMessage, getStatusLabel, getTaskDisplayName, translate as i18nText } from "@/i18n";
import { cn } from "@/lib/utils";
import styles from "./TaskCenter.module.css";
import { buildScheduleCron, parseScheduleFrequency, type ScheduleFrequency } from "./task-schedule-frequency";

const atomicStatuses: AtomicTaskStatus[] = ["PENDING", "BLOCKED", "READY", "RUNNING", "RETRYING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"];
const groupStatuses: GroupStatus[] = ["PENDING", "RUNNING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT"];
const scheduleStatuses: TaskScheduleStatus[] = ["ACTIVE", "PAUSED", "COMPLETED", "DELETED"];
const scheduleExecutionModes: TaskScheduleExecutionMode[] = ["MATERIALIZED", "RECONCILE"];
const pageSizeOptions = [20, 50, 100] as const;
const atomicSortFields = new Set(["name", "status", "function", "progress", "created_at"]);
const terminalAtomicStatuses = new Set<AtomicTaskStatus>(["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"]);
const terminalGroupStatuses = new Set<GroupStatus>(["SUCCESS", "FAILED", "CANCELED", "TIMEOUT"]);
const retryableStatuses = new Set<string>(["FAILED", "CANCELED", "TIMEOUT"]);

type TaskView = "atomic" | "groups" | "dags" | "schedules";
type TaskResource = AtomicTask | TaskGroup | DAGTaskGroup | TaskSchedule;
type RelatedResource = AtomicTask | TaskAttempt | ScheduleExecution;
type ConfirmAction = "cancel" | "retry" | "pause" | "resume" | "run" | "delete";

interface TaskPermissions {
  canOperateAtomic: boolean;
  canOperateGroups: boolean;
  canManageSchedules: boolean;
  canAdministerSystemSchedules: boolean;
  dagWorkbenchEnabled?: boolean;
}

interface ConfirmState {
  action: ConfirmAction;
  view: TaskView;
  item: TaskResource;
  idempotencyKey?: string;
}

export function TaskCenter(props: TaskPermissions & { view: TaskView }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = props.view;
  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [appliedKeyword, setAppliedKeyword] = useState(searchParams.get("keyword") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [executionMode, setExecutionMode] = useState(searchParams.get("execution_mode") || "");
  const [pageNum, setPageNum] = useState(Math.max(0, Number(searchParams.get("page_num")) || 0));
  const [pageSize, setPageSize] = useState(normalizePageSize(Number(searchParams.get("page_size"))));
  const [sort, setSort] = useState<SortState | undefined>(() => view === "atomic" ? parseAtomicSort(searchParams) : undefined);
  const [selectedTaskIDs, setSelectedTaskIDs] = useState<Set<string | number>>(() => new Set());
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [editingSchedule, setEditingSchedule] = useState<TaskSchedule | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<unknown>(null);

  const listParams = { keyword: appliedKeyword, status, executionMode, pageNum, pageSize };
  const listQuery = useQuery({
    queryKey: taskListQueryKey(view, listParams),
    queryFn: () => fetchTaskResourceList(view, listParams),
    placeholderData: (previous) => previous
  });
  const items = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const loading = listQuery.isFetching;
  const error = listQuery.error;

  useEffect(() => {
    setSearchParams(buildSearchParams({ keyword: appliedKeyword, status, executionMode, pageNum, pageSize, sort: view === "atomic" ? sort : undefined }), { replace: true });
  }, [appliedKeyword, executionMode, pageNum, pageSize, setSearchParams, sort, status, view]);

  useEffect(() => {
    setSelectedTaskIDs(new Set());
  }, [appliedKeyword, pageSize, status, view]);

  function submitSearch() {
    setSearchParams(buildSearchParams({ keyword, status, executionMode, pageNum: 0, pageSize, sort: view === "atomic" ? sort : undefined }), { replace: true });
    setAppliedKeyword(keyword);
    if (pageNum === 0 && keyword === appliedKeyword) void listQuery.refetch();
    else setPageNum(0);
  }

  function openItem(item: TaskResource) {
    navigate(`/task-center/${view}/${encodeURIComponent(item.id)}?${buildSearchParams({ keyword: appliedKeyword, status, executionMode, pageNum, pageSize, sort: view === "atomic" ? sort : undefined })}`);
  }

  async function saveReconcileSchedule(values: ReconcileScheduleFormValues) {
    if (!editingSchedule) return;
    setEditBusy(true);
    setEditError(null);
    try {
      await update_task_schedule(
        { task_schedule_id: editingSchedule.id },
        reconcileScheduleUpdate(values, editingSchedule.cron_expression || "")
      );
      toast.success(i18nText("auto.5cc54f04b7bd", {}, "task-center"), resourceName(editingSchedule));
      setEditingSchedule(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.schedules });
    } catch (err) {
      setEditError(err);
      toast.error(i18nText("auto.e0ea5d1413c8", {}, "task-center"), err);
    } finally {
      setEditBusy(false);
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const result = await executeAction(confirm.action, confirm.view, confirm.item.id, confirm.idempotencyKey);
      toast.success(actionSuccessCopy(confirm.action), resourceName(confirm.item));
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.root });
      if (confirm.action === "run" && result && "schedule_id" in result) {
        navigate(`/task-center/schedules/${encodeURIComponent(confirm.item.id)}?execution_id=${encodeURIComponent(result.id)}`);
      }
    } catch (err) {
      setActionError(err);
      toast.error(actionErrorCopy(confirm.action), err);
    } finally {
      setActionBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageCount - 1);
  const confirmCopy = confirm ? confirmationCopy(confirm) : null;
  const statuses = view === "atomic" ? atomicStatuses : view === "schedules" ? scheduleStatuses : groupStatuses;
  const atomicItems = useMemo(
    () => view === "atomic" ? sortAtomicTasks(items as AtomicTask[], sort) : [],
    [items, sort, view]
  );
  const atomicColumns: DataTableColumn<AtomicTask>[] = [
    {
      id: "name",
      header: i18nText("auto.8ad18f239f42", {}, "task-center"),
      sortable: true,
      width: "minmax(260px, 2.2fr)",
      render: (item) => <span><strong>{resourceName(item)}</strong>{item.schedule_source ? <ScheduleSourceLink source={item.schedule_source} navigate={navigate} /> : null}</span>,
    },
    {
      id: "status",
      header: i18nText("auto.eda64897c756", {}, "task-center"),
      sortable: true,
      width: "minmax(132px, .9fr)",
      render: (item) => <StatusBadge value={item.status} />,
    },
    {
      id: "function",
      header: secondaryColumnLabel("atomic"),
      sortable: true,
      width: "minmax(180px, 1.2fr)",
      render: (item) => item.function_ref,
    },
    {
      id: "progress",
      header: i18nText("auto.169dfcc5056a", {}, "task-center"),
      sortable: true,
      width: "minmax(120px, .8fr)",
      render: (item) => formatProgress(item.progress),
    },
    {
      id: "created_at",
      header: i18nText("auto.d07d0744b393", {}, "task-center"),
      sortable: true,
      width: "minmax(168px, 1fr)",
      render: (item) => formatTime(item.created_at),
    },
  ];

  function atomicRowActions(item: AtomicTask): RowAction<AtomicTask>[] {
    if (!props.canOperateAtomic) return [];
    const actions: RowAction<AtomicTask>[] = [];
    if (!terminalAtomicStatuses.has(item.status)) {
      actions.push({ id: "cancel", label: i18nText("auto.9f04cfd1712e", {}, "task-center"), onSelect: () => { setActionError(null); setConfirm(confirmState("cancel", "atomic", item)); } });
    }
    if (retryableStatuses.has(item.status)) {
      actions.push({ id: "retry", label: i18nText("auto.e533e190d14f", {}, "task-center"), onSelect: () => { setActionError(null); setConfirm(confirmState("retry", "atomic", item)); } });
    }
    return actions;
  }

  function setCurrentPageSelection(rowsOnPage: readonly AtomicTask[], selected: boolean) {
    setSelectedTaskIDs((current) => {
      const next = new Set(current);
      for (const item of rowsOnPage) {
        if (selected) next.add(item.id);
        else next.delete(item.id);
      }
      return next;
    });
  }

  const scheduleColumns: DataTableColumn<TaskSchedule>[] = [
    {
      id: "name",
      header: i18nText("auto.8ad18f239f42", {}, "task-center"),
      width: "minmax(260px, 2.2fr)",
      render: (item) => <strong>{resourceName(item)}</strong>,
    },
    {
      id: "status",
      header: i18nText("auto.eda64897c756", {}, "task-center"),
      width: "minmax(132px, .9fr)",
      render: (item) => <StatusBadge value={item.status} />,
    },
    {
      id: "target",
      header: secondaryColumnLabel("schedules"),
      width: "minmax(220px, 1.5fr)",
      render: (item) => <ScheduleModeAndTarget schedule={item} />,
    },
    {
      id: "next_trigger_at",
      header: i18nText("auto.b3c2ee4ea16f", {}, "task-center"),
      width: "minmax(168px, 1fr)",
      render: (item) => formatTime(item.next_trigger_at),
    },
    {
      id: "created_at",
      header: i18nText("auto.d07d0744b393", {}, "task-center"),
      width: "minmax(168px, 1fr)",
      render: (item) => formatTime(item.created_at),
    },
  ];

  function scheduleRowActions(item: TaskSchedule): RowAction<TaskSchedule>[] {
    const isSystem = item.management_mode === "SYSTEM";
    if ((!props.canManageSchedules && !props.canAdministerSystemSchedules) || (isSystem && !props.canAdministerSystemSchedules) || item.status === "DELETED") return [];

    const actions: RowAction<TaskSchedule>[] = [];
    if (isSystem && item.execution_mode === "RECONCILE" && props.canAdministerSystemSchedules) {
      actions.push({
        id: "edit",
        label: i18nText("auto.f7cf7b66683d", {}, "task-center"),
        onSelect: () => { setEditError(null); setEditingSchedule(item); },
      });
    }
    if (item.status === "ACTIVE" || item.status === "PAUSED") {
      actions.push({
        id: "run",
        label: i18nText("manualRun.action", {}, "task-center"),
        onSelect: () => { setActionError(null); setConfirm(confirmState("run", "schedules", item)); },
      });
    }
    if (item.status === "ACTIVE") {
      actions.push({
        id: "pause",
        label: i18nText("auto.d16ca3a293f5", {}, "task-center"),
        onSelect: () => { setActionError(null); setConfirm(confirmState("pause", "schedules", item)); },
      });
    }
    if (item.status === "PAUSED") {
      actions.push({
        id: "resume",
        label: i18nText("auto.e077f038b804", {}, "task-center"),
        onSelect: () => { setActionError(null); setConfirm(confirmState("resume", "schedules", item)); },
      });
    }
    if (!isSystem) {
      actions.push({
        id: "delete",
        label: i18nText("auto.144e8f4e1851", {}, "task-center"),
        variant: "danger",
        onSelect: () => { setActionError(null); setConfirm(confirmState("delete", "schedules", item)); },
      });
    }
    return actions;
  }

  const isListSystemView = view === "atomic" || view === "schedules";

  return (
    <section className={styles.root}>
      <PageHeader title={i18nText("auto.b910b62fc86e", {
        value0: viewLabel(view)
      }, "task-center")} />
      {isListSystemView ? (
        <ListPage
          aria-label={viewLabel(view)}
          toolbar={(
            <ListSystemToolbar
              search={(
                <ListSearch
                  value={keyword}
                  onChange={(event) => setKeyword(event.target.value)}
                  onSearch={submitSearch}
                  placeholder={i18nText("auto.1789f0629682", { value0: viewLabel(view) }, "task-center")}
                  aria-label={i18nText("auto.cb4ab567f94a", { value0: viewLabel(view) }, "task-center")}
                />
              )}
              filters={(
                <ListFilterBar>
                  <ListSystemSelectFilter
                    label={i18nText("auto.eda64897c756", {}, "task-center")}
                    value={status || "__all"}
                    onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPageNum(0); }}
                    options={[["__all", i18nText("auto.b171c9891425", {}, "task-center")], ...(view === "atomic" ? atomicStatuses : scheduleStatuses).map((item) => [item, getStatusLabel(item)] as const)]}
                  />
                  {view === "schedules" ? (
                    <ListSystemSelectFilter
                      label={i18nText("auto.a97c04826558", {}, "task-center")}
                      value={executionMode || "__all"}
                      onValueChange={(value) => { setExecutionMode(value === "__all" ? "" : value); setPageNum(0); }}
                      options={[["__all", i18nText("auto.728edd89c9bf", {}, "task-center")], ...scheduleExecutionModes.map((item) => [item, scheduleExecutionModeLabel(item)] as const)]}
                    />
                  ) : null}
                </ListFilterBar>
              )}
              utilityActions={(
                <IconButton
                  size="table"
                  label={i18nText("auto.1f33f6893a75", { value0: viewLabel(view) }, "task-center")}
                  disabled={loading}
                  onClick={() => void listQuery.refetch()}
                >
                  <RefreshCw className={loading ? "animate-spin" : ""} />
                </IconButton>
              )}
            />
          )}
          batchActionBar={view === "atomic" ? (
            <BatchActionBar
              selectedCount={selectedTaskIDs.size}
              onSelectCurrentPage={() => setCurrentPageSelection(atomicItems, true)}
              showSelectAllResults
              selectAllResultsDisabled
              selectAllResultsDisabledReason={i18nText("list.selectAllResultsUnavailable", {}, "common")}
              onClearSelection={() => setSelectedTaskIDs(new Set())}
            />
          ) : undefined}
          pagination={(
            <ListSystemPagination
              pagination={{ page: currentPage, pageSize, total }}
              itemCount={items.length}
              loading={loading}
              pageSizeOptions={pageSizeOptions}
              onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))}
              onPageSizeChange={(next) => { setPageSize(next); setPageNum(0); }}
            />
          )}
        >
          {view === "atomic" ? (
            <DataTable
              aria-label={viewLabel(view)}
              rows={atomicItems}
              columns={atomicColumns}
              getRowId={(item) => item.id}
              getRowLabel={(item) => resourceName(item)}
              selection={{
                selectedRowIds: selectedTaskIDs,
                onRowSelectionChange: (item, selected) => setCurrentPageSelection([item], selected),
                onPageSelectionChange: setCurrentPageSelection,
              }}
              sort={sort}
              onSortChange={setSort}
              rowActions={props.canOperateAtomic ? atomicRowActions : undefined}
              onRowClick={openItem}
              loading={loading && items.length === 0}
              busy={loading}
              emptyState={<ListEmptyState title={`${i18nText("auto.534fe8082a82", {}, "task-center")}${viewLabel(view)}`} />}
              errorState={error && items.length === 0 ? <ListErrorState title={i18nText("auto.e6c943d02cbd", { value0: viewLabel(view) }, "task-center")} message={getLocalizedErrorMessage(error)} onRetry={() => void listQuery.refetch()} /> : undefined}
              minWidth={1120}
            />
          ) : (
            <DataTable
              aria-label={viewLabel(view)}
              rows={items as TaskSchedule[]}
              columns={scheduleColumns}
              getRowId={(item) => item.id}
              getRowLabel={(item) => resourceName(item)}
              rowActions={props.canManageSchedules ? scheduleRowActions : undefined}
              rowActionVisibleCount={1}
              onRowClick={openItem}
              loading={loading && items.length === 0}
              busy={loading}
              emptyState={<ListEmptyState title={`${i18nText("auto.534fe8082a82", {}, "task-center")}${viewLabel(view)}`} />}
              errorState={error && items.length === 0 ? <ListErrorState title={i18nText("auto.e6c943d02cbd", { value0: viewLabel(view) }, "task-center")} message={getLocalizedErrorMessage(error)} onRetry={() => void listQuery.refetch()} /> : undefined}
              minWidth={1180}
            />
          )}
        </ListPage>
      ) : (
        /* LEGACY: Group/DAG lists retain the pre-List-System shell until their own migration. */
        <>
          <ApiErrorView error={error} title={i18nText("auto.e6c943d02cbd", { value0: viewLabel(view) }, "task-center")} />
          <ListShell>
            <ListToolbar>
              <ListSearchField
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === "Enter") submitSearch(); }}
                placeholder={i18nText("auto.1789f0629682", { value0: viewLabel(view) }, "task-center")}
                aria-label={i18nText("auto.cb4ab567f94a", { value0: viewLabel(view) }, "task-center")}
              />
              <ListSelectFilter
                label={i18nText("auto.eda64897c756", {}, "task-center")}
                value={status || "__all"}
                onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPageNum(0); }}
                options={[["__all", i18nText("auto.b171c9891425", {}, "task-center")], ...statuses.map((item) => [item, getStatusLabel(item)] as const)]}
              />
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.1f33f6893a75", { value0: viewLabel(view) }, "task-center")} disabled={loading} onClick={() => void listQuery.refetch()}>
                    <RefreshCw className={loading ? "animate-spin" : ""} />
                  </Button>
                </TooltipTrigger>
                <TooltipContent>{i18nText("auto.6c1e85051f98", {}, "task-center")}{viewLabel(view)}</TooltipContent>
              </Tooltip>
            </ListToolbar>
            <ListTableViewport>
              <div className={styles.resourceTable} aria-busy={loading}>
                <div className={cn("table-head", styles.resourceRow)}>
                  <span>{i18nText("auto.4c16d7341b8f", {}, "task-center")}</span><span>{i18nText("auto.8ad18f239f42", {}, "task-center")}</span><span>{i18nText("auto.eda64897c756", {}, "task-center")}</span><span>{secondaryColumnLabel(view)}</span><span>{i18nText("auto.169dfcc5056a", {}, "task-center")}</span><span>{i18nText("auto.d07d0744b393", {}, "task-center")}</span><span>{i18nText("auto.49aec72adc4f", {}, "task-center")}</span>
                </div>
                {loading && items.length === 0 ? (
                  <LoadingState variant="row" inTable withIndicator><LoaderCircle size={16} className="animate-spin" />{i18nText("auto.2542361b2a0f", {}, "task-center")}</LoadingState>
                ) : items.length === 0 ? (
                  <EmptyState variant="row" inTable>{i18nText("auto.534fe8082a82", {}, "task-center")}{viewLabel(view)}</EmptyState>
                ) : items.map((item, index) => (
                  <div className={cn(styles.dataRow, styles.resourceRow, styles.interactiveRow)} key={item.id} role="button" tabIndex={0} onClick={() => openItem(item)} onKeyDown={(event) => handleRowKeyDown(event, () => openItem(item))}>
                    <span className="table-sequence-cell">{index + 1}</span>
                    <span><strong>{resourceName(item)}</strong>{"schedule_source" in item && item.schedule_source ? <ScheduleSourceLink source={item.schedule_source} navigate={navigate} /> : null}</span>
                    <span><StatusBadge value={item.status} /></span>
                    <span className={hasInvalidDAGStructure(view, item) ? styles.structureAnomaly : undefined}>{secondaryColumnValue(view, item)}</span>
                    <span>{formatProgress((item as AtomicTask | TaskGroup | DAGTaskGroup).progress)}</span>
                    <span>{formatTime(item.created_at)}</span>
                    <span className={styles.actions} onClick={(event) => event.stopPropagation()}>{renderActions(view, item, (action) => { setActionError(null); setConfirm(confirmState(action, view, item)); }, props.canAdministerSystemSchedules, (schedule) => { setEditError(null); setEditingSchedule(schedule); })}</span>
                  </div>
                ))}
              </div>
            </ListTableViewport>
            <ListPagination total={total} itemCount={items.length} pageIndex={currentPage} pageSize={pageSize} pageCount={pageCount} loading={loading} pageSizeOptions={pageSizeOptions} onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))} onPageSizeChange={(next) => { setPageSize(normalizePageSize(next)); setPageNum(0); }} />
          </ListShell>
        </>
      )}
      {confirm && confirmCopy ? <ConfirmDialog {...confirmCopy} busy={actionBusy} error={actionError} onCancel={() => { setActionError(null); setConfirm(null); }} onConfirm={runConfirmedAction} /> : null}
      {editingSchedule ? <ReconcileScheduleEditDialog schedule={editingSchedule} busy={editBusy} error={editError} onCancel={() => { if (!editBusy) { setEditError(null); setEditingSchedule(null); } }} onSubmit={saveReconcileSchedule} /> : null}
    </section>
  );
}

export function TaskResourceDetail(props: TaskPermissions) {
  const { resourceType = "atomic", resourceId = "" } = useParams();
  const view = parseView(resourceType);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);
  const [editingSchedule, setEditingSchedule] = useState<TaskSchedule | null>(null);
  const [editBusy, setEditBusy] = useState(false);
  const [editError, setEditError] = useState<unknown>(null);
  const useDAGWorkbench = view === "dags" && props.dagWorkbenchEnabled !== false;

  const resourceQuery = useQuery({
    queryKey: taskDetailQueryKey(view, resourceId),
    queryFn: () => fetchTaskResource(view, resourceId),
    enabled: Boolean(resourceId)
  });
  const relatedParams = { pageNum, pageSize };
  const relatedQuery = useQuery({
    queryKey: taskRelatedQueryKey(view, resourceId, relatedParams),
    queryFn: () => fetchTaskRelated(view, resourceId, relatedParams),
    enabled: Boolean(resourceId) && !useDAGWorkbench,
    placeholderData: (previous) => previous
  });
  const dagTasksQuery = useQuery({
    queryKey: [...queryKeys.tasks.dagTasks(resourceId, { scope: "workbench" })],
    queryFn: () => fetchAllDAGTasks(resourceId),
    enabled: Boolean(resourceId) && useDAGWorkbench,
    placeholderData: (previous) => previous
  });
  const resource = resourceQuery.data ?? null;
  const related = relatedQuery.data?.items ?? [];
  const relatedTotal = relatedQuery.data?.total ?? 0;
  const loading = resourceQuery.isFetching || (!useDAGWorkbench && relatedQuery.isFetching);
  const error = resourceQuery.error ?? (useDAGWorkbench ? null : relatedQuery.error);
  const reconcileStateQuery = useQuery({
    queryKey: queryKeys.tasks.scheduleReconcileState(resourceId),
    queryFn: () => get_task_schedule_reconcile_state({ task_schedule_id: resourceId }),
    enabled: view === "schedules" && (resource as TaskSchedule | null)?.execution_mode === "RECONCILE"
  });

  async function runConfirmedAction() {
    if (!confirm || !resource) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const result = await executeAction(confirm.action, view, resource.id, confirm.idempotencyKey);
      toast.success(actionSuccessCopy(confirm.action), resourceName(resource));
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.root });
      if (confirm.action === "delete") {
        navigate("/task-center/schedules");
      } else if (confirm.action === "run" && result && "schedule_id" in result) {
        navigate(`/task-center/schedules/${encodeURIComponent(resource.id)}?execution_id=${encodeURIComponent(result.id)}`, { replace: true });
      } else if (confirm.action === "retry" && result && "id" in result && result.id !== resource.id) {
        navigate(`/task-center/${view}/${encodeURIComponent(result.id)}`, { replace: true });
      }
    } catch (err) {
      setActionError(err);
      toast.error(actionErrorCopy(confirm.action), err);
    } finally {
      setActionBusy(false);
    }
  }

  async function saveReconcileSchedule(values: ReconcileScheduleFormValues) {
    if (!editingSchedule) return;
    setEditBusy(true);
    setEditError(null);
    try {
      await update_task_schedule(
        { task_schedule_id: editingSchedule.id },
        reconcileScheduleUpdate(values, editingSchedule.cron_expression || "")
      );
      toast.success(i18nText("auto.5cc54f04b7bd", {}, "task-center"), resourceName(editingSchedule));
      setEditingSchedule(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.schedules });
    } catch (err) {
      setEditError(err);
      toast.error(i18nText("auto.e0ea5d1413c8", {}, "task-center"), err);
    } finally {
      setEditBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(relatedTotal / pageSize));
  const requestedExecutionID = new URLSearchParams(location.search).get("execution_id");
  const confirmCopy = confirm ? confirmationCopy(confirm) : null;
  const canOperate = view === "atomic" ? props.canOperateAtomic : view === "schedules" ? props.canManageSchedules : props.canOperateGroups;
  const headerActions = useMemo(() => resource ? (
    <div className={styles.detailActions}>
      <Button variant="outline" type="button" onClick={() => navigate(`/task-center/${view}${location.search}`)}><ArrowLeft />{i18nText("auto.c5fa86d789d3", {}, "task-center")}</Button>
      {canOperate ? renderActions(view, resource, (action) => { setActionError(null); setConfirm(confirmState(action, view, resource)); }, props.canAdministerSystemSchedules, (schedule) => { setEditError(null); setEditingSchedule(schedule); }) : null}
    </div>
  ) : null, [canOperate, location.search, navigate, props.canAdministerSystemSchedules, resource, view]);

  return (
    <section className={cn(styles.root, useDAGWorkbench && styles.dagWorkbenchRoot)}>
      <PageHeader title={useDAGWorkbench && resource ? i18nText("dagWorkbench.pageTitle", { name: resourceName(resource) }, "task-center") : i18nText("auto.25e6348fde82", {
        value0: viewLabel(view)
      }, "task-center")} actions={headerActions} />
      <ApiErrorView error={error} title={i18nText("auto.02800ac9daf8", {
        value0: viewLabel(view)
      }, "task-center")} />
      {loading && !resource ? <div className={styles.detailLoading}><LoaderCircle className="animate-spin" />{i18nText("auto.ca09512c9586", {}, "task-center")}</div> : null}
      {resource && useDAGWorkbench ? (
        <div className={styles.dagDetailPage}>
          {hasInvalidDAGStructure(view, resource) ? (
            <div className={styles.structureWarning} role="alert">
              <strong>{i18nText("auto.565b6e87aeaa", {}, "task-center")}</strong>
              <span>{i18nText("auto.2e4dffdc91dd", {}, "task-center")}{resource.id}</span>
            </div>
          ) : (
            <>
              <ApiErrorView error={dagTasksQuery.error} title={i18nText("dagWorkbench.tasksLoadError", {}, "task-center")} />
              <DAGRunWorkbench dag={resource as DAGTaskGroupDetail} tasks={dagTasksQuery.data ?? []} loading={dagTasksQuery.isFetching} />
            </>
          )}
        </div>
      ) : resource && view === "schedules" ? (
        <TaskScheduleDetail
          schedule={resource as TaskSchedule}
          executions={related as ScheduleExecution[]}
          executionTotal={relatedTotal}
          pageIndex={Math.min(pageNum, pageCount - 1)}
          pageSize={pageSize}
          pageCount={pageCount}
          historyLoading={relatedQuery.isFetching}
          selectedExecutionID={requestedExecutionID}
          reconcileState={reconcileStateQuery.data ?? null}
          reconcileLoading={reconcileStateQuery.isFetching}
          reconcileError={reconcileStateQuery.error}
          pageSizeOptions={pageSizeOptions}
          onRefreshHistory={() => { void relatedQuery.refetch(); }}
          onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))}
          onPageSizeChange={(next) => { setPageSize(next); setPageNum(0); }}
        />
      ) : resource ? (
        <div className={styles.detailLayout}>
          <Card className={styles.detailControl}>
            <h3>{resourceName(resource)}</h3>
            <StatusBadge value={resource.status} />
            <Detail label="ID" value={resource.id} />
            <Detail label={i18nText("auto.d93d4eb1462e", {}, "task-center")} value={"project_id" in resource ? resource.project_id : "-"} />
            <Detail label={i18nText("auto.a454eed92c45", {}, "task-center")} value={"namespace" in resource ? resource.namespace : "-"} />
            <Detail label={i18nText("auto.d07d0744b393", {}, "task-center")} value={formatTime(resource.created_at)} />
            <Detail label={i18nText("auto.fb943f9f0ebe", {}, "task-center")} value={formatTime(resource.updated_at)} />
          </Card>
          <div className={styles.detailMain}>
            <Card className={styles.detailSection}>
              <h3>{i18nText("auto.27f33ee19dfa", {}, "task-center")}</h3>
              {hasInvalidDAGStructure(view, resource) ? (
                <div className={styles.structureWarning} role="alert">
                  <strong>{i18nText("auto.565b6e87aeaa", {}, "task-center")}</strong>
                  <span>{i18nText("auto.2e4dffdc91dd", {}, "task-center")}{resource.id}</span>
                </div>
              ) : null}
              <div className={styles.detailGrid}>{detailFields(view, resource).map(([label, value]) => <Detail key={label} label={label} value={value} />)}</div>
            </Card>
            <Card className={styles.detailSection}>
              <h3>{relatedTitle(view)}</h3>
              <ListTableViewport>
                <div className={styles.relatedTable}>
                  <div className={cn("table-head", styles.relatedRow)}><span>{i18nText("auto.4c16d7341b8f", {}, "task-center")}</span><span>{view === "schedules" ? i18nText("auto.9c3d465b9a6e", {}, "task-center") : i18nText("auto.5518a5fec928", {}, "task-center")}</span><span>{i18nText("auto.eda64897c756", {}, "task-center")}</span><span>{view === "atomic" ? i18nText("auto.673174ac5564", {}, "task-center") : view === "schedules" ? i18nText("auto.17ee10c91cdc", {}, "task-center") : i18nText("auto.4081364146ca", {}, "task-center")}</span><span>{i18nText("auto.d7ea8f7a7dba", {}, "task-center")}</span><span>{i18nText("auto.85af4fe76c2a", {}, "task-center")}</span></div>
                  {related.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.534fe8082a82", {}, "task-center")}{relatedTitle(view)}</EmptyState> : related.map((item, index) => <RelatedRow key={item.id} item={item} index={index} selected={"schedule_id" in item && item.id === requestedExecutionID} navigate={navigate} />)}
                </div>
              </ListTableViewport>
              <ListPagination total={relatedTotal} itemCount={related.length} pageIndex={Math.min(pageNum, pageCount - 1)} pageSize={pageSize} pageCount={pageCount} loading={loading} pageSizeOptions={pageSizeOptions} onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))} onPageSizeChange={(next) => { setPageSize(next); setPageNum(0); }} />
            </Card>
            {view === "atomic" ? <TaskOutputSection output={(resource as AtomicTask).output} /> : null}
            {resourcePayloads(view, resource).map(([title, value]) => <JsonBlock key={title} title={title} value={value} />)}
          </div>
        </div>
      ) : null}
      {confirm && confirmCopy ? <ConfirmDialog {...confirmCopy} busy={actionBusy} error={actionError} onCancel={() => { setActionError(null); setConfirm(null); }} onConfirm={runConfirmedAction} /> : null}
      {editingSchedule ? <ReconcileScheduleEditDialog schedule={editingSchedule} busy={editBusy} error={editError} onCancel={() => { if (!editBusy) { setEditError(null); setEditingSchedule(null); } }} onSubmit={saveReconcileSchedule} /> : null}
    </section>
  );
}

interface TaskListState {
  keyword: string;
  status: string;
  executionMode: string;
  pageNum: number;
  pageSize: number;
}

interface RelatedListState {
  pageNum: number;
  pageSize: number;
}

function taskListQueryKey(view: TaskView, params: TaskListState) {
  if (view === "atomic") return queryKeys.tasks.atomicList(params);
  if (view === "groups") return queryKeys.tasks.groupList(params);
  if (view === "dags") return queryKeys.tasks.dagList(params);
  return queryKeys.tasks.scheduleList(params);
}

async function fetchTaskResourceList(view: TaskView, state: TaskListState): Promise<{ total: number; items: TaskResource[] }> {
  const common = { page_num: state.pageNum, page_size: state.pageSize, keyword: state.keyword || undefined };
  if (view === "atomic") {
    return list_atomic_tasks({ ...common, status: (state.status || undefined) as AtomicTaskStatus | undefined });
  }
  if (view === "groups") {
    return list_task_groups({ ...common, status: (state.status || undefined) as AtomicTaskStatus | undefined });
  }
  if (view === "dags") {
    return list_dag_task_groups({ ...common, status: (state.status || undefined) as AtomicTaskStatus | undefined });
  }
  return list_task_schedules({
    ...common,
    status: (state.status || undefined) as TaskScheduleStatus | undefined,
    execution_mode: (state.executionMode || undefined) as TaskScheduleExecutionMode | undefined
  });
}

function taskDetailQueryKey(view: TaskView, id: string) {
  if (view === "atomic") return queryKeys.tasks.atomic(id);
  if (view === "groups") return queryKeys.tasks.group(id);
  if (view === "dags") return queryKeys.tasks.dag(id);
  return queryKeys.tasks.schedule(id);
}

async function fetchTaskResource(view: TaskView, id: string): Promise<TaskResource> {
  if (view === "atomic") return get_atomic_task({ atomic_task_id: id });
  if (view === "groups") return get_task_group({ task_group_id: id });
  if (view === "dags") return get_dag_task_group({ dag_task_group_id: id });
  return get_task_schedule({ task_schedule_id: id });
}

function taskRelatedQueryKey(view: TaskView, id: string, params: RelatedListState) {
  if (view === "atomic") return queryKeys.tasks.attemptList(id, params);
  if (view === "groups") return queryKeys.tasks.groupTasks(id, params);
  if (view === "dags") return queryKeys.tasks.dagTasks(id, params);
  return queryKeys.tasks.scheduleExecutions(id, params);
}

async function fetchTaskRelated(view: TaskView, id: string, state: RelatedListState): Promise<{ total: number; items: RelatedResource[] }> {
  const page = { page_num: state.pageNum, page_size: state.pageSize };
  if (view === "atomic") return list_atomic_task_attempts({ atomic_task_id: id, ...page });
  if (view === "groups") return list_task_group_tasks({ task_group_id: id, ...page });
  if (view === "dags") return list_dag_task_group_tasks({ dag_task_group_id: id, ...page });
  return list_task_schedule_executions({ task_schedule_id: id, ...page });
}

async function fetchAllDAGTasks(id: string) {
  const first = await list_dag_task_group_tasks({ dag_task_group_id: id, page_num: 0, page_size: 200 });
  const pageCount = Math.ceil(first.total / 200);
  if (pageCount <= 1) return first.items;
  const rest = await Promise.all(Array.from({ length: pageCount - 1 }, (_, index) => list_dag_task_group_tasks({ dag_task_group_id: id, page_num: index + 1, page_size: 200 })));
  return [first, ...rest].flatMap((page) => page.items);
}

function TaskOutputSection({ output }: { output?: TaskOutput }) {
  const navigate = useNavigate();
  if (!output) return null;
  const artifacts = output.artifact_refs ?? [];
  const representations = output.representation_refs ?? [];
  return (
    <Card className={styles.detailSection}>
      <h3>{i18nText("auto.7b64572ec710", {}, "task-center")}</h3>
      {artifacts.length ? (
        <ListTableViewport>
          <div className={styles.outputTable}>
            <div className={cn("table-head", styles.outputRow)}><span>{i18nText("auto.4c16d7341b8f", {}, "task-center")}</span><span>{i18nText("terminology.artifact", {}, "task-center")}</span><span>{i18nText("auto.281b1920c02b", {}, "task-center")}</span><span>{i18nText("auto.9f577a8cc31b", {}, "task-center")}</span><span>{i18nText("auto.49aec72adc4f", {}, "task-center")}</span></div>
            {artifacts.map((artifact, index) => (
              <div className={cn(styles.dataRow, styles.outputRow)} key={artifact.artifact_id}>
                <span className="table-sequence-cell">{index + 1}</span><span>{artifact.artifact_id}</span><span>{artifact.output_key}</span><span>{artifact.sequence}</span>
                <span><Button variant="link" size="xs" type="button" onClick={() => navigate(`/assets/artifacts?keyword=${encodeURIComponent(artifact.artifact_id)}`)}>{i18nText("auto.e2bac5ca2c76", {}, "task-center")}</Button></span>
              </div>
            ))}
          </div>
        </ListTableViewport>
      ) : null}
      {representations.length ? (
        <ListTableViewport>
          <div className={styles.representationTable}>
            <div className={cn("table-head", styles.representationRow)}><span>{i18nText("auto.4c16d7341b8f", {}, "task-center")}</span><span>{i18nText("terminology.representation", {}, "task-center")}</span><span>{i18nText("auto.13acf57effe1", {}, "task-center")}</span><span>{i18nText("auto.3535c2f30d90", {}, "task-center")}</span><span>{i18nText("terminology.profile", {}, "task-center")}</span></div>
            {representations.map((representation, index) => (
              <div className={cn(styles.dataRow, styles.representationRow)} key={representation.representation_id}>
                <span className="table-sequence-cell">{index + 1}</span><span>{representation.representation_id}</span><span>{representation.asset_version_id}</span><span>{getAssetRepresentationTypeLabel(representation.representation_type)}</span><span>{representation.profile || "-"} · v{representation.profile_version}</span>
              </div>
            ))}
          </div>
        </ListTableViewport>
      ) : null}
      {output.result ? <div className={styles.outputResult}><h4>{i18nText("auto.840671df953f", {}, "task-center")}</h4><pre>{JSON.stringify(output.result, null, 2)}</pre></div> : null}
      {!artifacts.length && !representations.length && !output.result ? <EmptyState variant="row">{i18nText("auto.9a05c6938f11", {}, "task-center")}</EmptyState> : null}
    </Card>
  );
}

async function executeAction(action: ConfirmAction, view: TaskView, id: string, idempotencyKey?: string): Promise<TaskResource | ScheduleExecution | null> {
  if (view === "atomic") {
    if (action === "cancel") return cancel_atomic_task({ atomic_task_id: id }, { reason: i18nText("auto.c6fd76638f72", {}, "task-center") });
    if (action === "retry") return retry_atomic_task({ atomic_task_id: id }, { reason: i18nText("auto.a754041c8c4f", {}, "task-center") });
  }
  if (view === "groups") {
    if (action === "cancel") return cancel_task_group({ task_group_id: id });
    if (action === "retry") return retry_task_group({ task_group_id: id });
  }
  if (view === "dags") {
    if (action === "cancel") return cancel_dag_task_group({ dag_task_group_id: id });
    if (action === "retry") return retry_dag_task_group({ dag_task_group_id: id });
  }
  if (view === "schedules") {
    if (action === "run") return run_task_schedule({ task_schedule_id: id }, { idempotency_key: idempotencyKey || createUUID() });
    if (action === "pause") return pause_task_schedule({ task_schedule_id: id });
    if (action === "resume") return resume_task_schedule({ task_schedule_id: id });
    if (action === "delete") { await delete_task_schedule({ task_schedule_id: id }); return null; }
  }
  return null;
}

function renderActions(
  view: TaskView,
  item: TaskResource,
  onAction: (action: ConfirmAction) => void,
  canAdministerSystemSchedules = false,
  onEditSchedule?: (schedule: TaskSchedule) => void
) {
  const status = item.status;
  const canCancel = view === "atomic" ? !terminalAtomicStatuses.has(status as AtomicTaskStatus) : (view === "groups" || view === "dags") && !terminalGroupStatuses.has(status as GroupStatus);
  const canRetry = view !== "schedules" && retryableStatuses.has(status) && !hasInvalidDAGStructure(view, item);
  if (view === "schedules") {
    const schedule = item as TaskSchedule;
    const isSystem = schedule.management_mode === "SYSTEM";
    const canManageThisSchedule = !isSystem || canAdministerSystemSchedules;
    const canEditReconcile = isSystem && schedule.execution_mode === "RECONCILE" && canAdministerSystemSchedules && status !== "DELETED" && onEditSchedule;
    if (!canManageThisSchedule || status === "DELETED") return null;
    const canRun = status === "ACTIVE" || status === "PAUSED";
    return (
      <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.5339f46fe67f", {
        value0: resourceName(item)
      }, "task-center")}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{canRun ? <DropdownMenuItem onSelect={() => onAction("run")}><CirclePlay />{i18nText("manualRun.action", {}, "task-center")}</DropdownMenuItem> : null}{canEditReconcile ? <DropdownMenuItem onSelect={() => onEditSchedule(schedule)}><Pencil />{i18nText("auto.f7cf7b66683d", {}, "task-center")}</DropdownMenuItem> : null}{status === "ACTIVE" ? <DropdownMenuItem onSelect={() => onAction("pause")}><Pause />{i18nText("auto.d16ca3a293f5", {}, "task-center")}</DropdownMenuItem> : null}{status === "PAUSED" ? <DropdownMenuItem onSelect={() => onAction("resume")}><Play />{i18nText("auto.e077f038b804", {}, "task-center")}</DropdownMenuItem> : null}{!isSystem ? <><DropdownMenuSeparator /><DropdownMenuItem variant="danger" onSelect={() => onAction("delete")}><Trash2 />{i18nText("auto.144e8f4e1851", {}, "task-center")}</DropdownMenuItem></> : null}</DropdownMenuContent></DropdownMenu>
    );
  }
  return (
    <>{canCancel ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.e34aa4ae4e90", {
      value0: resourceName(item)
    }, "task-center")} onClick={() => onAction("cancel")}><Ban /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.9f04cfd1712e", {}, "task-center")}</TooltipContent></Tooltip> : null}{canRetry ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.062176f92160", {
      value0: resourceName(item)
    }, "task-center")} onClick={() => onAction("retry")}><RotateCcw /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.f48adee33a2a", {}, "task-center")}</TooltipContent></Tooltip> : null}</>
  );
}

function parseView(value: string | null): TaskView {
  return value === "groups" || value === "dags" || value === "schedules" ? value : "atomic";
}

function normalizePageSize(value: number): (typeof pageSizeOptions)[number] { return pageSizeOptions.includes(value as (typeof pageSizeOptions)[number]) ? value as (typeof pageSizeOptions)[number] : 20; }
function parseAtomicSort(params: URLSearchParams): SortState | undefined {
  const field = params.get("sort");
  const direction = params.get("direction");
  return field && atomicSortFields.has(field) && (direction === "asc" || direction === "desc") ? { field, direction } : undefined;
}
function sortAtomicTasks(items: AtomicTask[], sort?: SortState) {
  if (!sort) return items;
  const direction = sort.direction === "asc" ? 1 : -1;
  return [...items].sort((left, right) => {
    if (sort.field === "progress") return ((left.progress ?? 0) - (right.progress ?? 0)) * direction;
    if (sort.field === "created_at") return (new Date(left.created_at).getTime() - new Date(right.created_at).getTime()) * direction;
    const leftValue = sort.field === "name" ? resourceName(left) : sort.field === "function" ? left.function_ref : left.status;
    const rightValue = sort.field === "name" ? resourceName(right) : sort.field === "function" ? right.function_ref : right.status;
    return leftValue.localeCompare(rightValue) * direction;
  });
}
function viewLabel(view: TaskView) { return ({ atomic: i18nText("auto.6ecd3456335b", {}, "task-center"), groups: i18nText("auto.24771b1d375d", {}, "task-center"), dags: i18nText("auto.cb31818904e7", {}, "task-center"), schedules: i18nText("auto.158c2975cb88", {}, "task-center") } as const)[view]; }
function relatedTitle(view: TaskView) { return view === "atomic" ? i18nText("auto.8c3ba1ab5b78", {}, "task-center") : view === "schedules" ? i18nText("auto.a194afa0cf10", {}, "task-center") : i18nText("auto.0fb7ed734b70", {}, "task-center"); }
function resourceName(item: TaskResource) {
  return getTaskDisplayName({ name: item.name || ("function_ref" in item ? item.function_ref : "-"), nameI18n: item.name_i18n });
}
function secondaryColumnLabel(view: TaskView) { return view === "atomic" ? i18nText("auto.ba0c8099eeba", {}, "task-center") : view === "groups" ? i18nText("auto.90b10d6b98bd", {}, "task-center") : view === "dags" ? i18nText("auto.d6b8d4155b50", {}, "task-center") : i18nText("auto.217105781ac7", {}, "task-center"); }
function secondaryColumnValue(view: TaskView, item: TaskResource) {
  if (view === "atomic") return (item as AtomicTask).function_ref;
  if (view === "groups") return (item as TaskGroup).mode;
  if (view === "dags") {
    const structure = inspectDAGStructure(item as DAGTaskGroup);
    return structure.valid ? `${structure.nodeCount} / ${structure.edgeCount}` : i18nText("auto.565b6e87aeaa", {}, "task-center");
  }
  const schedule = item as TaskSchedule;
  return schedule.execution_mode === "RECONCILE"
    ? schedule.reconcile_spec?.display_name || schedule.reconcile_spec?.reconcile_ref || "-"
    : schedule.target_summary ? getTaskDisplayName({ name: schedule.target_summary.name, nameI18n: schedule.target_summary.name_i18n }) : schedule.target?.type || i18nText("auto.4211edb1f41b", {}, "task-center");
}

function detailFields(view: TaskView, item: TaskResource): Array<[string, ReactNode]> {
  if (view === "atomic") {
    const task = item as AtomicTask;
    return [[i18nText("auto.ba0c8099eeba", {}, "task-center"), task.function_ref], [i18nText("auto.169dfcc5056a", {}, "task-center"), formatProgress(task.progress)], [i18nText("auto.6e854da1de76", {}, "task-center"), task.current_attempt ?? 0], [i18nText("auto.61862acd7d7c", {}, "task-center"), taskOwnerLink(task.owner, task.owner_id)], [i18nText("auto.a1740f1960f6", {}, "task-center"), atomicTaskLink(task.retry_of_task, task.retry_of_task_id)], [i18nText("auto.1c39004f06c1", {}, "task-center"), atomicTaskLink(task.root_task, task.root_task_id || task.id)]];
  }
  if (view === "groups") { const group = item as TaskGroup; return [[i18nText("auto.90b10d6b98bd", {}, "task-center"), group.mode], [i18nText("auto.169dfcc5056a", {}, "task-center"), formatProgress(group.progress)], [i18nText("auto.024a67c50fed", {}, "task-center"), group.summary.total ?? 0], [i18nText("auto.a36718df1cc8", {}, "task-center"), group.summary.running ?? 0], [i18nText("auto.e69e399cc5f4", {}, "task-center"), group.summary.success ?? 0], [i18nText("auto.f9684c9794cf", {}, "task-center"), group.summary.failed ?? 0], [i18nText("auto.d13eeae22104", {}, "task-center"), taskOwnerLink(group.retry_of, group.retry_of_id)]]; }
  if (view === "dags") {
    const dag = item as DAGTaskGroup;
    const structure = inspectDAGStructure(dag);
    return [[i18nText("auto.69d7a475cbfd", {}, "task-center"), structure.valid ? structure.nodeCount : i18nText("auto.074218cf14d2", {}, "task-center")], [i18nText("auto.17019d1dac1e", {}, "task-center"), structure.valid ? structure.edgeCount : i18nText("auto.074218cf14d2", {}, "task-center")], [i18nText("auto.169dfcc5056a", {}, "task-center"), formatProgress(dag.progress)], [i18nText("auto.de063837f7b9", {}, "task-center"), dag.runtime_definition_name], [i18nText("auto.863cda4d0df3", {}, "task-center"), dag.runtime_definition_version], [i18nText("auto.e69e399cc5f4", {}, "task-center"), dag.summary.success ?? 0], [i18nText("auto.f9684c9794cf", {}, "task-center"), dag.summary.failed ?? 0], [i18nText("auto.d13eeae22104", {}, "task-center"), taskOwnerLink(dag.retry_of, dag.retry_of_id)]];
  }
  const schedule = item as TaskSchedule;
  const common: Array<[string, string | number]> = [[i18nText("auto.a97c04826558", {}, "task-center"), scheduleExecutionModeLabel(schedule.execution_mode)], [i18nText("auto.a843284c3e15", {}, "task-center"), scheduleManagementModeLabel(schedule.management_mode)], [i18nText("auto.215c926b0796", {}, "task-center"), schedule.trigger_type], ["CRON", schedule.cron_expression || "-"], [i18nText("auto.eb3a3b4f80b4", {}, "task-center"), formatTime(schedule.run_at)], [i18nText("auto.b34f1a312315", {}, "task-center"), schedule.time_zone || "UTC"], [i18nText("auto.b3c2ee4ea16f", {}, "task-center"), formatTime(schedule.next_trigger_at)], [i18nText("auto.fed0f9e950d1", {}, "task-center"), schedule.summary.total_triggered ?? 0], [i18nText("auto.54356fecc13d", {}, "task-center"), schedule.summary.skipped_overlap ?? 0]];
  if (schedule.execution_mode === "RECONCILE") {
    const spec = schedule.reconcile_spec;
    return [...common, [i18nText("auto.9a7336cb9188", {}, "task-center"), spec?.display_name || spec?.reconcile_ref || "-"], [i18nText("auto.629bfb7aa82f", {}, "task-center"), spec?.reconcile_ref || "-"], [i18nText("auto.262b0b66dd9b", {}, "task-center"), spec?.max_parallelism ?? "-"], [i18nText("auto.78cb0601bbe5", {}, "task-center"), spec?.max_items_per_run ?? "-"], [i18nText("auto.b196f248cbff", {}, "task-center"), spec ? i18nText("auto.499ccb9ef75e", {
      value0: spec.per_item_timeout_seconds
    }, "task-center") : "-"], [i18nText("auto.4d050dbc8758", {}, "task-center"), spec ? i18nText("auto.499ccb9ef75e", {
      value0: spec.overall_timeout_seconds
    }, "task-center") : "-"], [i18nText("auto.57c1f6341880", {}, "task-center"), schedule.history_retention.success_count], [i18nText("auto.bd8a94e412fe", {}, "task-center"), schedule.history_retention.failure_count], [i18nText("auto.f55021036dc7", {}, "task-center"), formatDuration(schedule.history_retention.failure_duration_seconds)], [i18nText("auto.6156d4ab72dc", {}, "task-center"), schedule.history_retention.skipped_count], [i18nText("auto.4fbf509e8fa6", {}, "task-center"), formatDuration(schedule.history_retention.runtime_retention_seconds)]];
  }
  return [...common, [i18nText("auto.a8bcd37e72ae", {}, "task-center"), schedule.target_summary?.type || schedule.target?.type || "-"], [i18nText("auto.a08af04d3e0f", {}, "task-center"), schedule.target_summary ? getTaskDisplayName({ name: schedule.target_summary.name, nameI18n: schedule.target_summary.name_i18n }) : "-"], [i18nText("auto.ba0c8099eeba", {}, "task-center"), schedule.target_summary?.function_ref || "-"], [i18nText("auto.cde46700e21a", {}, "task-center"), schedule.target_summary?.task_count ?? "-"]];
}

type DAGStructure =
  | { valid: true; nodeCount: number; edgeCount: number }
  | { valid: false; nodeCount: null; edgeCount: null };

function inspectDAGStructure(dag: DAGTaskGroup): DAGStructure {
  if (!Array.isArray(dag.nodes) || !Array.isArray(dag.edges)) {
    return { valid: false, nodeCount: null, edgeCount: null };
  }
  return { valid: true, nodeCount: dag.nodes.length, edgeCount: dag.edges.length };
}

function hasInvalidDAGStructure(view: TaskView, item: TaskResource) {
  return view === "dags" && !inspectDAGStructure(item as DAGTaskGroup).valid;
}

function resourcePayloads(view: TaskView, item: TaskResource): Array<[string, unknown]> {
  if (view === "atomic") { const task = item as AtomicTask; return [[i18nText("auto.59c95a9ed483", {}, "task-center"), task.arguments], [i18nText("auto.02e8c5381069", {}, "task-center"), task.last_error]]; }
  if (view === "groups") return [[i18nText("auto.047654d89fb2", {}, "task-center"), (item as TaskGroup).strategy], [i18nText("auto.975f5f17d9e9", {}, "task-center"), (item as TaskGroup).result]];
  if (view === "dags") { const dag = item as DAGTaskGroup; return [[i18nText("auto.7ac0e32c876a", {}, "task-center"), dag.input], [i18nText("auto.01add1c1d570", {}, "task-center"), dag.output_mapping], [i18nText("auto.975f5f17d9e9", {}, "task-center"), dag.result]]; }
  const schedule = item as TaskSchedule;
  return schedule.execution_mode === "RECONCILE"
    ? [[i18nText("auto.074f2eb5f52b", {}, "task-center"), schedule.reconcile_spec?.config], [i18nText("auto.cc5328ab36a7", {}, "task-center"), schedule.last_execution]]
    : [[i18nText("auto.7d01654170ff", {}, "task-center"), schedule.target?.template], [i18nText("auto.cc5328ab36a7", {}, "task-center"), schedule.last_execution]];
}

function relatedName(item: RelatedResource) { return "atomic_task_id" in item ? `Attempt ${item.attempt_no}` : "schedule_id" in item ? item.execution_mode === "RECONCILE" ? i18nText("auto.7adc363c3df3", {}, "task-center") : item.target_summary ? getTaskDisplayName({ name: item.target_summary.name, nameI18n: item.target_summary.name_i18n }) : i18nText("auto.bf8522c63556", {}, "task-center") : getTaskDisplayName({ name: item.name || item.function_ref || "-", nameI18n: item.name_i18n }); }
function relatedTypeValue(item: RelatedResource) { return "atomic_task_id" in item ? `${item.external_job_id || `Attempt ${item.attempt_no}`} · v${item.resource_version}` : "schedule_id" in item ? item.execution_mode === "RECONCILE" ? [reconcileSummaryText(item.reconcile_summary), item.reason].filter(Boolean).join(" · ") : [item.target_summary?.function_ref || item.target_type || i18nText("auto.bf8522c63556", {}, "task-center"), item.reason].filter(Boolean).join(" · ") : item.function_ref; }
function relatedStartTime(item: RelatedResource) { return formatTime("scheduled_at" in item ? item.scheduled_at : item.started_at || item.created_at); }

function confirmationCopy(confirm: ConfirmState) {
  const name = resourceName(confirm.item);
  const copy = {
    cancel: { title: i18nText("auto.47d2da961cd7", {}, "task-center"), description: i18nText("auto.ce9592dff15c", {
      value0: name
    }, "task-center"), confirmLabel: i18nText("auto.6dbdb9707136", {}, "task-center"), tone: "danger" as const },
    retry: { title: i18nText("auto.4abf6952e47a", {}, "task-center"), description: i18nText("auto.fc6aa3204765", {
      value0: name
    }, "task-center"), confirmLabel: i18nText("auto.e533e190d14f", {}, "task-center"), tone: "default" as const },
    pause: { title: i18nText("auto.3b7c61fc6d36", {}, "task-center"), description: i18nText("auto.35c1692117b0", {
      value0: name
    }, "task-center"), confirmLabel: i18nText("auto.7177812029f1", {}, "task-center"), tone: "default" as const },
    resume: { title: i18nText("auto.53f89a3270ca", {}, "task-center"), description: i18nText("auto.b7325e18bb20", {
      value0: name
    }, "task-center"), confirmLabel: i18nText("auto.bf7c07f453af", {}, "task-center"), tone: "default" as const },
    run: { title: i18nText("manualRun.title", {}, "task-center"), description: i18nText("manualRun.description", {
      name
    }, "task-center"), confirmLabel: i18nText("manualRun.confirm", {}, "task-center"), tone: "default" as const },
    delete: { title: i18nText("auto.fd69273d37af", {}, "task-center"), description: i18nText("auto.ec9a9c241549", {
      value0: name
    }, "task-center"), confirmLabel: i18nText("auto.a7e4b4c4364e", {}, "task-center"), tone: "danger" as const }
  };
  return copy[confirm.action];
}

function actionSuccessCopy(action: ConfirmAction) { return ({ cancel: i18nText("auto.fab75a1e8c9b", {}, "task-center"), retry: i18nText("auto.e07760d967df", {}, "task-center"), pause: i18nText("auto.0f4c4b5deb6c", {}, "task-center"), resume: i18nText("auto.73bc9b1c5e07", {}, "task-center"), run: i18nText("manualRun.success", {}, "task-center"), delete: i18nText("auto.73ed115129fa", {}, "task-center") } as const)[action]; }
function actionErrorCopy(action: ConfirmAction) { return ({ cancel: i18nText("auto.0b060807751a", {}, "task-center"), retry: i18nText("auto.bf22f5604efb", {}, "task-center"), pause: i18nText("auto.bc5414229cfa", {}, "task-center"), resume: i18nText("auto.8cfae3dcbbc8", {}, "task-center"), run: i18nText("manualRun.error", {}, "task-center"), delete: i18nText("auto.360d3b00820e", {}, "task-center") } as const)[action]; }
function confirmState(action: ConfirmAction, view: TaskView, item: TaskResource): ConfirmState { return { action, view, item, idempotencyKey: action === "run" ? createUUID() : undefined }; }
function buildSearchParams(state: { keyword: string; status: string; executionMode: string; pageNum: number; pageSize: number; sort?: SortState }) { const params = new URLSearchParams(); if (state.keyword) params.set("keyword", state.keyword); if (state.status) params.set("status", state.status); if (state.executionMode) params.set("execution_mode", state.executionMode); if (state.pageNum) params.set("page_num", String(state.pageNum)); if (state.pageSize !== 20) params.set("page_size", String(state.pageSize)); if (state.sort) { params.set("sort", state.sort.field); params.set("direction", state.sort.direction); } return params; }
function handleRowKeyDown(event: KeyboardEvent<HTMLDivElement>, open: () => void) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } }
function formatProgress(value?: number) { return `${Math.round(Math.max(0, Math.min(1, value || 0)) * 100)}%`; }
function formatTime(value?: string) { return formatDateTime(value); }

function Detail({ label, value }: { label: string; value: ReactNode }) { return <div className={styles.detailItem}><span>{label}</span><strong>{value}</strong></div>; }
function JsonBlock({ title, value }: { title: string; value: unknown }) { if (value === undefined || value === null) return null; return <Card className={styles.detailSection}><h3>{title}</h3><pre>{JSON.stringify(value, null, 2)}</pre></Card>; }

function ScheduleSourceLink({ source, navigate }: { source: ScheduleSourceSummary; navigate: ReturnType<typeof useNavigate> }) {
  const label = `${i18nText("auto.7ef169401e24", {}, "task-center")}${getTaskDisplayName({ name: source.schedule_name, nameI18n: source.schedule_name_i18n })}`;
  return <Tooltip><TooltipTrigger asChild><Button className={styles.sourceLink} variant="ghost" size="icon-xs" type="button" aria-label={label} onClick={(event) => { event.stopPropagation(); navigate(`/task-center/schedules/${encodeURIComponent(source.schedule_id)}?execution_id=${encodeURIComponent(source.schedule_execution_id)}`); }}><CalendarClock /></Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>;
}

function atomicTaskLink(summary: AtomicTaskSummary | null | undefined, fallbackID?: string) {
  if (!summary) return fallbackID || "-";
  return <Button asChild variant="link" size="xs"><Link to={`/task-center/atomic/${encodeURIComponent(summary.id)}`}>{getTaskDisplayName({ name: summary.name || summary.id, nameI18n: summary.name_i18n })} · {summary.status}</Link></Button>;
}

function taskOwnerLink(summary: TaskOwnerSummary | null | undefined, fallbackID?: string) {
  if (!summary) return fallbackID || i18nText("auto.fd7aec5cbc5b", {}, "task-center");
  const view = summary.type === "TASK_GROUP" ? "groups" : summary.type === "DAG_TASK_GROUP" ? "dags" : "schedules";
  return <Button asChild variant="link" size="xs"><Link to={`/task-center/${view}/${encodeURIComponent(summary.id)}`}>{getTaskDisplayName({ name: summary.name || summary.id, nameI18n: summary.name_i18n })} · {summary.status}</Link></Button>;
}

function RelatedRow({ item, index, selected, navigate }: { item: RelatedResource; index: number; selected: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const execution = "schedule_id" in item ? item : null;
  const targetPath = execution?.target_id ? scheduleTargetPath(execution) : null;
  const open = targetPath ? () => navigate(targetPath) : undefined;
  const type = execution ? execution.execution_mode === "RECONCILE" ? i18nText("auto.841c708f26c1", {}, "task-center") : execution.target_summary?.type || execution.target_type || i18nText("auto.bf8522c63556", {}, "task-center") : relatedTypeValue(item);
  const typeDetail = execution ? relatedTypeValue(item) : "";
  return <div className={cn(styles.dataRow, styles.relatedRow, open && styles.interactiveRow, selected && styles.selected)} role={open ? "button" : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={open ? (event) => handleRowKeyDown(event, open) : undefined}><span>{index + 1}</span><span><strong>{relatedName(item)}</strong></span><span><StatusBadge value={item.status} /></span><span>{[type, typeDetail].filter(Boolean).join(" · ")}</span><span>{relatedStartTime(item)}</span><span>{formatTime(item.completed_at)}</span></div>;
}

function scheduleTargetPath(execution: ScheduleExecution) {
  if (!execution.target_id || !execution.target_type) return "";
  const view = execution.target_type === "ATOMIC_TASK" ? "atomic" : execution.target_type === "TASK_GROUP" ? "groups" : "dags";
  return `/task-center/${view}/${encodeURIComponent(execution.target_id)}`;
}

function ScheduleModeAndTarget({ schedule }: { schedule: TaskSchedule }) {
  const subject = schedule.execution_mode === "RECONCILE"
    ? schedule.reconcile_spec?.display_name || schedule.reconcile_spec?.reconcile_ref || "-"
    : schedule.target_summary ? getTaskDisplayName({ name: schedule.target_summary.name, nameI18n: schedule.target_summary.name_i18n }) : schedule.target?.type || i18nText("auto.4211edb1f41b", {}, "task-center");
  return <span>{scheduleExecutionModeLabel(schedule.execution_mode)} · {scheduleManagementModeLabel(schedule.management_mode)} · {subject}</span>;
}

function reconcileScheduleSchema() { return z.object({
  frequency_mode: z.enum(["INTERVAL", "DAILY", "KEEP"]),
  interval_value: z.number().int().min(1, i18nText("validation.min", { value: 1 }, "task-center")),
  interval_unit: z.enum(["SECOND", "MINUTE", "HOUR"]),
  daily_time: z.string(),
  time_zone: z.string().trim().min(1, i18nText("validation.timeZoneRequired", {}, "task-center")).refine(isTimeZone, i18nText("validation.timeZoneInvalid", {}, "task-center")),
  max_parallelism: z.number().int().min(1, i18nText("validation.min", { value: 1 }, "task-center")).max(64, i18nText("validation.max", { value: 64 }, "task-center")),
  max_items_per_run: z.number().int().min(1, i18nText("validation.min", { value: 1 }, "task-center")).max(1000, i18nText("validation.max", { value: 1000 }, "task-center")),
  per_item_timeout_seconds: z.number().int().min(1, i18nText("validation.minSeconds", { value: 1 }, "task-center")).max(30, i18nText("validation.maxSeconds", { value: 30 }, "task-center")),
  overall_timeout_seconds: z.number().int().min(1, i18nText("validation.minSeconds", { value: 1 }, "task-center")).max(300, i18nText("validation.maxSeconds", { value: 300 }, "task-center"))
}).superRefine((values, context) => {
  if (values.frequency_mode === "INTERVAL") {
    const maximum = values.interval_unit === "HOUR" ? 23 : 59;
    if (values.interval_value > maximum) {
      context.addIssue({ code: "custom", path: ["interval_value"], message: i18nText("validation.max", { value: maximum }, "task-center") });
    }
  }
  if (values.frequency_mode === "DAILY" && !isDailyTime(values.daily_time)) {
    context.addIssue({ code: "custom", path: ["daily_time"], message: i18nText("scheduleEdit.dailyTimeInvalid", {}, "task-center") });
  }
  if (values.overall_timeout_seconds < values.per_item_timeout_seconds) {
    context.addIssue({ code: "custom", path: ["overall_timeout_seconds"], message: i18nText("auto.38922cd9550d", {}, "task-center") });
  }
}); }

type ReconcileScheduleFormValues = z.infer<ReturnType<typeof reconcileScheduleSchema>>;

function ReconcileScheduleEditDialog({ schedule, busy, error, onCancel, onSubmit }: { schedule: TaskSchedule; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (values: ReconcileScheduleFormValues) => void | Promise<void> }) {
  const spec = schedule.reconcile_spec;
  const initialFrequency = parseScheduleFrequency(schedule.cron_expression || "");
  const form = useForm<ReconcileScheduleFormValues>({
    resolver: zodResolver(reconcileScheduleSchema()),
    defaultValues: {
      frequency_mode: initialFrequency.mode,
      interval_value: initialFrequency.intervalValue,
      interval_unit: initialFrequency.intervalUnit,
      daily_time: initialFrequency.dailyTime,
      time_zone: schedule.time_zone || "UTC",
      max_parallelism: spec?.max_parallelism ?? 16,
      max_items_per_run: spec?.max_items_per_run ?? 1000,
      per_item_timeout_seconds: spec?.per_item_timeout_seconds ?? 4,
      overall_timeout_seconds: spec?.overall_timeout_seconds ?? 5
    }
  });
  const errors = form.formState.errors;
  const frequencyMode = form.watch("frequency_mode");
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent variant="panel" className="grid-rows-[auto_minmax(0,1fr)] overflow-hidden">
        <DialogHeader><DialogTitle>{i18nText("auto.64a298585511", {}, "task-center")}</DialogTitle></DialogHeader>
        <form className={styles.scheduleEditForm} onSubmit={form.handleSubmit((values) => void onSubmit(values))}>
          <div className={styles.scheduleEditBody}>
            <ApiErrorView error={error} title={i18nText("auto.18f966be6754", {}, "task-center")} />
            <FormSection title={i18nText("scheduleEdit.frequencySection", {}, "task-center")}>
              <FormGrid>
                <FormGridItem fullWidth>
                  <ScheduleFormField label={i18nText("scheduleEdit.frequency", {}, "task-center")} required>
                    <Controller control={form.control} name="frequency_mode" render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="INTERVAL">{i18nText("scheduleEdit.interval", {}, "task-center")}</SelectItem>
                          <SelectItem value="DAILY">{i18nText("scheduleEdit.daily", {}, "task-center")}</SelectItem>
                          {initialFrequency.mode === "KEEP" ? <SelectItem value="KEEP">{i18nText("scheduleEdit.keep", {}, "task-center")}</SelectItem> : null}
                        </SelectContent>
                      </Select>
                    )} />
                  </ScheduleFormField>
                </FormGridItem>
                {frequencyMode === "INTERVAL" ? <>
                  <ScheduleFormField label={i18nText("scheduleEdit.intervalValue", {}, "task-center")} required error={errors.interval_value?.message}><Input type="number" min={1} {...form.register("interval_value", { valueAsNumber: true })} /></ScheduleFormField>
                  <ScheduleFormField label={i18nText("scheduleEdit.intervalUnit", {}, "task-center")} required>
                    <Controller control={form.control} name="interval_unit" render={({ field }) => (
                      <Select value={field.value} onValueChange={field.onChange}>
                        <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="SECOND">{i18nText("scheduleEdit.seconds", {}, "task-center")}</SelectItem>
                          <SelectItem value="MINUTE">{i18nText("scheduleEdit.minutes", {}, "task-center")}</SelectItem>
                          <SelectItem value="HOUR">{i18nText("scheduleEdit.hours", {}, "task-center")}</SelectItem>
                        </SelectContent>
                      </Select>
                    )} />
                  </ScheduleFormField>
                </> : null}
                {frequencyMode === "DAILY" ? <FormGridItem fullWidth><ScheduleFormField label={i18nText("scheduleEdit.dailyTime", {}, "task-center")} required error={errors.daily_time?.message}><Input type="time" {...form.register("daily_time")} /></ScheduleFormField></FormGridItem> : null}
                <FormGridItem fullWidth><ScheduleFormField label={i18nText("auto.b34f1a312315", {}, "task-center")} required error={errors.time_zone?.message}><Input {...form.register("time_zone")} /></ScheduleFormField></FormGridItem>
              </FormGrid>
            </FormSection>
            <FormSection title={i18nText("auto.2bb2473232b1", {}, "task-center")}>
              <FormGrid>
                <ScheduleFormField label={i18nText("auto.262b0b66dd9b", {}, "task-center")} required error={errors.max_parallelism?.message}><Input type="number" min={1} max={64} {...form.register("max_parallelism", { valueAsNumber: true })} /></ScheduleFormField>
                <ScheduleFormField label={i18nText("auto.78cb0601bbe5", {}, "task-center")} required error={errors.max_items_per_run?.message}><Input type="number" min={1} max={1000} {...form.register("max_items_per_run", { valueAsNumber: true })} /></ScheduleFormField>
                <ScheduleFormField label={i18nText("auto.96eeb5ef7f25", {}, "task-center")} required error={errors.per_item_timeout_seconds?.message}><Input type="number" min={1} max={30} {...form.register("per_item_timeout_seconds", { valueAsNumber: true })} /></ScheduleFormField>
                <ScheduleFormField label={i18nText("auto.b93310edb5ef", {}, "task-center")} required error={errors.overall_timeout_seconds?.message}><Input type="number" min={1} max={300} {...form.register("overall_timeout_seconds", { valueAsNumber: true })} /></ScheduleFormField>
              </FormGrid>
            </FormSection>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" disabled={busy} onClick={onCancel}>{i18nText("auto.9f04cfd1712e", {}, "task-center")}</Button>
            <Button type="submit" disabled={busy}>{busy ? <LoaderCircle className="animate-spin" /> : <Pencil />}{busy ? i18nText("auto.df0f907b7133", {}, "task-center") : i18nText("auto.0a981220bc21", {}, "task-center")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ScheduleFormField({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) {
  return <div className="field"><Label>{label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</Label>{children}{error ? <small className="field-error">{error}</small> : null}</div>;
}

function reconcileScheduleUpdate(values: ReconcileScheduleFormValues, originalCron: string) {
  const frequency: ScheduleFrequency = values.frequency_mode === "DAILY"
    ? { mode: "DAILY", intervalValue: 1, intervalUnit: "MINUTE", dailyTime: values.daily_time }
    : values.frequency_mode === "INTERVAL"
      ? { mode: "INTERVAL", intervalValue: values.interval_value, intervalUnit: values.interval_unit, dailyTime: "00:00" }
      : { mode: "KEEP", intervalValue: 1, intervalUnit: "MINUTE", dailyTime: "00:00" };
  return {
    cron_expression: buildScheduleCron(frequency, originalCron),
    time_zone: values.time_zone.trim(),
    reconcile_spec: {
      max_parallelism: values.max_parallelism,
      max_items_per_run: values.max_items_per_run,
      per_item_timeout_seconds: values.per_item_timeout_seconds,
      overall_timeout_seconds: values.overall_timeout_seconds
    }
  };
}

function isDailyTime(value: string) {
  return /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

function isTimeZone(value: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function scheduleExecutionModeLabel(mode: TaskScheduleExecutionMode) { return mode === "RECONCILE" ? i18nText("auto.841c708f26c1", {}, "task-center") : i18nText("auto.48708d5ea2b3", {}, "task-center"); }
function scheduleManagementModeLabel(mode: TaskSchedule["management_mode"]) { return mode === "SYSTEM" ? i18nText("auto.ad1fd52d9718", {}, "task-center") : i18nText("auto.db6bb62dbcd6", {}, "task-center"); }
function reconcileSummaryText(summary?: ScheduleExecution["reconcile_summary"]) { return summary ? i18nText("auto.f02ab4ed9a8f", {
  value0: summary.scanned,
  value1: summary.findings,
  value2: summary.actions_created,
  value3: summary.deferred,
  value4: summary.duration_ms,
  value5: summary.checkpoint_advanced ? i18nText("summary.checkpointAdvanced", {}, "task-center") : "",
  value6: summary.cycle_completed ? i18nText("summary.cycleCompleted", {}, "task-center") : ""
}, "task-center") : i18nText("auto.d7187b9649c2", {}, "task-center"); }
function formatDuration(seconds?: number) { if (seconds === undefined) return "-"; if (seconds >= 86400 && seconds % 86400 === 0) return i18nText("auto.cff2a01c2f43", {
  value0: seconds / 86400
}, "task-center"); if (seconds >= 3600 && seconds % 3600 === 0) return i18nText("auto.e41beb2691f3", {
  value0: seconds / 3600
}, "task-center"); if (seconds >= 60 && seconds % 60 === 0) return i18nText("auto.508d11f6f52c", {
  value0: seconds / 60
}, "task-center"); return i18nText("auto.499ccb9ef75e", {
  value0: seconds
}, "task-center"); }
