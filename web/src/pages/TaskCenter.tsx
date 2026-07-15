import { type ChangeEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Ban, ChevronLeft, ChevronRight, Clock3, Download, FileText, MoreHorizontal, RefreshCw, RotateCcw, Search, Trash2, Wrench } from "lucide-react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  cancel_task_run,
  delete_task_run,
  get_task_center_health,
  get_task_run,
  list_task_attempts,
  list_task_definitions,
  list_task_runs,
  retry_task_run,
  type TaskAttempt,
  type TaskCenterHealth,
  type TaskDefinitionListResponse,
  type TaskDefinitionType,
  type TaskRun,
  type TaskRunStatus
} from "@omnimam/shared";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";

const taskStatuses: TaskRunStatus[] = [
  "PENDING",
  "READY",
  "CLAIMED",
  "RUNNING",
  "RETRYING",
  "CANCEL_REQUESTED",
  "PAUSED",
  "SUCCESS",
  "FAILED",
  "CANCELED",
  "TIMEOUT",
  "LOST"
];
const definitionTypes: TaskDefinitionType[] = ["ATOMIC", "TASK_GROUP", "DAG_FLOW"];
const taskRunSortFields: TaskRunSortField[] = ["name", "created_at", "started_at", "completed_at", "status", "definition_type", "project_id"];
const terminalStatuses = new Set<TaskRunStatus>(["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "LOST"]);
const retryableStatuses = new Set<TaskRunStatus>(["FAILED", "TIMEOUT", "LOST"]);
const failureStatuses = new Set<TaskRunStatus>(["FAILED", "TIMEOUT", "LOST"]);
const pageSizeOptions = [10, 20, 50, 100];
const defaultPageSize = 20;
const listScrollKeyPrefix = "omnimam:task-center:list-scroll:";

type ConfirmAction = "cancel" | "retry" | "delete";
type TaskRunSortField = "name" | "created_at" | "started_at" | "completed_at" | "status" | "definition_type" | "project_id";
type TaskAttemptSortField = "attempt_no" | "started_at" | "heartbeat_at" | "progress_at" | "completed_at" | "status" | "worker_id";
type SortOrder = "asc" | "desc";

interface ConfirmState {
  action: ConfirmAction;
  run: TaskRun;
}

interface TaskCenterProps {
  canOperateRuns: boolean;
  canManageDefinitions: boolean;
  canViewOperations: boolean;
}

interface ListQueryState {
  pageNum: number;
  pageSize: number;
  keyword: string;
  status: TaskRunStatus | "";
  definitionType: TaskDefinitionType | "";
  sortField: TaskRunSortField;
  sortOrder: SortOrder;
}

export function TaskCenter({ canOperateRuns, canManageDefinitions, canViewOperations }: TaskCenterProps) {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialListQuery = useMemo(() => parseListQuery(searchParams), []);
  const [runs, setRuns] = useState<TaskRun[]>([]);
  const [total, setTotal] = useState(0);
  const [definitions, setDefinitions] = useState<TaskDefinitionListResponse | null>(null);
  const [health, setHealth] = useState<TaskCenterHealth | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [keyword, setKeyword] = useState(initialListQuery.keyword);
  const [status, setStatus] = useState<TaskRunStatus | "">(initialListQuery.status);
  const [definitionType, setDefinitionType] = useState<TaskDefinitionType | "">(initialListQuery.definitionType);
  const [pageNum, setPageNum] = useState(initialListQuery.pageNum);
  const [pageSize, setPageSize] = useState(initialListQuery.pageSize);
  const [sortField, setSortField] = useState<TaskRunSortField>(initialListQuery.sortField);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialListQuery.sortOrder);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const [runResp, definitionResp, healthResp] = await Promise.all([
        list_task_runs({
          page_num: nextPageNum,
          page_size: pageSize,
          keyword: keyword || undefined,
          status: status || undefined,
          definition_type: definitionType || undefined,
          sort_field: sortField,
          sort_order: sortOrder
        }),
        canManageDefinitions ? list_task_definitions({ page_num: 0, page_size: 20 }) : Promise.resolve(null),
        canViewOperations ? get_task_center_health() : Promise.resolve(null)
      ]);
      const nextRuns = runResp.items || [];
      setRuns(nextRuns);
      setTotal(runResp.total ?? 0);
      setDefinitions(definitionResp);
      setHealth(healthResp);
      setSelectedIds((current) => {
        const currentPageIds = new Set(nextRuns.map((run) => run.id));
        return new Set([...current].filter((id) => currentPageIds.has(id)));
      });
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;
    setActionBusy(true);
    try {
      if (confirm.action === "cancel") {
        const updated = await cancel_task_run({ run_id: confirm.run.id }, { reason: "用户在任务中心发起取消" });
        toast.success("已请求取消任务", updated.name || updated.id);
      } else if (confirm.action === "retry") {
        const updated = await retry_task_run({ run_id: confirm.run.id }, { reason: "用户在任务中心发起重试", retry_mode: "FAILED_ONLY" });
        toast.success("已请求重试任务", updated.name || updated.id);
      } else {
        await delete_task_run({ run_id: confirm.run.id });
        toast.success("已删除终态任务", confirm.run.name || confirm.run.id);
      }
      setConfirm(null);
      await load(pageNum);
    } catch (err) {
      toast.error(actionTitle(confirm.action), err);
    } finally {
      setActionBusy(false);
    }
  }

  useEffect(() => {
    setSearchParams(buildListSearchParams({ pageNum, pageSize, keyword, status, definitionType, sortField, sortOrder }), { replace: true });
    void load();
  }, [pageNum, pageSize, status, definitionType, sortField, sortOrder]);

  useEffect(() => {
    if (loading) return;
    const savedScroll = sessionStorage.getItem(getListScrollKey(location.search));
    if (!savedScroll) return;
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: Number(savedScroll), left: 0 });
      sessionStorage.removeItem(getListScrollKey(location.search));
    });
  }, [loading, location.search]);

  const summary = useMemo(() => ({
    total,
    running: runs.filter((run) => ["CLAIMED", "RUNNING", "RETRYING", "CANCEL_REQUESTED"].includes(run.status)).length,
    failed: runs.filter((run) => ["FAILED", "TIMEOUT", "LOST"].includes(run.status)).length,
    definitions: definitions?.total ?? 0
  }), [definitions?.total, runs, total]);

  const pageTotal = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * pageSize + 1;
  const pageEnd = Math.min(total, currentPage * pageSize + runs.length);
  const currentPageIds = useMemo(() => runs.map((run) => run.id), [runs]);
  const selectedCount = selectedIds.size;
  const allCurrentPageSelected = currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.has(id));
  const someCurrentPageSelected = currentPageIds.some((id) => selectedIds.has(id));

  const confirmCopy = confirm ? getConfirmCopy(confirm) : null;

  function refreshFirstPage() {
    setSelectedIds(new Set());
    if (pageNum === 0) {
      setSearchParams(buildListSearchParams({ pageNum: 0, pageSize, keyword, status, definitionType, sortField, sortOrder }), { replace: true });
      void load(0);
    } else {
      setPageNum(0);
    }
  }

  function handleKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      refreshFirstPage();
    }
  }

  function changeStatus(nextStatus: TaskRunStatus | "") {
    setSelectedIds(new Set());
    setStatus(nextStatus);
    setPageNum(0);
  }

  function changeDefinitionType(nextDefinitionType: TaskDefinitionType | "") {
    setSelectedIds(new Set());
    setDefinitionType(nextDefinitionType);
    setPageNum(0);
  }

  function changePage(nextPageNum: number) {
    setSelectedIds(new Set());
    setPageNum(Math.max(0, Math.min(pageTotal - 1, nextPageNum)));
  }

  function changePageSize(event: ChangeEvent<HTMLSelectElement>) {
    setSelectedIds(new Set());
    setPageNum(0);
    setPageSize(Number(event.target.value));
  }

  function changeSort(nextField: TaskRunSortField) {
    setSelectedIds(new Set());
    setPageNum(0);
    if (sortField === nextField) {
      setSortOrder((current) => current === "asc" ? "desc" : "asc");
    } else {
      setSortField(nextField);
      setSortOrder(nextField === "created_at" ? "desc" : "asc");
    }
  }

  function toggleRunSelection(runId: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(runId);
      else next.delete(runId);
      return next;
    });
  }

  function toggleCurrentPage(checked: boolean) {
    setSelectedIds(checked ? new Set(currentPageIds) : new Set());
  }

  function openRun(runId: string) {
    sessionStorage.setItem(getListScrollKey(location.search), String(window.scrollY));
    navigate(`/task-center/${encodeURIComponent(runId)}${location.search}`);
  }

  function handleRunKeyDown(event: KeyboardEvent<HTMLDivElement>, runId: string) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      openRun(runId);
    }
  }

  const headerActions = useMemo(() => (
    <button className="button" type="button" onClick={() => void load(pageNum)} disabled={loading}>
      <RefreshCw size={16} /> 刷新
    </button>
  ), [loading, pageNum]);

  return (
    <section className="task-center-page">
      <PageHeader
        title="任务中心"
        description="查看异步任务运行、进度、失败尝试和运维健康状态。"
        actions={headerActions}
      />
      <ApiErrorView error={error} title="无法加载任务中心" />

      {canViewOperations && health ? (
        <div className="panel task-health-panel">
          <span>Scheduler: <strong>{health.scheduler_status || "-"}</strong></span>
          <span>Watchdog: <strong>{health.watchdog_status || "-"}</strong></span>
          <span>Worker 在线: <strong>{health.worker_online_total ?? 0}</strong></span>
          <span>Ready: <strong>{health.queue_ready_total ?? 0}</strong></span>
          <span>Running: <strong>{health.task_running_total ?? 0}</strong></span>
          <span>Retrying: <strong>{health.task_retrying_total ?? 0}</strong></span>
          <span>Lease 过期: <strong>{health.lease_expired_total ?? 0}</strong></span>
        </div>
      ) : null}

      <div className="task-table-shell">
        <div className="task-table-toolbar">
          <div className={`task-table-bulk-actions ${selectedCount > 0 ? "visible" : ""}`} aria-hidden={selectedCount === 0}>
            <span className="task-selected-count">已选 {selectedCount} 项</span>
            <button
              className="button"
              type="button"
              disabled
              title="当前暂未开放批量删除"
              aria-label="当前暂未开放批量删除"
            >
              <Trash2 size={15} /> 批量删除
            </button>
            <button
              className="button"
              type="button"
              disabled
              title="当前暂未开放批量导出"
              aria-label="当前暂未开放批量导出"
            >
              <Download size={15} /> 批量导出
            </button>
          </div>
          <div className="task-table-toolbar-right">
            <label className="task-search-field">
              <Search size={16} />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={handleKeywordKeyDown}
                placeholder="输入关键字筛选..."
              />
            </label>
            <label className="task-filter-field">
              <span>状态</span>
              <select value={status} onChange={(event) => changeStatus(event.target.value as TaskRunStatus | "")}>
                <option value="">全部状态</option>
                {taskStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <label className="task-filter-field">
              <span>类型</span>
              <select value={definitionType} onChange={(event) => changeDefinitionType(event.target.value as TaskDefinitionType | "")}>
                <option value="">全部类型</option>
                {definitionTypes.map((item) => <option key={item} value={item}>{item}</option>)}
              </select>
            </label>
          </div>
        </div>

        <div className="table task-run-table" aria-busy={loading}>
          <div className="table-head task-run-table-row">
            <span>序号</span>
            <SelectionCell
              checked={allCurrentPageSelected}
              indeterminate={!allCurrentPageSelected && someCurrentPageSelected}
              disabled={runs.length === 0}
              label="选择当前页任务"
              onChange={toggleCurrentPage}
            />
            <SortableHeader label="任务" field="name" sortField={sortField} sortOrder={sortOrder} onSort={changeSort} />
            <SortableHeader label="类型" field="definition_type" sortField={sortField} sortOrder={sortOrder} onSort={changeSort} />
            <SortableHeader label="状态" field="status" sortField={sortField} sortOrder={sortOrder} onSort={changeSort} />
            <span>进度</span><span>尝试</span>
            <SortableHeader label="创建时间" field="created_at" sortField={sortField} sortOrder={sortOrder} onSort={changeSort} />
            <span>操作</span>
          </div>
          {runs.length === 0 ? (
            <div className="table-row task-empty-row">暂无任务运行记录</div>
          ) : runs.map((run, index) => (
            <div
              className="table-row task-run-table-row task-run-row"
              key={run.id}
              role="button"
              tabIndex={0}
              onClick={() => openRun(run.id)}
              onKeyDown={(event) => handleRunKeyDown(event, run.id)}
            >
              <span className="table-sequence-cell">{currentPage * pageSize + index + 1}</span>
              <SelectionCell
                checked={selectedIds.has(run.id)}
                label={`选择任务 ${run.name || run.id}`}
                onChange={(checked) => toggleRunSelection(run.id, checked)}
              />
              <span>
                <strong>{run.name || run.id}</strong>
                <small>{run.id}</small>
              </span>
              <span>{run.definition_type}</span>
              <span><StatusBadge value={run.status} /></span>
              <span>{formatProgress(run.progress)}</span>
              <span>{run.current_attempt}/{run.max_attempts}</span>
              <span>{formatTime(run.created_at)}</span>
              <span className="task-actions" onClick={(event) => event.stopPropagation()}>
                {canOperateRuns && !terminalStatuses.has(run.status) ? (
                  <button className="icon-button" type="button" title="取消任务" onClick={() => setConfirm({ action: "cancel", run })}>
                    <Ban size={15} />
                  </button>
                ) : null}
                {canOperateRuns && retryableStatuses.has(run.status) ? (
                  <button className="icon-button" type="button" title="重试任务" onClick={() => setConfirm({ action: "retry", run })}>
                    <RotateCcw size={15} />
                  </button>
                ) : null}
                {canOperateRuns && terminalStatuses.has(run.status) ? (
                  <button className="icon-button danger" type="button" title="删除任务" onClick={() => setConfirm({ action: "delete", run })}>
                    <Trash2 size={15} />
                  </button>
                ) : null}
              </span>
            </div>
          ))}
        </div>

        <div className="task-table-footer">
          <span>显示 <strong>{pageStart}-{pageEnd}</strong></span>
          <span>共 <strong>{total}</strong> 条</span>
          <label>
            每页
            <select value={pageSize} onChange={changePageSize} disabled={loading}>
              {pageSizeOptions.map((option) => <option key={option} value={option}>{option} 条</option>)}
            </select>
          </label>
          <span><strong>{total === 0 ? 0 : currentPage + 1}</strong> / <strong>{total === 0 ? 0 : pageTotal}</strong> 页</span>
          <div className="task-pagination-actions">
            <button className="icon-button task-page-arrow" type="button" title="上一页" onClick={() => changePage(currentPage - 1)} disabled={loading || currentPage === 0 || total === 0}>
              <ChevronLeft size={17} />
            </button>
            <button className="icon-button task-page-arrow" type="button" title="下一页" onClick={() => changePage(currentPage + 1)} disabled={loading || currentPage >= pageTotal - 1 || total === 0}>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {confirm && confirmCopy ? (
        <ConfirmDialog
          title={confirmCopy.title}
          description={confirmCopy.description}
          confirmLabel={confirmCopy.confirmLabel}
          tone={confirm.action === "delete" || confirm.action === "cancel" ? "danger" : "default"}
          busy={actionBusy}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirmedAction}
        />
      ) : null}
    </section>
  );
}

