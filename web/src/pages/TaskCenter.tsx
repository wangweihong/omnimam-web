import { type KeyboardEvent, useEffect, useMemo, useState } from "react";
import { ArrowLeft, Ban, LoaderCircle, MoreHorizontal, Pause, Play, RefreshCw, RotateCcw, Trash2 } from "lucide-react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  cancel_atomic_task,
  cancel_dag_task_group,
  cancel_task_group,
  delete_task_schedule,
  get_atomic_task,
  get_dag_task_group,
  get_task_group,
  get_task_schedule,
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
  type AtomicTask,
  type AtomicTaskStatus,
  type DAGTaskGroup,
  type GroupStatus,
  type ScheduleExecution,
  type ScheduleSourceSummary,
  type TaskAttempt,
  type TaskGroup,
  type TaskSchedule,
  type TaskScheduleStatus,
  type TaskTargetSummary
} from "@omnimam/shared";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from "../components/ui/dropdown-menu";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";

const atomicStatuses: AtomicTaskStatus[] = ["PENDING", "BLOCKED", "READY", "RUNNING", "RETRYING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"];
const groupStatuses: GroupStatus[] = ["PENDING", "RUNNING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT"];
const scheduleStatuses: TaskScheduleStatus[] = ["ACTIVE", "PAUSED", "COMPLETED", "DELETED"];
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
}

interface ConfirmState {
  action: ConfirmAction;
  view: TaskView;
  item: TaskResource;
}

export function TaskCenter(props: TaskPermissions & { view: TaskView }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const view = props.view;
  const [items, setItems] = useState<TaskResource[]>([]);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState(searchParams.get("keyword") || "");
  const [status, setStatus] = useState(searchParams.get("status") || "");
  const [pageNum, setPageNum] = useState(Math.max(0, Number(searchParams.get("page_num")) || 0));
  const [pageSize, setPageSize] = useState(normalizePageSize(Number(searchParams.get("page_size"))));
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const common = { page_num: nextPageNum, page_size: pageSize, keyword: keyword || undefined };
      let response: { total: number; items: TaskResource[] };
      if (view === "atomic") {
        response = await list_atomic_tasks({ ...common, status: (status || undefined) as AtomicTaskStatus | undefined });
      } else if (view === "groups") {
        response = await list_task_groups({ ...common, status: (status || undefined) as AtomicTaskStatus | undefined });
      } else if (view === "dags") {
        response = await list_dag_task_groups({ ...common, status: (status || undefined) as AtomicTaskStatus | undefined });
      } else {
        response = await list_task_schedules({ ...common, status: (status || undefined) as TaskScheduleStatus | undefined });
      }
      setItems(response.items || []);
      setTotal(response.total ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSearchParams(buildSearchParams({ keyword, status, pageNum, pageSize }), { replace: true });
    void load();
  }, [view, status, pageNum, pageSize]);

  function submitSearch() {
    setSearchParams(buildSearchParams({ keyword, status, pageNum: 0, pageSize }), { replace: true });
    if (pageNum === 0) void load(0); else setPageNum(0);
  }

  function openItem(item: TaskResource) {
    navigate(`/task-center/${view}/${encodeURIComponent(item.id)}?${buildSearchParams({ keyword, status, pageNum, pageSize })}`);
  }

  async function runConfirmedAction() {
    if (!confirm) return;
    setActionBusy(true);
    setActionError(null);
    try {
      await executeAction(confirm.action, confirm.view, confirm.item.id);
      toast.success(actionSuccessCopy(confirm.action), resourceName(confirm.item));
      setConfirm(null);
      await load();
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
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" type="button" aria-label={`刷新${viewLabel(view)}`} disabled={loading} onClick={() => void load()}>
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
                <span className={hasInvalidDAGStructure(view, item) ? "task-structure-anomaly" : undefined}>{view === "schedules" ? <TargetSummaryValue summary={(item as TaskSchedule).target_summary} fallback={(item as TaskSchedule).target.type} /> : secondaryColumnValue(view, item)}</span>
                <span>{view === "schedules" ? formatTime((item as TaskSchedule).next_trigger_at) : formatProgress((item as AtomicTask | TaskGroup | DAGTaskGroup).progress)}</span>
                <span>{formatTime(item.created_at)}</span>
                <span className="task-actions" onClick={(event) => event.stopPropagation()}>{renderActions(view, item, (action) => { setActionError(null); setConfirm({ action, view, item }); })}</span>
              </div>
            ))}
          </div>
        </ListTableViewport>
        <ListPagination total={total} itemCount={items.length} pageIndex={currentPage} pageSize={pageSize} pageCount={pageCount} loading={loading} pageSizeOptions={pageSizeOptions} onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))} onPageSizeChange={(next) => { setPageSize(next); setPageNum(0); }} />
      </ListShell>
      {confirm && confirmCopy ? <ConfirmDialog {...confirmCopy} busy={actionBusy} error={actionError} onCancel={() => { setActionError(null); setConfirm(null); }} onConfirm={runConfirmedAction} /> : null}
    </section>
  );
}

