import { type ReactNode, useEffect, useMemo, useState } from "react";
import { Ban, Clock3, FileText, RefreshCw, RotateCcw, Trash2, Wrench } from "lucide-react";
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
const terminalStatuses = new Set<TaskRunStatus>(["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "LOST"]);
const retryableStatuses = new Set<TaskRunStatus>(["FAILED", "TIMEOUT", "LOST"]);
const failureStatuses = new Set<TaskRunStatus>(["FAILED", "TIMEOUT", "LOST"]);

type ConfirmAction = "cancel" | "retry" | "delete";

interface ConfirmState {
  action: ConfirmAction;
  run: TaskRun;
}

interface TaskCenterProps {
  canOperateRuns: boolean;
  canManageDefinitions: boolean;
  canViewOperations: boolean;
}

export function TaskCenter({ canOperateRuns, canManageDefinitions, canViewOperations }: TaskCenterProps) {
  const toast = useToast();
  const [runs, setRuns] = useState<TaskRun[]>([]);
  const [definitions, setDefinitions] = useState<TaskDefinitionListResponse | null>(null);
  const [health, setHealth] = useState<TaskCenterHealth | null>(null);
  const [selectedRun, setSelectedRun] = useState<TaskRun | null>(null);
  const [attempts, setAttempts] = useState<TaskAttempt[]>([]);
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<TaskRunStatus | "">("");
  const [definitionType, setDefinitionType] = useState<TaskDefinitionType | "">("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [detailError, setDetailError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const [runResp, definitionResp, healthResp] = await Promise.all([
        list_task_runs({
          page_num: 0,
          page_size: 50,
          keyword: keyword || undefined,
          status: status || undefined,
          definition_type: definitionType || undefined
        }),
        canManageDefinitions ? list_task_definitions({ page_num: 0, page_size: 20 }) : Promise.resolve(null),
        canViewOperations ? get_task_center_health() : Promise.resolve(null)
      ]);
      setRuns(runResp.items || []);
      setDefinitions(definitionResp);
      setHealth(healthResp);
      const nextSelected = runResp.items?.find((run) => run.id === selectedRun?.id) || runResp.items?.[0] || null;
      setSelectedRun(nextSelected);
      if (nextSelected) {
        await loadDetail(nextSelected.id, false);
      } else {
        setAttempts([]);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadDetail(runId: string, setBusy = true) {
    if (setBusy) setDetailLoading(true);
    setDetailError(null);
    try {
      const [run, attemptResp] = await Promise.all([
        get_task_run({ run_id: runId }),
        list_task_attempts({ run_id: runId, page_num: 0, page_size: 20 })
      ]);
      setSelectedRun(run);
      setAttempts(attemptResp.items || []);
    } catch (err) {
      setDetailError(err);
    } finally {
      if (setBusy) setDetailLoading(false);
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
      await load();
    } catch (err) {
      toast.error(actionTitle(confirm.action), err);
    } finally {
      setActionBusy(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const summary = useMemo(() => ({
    total: runs.length,
    running: runs.filter((run) => ["CLAIMED", "RUNNING", "RETRYING", "CANCEL_REQUESTED"].includes(run.status)).length,
    failed: runs.filter((run) => ["FAILED", "TIMEOUT", "LOST"].includes(run.status)).length,
    definitions: definitions?.total ?? 0
  }), [definitions?.total, runs]);

  const confirmCopy = confirm ? getConfirmCopy(confirm) : null;

  return (
    <section className="task-center-page">
      <PageHeader
        title="任务中心"
        description="查看异步任务运行、进度、失败尝试和运维健康状态。"
        actions={
          <button className="button" type="button" onClick={() => void load()} disabled={loading}>
            <RefreshCw size={16} /> 刷新
          </button>
        }
      />
      <ApiErrorView error={error} title="无法加载任务中心" />

      <div className="metric-grid task-center-metrics">
        <Metric icon={<FileText size={17} />} label="运行实例" value={summary.total} />
        <Metric icon={<Clock3 size={17} />} label="执行中" value={summary.running} />
        <Metric icon={<Wrench size={17} />} label="异常任务" value={summary.failed} />
        <Metric icon={<FileText size={17} />} label="任务定义" value={canManageDefinitions ? summary.definitions : "-"} />
      </div>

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

      <div className="toolbar task-center-toolbar">
        <input value={keyword} onChange={(event) => setKeyword(event.target.value)} placeholder="搜索任务名称、ID 或标签" />
        <select value={status} onChange={(event) => setStatus(event.target.value as TaskRunStatus | "")}>
          <option value="">全部状态</option>
          {taskStatuses.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <select value={definitionType} onChange={(event) => setDefinitionType(event.target.value as TaskDefinitionType | "")}>
          <option value="">全部类型</option>
          {definitionTypes.map((item) => <option key={item} value={item}>{item}</option>)}
        </select>
        <button className="button primary" type="button" onClick={() => void load()} disabled={loading}>应用筛选</button>
      </div>

      <div className="task-center-layout">
        <div className="table task-run-table" aria-busy={loading}>
          <div className="table-head task-run-table-row">
            <span>任务</span><span>类型</span><span>状态</span><span>进度</span><span>尝试</span><span>创建时间</span><span>操作</span>
          </div>
          {runs.length === 0 ? (
            <div className="table-row task-empty-row">暂无任务运行记录</div>
          ) : runs.map((run) => (
            <button
              className={`table-row task-run-table-row task-run-row ${selectedRun?.id === run.id ? "selected" : ""}`}
              type="button"
              key={run.id}
              onClick={() => void loadDetail(run.id)}
            >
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
            </button>
          ))}
        </div>

        <aside className="panel task-detail-panel" aria-busy={detailLoading}>
          {selectedRun ? (
            <>
              <div className="task-detail-head">
                <div>
                  <h2>{selectedRun.name || selectedRun.id}</h2>
                  <small>{selectedRun.id}</small>
                </div>
                <StatusBadge value={selectedRun.status} />
              </div>
              <ApiErrorView error={detailError} title="无法加载任务详情" />
              <ProgressBar value={selectedRun.progress} />
              <div className="task-detail-grid">
                <Detail label="定义类型" value={selectedRun.definition_type} />
                <Detail label="定义 ID" value={selectedRun.definition_id} />
                <Detail label="命名空间" value={selectedRun.namespace || "-"} />
                <Detail label="项目" value={selectedRun.project_id || "-"} />
                <Detail label="创建人" value={selectedRun.created_by || "-"} />
                <Detail label="开始时间" value={formatTime(selectedRun.started_at)} />
                <Detail label="完成时间" value={formatTime(selectedRun.completed_at)} />
                <Detail label="取消时间" value={formatTime(selectedRun.canceled_at)} />
              </div>
              {shouldShowRunError(selectedRun) ? (
                <div className="task-error-summary">
                  {selectedRun.last_error.code ? <strong>{selectedRun.last_error.code}</strong> : null}
                  {selectedRun.last_error.message || selectedRun.last_error.detail ? (
                    <span>{selectedRun.last_error.message || selectedRun.last_error.detail}</span>
                  ) : null}
                </div>
              ) : null}
              <JsonBlock title="输入摘要" value={selectedRun.input} />
              <JsonBlock title="输出摘要" value={selectedRun.output} />
              <h2>执行尝试</h2>
              <div className="task-attempt-list">
                {attempts.length === 0 ? <span className="muted-text">暂无尝试记录</span> : attempts.map((attempt) => (
                  <div className="task-attempt-item" key={attempt.id}>
                    <div>
                      <strong>#{attempt.attempt_no}</strong>
                      <small>{attempt.worker_id || "unassigned"}</small>
                    </div>
                    <StatusBadge value={attempt.status} />
                    <span>{attempt.failure_type || "-"}</span>
                    <span>{formatTime(attempt.started_at)}</span>
                    <span title={attempt.error?.message || ""}>{attempt.error?.message || attempt.logs_ref || "-"}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="task-detail-empty">选择一个 TaskRun 查看详情</div>
          )}
        </aside>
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