export function TaskRunDetail({ canOperateRuns }: { canOperateRuns: boolean }) {
  const { runId = "" } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();
  const [run, setRun] = useState<TaskRun | null>(null);
  const [attempts, setAttempts] = useState<TaskAttempt[]>([]);
  const [attemptTotal, setAttemptTotal] = useState(0);
  const [attemptPageNum, setAttemptPageNum] = useState(0);
  const [attemptPageSize, setAttemptPageSize] = useState(10);
  const [attemptSortField, setAttemptSortField] = useState<TaskAttemptSortField>("attempt_no");
  const [attemptSortOrder, setAttemptSortOrder] = useState<SortOrder>("asc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);
  const [actionMenuOpen, setActionMenuOpen] = useState(false);
  const confirmCopy = confirm ? getConfirmCopy(confirm) : null;
  const listPath = `/task-center${location.search}`;

  async function loadDetail() {
    if (!runId) return;
    setLoading(true);
    setError(null);
    try {
      const [nextRun, attemptResp] = await Promise.all([
        get_task_run({ run_id: runId }),
        list_task_attempts({ run_id: runId, page_num: attemptPageNum, page_size: attemptPageSize, sort_field: attemptSortField, sort_order: attemptSortOrder })
      ]);
      setRun(nextRun);
      setAttempts(attemptResp.items || []);
      setAttemptTotal(attemptResp.total ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function runConfirmedAction() {
    if (!confirm) return;
    setActionBusy(true);
    try {
      if (confirm.action === "cancel") {
        const updated = await cancel_task_run({ run_id: confirm.run.id }, { reason: "用户在任务中心发起取消" });
        toast.success("已请求取消任务", updated.name || updated.id);
      } else if (confirm.action === "retry") {
        const updated = await retry_task_run({ run_id: confirm.run.id }, { reason: "用户在任务中心发起重试", retry_mode: "FAILED_ONLY" });
        toast.success("已请求重试任务", updated.name || updated.id);
      } else {
        await delete_task_run({ run_id: confirm.run.id });
        toast.success("已删除终态任务", confirm.run.name || confirm.run.id);
        navigate(listPath);
        return;
      }
      setConfirm(null);
      setActionMenuOpen(false);
      await loadDetail();
    } catch (err) {
      toast.error(actionTitle(confirm.action), err);
    } finally {
      setActionBusy(false);
    }
  }

  useEffect(() => {
    void loadDetail();
  }, [runId, attemptPageNum, attemptPageSize, attemptSortField, attemptSortOrder]);

  const attemptPageTotal = Math.max(1, Math.ceil(attemptTotal / attemptPageSize));
  const currentAttemptPage = Math.min(attemptPageNum, attemptPageTotal - 1);
  const attemptPageStart = attemptTotal === 0 ? 0 : currentAttemptPage * attemptPageSize + 1;
  const attemptPageEnd = Math.min(attemptTotal, currentAttemptPage * attemptPageSize + attempts.length);

  function changeAttemptPage(nextPageNum: number) {
    setAttemptPageNum(Math.max(0, Math.min(attemptPageTotal - 1, nextPageNum)));
  }

  function changeAttemptPageSize(event: ChangeEvent<HTMLSelectElement>) {
    setAttemptPageNum(0);
    setAttemptPageSize(Number(event.target.value));
  }

  function changeAttemptSort(nextField: TaskAttemptSortField) {
    setAttemptPageNum(0);
    if (attemptSortField === nextField) {
      setAttemptSortOrder((current) => current === "asc" ? "desc" : "asc");
    } else {
      setAttemptSortField(nextField);
      setAttemptSortOrder(nextField === "attempt_no" ? "asc" : "desc");
    }
  }

  return (
    <section className="task-detail-page" onClick={() => setActionMenuOpen(false)}>
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button className="task-detail-back" type="button" onClick={() => navigate(listPath)}>
            <ArrowLeft size={17} /> 返回任务列表
          </button>
          <span>/</span>
          <span>任务中心</span>
          <span>/</span>
          <strong>详情: {run?.name || run?.id || runId}</strong>
        </div>
        <button className="button" type="button" onClick={() => void loadDetail()} disabled={loading || !runId}>
          <RefreshCw size={16} /> 刷新
        </button>
      </div>

      <ApiErrorView error={error} title="无法加载任务详情" />

      {run ? (
        <div className="task-detail-layout" aria-busy={loading}>
          <aside className="panel task-detail-control">
            <section>
              <div className="task-control-head">
                <h2>通用信息</h2>
                <div className="task-action-menu-wrap" onClick={(event) => event.stopPropagation()}>
                  <button
                    className="icon-button"
                    type="button"
                    title="更多操作"
                    aria-label="更多操作"
                    aria-expanded={actionMenuOpen}
                    onClick={() => setActionMenuOpen((value) => !value)}
                  >
                    <MoreHorizontal size={16} />
                  </button>
                  {actionMenuOpen ? (
                    <div className="task-action-menu">
                      {canOperateRuns && retryableStatuses.has(run.status) ? (
                        <button type="button" onClick={() => { setActionMenuOpen(false); setConfirm({ action: "retry", run }); }}>
                          <RotateCcw size={15} /> 重试任务
                        </button>
                      ) : null}
                      {canOperateRuns && !terminalStatuses.has(run.status) ? (
                        <>
                          <div className="task-action-menu-separator" />
                          <button className="danger" type="button" onClick={() => { setActionMenuOpen(false); setConfirm({ action: "cancel", run }); }}>
                            <Ban size={15} /> 取消任务
                          </button>
                        </>
                      ) : null}
                      {canOperateRuns && terminalStatuses.has(run.status) ? (
                        <>
                          <div className="task-action-menu-separator" />
                          <button className="danger" type="button" onClick={() => { setActionMenuOpen(false); setConfirm({ action: "delete", run }); }}>
                            <Trash2 size={15} /> 删除任务
                          </button>
                        </>
                      ) : null}
                      {!canOperateRuns ? <span>暂无可用操作</span> : null}
                    </div>
                  ) : null}
                </div>
              </div>
              <div className="task-control-list">
                <Detail label="名称" value={run.name || run.id} />
                <Detail label="任务 ID" value={run.id} />
                <Detail label="项目" value={run.project_id || "-"} />
                <Detail label="命名空间" value={run.namespace || "-"} />
                <Detail label="创建时间" value={formatTime(run.created_at)} />
                <Detail label="更新时间" value={formatTime(getRunUpdatedTime(run))} />
                <Detail label="当前状态" value={run.status} />
              </div>
            </section>
          </aside>

          <main className="task-detail-main">
            <section className="task-detail-section">
              <div className="task-detail-section-title">
                <h2>业务概览</h2>
              </div>
              {shouldShowRunError(run) ? (
                <div className="task-error-summary">
                  {run.last_error.code ? <strong>{run.last_error.code}</strong> : null}
                  {run.last_error.message || run.last_error.detail ? (
                    <span>{run.last_error.message || run.last_error.detail}</span>
                  ) : null}
                </div>
              ) : null}
              <div className="task-overview-grid">
                <Metric icon={<Clock3 size={17} />} label="进度" value={formatProgress(run.progress)} />
                <Metric icon={<RotateCcw size={17} />} label="尝试次数" value={`${run.current_attempt}/${run.max_attempts}`} />
                <Metric icon={<Wrench size={17} />} label="运行结果" value={terminalStatuses.has(run.status) ? "终态" : "进行中"} />
                <Metric icon={<FileText size={17} />} label="失败类型" value={run.last_error?.failure_type || "-"} />
              </div>
            </section>

            <section className="task-detail-section">
              <div className="task-detail-section-title">
                <h2>详细档案</h2>
              </div>
              <div className="task-detail-grid">
                <Detail label="定义类型" value={run.definition_type} />
                <Detail label="定义 ID" value={run.definition_id} />
                <Detail label="创建人" value={run.created_by || "-"} />
                <Detail label="父任务" value={run.parent_run_id || "-"} />
                <Detail label="根任务" value={run.root_run_id || "-"} />
              </div>
              <JsonBlock title="输入摘要" value={run.input} />
              <JsonBlock title="输出摘要" value={run.output} />
            </section>

            <section className="task-detail-section">
              <div className="task-detail-section-title">
                <h2>执行尝试</h2>
              </div>
              <div className="task-attempt-table-shell">
                <div className="table task-attempt-table" aria-busy={loading}>
                  <div className="table-head task-attempt-table-row">
                    <span>序号</span>
                    <AttemptSortableHeader label="尝试" field="attempt_no" sortField={attemptSortField} sortOrder={attemptSortOrder} onSort={changeAttemptSort} />
                    <AttemptSortableHeader label="状态" field="status" sortField={attemptSortField} sortOrder={attemptSortOrder} onSort={changeAttemptSort} />
                    <AttemptSortableHeader label="开始时间" field="started_at" sortField={attemptSortField} sortOrder={attemptSortOrder} onSort={changeAttemptSort} />
                    <AttemptSortableHeader label="结束时间" field="completed_at" sortField={attemptSortField} sortOrder={attemptSortOrder} onSort={changeAttemptSort} />
                    <span>持续时间</span>
                    <AttemptSortableHeader label="Worker" field="worker_id" sortField={attemptSortField} sortOrder={attemptSortOrder} onSort={changeAttemptSort} />
                    <span>错误 / 日志</span>
                  </div>
                  {attempts.length === 0 ? (
                    <div className="table-row task-empty-row">暂无尝试记录</div>
                  ) : attempts.map((attempt, index) => (
                    <div className="table-row task-attempt-table-row task-attempt-row" key={attempt.id}>
                      <span className="table-sequence-cell">{currentAttemptPage * attemptPageSize + index + 1}</span>
                      <span><strong>#{attempt.attempt_no}</strong></span>
                      <span><StatusBadge value={attempt.status} /></span>
                      <span>{formatTime(attempt.started_at)}</span>
                      <span>{formatTime(attempt.completed_at)}</span>
                      <span>{formatDuration(attempt.duration_ms)}</span>
                      <span title={attempt.worker_id || ""}>{attempt.worker_id || "unassigned"}</span>
                      <span title={attempt.error?.message || attempt.logs_ref || ""}>{attempt.error?.message || attempt.logs_ref || "-"}</span>
                    </div>
                  ))}
                </div>
                <div className="task-table-footer">
                  <span>显示 <strong>{attemptPageStart}-{attemptPageEnd}</strong></span>
                  <span>共 <strong>{attemptTotal}</strong> 条</span>
                  <label>
                    每页
                    <select value={attemptPageSize} onChange={changeAttemptPageSize} disabled={loading}>
                      {pageSizeOptions.map((option) => <option key={option} value={option}>{option} 条</option>)}
                    </select>
                  </label>
                  <span><strong>{attemptTotal === 0 ? 0 : currentAttemptPage + 1}</strong> / <strong>{attemptTotal === 0 ? 0 : attemptPageTotal}</strong> 页</span>
                  <div className="task-pagination-actions">
                    <button className="icon-button task-page-arrow" type="button" title="上一页" onClick={() => changeAttemptPage(currentAttemptPage - 1)} disabled={loading || currentAttemptPage === 0 || attemptTotal === 0}>
                      <ChevronLeft size={17} />
                    </button>
                    <button className="icon-button task-page-arrow" type="button" title="下一页" onClick={() => changeAttemptPage(currentAttemptPage + 1)} disabled={loading || currentAttemptPage >= attemptPageTotal - 1 || attemptTotal === 0}>
                      <ChevronRight size={17} />
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </main>
        </div>
      ) : (
        <div className="panel task-detail-empty">暂无任务详情</div>
      )}

      {confirm && confirmCopy ? (
        <ConfirmDialog
          title={confirmCopy.title}
          description={confirmCopy.description}
          confirmLabel={confirmCopy.confirmLabel}
          tone={confirm.action === "delete" || confirm.action === "cancel" ? "danger" : "default"}
          busy={actionBusy}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirmedAction}
        />
      ) : null}
    </section>
  );
}

function SelectionCell({
  checked,
  disabled,
  indeterminate,
  label,
  onChange
}: {
  checked: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);

  return (
    <span className="task-select-cell" onClick={(event) => event.stopPropagation()}>
      <input
        ref={ref}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </span>
  );
}

function SortableHeader({
  label,
  field,
  sortField,
  sortOrder,
  onSort
}: {
  label: string;
  field: TaskRunSortField;
  sortField: TaskRunSortField;
  sortOrder: SortOrder;
  onSort: (field: TaskRunSortField) => void;
}) {
  const active = field === sortField;
  return (
    <button className={`table-sort-header ${active ? "active" : ""}`} type="button" onClick={() => onSort(field)}>
      <span>{label}</span>
      <small>{active ? sortOrder === "asc" ? "↑" : "↓" : "↕"}</small>
    </button>
  );
}

function AttemptSortableHeader({
  label,
  field,
  sortField,
  sortOrder,
  onSort
}: {
  label: string;
  field: TaskAttemptSortField;
  sortField: TaskAttemptSortField;
  sortOrder: SortOrder;
  onSort: (field: TaskAttemptSortField) => void;
}) {
  const active = field === sortField;
  return (
    <button className={`table-sort-header ${active ? "active" : ""}`} type="button" onClick={() => onSort(field)}>
      <span>{label}</span>
      <small>{active ? sortOrder === "asc" ? "↑" : "↓" : "↕"}</small>
    </button>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string | number }) {
  return (
    <div className="metric">
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function ProgressBar({ value }: { value?: number }) {
  const percent = Math.max(0, Math.min(100, Math.round((value ?? 0) * 100)));
  return (
    <div className="task-progress">
      <div><span style={{ width: `${percent}%` }} /></div>
      <strong>{percent}%</strong>
    </div>
  );
}

function JsonBlock({ title, value }: { title: string; value?: Record<string, unknown> }) {
  if (!value || Object.keys(value).length === 0) return null;
  return (
    <details className="task-json-block">
      <summary>{title}</summary>
      <pre>{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}

function shouldShowRunError(run: TaskRun): run is TaskRun & { last_error: NonNullable<TaskRun["last_error"]> } {
  return failureStatuses.has(run.status) && Boolean(run.last_error?.code || run.last_error?.message || run.last_error?.detail);
}

function getConfirmCopy(confirm: ConfirmState) {
  const name = confirm.run.name || confirm.run.id;
  if (confirm.action === "cancel") {
    return {
      title: "取消任务",
      description: `向任务中心发送取消请求：${name}`,
      confirmLabel: "取消任务"
    };
  }
  if (confirm.action === "retry") {
    return {
      title: "重试任务",
      description: `基于任务中心重试策略重新调度：${name}`,
      confirmLabel: "重试"
    };
  }
  return {
    title: "删除任务",
    description: `仅软删除终态 TaskRun：${name}`,
    confirmLabel: "删除"
  };
}

function actionTitle(action: ConfirmAction) {
  if (action === "cancel") return "取消任务失败";
  if (action === "retry") return "重试任务失败";
  return "删除任务失败";
}

function parseListQuery(params: URLSearchParams): ListQueryState {
  const pageNum = Math.max(0, Number(params.get("page_num") || 0));
  const requestedPageSize = Number(params.get("page_size") || defaultPageSize);
  const pageSize = pageSizeOptions.includes(requestedPageSize) ? requestedPageSize : defaultPageSize;
  const status = params.get("status") || "";
  const definitionType = params.get("definition_type") || "";
  const sortField = params.get("sort_field") || "created_at";
  const sortOrder = params.get("sort_order") || "desc";

  return {
    pageNum: Number.isFinite(pageNum) ? pageNum : 0,
    pageSize,
    keyword: params.get("keyword") || "",
    status: taskStatuses.includes(status as TaskRunStatus) ? status as TaskRunStatus : "",
    definitionType: definitionTypes.includes(definitionType as TaskDefinitionType) ? definitionType as TaskDefinitionType : "",
    sortField: taskRunSortFields.includes(sortField as TaskRunSortField) ? sortField as TaskRunSortField : "created_at",
    sortOrder: sortOrder === "asc" || sortOrder === "desc" ? sortOrder : "desc"
  };
}

function buildListSearchParams(state: ListQueryState) {
  const params = new URLSearchParams();
  if (state.pageNum > 0) params.set("page_num", String(state.pageNum));
  if (state.pageSize !== defaultPageSize) params.set("page_size", String(state.pageSize));
  if (state.keyword) params.set("keyword", state.keyword);
  if (state.status) params.set("status", state.status);
  if (state.definitionType) params.set("definition_type", state.definitionType);
  if (state.sortField !== "created_at") params.set("sort_field", state.sortField);
  if (state.sortOrder !== "desc") params.set("sort_order", state.sortOrder);
  return params;
}

function getListScrollKey(search: string) {
  return `${listScrollKeyPrefix}${search || "default"}`;
}

function getRunUpdatedTime(run: TaskRun) {
  return run.completed_at || run.canceled_at || run.started_at || run.created_at;
}

function formatDuration(durationMs?: number) {
  if (durationMs === undefined || durationMs === null) return "-";
  if (durationMs < 1000) return `${durationMs} ms`;
  return `${(durationMs / 1000).toFixed(1)} s`;
}

function formatProgress(value?: number) {
  return `${Math.round((value ?? 0) * 100)}%`;
}

function formatTime(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}