export function TaskResourceDetail(props: TaskPermissions) {
  const { resourceType = "atomic", resourceId = "" } = useParams();
  const view = parseView(resourceType);
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [resource, setResource] = useState<TaskResource | null>(null);
  const [related, setRelated] = useState<RelatedResource[]>([]);
  const [relatedTotal, setRelatedTotal] = useState(0);
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionError, setActionError] = useState<unknown>(null);

  async function loadDetail() {
    if (!resourceId) return;
    setLoading(true);
    setError(null);
    try {
      if (view === "atomic") {
        const [item, response] = await Promise.all([get_atomic_task({ atomic_task_id: resourceId }), list_atomic_task_attempts({ atomic_task_id: resourceId, page_num: pageNum, page_size: pageSize })]);
        setResource(item); setRelated(response.items || []); setRelatedTotal(response.total ?? 0);
      } else if (view === "groups") {
        const [item, response] = await Promise.all([get_task_group({ task_group_id: resourceId }), list_task_group_tasks({ task_group_id: resourceId, page_num: pageNum, page_size: pageSize })]);
        setResource(item); setRelated(response.items || []); setRelatedTotal(response.total ?? 0);
      } else if (view === "dags") {
        const [item, response] = await Promise.all([get_dag_task_group({ dag_task_group_id: resourceId }), list_dag_task_group_tasks({ dag_task_group_id: resourceId, page_num: pageNum, page_size: pageSize })]);
        setResource(item); setRelated(response.items || []); setRelatedTotal(response.total ?? 0);
      } else {
        const [item, response] = await Promise.all([get_task_schedule({ task_schedule_id: resourceId }), list_task_schedule_executions({ task_schedule_id: resourceId, page_num: pageNum, page_size: pageSize })]);
        setResource(item); setRelated(response.items || []); setRelatedTotal(response.total ?? 0);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void loadDetail(); }, [view, resourceId, pageNum, pageSize]);

  async function runConfirmedAction() {
    if (!confirm || !resource) return;
    setActionBusy(true);
    setActionError(null);
    try {
      const result = await executeAction(confirm.action, view, resource.id);
      toast.success(actionSuccessCopy(confirm.action), resourceName(resource));
      setConfirm(null);
      if (confirm.action === "delete") {
        navigate("/task-center/schedules");
      } else if (confirm.action === "retry" && result && "id" in result && result.id !== resource.id) {
        navigate(`/task-center/${view}/${encodeURIComponent(result.id)}`, { replace: true });
      } else {
        await loadDetail();
      }
    } catch (err) {
      setActionError(err);
      toast.error(actionErrorCopy(confirm.action), err);
    } finally {
      setActionBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(relatedTotal / pageSize));
  const requestedExecutionID = new URLSearchParams(location.search).get("execution_id");
  const confirmCopy = confirm ? confirmationCopy(confirm) : null;
  const canOperate = view === "atomic" ? props.canOperateAtomic : view === "schedules" ? props.canManageSchedules : props.canOperateGroups;
  const headerActions = useMemo(() => resource ? (
    <div className="task-detail-actions">
      <Button variant="outline" type="button" onClick={() => navigate(`/task-center/${view}${location.search}`)}><ArrowLeft />返回列表</Button>
      {canOperate ? renderActions(view, resource, (action) => { setActionError(null); setConfirm({ action, view, item: resource }); }) : null}
    </div>
  ) : null, [canOperate, location.search, navigate, resource, view]);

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
            {view === "dags" ? <DAGExecutionGraph dag={resource as DAGTaskGroup} tasks={related.filter((item): item is AtomicTask => "function_ref" in item)} /> : null}
            <Card className="task-detail-section">
              <h3>{relatedTitle(view)}</h3>
              <ListTableViewport>
                <div className="table task-related-table">
                  <div className="table-head task-related-table-row"><span>序号</span><span>{view === "schedules" ? "运行目标" : "标识"}</span><span>状态</span><span>{view === "atomic" ? "尝试 / 外部作业" : view === "schedules" ? "类型 / 函数 / 原因" : "类型 / 函数"}</span><span>开始 / 计划时间</span><span>完成时间</span></div>
                  {related.length === 0 ? <div className="table-row task-empty-row">暂无{relatedTitle(view)}</div> : related.map((item, index) => <RelatedRow key={item.id} item={item} index={index} selected={"schedule_id" in item && item.id === requestedExecutionID} navigate={navigate} />)}
                </div>
              </ListTableViewport>
              <ListPagination total={relatedTotal} itemCount={related.length} pageIndex={Math.min(pageNum, pageCount - 1)} pageSize={pageSize} pageCount={pageCount} loading={loading} pageSizeOptions={pageSizeOptions} onPageChange={(next) => setPageNum(Math.max(0, Math.min(pageCount - 1, next)))} onPageSizeChange={(next) => { setPageSize(next); setPageNum(0); }} />
            </Card>
            {resourcePayloads(view, resource).map(([title, value]) => <JsonBlock key={title} title={title} value={value} />)}
          </div>
        </div>
      ) : null}
      {confirm && confirmCopy ? <ConfirmDialog {...confirmCopy} busy={actionBusy} error={actionError} onCancel={() => { setActionError(null); setConfirm(null); }} onConfirm={runConfirmedAction} /> : null}
    </section>
  );
}

