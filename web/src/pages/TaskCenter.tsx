import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type KeyboardEvent, type ReactNode, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { ArrowLeft, Ban, LoaderCircle, MoreHorizontal, Pause, Pencil, Play, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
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
  retry_atomic_task,
  retry_dag_task_group,
  retry_task_group,
  update_task_schedule,
  type AtomicTask,
  type AtomicTaskSummary,
  type AtomicTaskStatus,
  type DAGTaskGroup,
  type GroupStatus,
  type TaskOutput,
  type ScheduleExecution,
  type ScheduleReconcileState,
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
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "../components/ui/dropdown-menu";
import { FormGrid, FormGridItem, FormSection } from "../components/ui/form-layout";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { queryKeys } from "../shared/query-keys";

const atomicStatuses: AtomicTaskStatus[] = ["PENDING", "BLOCKED", "READY", "RUNNING", "RETRYING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"];
const groupStatuses: GroupStatus[] = ["PENDING", "RUNNING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT"];
const scheduleStatuses: TaskScheduleStatus[] = ["ACTIVE", "PAUSED", "COMPLETED", "DELETED"];
const scheduleExecutionModes: TaskScheduleExecutionMode[] = ["MATERIALIZED", "RECONCILE"];
const pageSizeOptions = [10, 20, 50, 100];
const terminalAtomicStatuses = new Set<AtomicTaskStatus>(["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"]);
const terminalGroupStatuses = new Set<GroupStatus>(["SUCCESS", "FAILED", "CANCELED", "TIMEOUT"]);
const retryableStatuses = new Set<string>(["FAILED", "CANCELED", "TIMEOUT"]);

type TaskView = "atomic" | "groups" | "dags" | "schedules";
type TaskResource = AtomicTask | TaskGroup | DAGTaskGroup | TaskSchedule;
type RelatedResource = AtomicTask | TaskAttempt | ScheduleExecution;
type ConfirmAction = "cancel" | "retry" | "pause" | "resume" | "delete";

interface TaskPermissions {
  canOperateAtomic: boolean;
  canOperateGroups: boolean;
  canManageSchedules: boolean;
  canAdministerSystemSchedules: boolean;
}

interface ConfirmState {
  action: ConfirmAction;
  view: TaskView;
  item: TaskResource;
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
    setSearchParams(buildSearchParams({ keyword: appliedKeyword, status, executionMode, pageNum, pageSize }), { replace: true });
  }, [appliedKeyword, executionMode, pageNum, pageSize, setSearchParams, status, view]);

  function submitSearch() {
    setSearchParams(buildSearchParams({ keyword, status, executionMode, pageNum: 0, pageSize }), { replace: true });
    setAppliedKeyword(keyword);
    if (pageNum === 0 && keyword === appliedKeyword) void listQuery.refetch();
    else setPageNum(0);
  }

  function openItem(item: TaskResource) {
    navigate(`/task-center/${view}/${encodeURIComponent(item.id)}?${buildSearchParams({ keyword: appliedKeyword, status, executionMode, pageNum, pageSize })}`);
  }

  async function saveReconcileSchedule(values: ReconcileScheduleFormValues) {
    if (!editingSchedule) return;
    setEditBusy(true);
    setEditError(null);
    try {
      await update_task_schedule(
        { task_schedule_id: editingSchedule.id },
        reconcileScheduleUpdate(values)
      );
      toast.success("已更新系统巡检计划", resourceName(editingSchedule));
      setEditingSchedule(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.schedules });
    } catch (err) {
      setEditError(err);
      toast.error("更新系统巡检计划失败", err);
    } finally {
      setEditBusy(false);
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await executeAction(confirm.action, confirm.view, confirm.item.id);
      toast.success(actionSuccessCopy(confirm.action), resourceName(confirm.item));
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.root });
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

  return (
    <section className="task-center-page">
      <PageHeader title={`任务中心 / ${viewLabel(view)}`} />
      <ApiErrorView error={error} title={`无法加载${viewLabel(view)}`} />
      <ListShell>
        <ListToolbar>
          <ListSearchField
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event: KeyboardEvent<HTMLInputElement>) => { if (event.key === "Enter") submitSearch(); }}
            placeholder={`搜索${viewLabel(view)}...`}
            aria-label={`搜索${viewLabel(view)}`}
          />
          <ListSelectFilter
            label="状态"
            value={status || "__all"}
            onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPageNum(0); }}
            options={[["__all", "全部状态"], ...statuses.map((item) => [item, item] as const)]}
          />
          {view === "schedules" ? (
            <ListSelectFilter
              label="执行模式"
              value={executionMode || "__all"}
              onValueChange={(value) => { setExecutionMode(value === "__all" ? "" : value); setPageNum(0); }}
              options={[["__all", "全部模式"], ...scheduleExecutionModes.map((item) => [item, scheduleExecutionModeLabel(item)] as const)]}
            />
          ) : null}
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" type="button" aria-label={`刷新${viewLabel(view)}`} disabled={loading} onClick={() => void listQuery.refetch()}>
                <RefreshCw className={loading ? "animate-spin" : ""} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>刷新{viewLabel(view)}</TooltipContent>
          </Tooltip>
        </ListToolbar>
        <ListTableViewport>
          <div className={`table task-resource-table task-resource-${view}`} aria-busy={loading}>
            <div className="table-head task-resource-table-row">
              <span>序号</span><span>名称</span><span>状态</span><span>{secondaryColumnLabel(view)}</span><span>{view === "schedules" ? "下次触发" : "进度"}</span><span>创建时间</span><span>操作</span>
            </div>
            {loading && items.length === 0 ? (
              <div className="table-row task-empty-row task-loading-row"><LoaderCircle size={16} className="animate-spin" />正在加载...</div>
            ) : items.length === 0 ? (
              <div className="table-row task-empty-row">暂无{viewLabel(view)}</div>
            ) : items.map((item, index) => (
              <div className="table-row task-resource-table-row task-run-row" key={item.id} role="button" tabIndex={0} onClick={() => openItem(item)} onKeyDown={(event) => handleRowKeyDown(event, () => openItem(item))}>
                <span className="table-sequence-cell">{index + 1}</span>
                <span><strong>{resourceName(item)}</strong><small>{item.id}</small>{"schedule_source" in item && item.schedule_source ? <ScheduleSourceLink source={item.schedule_source} navigate={navigate} /> : null}</span>
                <span><StatusBadge value={item.status} /></span>
                <span className={hasInvalidDAGStructure(view, item) ? "task-structure-anomaly" : undefined}>{view === "schedules" ? <ScheduleModeAndTarget schedule={item as TaskSchedule} /> : secondaryColumnValue(view, item)}</span>
                <span>{view === "schedules" ? formatTime((item as TaskSchedule).next_trigger_at) : formatProgress((item as AtomicTask | TaskGroup | DAGTaskGroup).progress)}</span>
                <span>{formatTime(item.created_at)}</span>
                <span className="task-actions" onClick={(event) => event.stopPropagation()}>{view !== "schedules" || props.canManageSchedules ? renderActions(view, item, (action) => { setActionError(null); setConfirm({ action, view, item }); }, props.canAdministerSystemSchedules, (schedule) => { setEditError(null); setEditingSchedule(schedule); }) : null}</span>
              </div>
            ))}
          </div>
        </ListTableViewport>
        <ListPagination total={total} itemCount={items.length} pageIndex={currentPage} pageSize={pageSize} pageCount={pageCount} loading={loading} pageSizeOptions={pageSizeOptions} onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))} onPageSizeChange={(next) => { setPageSize(next); setPageNum(0); }} />
      </ListShell>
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

  const resourceQuery = useQuery({
    queryKey: taskDetailQueryKey(view, resourceId),
    queryFn: () => fetchTaskResource(view, resourceId),
    enabled: Boolean(resourceId)
  });
  const relatedParams = { pageNum, pageSize };
  const relatedQuery = useQuery({
    queryKey: taskRelatedQueryKey(view, resourceId, relatedParams),
    queryFn: () => fetchTaskRelated(view, resourceId, relatedParams),
    enabled: Boolean(resourceId),
    placeholderData: (previous) => previous
  });
  const resource = resourceQuery.data ?? null;
  const related = relatedQuery.data?.items ?? [];
  const relatedTotal = relatedQuery.data?.total ?? 0;
  const loading = resourceQuery.isFetching || relatedQuery.isFetching;
  const error = resourceQuery.error ?? relatedQuery.error;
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
      const result = await executeAction(confirm.action, view, resource.id);
      toast.success(actionSuccessCopy(confirm.action), resourceName(resource));
      setConfirm(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.root });
      if (confirm.action === "delete") {
        navigate("/task-center/schedules");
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
        reconcileScheduleUpdate(values)
      );
      toast.success("已更新系统巡检计划", resourceName(editingSchedule));
      setEditingSchedule(null);
      await queryClient.invalidateQueries({ queryKey: queryKeys.tasks.schedules });
    } catch (err) {
      setEditError(err);
      toast.error("更新系统巡检计划失败", err);
    } finally {
      setEditBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(relatedTotal / pageSize));
  const requestedExecutionID = new URLSearchParams(location.search).get("execution_id");
  const confirmCopy = confirm ? confirmationCopy(confirm) : null;
  const canOperate = view === "atomic" ? props.canOperateAtomic : view === "schedules" ? props.canManageSchedules : props.canOperateGroups;
  const headerActions = useMemo(() => resource ? (
    <div className="task-detail-actions">
      <Button variant="outline" type="button" onClick={() => navigate(`/task-center/${view}${location.search}`)}><ArrowLeft />返回列表</Button>
      {canOperate ? renderActions(view, resource, (action) => { setActionError(null); setConfirm({ action, view, item: resource }); }, props.canAdministerSystemSchedules, (schedule) => { setEditError(null); setEditingSchedule(schedule); }) : null}
    </div>
  ) : null, [canOperate, location.search, navigate, props.canAdministerSystemSchedules, resource, view]);

  return (
    <section className="task-center-page">
      <PageHeader title={`任务中心 / ${viewLabel(view)} / 详情`} actions={headerActions} />
      <ApiErrorView error={error} title={`无法加载${viewLabel(view)}详情`} />
      {loading && !resource ? <div className="task-detail-loading"><LoaderCircle className="animate-spin" />正在加载详情...</div> : null}
      {resource ? (
        <div className="task-detail-layout">
          <Card className="task-detail-control">
            <h3>{resourceName(resource)}</h3>
            <StatusBadge value={resource.status} />
            <Detail label="ID" value={resource.id} />
            <Detail label="项目" value={"project_id" in resource ? resource.project_id : "-"} />
            <Detail label="命名空间" value={"namespace" in resource ? resource.namespace : "-"} />
            <Detail label="创建时间" value={formatTime(resource.created_at)} />
            <Detail label="更新时间" value={formatTime(resource.updated_at)} />
          </Card>
          <div className="task-detail-main">
            <Card className="task-detail-section">
              <h3>运行信息</h3>
              {hasInvalidDAGStructure(view, resource) ? (
                <div className="task-structure-warning" role="alert">
                  <strong>结构数据异常</strong>
                  <span>节点或连线结构无法读取，已禁用重跑。资源 ID：{resource.id}</span>
                </div>
              ) : null}
              <div className="task-detail-grid">{detailFields(view, resource).map(([label, value]) => <Detail key={label} label={label} value={value} />)}</div>
            </Card>
            {view === "schedules" && (resource as TaskSchedule).execution_mode === "RECONCILE" ? (
              <ScheduleReconcileStateSection state={reconcileStateQuery.data ?? null} loading={reconcileStateQuery.isFetching} error={reconcileStateQuery.error} />
            ) : null}
            {view === "dags" ? <DAGExecutionGraph dag={resource as DAGTaskGroup} tasks={related.filter((item): item is AtomicTask => "function_ref" in item)} /> : null}
            <Card className="task-detail-section">
              <h3>{relatedTitle(view)}</h3>
              <ListTableViewport>
                <div className="table task-related-table">
                  <div className="table-head task-related-table-row"><span>序号</span><span>{view === "schedules" ? "目标 / 巡检轮次" : "标识"}</span><span>状态</span><span>{view === "atomic" ? "尝试 / 外部作业" : view === "schedules" ? "类型 / 摘要 / 原因" : "类型 / 函数"}</span><span>开始 / 计划时间</span><span>完成时间</span></div>
                  {related.length === 0 ? <div className="table-row task-empty-row">暂无{relatedTitle(view)}</div> : related.map((item, index) => <RelatedRow key={item.id} item={item} index={index} selected={"schedule_id" in item && item.id === requestedExecutionID} navigate={navigate} />)}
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

function DAGExecutionGraph({ dag, tasks }: { dag: DAGTaskGroup; tasks: AtomicTask[] }) {
  const statusByKey = new Map(tasks.map((task) => [task.child_key, task.status]));
  return <Card className="task-detail-section"><h3>执行图</h3><div className="task-dag-graph">{dag.nodes.map((node) => <div className="task-dag-node" key={node.key}><strong>{node.task.name || node.key}</strong><small>{node.task.function_ref}</small><StatusBadge value={statusByKey.get(node.key) || "PENDING"} /><div>{dag.edges.filter((edge) => edge.from_node === node.key).map((edge) => <span key={`${edge.from_node}-${edge.to_node}`}>→ {edge.to_node}</span>)}</div></div>)}</div></Card>;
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

function TaskOutputSection({ output }: { output?: TaskOutput }) {
  const navigate = useNavigate();
  if (!output) return null;
  const artifacts = output.artifact_refs ?? [];
  const representations = output.representation_refs ?? [];
  return (
    <Card className="task-detail-section">
      <h3>任务输出</h3>
      {artifacts.length ? (
        <ListTableViewport>
          <div className="table task-output-table">
            <div className="table-head task-output-table-row"><span>序号</span><span>Artifact</span><span>输出键</span><span>顺序</span><span>操作</span></div>
            {artifacts.map((artifact, index) => (
              <div className="table-row task-output-table-row" key={artifact.artifact_id}>
                <span className="table-sequence-cell">{index + 1}</span><span>{artifact.artifact_id}</span><span>{artifact.output_key}</span><span>{artifact.sequence}</span>
                <span><Button variant="link" size="xs" type="button" onClick={() => navigate(`/assets/artifacts?keyword=${encodeURIComponent(artifact.artifact_id)}`)}>查看制品</Button></span>
              </div>
            ))}
          </div>
        </ListTableViewport>
      ) : null}
      {representations.length ? (
        <ListTableViewport>
          <div className="table task-representation-table">
            <div className="table-head task-representation-table-row"><span>序号</span><span>Representation</span><span>版本</span><span>类型</span><span>Profile</span></div>
            {representations.map((representation, index) => (
              <div className="table-row task-representation-table-row" key={representation.representation_id}>
                <span className="table-sequence-cell">{index + 1}</span><span>{representation.representation_id}</span><span>{representation.asset_version_id}</span><span>{representation.representation_type}</span><span>{representation.profile || "-"} · v{representation.profile_version}</span>
              </div>
            ))}
          </div>
        </ListTableViewport>
      ) : null}
      {output.result ? <div className="task-output-result"><h4>结果摘要</h4><pre>{JSON.stringify(output.result, null, 2)}</pre></div> : null}
      {!artifacts.length && !representations.length && !output.result ? <div className="task-empty-row">暂无输出</div> : null}
    </Card>
  );
}

async function executeAction(action: ConfirmAction, view: TaskView, id: string): Promise<TaskResource | null> {
  if (view === "atomic") {
    if (action === "cancel") return cancel_atomic_task({ atomic_task_id: id }, { reason: "用户在任务中心发起取消" });
    if (action === "retry") return retry_atomic_task({ atomic_task_id: id }, { reason: "用户在任务中心发起手动重试" });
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
    return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`操作调度计划 ${resourceName(item)}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{canEditReconcile ? <DropdownMenuItem onSelect={() => onEditSchedule(schedule)}><Pencil />编辑运行参数</DropdownMenuItem> : null}{status === "ACTIVE" ? <DropdownMenuItem onSelect={() => onAction("pause")}><Pause />暂停</DropdownMenuItem> : null}{status === "PAUSED" ? <DropdownMenuItem onSelect={() => onAction("resume")}><Play />恢复</DropdownMenuItem> : null}{!isSystem ? <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => onAction("delete")}><Trash2 />删除</DropdownMenuItem></> : null}</DropdownMenuContent></DropdownMenu>;
  }
  return <>{canCancel ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`取消 ${resourceName(item)}`} onClick={() => onAction("cancel")}><Ban /></Button></TooltipTrigger><TooltipContent>取消</TooltipContent></Tooltip> : null}{canRetry ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`重跑 ${resourceName(item)}`} onClick={() => onAction("retry")}><RotateCcw /></Button></TooltipTrigger><TooltipContent>创建新的重跑资源</TooltipContent></Tooltip> : null}</>;
}

function parseView(value: string | null): TaskView {
  return value === "groups" || value === "dags" || value === "schedules" ? value : "atomic";
}

function normalizePageSize(value: number) { return pageSizeOptions.includes(value) ? value : 20; }
function viewLabel(view: TaskView) { return ({ atomic: "原子任务", groups: "任务组", dags: "DAG 任务组", schedules: "调度计划" } as const)[view]; }
function relatedTitle(view: TaskView) { return view === "atomic" ? "执行尝试" : view === "schedules" ? "调度历史" : "子任务"; }
function resourceName(item: TaskResource) { return item.name || item.id; }
function secondaryColumnLabel(view: TaskView) { return view === "atomic" ? "执行函数" : view === "groups" ? "模式" : view === "dags" ? "节点 / 边" : "模式 / 调度对象"; }
function secondaryColumnValue(view: TaskView, item: TaskResource) {
  if (view === "atomic") return (item as AtomicTask).function_ref;
  if (view === "groups") return (item as TaskGroup).mode;
  if (view === "dags") {
    const structure = inspectDAGStructure(item as DAGTaskGroup);
    return structure.valid ? `${structure.nodeCount} / ${structure.edgeCount}` : "结构数据异常";
  }
  const schedule = item as TaskSchedule;
  return schedule.execution_mode === "RECONCILE"
    ? schedule.reconcile_spec?.display_name || schedule.reconcile_spec?.reconcile_ref || "巡检器不可用"
    : schedule.target_summary?.name || schedule.target?.type || "目标不可用";
}

function detailFields(view: TaskView, item: TaskResource): Array<[string, ReactNode]> {
  if (view === "atomic") {
    const task = item as AtomicTask;
    return [["执行函数", task.function_ref], ["进度", formatProgress(task.progress)], ["当前尝试", task.current_attempt ?? 0], ["所属资源", taskOwnerLink(task.owner, task.owner_id)], ["重试来源", atomicTaskLink(task.retry_of_task, task.retry_of_task_id)], ["链路根任务", atomicTaskLink(task.root_task, task.root_task_id || task.id)]];
  }
  if (view === "groups") { const group = item as TaskGroup; return [["模式", group.mode], ["进度", formatProgress(group.progress)], ["任务总数", group.summary.total ?? 0], ["运行中", group.summary.running ?? 0], ["成功", group.summary.success ?? 0], ["失败", group.summary.failed ?? 0], ["重跑来源", taskOwnerLink(group.retry_of, group.retry_of_id)]]; }
  if (view === "dags") {
    const dag = item as DAGTaskGroup;
    const structure = inspectDAGStructure(dag);
    return [["节点", structure.valid ? structure.nodeCount : "无法读取"], ["边", structure.valid ? structure.edgeCount : "无法读取"], ["进度", formatProgress(dag.progress)], ["运行定义", dag.runtime_definition_name], ["定义版本", dag.runtime_definition_version], ["成功", dag.summary.success ?? 0], ["失败", dag.summary.failed ?? 0], ["重跑来源", taskOwnerLink(dag.retry_of, dag.retry_of_id)]];
  }
  const schedule = item as TaskSchedule;
  const common: Array<[string, string | number]> = [["执行模式", scheduleExecutionModeLabel(schedule.execution_mode)], ["管理模式", scheduleManagementModeLabel(schedule.management_mode)], ["触发类型", schedule.trigger_type], ["CRON", schedule.cron_expression || "-"], ["单次时间", formatTime(schedule.run_at)], ["时区", schedule.time_zone || "UTC"], ["下次触发", formatTime(schedule.next_trigger_at)], ["触发总数", schedule.summary.total_triggered ?? 0], ["重叠跳过", schedule.summary.skipped_overlap ?? 0]];
  if (schedule.execution_mode === "RECONCILE") {
    const spec = schedule.reconcile_spec;
    return [...common, ["巡检器", spec?.display_name || spec?.reconcile_ref || "-"], ["巡检引用", spec?.reconcile_ref || "-"], ["最大并发", spec?.max_parallelism ?? "-"], ["单轮上限", spec?.max_items_per_run ?? "-"], ["单项超时", spec ? `${spec.per_item_timeout_seconds} 秒` : "-"], ["整轮超时", spec ? `${spec.overall_timeout_seconds} 秒` : "-"], ["保留成功轮次", schedule.history_retention.success_count], ["保留失败轮次", schedule.history_retention.failure_count], ["失败保留时长", formatDuration(schedule.history_retention.failure_duration_seconds)], ["保留重叠轮次", schedule.history_retention.skipped_count], ["运行时保留时长", formatDuration(schedule.history_retention.runtime_retention_seconds)]];
  }
  return [...common, ["目标类型", schedule.target_summary?.type || schedule.target?.type || "-"], ["目标名称", schedule.target_summary?.name || "-"], ["执行函数", schedule.target_summary?.function_ref || "-"], ["目标任务数", schedule.target_summary?.task_count ?? "-"]];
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
  if (view === "atomic") { const task = item as AtomicTask; return [["输入参数", task.arguments], ["最近错误", task.last_error]]; }
  if (view === "groups") return [["执行策略", (item as TaskGroup).strategy], ["汇总结果", (item as TaskGroup).result]];
  if (view === "dags") { const dag = item as DAGTaskGroup; return [["工作流输入", dag.input], ["输出映射", dag.output_mapping], ["汇总结果", dag.result]]; }
  const schedule = item as TaskSchedule;
  return schedule.execution_mode === "RECONCILE"
    ? [["巡检配置", schedule.reconcile_spec?.config], ["最近执行", schedule.last_execution]]
    : [["目标模板", schedule.target?.template], ["最近执行", schedule.last_execution]];
}

function relatedName(item: RelatedResource) { return "atomic_task_id" in item ? `Attempt ${item.attempt_no}` : "schedule_id" in item ? item.execution_mode === "RECONCILE" ? "巡检轮次" : item.target_summary?.name || item.target_id || "未创建目标" : item.name || item.id; }
function relatedTypeValue(item: RelatedResource) { return "atomic_task_id" in item ? `${item.external_job_id || `Attempt ${item.attempt_no}`} · v${item.resource_version}` : "schedule_id" in item ? item.execution_mode === "RECONCILE" ? [reconcileSummaryText(item.reconcile_summary), item.reason].filter(Boolean).join(" · ") : [item.target_summary?.function_ref || item.target_type || "未创建目标", item.reason].filter(Boolean).join(" · ") : item.function_ref; }
function relatedStartTime(item: RelatedResource) { return formatTime("scheduled_at" in item ? item.scheduled_at : item.started_at || item.created_at); }

function confirmationCopy(confirm: ConfirmState) {
  const name = resourceName(confirm.item);
  const copy = {
    cancel: { title: "取消运行", description: `确认请求取消“${name}”及契约定义的未终态子任务？`, confirmLabel: "确认取消", tone: "danger" as const },
    retry: { title: "创建重跑资源", description: `确认基于“${name}”创建新的重跑资源？原运行历史不会被覆盖。`, confirmLabel: "创建重跑", tone: "default" as const },
    pause: { title: "暂停调度计划", description: `暂停“${name}”只会阻止未来触发，不会取消已启动执行。`, confirmLabel: "确认暂停", tone: "default" as const },
    resume: { title: "恢复调度计划", description: `恢复“${name}”后只处理未来周期，不补发停机期间错过的触发。`, confirmLabel: "确认恢复", tone: "default" as const },
    delete: { title: "删除调度计划", description: `确认软删除“${name}”？历史执行记录会保留。`, confirmLabel: "确认删除", tone: "danger" as const }
  };
  return copy[confirm.action];
}

function actionSuccessCopy(action: ConfirmAction) { return ({ cancel: "已请求取消", retry: "已创建重跑资源", pause: "已暂停调度计划", resume: "已恢复调度计划", delete: "已删除调度计划" } as const)[action]; }
function actionErrorCopy(action: ConfirmAction) { return ({ cancel: "取消失败", retry: "重跑失败", pause: "暂停失败", resume: "恢复失败", delete: "删除失败" } as const)[action]; }
function buildSearchParams(state: { keyword: string; status: string; executionMode: string; pageNum: number; pageSize: number }) { const params = new URLSearchParams(); if (state.keyword) params.set("keyword", state.keyword); if (state.status) params.set("status", state.status); if (state.executionMode) params.set("execution_mode", state.executionMode); if (state.pageNum) params.set("page_num", String(state.pageNum)); if (state.pageSize !== 20) params.set("page_size", String(state.pageSize)); return params; }
function handleRowKeyDown(event: KeyboardEvent<HTMLDivElement>, open: () => void) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } }
function formatProgress(value?: number) { return `${Math.round(Math.max(0, Math.min(1, value || 0)) * 100)}%`; }
function formatTime(value?: string) { return value ? new Date(value).toLocaleString() : "-"; }

function Detail({ label, value }: { label: string; value: ReactNode }) { return <div className="task-detail-item"><span>{label}</span><strong>{value}</strong></div>; }
function JsonBlock({ title, value }: { title: string; value: unknown }) { if (value === undefined || value === null) return null; return <Card className="task-detail-section"><h3>{title}</h3><pre>{JSON.stringify(value, null, 2)}</pre></Card>; }

function ScheduleSourceLink({ source, navigate }: { source: ScheduleSourceSummary; navigate: ReturnType<typeof useNavigate> }) {
  return <Button className="task-source-link" variant="link" size="xs" type="button" onClick={(event) => { event.stopPropagation(); navigate(`/task-center/schedules/${encodeURIComponent(source.schedule_id)}?execution_id=${encodeURIComponent(source.schedule_execution_id)}`); }}>调度 · {source.schedule_name}</Button>;
}

function atomicTaskLink(summary: AtomicTaskSummary | null | undefined, fallbackID?: string) {
  if (!summary) return fallbackID || "-";
  return <Button asChild variant="link" size="xs"><Link to={`/task-center/atomic/${encodeURIComponent(summary.id)}`}>{summary.name || summary.id} · {summary.status}</Link></Button>;
}

function taskOwnerLink(summary: TaskOwnerSummary | null | undefined, fallbackID?: string) {
  if (!summary) return fallbackID || "独立任务";
  const view = summary.type === "TASK_GROUP" ? "groups" : summary.type === "DAG_TASK_GROUP" ? "dags" : "schedules";
  return <Button asChild variant="link" size="xs"><Link to={`/task-center/${view}/${encodeURIComponent(summary.id)}`}>{summary.name || summary.id} · {summary.status}</Link></Button>;
}

function RelatedRow({ item, index, selected, navigate }: { item: RelatedResource; index: number; selected: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const execution = "schedule_id" in item ? item : null;
  const targetPath = execution?.target_id ? scheduleTargetPath(execution) : null;
  const open = targetPath ? () => navigate(targetPath) : undefined;
  return <div className={`table-row task-related-table-row${open ? " task-run-row" : ""}${selected ? " selected" : ""}`} role={open ? "button" : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={open ? (event) => handleRowKeyDown(event, open) : undefined}><span>{index + 1}</span><span><strong>{relatedName(item)}</strong><small>{execution?.target_id || item.id}</small></span><span><StatusBadge value={item.status} /></span><span><strong>{execution ? execution.execution_mode === "RECONCILE" ? "轻量巡检" : execution.target_summary?.type || execution.target_type || "未创建目标" : relatedTypeValue(item)}</strong>{execution ? <small>{relatedTypeValue(item)}</small> : null}</span><span>{relatedStartTime(item)}</span><span>{formatTime(item.completed_at)}</span></div>;
}

function scheduleTargetPath(execution: ScheduleExecution) {
  if (!execution.target_id || !execution.target_type) return "";
  const view = execution.target_type === "ATOMIC_TASK" ? "atomic" : execution.target_type === "TASK_GROUP" ? "groups" : "dags";
  return `/task-center/${view}/${encodeURIComponent(execution.target_id)}`;
}

function ScheduleModeAndTarget({ schedule }: { schedule: TaskSchedule }) {
  const subject = schedule.execution_mode === "RECONCILE"
    ? schedule.reconcile_spec?.display_name || schedule.reconcile_spec?.reconcile_ref || "巡检器不可用"
    : schedule.target_summary?.name || schedule.target?.type || "目标不可用";
  return <><strong>{scheduleExecutionModeLabel(schedule.execution_mode)} · {scheduleManagementModeLabel(schedule.management_mode)}</strong><small>{subject}</small></>;
}

function ScheduleReconcileStateSection({ state, loading, error }: { state: ScheduleReconcileState | null; loading: boolean; error: unknown }) {
  return (
    <Card className="task-detail-section">
      <h3>巡检状态</h3>
      {loading && !state ? <div className="task-reconcile-loading"><LoaderCircle size={16} className="animate-spin" />正在加载巡检状态...</div> : null}
      <ApiErrorView error={error} title="无法加载巡检状态" />
      {state ? (
        <>
          <div className="task-detail-grid">
            <Detail label="最近开始" value={formatTime(state.last_started_at)} />
            <Detail label="最近完成" value={formatTime(state.last_completed_at)} />
            <Detail label="Checkpoint 年龄" value={formatDuration(state.checkpoint_age_seconds)} />
            <Detail label="连续失败" value={state.consecutive_failures} />
            <Detail label="累计轮次" value={state.total_runs} />
            <Detail label="累计扫描" value={state.total_scanned} />
            <Detail label="累计发现" value={state.total_findings} />
            <Detail label="累计修复动作" value={state.total_actions_created} />
            <Detail label="状态更新时间" value={formatTime(state.updated_at)} />
          </div>
          {state.last_summary ? <ReconcileSummaryView summary={state.last_summary} /> : null}
        </>
      ) : null}
    </Card>
  );
}

function ReconcileSummaryView({ summary }: { summary: NonNullable<ScheduleReconcileState["last_summary"]> }) {
  return (
    <div className="task-reconcile-summary">
      <h4>最近一轮摘要</h4>
      <div className="task-detail-grid">
        <Detail label="扫描" value={summary.scanned} />
        <Detail label="发现" value={summary.findings} />
        <Detail label="创建动作" value={summary.actions_created} />
        <Detail label="延后" value={summary.deferred} />
        <Detail label="耗时" value={`${summary.duration_ms} ms`} />
        <Detail label="Checkpoint 推进" value={booleanLabel(summary.checkpoint_advanced)} />
        <Detail label="周期完成" value={booleanLabel(summary.cycle_completed)} />
      </div>
      {summary.summary ? <pre>{JSON.stringify(summary.summary, null, 2)}</pre> : null}
    </div>
  );
}

const reconcileScheduleSchema = z.object({
  cron_expression: z.string().trim().min(1, "请输入六段 CRON 表达式").refine((value) => value.split(/\s+/).length === 6, "请输入六段 CRON 表达式"),
  time_zone: z.string().trim().min(1, "请输入 IANA 时区").refine(isTimeZone, "请输入有效的 IANA 时区"),
  max_parallelism: z.number().int().min(1, "最小为 1").max(64, "最大为 64"),
  max_items_per_run: z.number().int().min(1, "最小为 1").max(1000, "最大为 1000"),
  per_item_timeout_seconds: z.number().int().min(1, "最小为 1 秒").max(30, "最大为 30 秒"),
  overall_timeout_seconds: z.number().int().min(1, "最小为 1 秒").max(300, "最大为 300 秒"),
  config_json: z.string().refine(isJSONObject, "请输入 JSON 对象")
}).superRefine((values, context) => {
  if (values.overall_timeout_seconds < values.per_item_timeout_seconds) {
    context.addIssue({ code: "custom", path: ["overall_timeout_seconds"], message: "整轮超时不得小于单项超时" });
  }
});

type ReconcileScheduleFormValues = z.infer<typeof reconcileScheduleSchema>;

function ReconcileScheduleEditDialog({ schedule, busy, error, onCancel, onSubmit }: { schedule: TaskSchedule; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (values: ReconcileScheduleFormValues) => void | Promise<void> }) {
  const spec = schedule.reconcile_spec;
  const form = useForm<ReconcileScheduleFormValues>({
    resolver: zodResolver(reconcileScheduleSchema),
    defaultValues: {
      cron_expression: schedule.cron_expression || "",
      time_zone: schedule.time_zone || "UTC",
      max_parallelism: spec?.max_parallelism ?? 16,
      max_items_per_run: spec?.max_items_per_run ?? 1000,
      per_item_timeout_seconds: spec?.per_item_timeout_seconds ?? 4,
      overall_timeout_seconds: spec?.overall_timeout_seconds ?? 5,
      config_json: JSON.stringify(spec?.config || {}, null, 2)
    }
  });
  const errors = form.formState.errors;
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent className="task-schedule-edit-dialog">
        <DialogHeader><DialogTitle>编辑系统巡检计划</DialogTitle></DialogHeader>
        <form className="task-schedule-edit-form" onSubmit={form.handleSubmit((values) => void onSubmit(values))}>
          <div className="task-schedule-edit-body">
            <ApiErrorView error={error} title="保存失败" />
            <FormSection title="调度配置">
              <FormGrid>
                <FormGridItem fullWidth><ScheduleFormField label="CRON" required error={errors.cron_expression?.message}><Input {...form.register("cron_expression")} /></ScheduleFormField></FormGridItem>
                <FormGridItem fullWidth><ScheduleFormField label="时区" required error={errors.time_zone?.message}><Input {...form.register("time_zone")} /></ScheduleFormField></FormGridItem>
              </FormGrid>
            </FormSection>
            <FormSection title="运行限制">
              <FormGrid>
                <ScheduleFormField label="最大并发" required error={errors.max_parallelism?.message}><Input type="number" min={1} max={64} {...form.register("max_parallelism", { valueAsNumber: true })} /></ScheduleFormField>
                <ScheduleFormField label="单轮上限" required error={errors.max_items_per_run?.message}><Input type="number" min={1} max={1000} {...form.register("max_items_per_run", { valueAsNumber: true })} /></ScheduleFormField>
                <ScheduleFormField label="单项超时（秒）" required error={errors.per_item_timeout_seconds?.message}><Input type="number" min={1} max={30} {...form.register("per_item_timeout_seconds", { valueAsNumber: true })} /></ScheduleFormField>
                <ScheduleFormField label="整轮超时（秒）" required error={errors.overall_timeout_seconds?.message}><Input type="number" min={1} max={300} {...form.register("overall_timeout_seconds", { valueAsNumber: true })} /></ScheduleFormField>
              </FormGrid>
            </FormSection>
            <FormSection title="巡检配置">
              <ScheduleFormField label="Config JSON" error={errors.config_json?.message}><Textarea rows={8} spellCheck={false} {...form.register("config_json")} /></ScheduleFormField>
            </FormSection>
          </div>
          <DialogFooter>
            <Button variant="outline" type="button" disabled={busy} onClick={onCancel}>取消</Button>
            <Button type="submit" disabled={busy}>{busy ? <LoaderCircle className="animate-spin" /> : <Pencil />}{busy ? "保存中..." : "保存"}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ScheduleFormField({ label, required, error, children }: { label: string; required?: boolean; error?: string; children: ReactNode }) {
  return <div className="field"><Label>{label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</Label>{children}{error ? <small className="field-error">{error}</small> : null}</div>;
}

function reconcileScheduleUpdate(values: ReconcileScheduleFormValues) {
  return {
    cron_expression: values.cron_expression.trim(),
    time_zone: values.time_zone.trim(),
    reconcile_spec: {
      config: JSON.parse(values.config_json.trim() || "{}") as Record<string, unknown>,
      max_parallelism: values.max_parallelism,
      max_items_per_run: values.max_items_per_run,
      per_item_timeout_seconds: values.per_item_timeout_seconds,
      overall_timeout_seconds: values.overall_timeout_seconds
    }
  };
}

function isJSONObject(value: string) {
  if (!value.trim()) return true;
  try {
    const parsed = JSON.parse(value);
    return Boolean(parsed) && typeof parsed === "object" && !Array.isArray(parsed);
  } catch {
    return false;
  }
}

function isTimeZone(value: string) {
  try {
    Intl.DateTimeFormat(undefined, { timeZone: value });
    return true;
  } catch {
    return false;
  }
}

function scheduleExecutionModeLabel(mode: TaskScheduleExecutionMode) { return mode === "RECONCILE" ? "轻量巡检" : "完整作业"; }
function scheduleManagementModeLabel(mode: TaskSchedule["management_mode"]) { return mode === "SYSTEM" ? "系统计划" : "用户计划"; }
function booleanLabel(value: boolean) { return value ? "是" : "否"; }
function reconcileSummaryText(summary?: ScheduleExecution["reconcile_summary"]) { return summary ? `扫描 ${summary.scanned} · 发现 ${summary.findings} · 动作 ${summary.actions_created} · 延后 ${summary.deferred} · ${summary.duration_ms} ms${summary.checkpoint_advanced ? " · 已推进" : ""}${summary.cycle_completed ? " · 周期完成" : ""}` : "暂无巡检摘要"; }
function formatDuration(seconds?: number) { if (seconds === undefined) return "-"; if (seconds >= 86400 && seconds % 86400 === 0) return `${seconds / 86400} 天`; if (seconds >= 3600 && seconds % 3600 === 0) return `${seconds / 3600} 小时`; if (seconds >= 60 && seconds % 60 === 0) return `${seconds / 60} 分钟`; return `${seconds} 秒`; }