function DAGExecutionGraph({ dag, tasks }: { dag: DAGTaskGroup; tasks: AtomicTask[] }) {
  const statusByKey = new Map(tasks.map((task) => [task.child_key, task.status]));
  return <Card className="task-detail-section"><h3>执行图</h3><div className="task-dag-graph">{dag.nodes.map((node) => <div className="task-dag-node" key={node.key}><strong>{node.task.name || node.key}</strong><small>{node.task.function_ref}</small><StatusBadge value={statusByKey.get(node.key) || "PENDING"} /><div>{dag.edges.filter((edge) => edge.from_node === node.key).map((edge) => <span key={`${edge.from_node}-${edge.to_node}`}>→ {edge.to_node}</span>)}</div></div>)}</div></Card>;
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

function renderActions(view: TaskView, item: TaskResource, onAction: (action: ConfirmAction) => void) {
  const status = item.status;
  const canCancel = view === "atomic" ? !terminalAtomicStatuses.has(status as AtomicTaskStatus) : (view === "groups" || view === "dags") && !terminalGroupStatuses.has(status as GroupStatus);
  const canRetry = view !== "schedules" && retryableStatuses.has(status) && !hasInvalidDAGStructure(view, item);
  if (view === "schedules") {
    return <DropdownMenu><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`操作调度计划 ${resourceName(item)}`}><MoreHorizontal /></Button></DropdownMenuTrigger><DropdownMenuContent align="end">{status === "ACTIVE" ? <DropdownMenuItem onSelect={() => onAction("pause")}><Pause />暂停</DropdownMenuItem> : null}{status === "PAUSED" ? <DropdownMenuItem onSelect={() => onAction("resume")}><Play />恢复</DropdownMenuItem> : null}{status !== "DELETED" ? <><DropdownMenuSeparator /><DropdownMenuItem variant="destructive" onSelect={() => onAction("delete")}><Trash2 />删除</DropdownMenuItem></> : null}</DropdownMenuContent></DropdownMenu>;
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
function secondaryColumnLabel(view: TaskView) { return view === "atomic" ? "执行函数" : view === "groups" ? "模式" : view === "dags" ? "节点 / 边" : "调度目标"; }
function secondaryColumnValue(view: TaskView, item: TaskResource) {
  if (view === "atomic") return (item as AtomicTask).function_ref;
  if (view === "groups") return (item as TaskGroup).mode;
  if (view === "dags") {
    const structure = inspectDAGStructure(item as DAGTaskGroup);
    return structure.valid ? `${structure.nodeCount} / ${structure.edgeCount}` : "结构数据异常";
  }
  return (item as TaskSchedule).target_summary?.name || (item as TaskSchedule).target.type;
}

function detailFields(view: TaskView, item: TaskResource): Array<[string, string | number]> {
  if (view === "atomic") { const task = item as AtomicTask; return [["执行函数", task.function_ref], ["进度", formatProgress(task.progress)], ["当前尝试", task.current_attempt ?? 0], ["所有者类型", task.owner_type || "独立任务"], ["所有者 ID", task.owner_id || "-"], ["重试来源", task.retry_of_task_id || "-"], ["链路根任务", task.root_task_id || task.id]]; }
  if (view === "groups") { const group = item as TaskGroup; return [["模式", group.mode], ["进度", formatProgress(group.progress)], ["任务总数", group.summary.total ?? 0], ["运行中", group.summary.running ?? 0], ["成功", group.summary.success ?? 0], ["失败", group.summary.failed ?? 0], ["重跑来源", group.retry_of_id || "-"]]; }
  if (view === "dags") {
    const dag = item as DAGTaskGroup;
    const structure = inspectDAGStructure(dag);
    return [["节点", structure.valid ? structure.nodeCount : "无法读取"], ["边", structure.valid ? structure.edgeCount : "无法读取"], ["进度", formatProgress(dag.progress)], ["运行定义", dag.runtime_definition_name], ["定义版本", dag.runtime_definition_version], ["成功", dag.summary.success ?? 0], ["失败", dag.summary.failed ?? 0]];
  }
  const schedule = item as TaskSchedule; return [["触发类型", schedule.trigger_type], ["CRON", schedule.cron_expression || "-"], ["单次时间", formatTime(schedule.run_at)], ["时区", schedule.time_zone || "UTC"], ["目标类型", schedule.target_summary?.type || schedule.target.type], ["目标名称", schedule.target_summary?.name || "-"], ["执行函数", schedule.target_summary?.function_ref || "-"], ["目标任务数", schedule.target_summary?.task_count ?? "-"], ["下次触发", formatTime(schedule.next_trigger_at)], ["触发总数", schedule.summary.total_triggered ?? 0], ["重叠跳过", schedule.summary.skipped_overlap ?? 0]];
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
  if (view === "atomic") { const task = item as AtomicTask; return [["输入参数", task.arguments], ["输出摘要", task.output], ["最近错误", task.last_error]]; }
  if (view === "groups") return [["执行策略", (item as TaskGroup).strategy], ["汇总结果", (item as TaskGroup).result]];
  if (view === "dags") { const dag = item as DAGTaskGroup; return [["工作流输入", dag.input], ["输出映射", dag.output_mapping], ["汇总结果", dag.result]]; }
  return [["目标模板", (item as TaskSchedule).target.template], ["最近执行", (item as TaskSchedule).last_execution]];
}

function relatedName(item: RelatedResource) { return "atomic_task_id" in item ? `Attempt ${item.attempt_no}` : "schedule_id" in item ? item.target_summary?.name || item.target_id || "未创建目标" : item.name || item.id; }
function relatedTypeValue(item: RelatedResource) { return "atomic_task_id" in item ? item.external_job_id || `Attempt ${item.attempt_no}` : "schedule_id" in item ? item.target_summary?.function_ref || item.reason || item.target_type : item.function_ref; }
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
function buildSearchParams(state: { keyword: string; status: string; pageNum: number; pageSize: number }) { const params = new URLSearchParams(); if (state.keyword) params.set("keyword", state.keyword); if (state.status) params.set("status", state.status); if (state.pageNum) params.set("page_num", String(state.pageNum)); if (state.pageSize !== 20) params.set("page_size", String(state.pageSize)); return params; }
function handleRowKeyDown(event: KeyboardEvent<HTMLDivElement>, open: () => void) { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); open(); } }
function formatProgress(value?: number) { return `${Math.round(Math.max(0, Math.min(1, value || 0)) * 100)}%`; }
function formatTime(value?: string) { return value ? new Date(value).toLocaleString() : "-"; }

function Detail({ label, value }: { label: string; value: string | number }) { return <div className="task-detail-item"><span>{label}</span><strong>{value}</strong></div>; }
function JsonBlock({ title, value }: { title: string; value: unknown }) { if (value === undefined || value === null) return null; return <Card className="task-detail-section"><h3>{title}</h3><pre>{JSON.stringify(value, null, 2)}</pre></Card>; }

function TargetSummaryValue({ summary, fallback }: { summary?: TaskTargetSummary; fallback: string }) {
  return <><strong>{summary?.name || fallback}</strong><small>{[summary?.type || fallback, summary?.function_ref].filter(Boolean).join(" · ")}</small></>;
}

function ScheduleSourceLink({ source, navigate }: { source: ScheduleSourceSummary; navigate: ReturnType<typeof useNavigate> }) {
  return <Button className="task-source-link" variant="link" size="xs" type="button" onClick={(event) => { event.stopPropagation(); navigate(`/task-center/schedules/${encodeURIComponent(source.schedule_id)}?execution_id=${encodeURIComponent(source.schedule_execution_id)}`); }}>调度 · {source.schedule_name}</Button>;
}

function RelatedRow({ item, index, selected, navigate }: { item: RelatedResource; index: number; selected: boolean; navigate: ReturnType<typeof useNavigate> }) {
  const execution = "schedule_id" in item ? item : null;
  const targetPath = execution?.target_id ? scheduleTargetPath(execution) : null;
  const open = targetPath ? () => navigate(targetPath) : undefined;
  return <div className={`table-row task-related-table-row${open ? " task-run-row" : ""}${selected ? " selected" : ""}`} role={open ? "button" : undefined} tabIndex={open ? 0 : undefined} onClick={open} onKeyDown={open ? (event) => handleRowKeyDown(event, open) : undefined}><span>{index + 1}</span><span><strong>{relatedName(item)}</strong><small>{execution?.target_id || item.id}</small></span><span><StatusBadge value={item.status} /></span><span><strong>{execution ? execution.target_summary?.type || execution.target_type : relatedTypeValue(item)}</strong>{execution ? <small>{relatedTypeValue(item)}</small> : null}</span><span>{relatedStartTime(item)}</span><span>{formatTime(item.completed_at)}</span></div>;
}

function scheduleTargetPath(execution: ScheduleExecution) {
  const view = execution.target_type === "ATOMIC_TASK" ? "atomic" : execution.target_type === "TASK_GROUP" ? "groups" : "dags";
  return `/task-center/${view}/${encodeURIComponent(execution.target_id || "")}`;
}
