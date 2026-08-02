import { useQuery } from "@tanstack/react-query";
import {
  Background,
  Controls,
  Handle,
  MarkerType,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
  type ReactFlowInstance,
} from "@xyflow/react";
import {
  AlertCircle,
  Ban,
  ChartNoAxesGantt,
  CheckCircle2,
  ChevronRight,
  Circle,
  CircleDot,
  Clock3,
  Copy,
  GitBranch,
  Hourglass,
  LayoutList,
  LoaderCircle,
  Maximize2,
  MoreHorizontal,
  PackageOpen,
  PauseCircle,
  RotateCw,
  Search,
  SkipForward,
  TableProperties,
  XCircle,
} from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Group, Panel, Separator } from "react-resizable-panels";
import { useSearchParams } from "react-router-dom";

import {
  list_atomic_task_attempts,
  type AtomicTask,
  type AtomicTaskStatus,
  type DAGNode,
  type DAGTaskGroup,
  type DAGTaskGroupDetail,
  type DAGEdge,
  type DAGNodeExecutionSummary,
  type TaskAttempt,
} from "@/shared/api/generated/task-center-client";
import { queryKeys } from "@/shared/query-keys";
import { formatDateTime, getAssetRepresentationTypeLabel, getStatusLabel, getTaskDisplayName, translate as i18nText } from "@/i18n";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { DAGAttemptLogsPanel, DAGExactTimeline, DAGNodeEventsPanel, DAGNodeHoverEvents } from "./dag-run-observability";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./dropdown-menu";
import { EmptyState } from "./empty-state";
import { LoadingState } from "./loading-state";
import { HoverCard, HoverCardContent, HoverCardTrigger } from "./hover-card";
import { Input } from "./input";
import { ListPagination, ListTableViewport } from "./list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";

const pageSize = 20;
const exceptionStatuses = new Set<AtomicTaskStatus>(["FAILED", "TIMEOUT", "CANCELED", "SKIPPED"]);
const activeStatuses = new Set<AtomicTaskStatus>(["RUNNING", "RETRYING", "CANCEL_REQUESTED"]);
const LazyReadOnlyCodeViewer = lazy(() => import("./read-only-code-viewer").then((module) => ({ default: module.ReadOnlyCodeViewer })));

export type DAGWorkbenchView = "graph" | "tasks" | "timeline" | "data";
export type DAGInspectorTab = "overview" | "events" | "logs" | "input" | "output" | "artifacts" | "attempts";
export type DAGLayoutDirection = "RIGHT" | "DOWN";

export interface DAGExecutionNodeModel {
  definition: DAGNode;
  tasks: AtomicTask[];
  status: AtomicTaskStatus;
  progress: number;
  attemptCount: number;
  artifactCount: number;
  representationCount: number;
  durationMs?: number;
  retryCount: number;
  latestError?: AtomicTask["last_error"];
  primaryTaskID?: string;
}

export interface DAGWorkbenchModel {
  nodes: DAGExecutionNodeModel[];
  edges: DAGEdge[];
  taskByID: Map<string, AtomicTask>;
  incoming: Map<string, string[]>;
  outgoing: Map<string, string[]>;
}

export function buildDAGWorkbenchModel(dag: DAGTaskGroup | DAGTaskGroupDetail, tasks: AtomicTask[]): DAGWorkbenchModel {
  const tasksByKey = new Map<string, AtomicTask[]>();
  for (const task of tasks) {
    const key = task.node_key || task.child_key || task.key;
    const current = tasksByKey.get(key) ?? [];
    current.push(task);
    tasksByKey.set(key, current);
  }
  const incoming = new Map<string, string[]>();
  const outgoing = new Map<string, string[]>();
  for (const edge of dag.edges) {
    incoming.set(edge.to_node, [...(incoming.get(edge.to_node) ?? []), edge.from_node]);
    outgoing.set(edge.from_node, [...(outgoing.get(edge.from_node) ?? []), edge.to_node]);
  }
  const executionByKey = new Map<string, DAGNodeExecutionSummary>(("execution_nodes" in dag ? dag.execution_nodes : []).map((summary) => [summary.node_key, summary]));
  const nodes = dag.nodes.map((definition) => {
    const nodeTasks = tasksByKey.get(definition.key) ?? [];
    const execution = executionByKey.get(definition.key);
    const status = execution?.status ?? aggregateNodeStatus(nodeTasks);
    const progress = execution?.progress ?? (nodeTasks.length ? nodeTasks.reduce((sum, task) => sum + task.progress, 0) / nodeTasks.length : 0);
    return {
      definition,
      tasks: nodeTasks,
      status,
      progress,
      attemptCount: execution?.attempt_count ?? nodeTasks.reduce((sum, task) => sum + Math.max(0, task.current_attempt ?? 0), 0),
      retryCount: execution?.retry_count ?? nodeTasks.reduce((sum, task) => sum + Math.max(0, (task.current_attempt ?? 1) - 1), 0),
      artifactCount: execution?.artifact_count ?? nodeTasks.reduce((sum, task) => sum + (task.output?.artifact_refs?.length ?? 0), 0),
      representationCount: execution?.representation_count ?? nodeTasks.reduce((sum, task) => sum + (task.output?.representation_refs?.length ?? 0), 0),
      durationMs: execution?.duration_ms ?? (nodeTasks.length ? Math.max(...nodeTasks.map(taskDurationMs).filter((value): value is number => value !== undefined)) : undefined),
      latestError: execution?.latest_error ?? nodeTasks.find((task) => task.last_error)?.last_error,
      primaryTaskID: execution?.primary_atomic_task_id ?? nodeTasks[0]?.id,
    } satisfies DAGExecutionNodeModel;
  });
  return { nodes, edges: dag.edges, taskByID: new Map(tasks.map((task) => [task.id, task])), incoming, outgoing };
}

export function DAGExecutionStepList({ dag, tasks, loading = false }: { dag: DAGTaskGroupDetail; tasks: AtomicTask[]; loading?: boolean }) {
  const model = useMemo(() => buildDAGWorkbenchModel(dag, tasks), [dag, tasks]);
  if (loading) return <LoadingState variant="compact">{i18nText("dagWorkbench.loading", {}, "task-center")}</LoadingState>;
  if (!model.nodes.length) return <EmptyState variant="compact">{i18nText("dagWorkbench.noExecutionNodes", {}, "task-center")}</EmptyState>;
  return <div className="dag-execution-step-list">
    <div className="dag-execution-step-head">
      <span>{i18nText("dagWorkbench.sequence", {}, "task-center")}</span>
      <span>{i18nText("dagWorkbench.node", {}, "task-center")}</span>
      <span>{i18nText("dagWorkbench.status", {}, "task-center")}</span>
      <span>{i18nText("dagWorkbench.progress", {}, "task-center")}</span>
      <span>{i18nText("dagWorkbench.attempts", {}, "task-center")}</span>
      <span>{i18nText("dagWorkbench.retries", {}, "task-center")}</span>
      <span>{i18nText("dagWorkbench.duration", {}, "task-center")}</span>
    </div>
    {model.nodes.map((node, index) => {
      const detail = node.latestError?.message || node.latestError?.detail;
      const helper = [node.definition.task.function_ref, detail].filter(Boolean).join(" · ");
      return <Tooltip key={node.definition.key}><TooltipTrigger asChild><div className="dag-execution-step-row" tabIndex={0}>
          <span>{index + 1}</span>
          <span><strong>{taskTemplateDisplayName(node.definition)}</strong></span>
          <span><StatusBadge value={node.status} /></span>
          <span>{formatPercent(node.progress)}</span>
          <span>{node.attemptCount}</span>
          <span>{node.retryCount}</span>
          <span>{formatMilliseconds(node.durationMs)}</span>
        </div></TooltipTrigger><TooltipContent>{helper}</TooltipContent></Tooltip>;
    })}
  </div>;
}

export function aggregateNodeStatus(tasks: AtomicTask[]): AtomicTaskStatus {
  if (!tasks.length) return "PENDING";
  const statuses = new Set(tasks.map((task) => task.status));
  const priority: AtomicTaskStatus[] = ["FAILED", "TIMEOUT", "RUNNING", "RETRYING", "CANCEL_REQUESTED", "READY", "BLOCKED", "PENDING", "CANCELED", "SKIPPED", "SUCCESS"];
  return priority.find((status) => statuses.has(status)) ?? "PENDING";
}

export function taskDurationMs(task: AtomicTask, now = Date.now()) {
  const start = Date.parse(task.started_at || task.created_at);
  if (!Number.isFinite(start)) return undefined;
  const end = task.completed_at ? Date.parse(task.completed_at) : now;
  return Number.isFinite(end) ? Math.max(0, end - start) : undefined;
}

export function collectExceptionPath(model: DAGWorkbenchModel) {
  const keep = new Set(model.nodes.filter((node) => exceptionStatuses.has(node.status)).map((node) => node.definition.key));
  const queue = [...keep];
  while (queue.length) {
    const key = queue.shift() as string;
    for (const upstream of model.incoming.get(key) ?? []) {
      if (!keep.has(upstream)) {
        keep.add(upstream);
        queue.push(upstream);
      }
    }
  }
  return keep;
}

export function DAGRunWorkbench({ dag, tasks, loading = false }: { dag: DAGTaskGroupDetail; tasks: AtomicTask[]; loading?: boolean }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [taskPage, setTaskPage] = useState(0);
  const view = parseView(searchParams.get("view"));
  const inspectorTab = parseInspectorTab(searchParams.get("tab"));
  const layout = parseDirection(searchParams.get("layout"));
  const selectedNodeKey = searchParams.get("node") || "";
  const selectedTaskID = searchParams.get("task") || "";
  const selectedAttemptID = searchParams.get("attempt") || "";
  const statusFilter = searchParams.get("status") || "ALL";
  const keyword = searchParams.get("q") || "";
  const exceptionOnly = searchParams.get("exceptions") === "1";
  const model = useMemo(() => buildDAGWorkbenchModel(dag, tasks), [dag, tasks]);
  const selectedNode = model.nodes.find((node) => node.definition.key === selectedNodeKey) ?? null;
  const selectedTask = selectedNode?.tasks.find((task) => task.id === selectedTaskID)
    ?? selectedNode?.tasks.find((task) => task.id === selectedNode.primaryTaskID)
    ?? selectedNode?.tasks[0]
    ?? null;

  useEffect(() => {
    if (selectedNodeKey || !model.nodes.length) return;
    const preferred = model.nodes.find((node) => exceptionStatuses.has(node.status))
      ?? model.nodes.find((node) => activeStatuses.has(node.status));
    if (preferred) updateParams(setSearchParams, { node: preferred.definition.key, tab: exceptionStatuses.has(preferred.status) ? "logs" : undefined }, true);
  }, [model.nodes, selectedNodeKey, setSearchParams]);

  const attemptsQuery = useQuery({
    queryKey: queryKeys.tasks.attemptList(selectedTask?.id || "", { pageNum: 0, pageSize: 100 }),
    queryFn: () => list_atomic_task_attempts({ atomic_task_id: selectedTask?.id || "", page_num: 0, page_size: 100 }),
    enabled: Boolean(selectedTask?.id),
  });
  const attempts = attemptsQuery.data?.items ?? [];
  const selectedAttempt = attempts.find((attempt) => attempt.id === selectedAttemptID)
    ?? [...attempts].sort((left, right) => right.attempt_no - left.attempt_no)[0]
    ?? null;

  const summary = dag.summary;
  const retryCount = dag.execution_nodes.reduce((sum, node) => sum + node.retry_count, 0);
  const artifactCount = dag.execution_nodes.reduce((sum, node) => sum + node.artifact_count + node.representation_count, 0);
  const duration = dag.started_at ? Math.max(0, Date.parse(dag.completed_at || new Date().toISOString()) - Date.parse(dag.started_at)) : dagDurationMs(tasks);
  const source = dag.trigger_summary.source_name || triggerTypeLabel(dag.trigger_summary.type);

  return (
    <div className="dag-workbench">
      <section className="dag-run-identity" aria-label={i18nText("dagWorkbench.runSummary", {}, "task-center")}>
        <div className="dag-run-identity-main">
          <StatusBadge value={dag.status} />
          <span>{source}</span>
          <span>{formatDateTime(dag.started_at || dag.trigger_summary.triggered_at)}</span>
        </div>
        <RunInformationMenu dag={dag} tasks={tasks} />
      </section>
      <section className="dag-run-summary-strip">
        <RunMetric label={i18nText("dagWorkbench.succeeded", {}, "task-center")} value={summary.success ?? 0} />
        <RunMetric label={i18nText("dagWorkbench.running", {}, "task-center")} value={summary.running ?? 0} />
        <RunMetric label={i18nText("dagWorkbench.blocked", {}, "task-center")} value={summary.blocked ?? 0} />
        <RunMetric label={i18nText("dagWorkbench.failed", {}, "task-center")} value={summary.failed ?? 0} tone={(summary.failed ?? 0) > 0 ? "bad" : undefined} />
        <RunMetric label={i18nText("dagWorkbench.skipped", {}, "task-center")} value={summary.skipped ?? 0} />
        <RunMetric label={i18nText("dagWorkbench.retries", {}, "task-center")} value={retryCount} />
        <RunMetric label={i18nText("dagWorkbench.outputs", {}, "task-center")} value={artifactCount} />
        <RunMetric label={i18nText("dagWorkbench.duration", {}, "task-center")} value={formatMilliseconds(duration)} />
        <div className="dag-run-progress" aria-label={`${i18nText("dagWorkbench.progress", {}, "task-center")} ${formatPercent(dag.progress)}`}>
          <span style={{ width: formatPercent(dag.progress) }} />
        </div>
        <strong className="dag-run-progress-value">{formatPercent(dag.progress)}</strong>
      </section>

      <Tabs value={view} onValueChange={(value) => updateParams(setSearchParams, { view: value === "graph" ? null : value })} className="dag-workbench-tabs">
        <TabsList variant="line" aria-label={i18nText("dagWorkbench.views", {}, "task-center")}>
          <TabsTrigger value="graph"><GitBranch />{i18nText("dagWorkbench.graph", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="tasks"><TableProperties />{i18nText("dagWorkbench.tasks", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="timeline"><ChartNoAxesGantt />{i18nText("dagWorkbench.timeline", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="data"><LayoutList />{i18nText("dagWorkbench.runData", {}, "task-center")}</TabsTrigger>
        </TabsList>
        <TabsContent value="graph">
          <Group orientation="horizontal" className={`dag-workbench-split${selectedNode ? " has-inspector" : ""}`} defaultLayout={{ graph: 72, inspector: 28 }}>
            <Panel id="graph" minSize="0px" className="dag-workbench-graph-panel">
              <DAGExecutionGraph
                dagId={dag.id}
                model={model}
                selectedNodeKey={selectedNodeKey}
                keyword={keyword}
                statusFilter={statusFilter}
                exceptionOnly={exceptionOnly}
                layout={layout}
                loading={loading}
                onSelect={(key) => updateParams(setSearchParams, { node: key, task: null })}
                onKeywordChange={(value) => updateParams(setSearchParams, { q: value || null }, true)}
                onStatusChange={(value) => updateParams(setSearchParams, { status: value === "ALL" ? null : value })}
                onExceptionChange={(value) => updateParams(setSearchParams, { exceptions: value ? "1" : null })}
                onLayoutChange={(value) => updateParams(setSearchParams, { layout: value === "RIGHT" ? null : value })}
              />
            </Panel>
            <Separator className="dag-workbench-resize-handle" aria-label={i18nText("dagWorkbench.resizeInspector", {}, "task-center")} />
            <Panel id="inspector" defaultSize="400px" minSize="320px" maxSize="560px" collapsible collapsedSize="0px" groupResizeBehavior="preserve-pixel-size" className="dag-workbench-inspector-panel">
              <DAGNodeInspector
                node={selectedNode}
                task={selectedTask}
                attempts={attemptsQuery.data?.items ?? []}
                attemptsLoading={attemptsQuery.isFetching}
                selectedAttempt={selectedAttempt}
                eventAttemptID={selectedAttemptID ? selectedAttempt?.id : undefined}
                tab={inspectorTab}
                dagId={dag.id}
                onTabChange={(tab) => updateParams(setSearchParams, { tab: tab === "overview" ? null : tab })}
                onTaskChange={(taskID) => updateParams(setSearchParams, { task: taskID, attempt: null })}
                onAttemptChange={(attemptID) => updateParams(setSearchParams, { attempt: attemptID, tab: "logs" })}
                onClose={() => updateParams(setSearchParams, { node: null, task: null, tab: null, attempt: null })}
              />
            </Panel>
          </Group>
        </TabsContent>
        <TabsContent value="tasks">
          <DAGTaskTable model={model} page={taskPage} onPageChange={setTaskPage} onSelect={(key, taskID) => updateParams(setSearchParams, { view: null, node: key, task: taskID || null })} />
        </TabsContent>
        <TabsContent value="timeline"><DAGExactTimeline dagId={dag.id} active={view === "timeline"} onSelect={(key, taskID) => updateParams(setSearchParams, { view: null, node: key, task: taskID })} /></TabsContent>
        <TabsContent value="data"><DAGRunData dag={dag} /></TabsContent>
      </Tabs>
    </div>
  );
}

function DAGExecutionGraph({ dagId, model, selectedNodeKey, keyword, statusFilter, exceptionOnly, layout, loading, onSelect, onKeywordChange, onStatusChange, onExceptionChange, onLayoutChange }: {
  dagId: string;
  model: DAGWorkbenchModel;
  selectedNodeKey: string;
  keyword: string;
  statusFilter: string;
  exceptionOnly: boolean;
  layout: DAGLayoutDirection;
  loading: boolean;
  onSelect: (key: string) => void;
  onKeywordChange: (value: string) => void;
  onStatusChange: (value: string) => void;
  onExceptionChange: (value: boolean) => void;
  onLayoutChange: (value: DAGLayoutDirection) => void;
}) {
  const [flow, setFlow] = useState<ReactFlowInstance | null>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const visibleKeys = useMemo(() => {
    const normalized = keyword.trim().toLocaleLowerCase();
    const exceptionPath = exceptionOnly ? collectExceptionPath(model) : null;
    return new Set(model.nodes.filter((node) => {
      if (statusFilter !== "ALL" && node.status !== statusFilter) return false;
      if (exceptionPath && !exceptionPath.has(node.definition.key)) return false;
      if (!normalized) return true;
      return [node.definition.key, node.definition.task.name, taskTemplateDisplayName(node.definition), node.definition.task.function_ref].some((value) => value?.toLocaleLowerCase().includes(normalized));
    }).map((node) => node.definition.key));
  }, [exceptionOnly, keyword, model, statusFilter]);
  const visibleEdges = useMemo(() => model.edges.filter((edge) => visibleKeys.has(edge.from_node) && visibleKeys.has(edge.to_node)), [model.edges, visibleKeys]);
  const layoutPositions = useDAGLayout([...visibleKeys], visibleEdges, layout);
  const related = useMemo(() => new Set([...(model.incoming.get(selectedNodeKey) ?? []), ...(model.outgoing.get(selectedNodeKey) ?? [])]), [model.incoming, model.outgoing, selectedNodeKey]);
  const nodes = useMemo<Node<DAGFlowNodeData>[]>(() => model.nodes.filter((node) => visibleKeys.has(node.definition.key)).map((node, index) => ({
    id: node.definition.key,
    type: "dagRun",
    position: layoutPositions[node.definition.key] ?? fallbackPosition(index, layout),
    data: {
      dagId,
      model: node,
      direction: layout,
      selected: node.definition.key === selectedNodeKey,
      dimmed: Boolean(selectedNodeKey && node.definition.key !== selectedNodeKey && !related.has(node.definition.key)),
      onSelect,
    },
    selectable: true,
    draggable: false,
  })), [dagId, layout, layoutPositions, model.nodes, onSelect, related, selectedNodeKey, visibleKeys]);
  const edges = useMemo<Edge[]>(() => visibleEdges.map((edge) => {
    const source = model.nodes.find((node) => node.definition.key === edge.from_node);
    const target = model.nodes.find((node) => node.definition.key === edge.to_node);
    const active = Boolean(source?.status === "SUCCESS" && target && activeStatuses.has(target.status));
    const failed = Boolean(source && exceptionStatuses.has(source.status) && target?.status === "SKIPPED");
    const waiting = Boolean(target && ["PENDING", "BLOCKED"].includes(target.status));
    return {
      id: `${edge.from_node}-${edge.to_node}`,
      source: edge.from_node,
      target: edge.to_node,
      animated: active,
      className: `dag-run-edge${active ? " is-active" : ""}${failed ? " is-failed" : ""}${waiting ? " is-waiting" : ""}`,
      markerEnd: { type: MarkerType.ArrowClosed },
    };
  }), [model.nodes, visibleEdges]);

  useEffect(() => {
    if (!flow || !nodes.length) return;
    const frame = requestAnimationFrame(() => void flow.fitView({ padding: 0.18, duration: 240 }));
    return () => cancelAnimationFrame(frame);
  }, [flow, layout, nodes.length, statusFilter, exceptionOnly]);

  useEffect(() => {
    if (!flow || !nodes.length || !canvasRef.current || typeof ResizeObserver === "undefined") return;
    let frame = 0;
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => void flow.fitView({ padding: 0.18 }));
    });
    observer.observe(canvasRef.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [flow, nodes.length]);

  return (
    <section className="dag-graph-workspace">
      <div className="dag-graph-toolbar">
        <div className="dag-graph-search"><Search aria-hidden="true" /><Input className="pl-[30px]" value={keyword} onChange={(event) => onKeywordChange(event.target.value)} placeholder={i18nText("dagWorkbench.searchNodes", {}, "task-center")} aria-label={i18nText("dagWorkbench.searchNodes", {}, "task-center")} /></div>
        <Select value={statusFilter} onValueChange={onStatusChange}>
          <SelectTrigger className="w-37 max-[720px]:flex-1" aria-label={i18nText("dagWorkbench.filterStatus", {}, "task-center")}><SelectValue /></SelectTrigger>
          <SelectContent><SelectItem value="ALL">{i18nText("dagWorkbench.allStatuses", {}, "task-center")}</SelectItem>{atomicStatusOptions.map((status) => <SelectItem key={status} value={status}>{getStatusLabel(status)}</SelectItem>)}</SelectContent>
        </Select>
        <ToolbarButton active={exceptionOnly} label={i18nText("dagWorkbench.exceptionPath", {}, "task-center")} onClick={() => onExceptionChange(!exceptionOnly)}><AlertCircle /></ToolbarButton>
        <ToolbarButton label={i18nText("dagWorkbench.fitView", {}, "task-center")} onClick={() => void flow?.fitView({ padding: 0.18, duration: 240 })}><Maximize2 /></ToolbarButton>
        <ToolbarButton label={i18nText("dagWorkbench.toggleLayout", {}, "task-center")} onClick={() => onLayoutChange(layout === "RIGHT" ? "DOWN" : "RIGHT")}><GitBranch /></ToolbarButton>
      </div>
      <div ref={canvasRef} className="dag-graph-canvas">
        {loading ? <div className="dag-workbench-loading"><LoaderCircle className="animate-spin" />{i18nText("dagWorkbench.loadingTasks", {}, "task-center")}</div> : !nodes.length ? <div className="dag-workbench-empty"><Search />{i18nText("dagWorkbench.noMatchingNodes", {}, "task-center")}</div> : (
          <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onInit={setFlow} onNodeClick={(_, node) => onSelect(node.id)} fitView minZoom={0.2} maxZoom={1.8} nodesConnectable={false} nodesDraggable={false} elementsSelectable>
            <Background color="var(--border)" gap={24} size={1} />
            <Controls showInteractive={false} />
            <MiniMap pannable zoomable nodeColor={(node) => statusColor((node.data as DAGFlowNodeData).model.status)} maskColor="color-mix(in oklab, var(--panel) 75%, transparent)" />
          </ReactFlow>
        )}
      </div>
    </section>
  );
}

interface DAGFlowNodeData extends Record<string, unknown> {
  dagId: string;
  model: DAGExecutionNodeModel;
  direction: DAGLayoutDirection;
  selected: boolean;
  dimmed: boolean;
  onSelect: (key: string) => void;
}

const nodeTypes: NodeTypes = { dagRun: DAGNodeCard };

function DAGNodeCard({ data }: NodeProps<Node<DAGFlowNodeData, "dagRun">>) {
  const { dagId, model, selected, dimmed, direction, onSelect } = data;
  const [hoverOpen, setHoverOpen] = useState(false);
  const targetPosition = direction === "RIGHT" ? Position.Left : Position.Top;
  const sourcePosition = direction === "RIGHT" ? Position.Right : Position.Bottom;
  const displayName = taskTemplateDisplayName(model.definition);
  return (
    <HoverCard open={selected ? false : hoverOpen} onOpenChange={(open) => setHoverOpen(selected ? false : open)}>
      <HoverCardTrigger asChild>
        <button type="button" className={`dag-run-node is-${model.status.toLocaleLowerCase()}${selected ? " is-selected" : ""}${dimmed ? " is-dimmed" : ""}`} onClick={() => { setHoverOpen(false); onSelect(model.definition.key); }} aria-label={`${displayName}, ${getStatusLabel(model.status)}`}>
          <Handle type="target" position={targetPosition} />
          <span className="dag-run-node-status">{statusIcon(model.status)}<strong>{displayName}</strong><StatusBadge value={model.status} /></span>
          <span className="dag-run-node-function">{model.definition.task.function_ref}</span>
          <span className="dag-run-node-progress"><i style={{ width: formatPercent(model.progress) }} /></span>
          <span className="dag-run-node-meta"><span>{formatMilliseconds(model.durationMs)}</span><span>{i18nText("dagWorkbench.attemptShort", { count: model.attemptCount }, "task-center")}</span><span>{i18nText("dagWorkbench.outputShort", { count: model.artifactCount + model.representationCount }, "task-center")}</span></span>
          <Handle type="source" position={sourcePosition} />
        </button>
      </HoverCardTrigger>
      <HoverCardContent side="top" className="dag-node-hover-card">
        <div className="dag-node-hover-head"><div><strong>{displayName}</strong><span>{model.definition.task.function_ref}</span></div><StatusBadge value={model.status} /></div>
        <dl><div><dt>{i18nText("dagWorkbench.progress", {}, "task-center")}</dt><dd>{formatPercent(model.progress)}</dd></div><div><dt>{i18nText("dagWorkbench.duration", {}, "task-center")}</dt><dd>{formatMilliseconds(model.durationMs)}</dd></div><div><dt>{i18nText("dagWorkbench.attempts", {}, "task-center")}</dt><dd>{model.attemptCount}</dd></div><div><dt>{i18nText("dagWorkbench.outputs", {}, "task-center")}</dt><dd>{model.artifactCount + model.representationCount}</dd></div></dl>
        {model.latestError ? <div className="dag-node-hover-error"><AlertCircle />{model.latestError.message || model.latestError.code}</div> : null}
        <DAGNodeHoverEvents dagId={dagId} nodeKey={model.definition.key} enabled={hoverOpen} />
      </HoverCardContent>
    </HoverCard>
  );
}

function DAGNodeInspector({ dagId, node, task, attempts, attemptsLoading, selectedAttempt, eventAttemptID, tab, onTabChange, onTaskChange, onAttemptChange, onClose }: {
  dagId: string;
  node: DAGExecutionNodeModel | null;
  task: AtomicTask | null;
  attempts: TaskAttempt[];
  attemptsLoading: boolean;
  selectedAttempt: TaskAttempt | null;
  eventAttemptID?: string;
  tab: DAGInspectorTab;
  onTabChange: (tab: DAGInspectorTab) => void;
  onTaskChange: (taskID: string) => void;
  onAttemptChange: (attemptID: string) => void;
  onClose: () => void;
}) {
  if (!node) return <aside className="dag-node-inspector"><div className="dag-inspector-empty"><CircleDot />{i18nText("dagWorkbench.selectNode", {}, "task-center")}</div></aside>;
  const output = task?.output;
  return (
    <aside className="dag-node-inspector">
      <header className="dag-inspector-head"><div><strong>{taskTemplateDisplayName(node.definition)}</strong><span>{node.definition.task.function_ref}</span></div><ToolbarButton label={i18nText("dagWorkbench.closeInspector", {}, "task-center")} onClick={onClose}><ChevronRight /></ToolbarButton></header>
      {node.tasks.length > 1 ? <div className="dag-inspector-task-select"><Select value={task?.id} onValueChange={onTaskChange}><SelectTrigger aria-label={i18nText("dagWorkbench.selectAtomicTask", {}, "task-center")}><SelectValue /></SelectTrigger><SelectContent>{node.tasks.map((item) => <SelectItem key={item.id} value={item.id}>{atomicTaskDisplayName(item)} · {getStatusLabel(item.status)}</SelectItem>)}</SelectContent></Select></div> : null}
      <Tabs value={tab} onValueChange={(value) => onTabChange(value as DAGInspectorTab)} className="dag-inspector-tabs">
        <TabsList variant="line">
          <TabsTrigger value="overview">{i18nText("dagWorkbench.overview", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="events">{i18nText("dagWorkbench.events", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="logs">{i18nText("dagWorkbench.logs", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="input">{i18nText("dagWorkbench.input", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="output">{i18nText("dagWorkbench.output", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="artifacts">{i18nText("dagWorkbench.artifacts", {}, "task-center")}</TabsTrigger>
          <TabsTrigger value="attempts">{i18nText("dagWorkbench.attempts", {}, "task-center")}</TabsTrigger>
        </TabsList>
        <div className="dag-inspector-body">
          <TabsContent value="overview"><InspectorOverview node={node} task={task} /></TabsContent>
          <TabsContent value="events"><DAGNodeEventsPanel dagId={dagId} nodeKey={node.definition.key} atomicTaskId={task?.id} attemptId={eventAttemptID} /></TabsContent>
          <TabsContent value="logs"><DAGAttemptLogsPanel task={task} attempt={selectedAttempt} /></TabsContent>
          <TabsContent value="input"><CodeViewer value={{ input_mapping: node.definition.input_mapping ?? {}, arguments: node.definition.task.arguments ?? {} }} label={i18nText("dagWorkbench.input", {}, "task-center")} /></TabsContent>
          <TabsContent value="output"><CodeViewer value={output?.result ?? {}} label={i18nText("dagWorkbench.output", {}, "task-center")} /></TabsContent>
          <TabsContent value="artifacts"><OutputReferences task={task} /></TabsContent>
          <TabsContent value="attempts"><AttemptList attempts={attempts} loading={attemptsLoading} selectedAttemptID={selectedAttempt?.id} onSelect={onAttemptChange} /></TabsContent>
        </div>
      </Tabs>
    </aside>
  );
}

function InspectorOverview({ node, task }: { node: DAGExecutionNodeModel; task: AtomicTask | null }) {
  return <div className="dag-inspector-overview">
    <div className="dag-inspector-primary"><StatusBadge value={node.status} /><strong>{formatPercent(node.progress)}</strong></div>
    <InspectorField label={i18nText("dagWorkbench.nodeKey", {}, "task-center")} value={node.definition.key} />
    <InspectorField label={i18nText("dagWorkbench.atomicTask", {}, "task-center")} value={atomicTaskDisplayName(task)} />
    <InspectorField label={i18nText("dagWorkbench.startedAt", {}, "task-center")} value={formatDateTime(task?.started_at)} />
    <InspectorField label={i18nText("dagWorkbench.completedAt", {}, "task-center")} value={formatDateTime(task?.completed_at)} />
    <InspectorField label={i18nText("dagWorkbench.duration", {}, "task-center")} value={formatMilliseconds(task ? taskDurationMs(task) : node.durationMs)} />
    <InspectorField label={i18nText("dagWorkbench.currentAttempt", {}, "task-center")} value={task?.current_attempt ?? 0} />
    {node.latestError ? <div className="dag-inspector-error"><AlertCircle /><div><strong>{node.latestError.code || i18nText("dagWorkbench.latestError", {}, "task-center")}</strong><span>{node.latestError.message || node.latestError.detail || "-"}</span></div></div> : null}
  </div>;
}

function AttemptList({ attempts, loading, selectedAttemptID, onSelect }: { attempts: TaskAttempt[]; loading: boolean; selectedAttemptID?: string; onSelect: (attemptID: string) => void }) {
  if (loading && !attempts.length) return <div className="dag-inspector-loading"><LoaderCircle className="animate-spin" />{i18nText("dagWorkbench.loadingAttempts", {}, "task-center")}</div>;
  if (!attempts.length) return <div className="dag-inspector-empty compact"><RotateCw />{i18nText("dagWorkbench.noAttempts", {}, "task-center")}</div>;
  return <div className="dag-attempt-list">{attempts.map((attempt, index) => {
    const helper = attempt.executor?.display_name || attempt.error?.code;
    const row = <button key={attempt.id} type="button" className={`dag-attempt-row${selectedAttemptID === attempt.id ? " is-selected" : ""}`} onClick={() => onSelect(attempt.id)}><span>{index + 1}</span><strong>{i18nText("dagWorkbench.attemptNumber", { count: attempt.attempt_no }, "task-center")}</strong><StatusBadge value={attempt.status} /><span>{formatMilliseconds(attempt.duration_ms)}</span></button>;
    return helper ? <Tooltip key={attempt.id}><TooltipTrigger asChild>{row}</TooltipTrigger><TooltipContent>{helper}</TooltipContent></Tooltip> : row;
  })}</div>;
}

function OutputReferences({ task }: { task: AtomicTask | null }) {
  const artifacts = task?.output?.artifact_refs ?? [];
  const representations = task?.output?.representation_refs ?? [];
  if (!artifacts.length && !representations.length) return <div className="dag-inspector-empty compact"><PackageOpen />{i18nText("dagWorkbench.noOutputs", {}, "task-center")}</div>;
  return <div className="dag-output-references">
    {artifacts.map((artifact, index) => {
      const helper = artifact.artifact ? `${artifact.artifact.media_type} · ${artifact.artifact.processing_status} · ${artifact.artifact.registration_status}` : "";
      const row = <div tabIndex={helper ? 0 : undefined}><PackageOpen /><span><strong>{artifact.artifact?.asset?.display_name || artifact.artifact?.output_key || artifact.output_key}</strong></span><em>{artifact.artifact?.preview_available ? i18nText("dagWorkbench.previewReady", {}, "task-center") : `#${index + 1}`}</em></div>;
      return helper ? <Tooltip key={artifact.artifact_id}><TooltipTrigger asChild>{row}</TooltipTrigger><TooltipContent>{helper}</TooltipContent></Tooltip> : <div key={artifact.artifact_id}><PackageOpen /><span><strong>{artifact.output_key}</strong></span><em>#{index + 1}</em></div>;
    })}
    {representations.map((representation) => <div key={representation.representation_id}><PackageOpen /><span><strong>{getAssetRepresentationTypeLabel(representation.representation_type)}</strong></span><em>{representation.profile || `v${representation.profile_version}`}</em></div>)}
  </div>;
}

function DAGTaskTable({ model, page, onPageChange, onSelect }: { model: DAGWorkbenchModel; page: number; onPageChange: (page: number) => void; onSelect: (key: string, taskID?: string) => void }) {
  const rows: Array<{ node: DAGExecutionNodeModel; task?: AtomicTask }> = model.nodes.flatMap((node) => node.tasks.length ? node.tasks.map((task) => ({ node, task })) : [{ node }]);
  const pageCount = Math.max(1, Math.ceil(rows.length / pageSize));
  const currentPage = Math.min(page, pageCount - 1);
  const visible = rows.slice(currentPage * pageSize, currentPage * pageSize + pageSize);
  return <section className="dag-task-list-view"><ListTableViewport><div className="omni-table dag-task-table"><div className="table-head dag-task-table-row"><span>{i18nText("dagWorkbench.sequence", {}, "task-center")}</span><span>{i18nText("dagWorkbench.node", {}, "task-center")}</span><span>{i18nText("dagWorkbench.status", {}, "task-center")}</span><span>{i18nText("dagWorkbench.dependencies", {}, "task-center")}</span><span>{i18nText("dagWorkbench.progress", {}, "task-center")}</span><span>{i18nText("dagWorkbench.attempts", {}, "task-center")}</span><span>{i18nText("dagWorkbench.duration", {}, "task-center")}</span><span>{i18nText("dagWorkbench.outputs", {}, "task-center")}</span></div>{visible.map(({ node, task }, index) => <Tooltip key={task?.id || node.definition.key}><TooltipTrigger asChild><button className="omni-table-row dag-task-table-row" type="button" onClick={() => onSelect(node.definition.key, task?.id)}><span>{index + 1}</span><span><strong>{taskTemplateDisplayName(node.definition)}</strong></span><span><StatusBadge value={task?.status || node.status} /></span><span>{(model.incoming.get(node.definition.key) ?? []).join(", ") || "-"}</span><span>{formatPercent(task?.progress ?? node.progress)}</span><span>{task?.current_attempt ?? node.attemptCount}</span><span>{formatMilliseconds(task ? taskDurationMs(task) : node.durationMs)}</span><span>{(task?.output?.artifact_refs?.length ?? node.artifactCount) + (task?.output?.representation_refs?.length ?? node.representationCount)}</span></button></TooltipTrigger><TooltipContent>{node.definition.task.function_ref}</TooltipContent></Tooltip>)}</div></ListTableViewport><ListPagination total={rows.length} itemCount={visible.length} pageIndex={currentPage} pageSize={pageSize} pageCount={pageCount} loading={false} pageSizeOptions={[pageSize]} onPageChange={onPageChange} onPageSizeChange={() => undefined} /></section>;
}

function DAGRunData({ dag }: { dag: DAGTaskGroupDetail }) {
  return <section className="dag-run-data"><div><h3>{i18nText("dagWorkbench.workflowInput", {}, "task-center")}</h3><CodeViewer value={dag.input ?? {}} label={i18nText("dagWorkbench.workflowInput", {}, "task-center")} /></div><div><h3>{i18nText("dagWorkbench.outputMapping", {}, "task-center")}</h3><CodeViewer value={dag.output_mapping ?? {}} label={i18nText("dagWorkbench.outputMapping", {}, "task-center")} /></div><div><h3>{i18nText("dagWorkbench.result", {}, "task-center")}</h3><CodeViewer value={dag.result ?? {}} label={i18nText("dagWorkbench.result", {}, "task-center")} /></div></section>;
}

function CodeViewer({ value, label }: { value: unknown; label: string }) {
  return <Suspense fallback={<div className="dag-inspector-loading"><LoaderCircle className="animate-spin" />{i18nText("dagWorkbench.loadingData", {}, "task-center")}</div>}><LazyReadOnlyCodeViewer value={value} label={label} /></Suspense>;
}

function RunInformationMenu({ dag, tasks }: { dag: DAGTaskGroupDetail; tasks: AtomicTask[] }) {
  const copyID = () => void navigator.clipboard?.writeText(dag.id);
  return <DropdownMenu><Tooltip><TooltipTrigger asChild><DropdownMenuTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("dagWorkbench.moreInformation", {}, "task-center")}><MoreHorizontal /></Button></DropdownMenuTrigger></TooltipTrigger><TooltipContent>{i18nText("dagWorkbench.moreInformation", {}, "task-center")}</TooltipContent></Tooltip><DropdownMenuContent align="end" className="dag-run-info-menu"><DropdownMenuLabel>{i18nText("dagWorkbench.moreInformation", {}, "task-center")}</DropdownMenuLabel><div><span>{i18nText("dagWorkbench.runID", {}, "task-center")}</span><strong>{dag.id}</strong></div><div><span>{i18nText("dagWorkbench.project", {}, "task-center")}</span><strong>{dag.project_id}</strong></div><div><span>{i18nText("dagWorkbench.namespace", {}, "task-center")}</span><strong>{dag.namespace}</strong></div><div><span>{i18nText("dagWorkbench.trigger", {}, "task-center")}</span><strong>{dag.trigger_summary.source_name || triggerTypeLabel(dag.trigger_summary.type)} · {formatDateTime(dag.trigger_summary.triggered_at)}</strong></div><div><span>{i18nText("dagWorkbench.runtimeDefinition", {}, "task-center")}</span><strong>{dag.runtime_definition_name} · v{dag.runtime_definition_version}</strong></div><div><span>{i18nText("dagWorkbench.updatedAt", {}, "task-center")}</span><strong>{formatDateTime(latestTaskTime(tasks) || dag.updated_at)}</strong></div><DropdownMenuSeparator /><DropdownMenuItem onSelect={copyID}><Copy />{i18nText("dagWorkbench.copyRunID", {}, "task-center")}</DropdownMenuItem></DropdownMenuContent></DropdownMenu>;
}

function RunMetric({ label, value, tone }: { label: string; value: ReactNode; tone?: "bad" }) { return <div className={`dag-run-metric${tone ? ` is-${tone}` : ""}`}><span>{label}</span><strong>{value}</strong></div>; }
function InspectorField({ label, value }: { label: string; value: ReactNode }) { return <div className="dag-inspector-field"><span>{label}</span><strong>{value}</strong></div>; }
function ToolbarButton({ label, active, onClick, children }: { label: string; active?: boolean; onClick: () => void; children: ReactNode }) { return <Tooltip><TooltipTrigger asChild><Button variant={active ? "secondary" : "ghost"} size="icon-sm" type="button" aria-label={label} onClick={onClick}>{children}</Button></TooltipTrigger><TooltipContent>{label}</TooltipContent></Tooltip>; }
function taskTemplateDisplayName(node: DAGNode) { return getTaskDisplayName({ name: node.task.name || node.key, nameI18n: node.task.name_i18n }); }
function atomicTaskDisplayName(task: AtomicTask | null | undefined) { return task ? getTaskDisplayName({ name: task.name || task.function_ref || "-", nameI18n: task.name_i18n }) : "-"; }

function useDAGLayout(keys: string[], edges: DAGEdge[], direction: DAGLayoutDirection) {
  const [positions, setPositions] = useState<Record<string, { x: number; y: number }>>({});
  const signature = `${direction}:${keys.join("|")}:${edges.map((edge) => `${edge.from_node}>${edge.to_node}`).join("|")}`;
  useEffect(() => {
    const fallback = Object.fromEntries(keys.map((key, index) => [key, fallbackPosition(index, direction)]));
    if (typeof Worker === "undefined" || !keys.length) {
      setPositions(fallback);
      return;
    }
    const worker = new Worker(new URL("./dag-layout.worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = (event: MessageEvent<Record<string, { x: number; y: number }>>) => { setPositions(event.data); worker.terminate(); };
    worker.onerror = () => { setPositions(fallback); worker.terminate(); };
    worker.postMessage({ nodes: keys, edges: edges.map((edge) => ({ id: `${edge.from_node}-${edge.to_node}`, source: edge.from_node, target: edge.to_node })), direction });
    return () => worker.terminate();
  }, [signature]);
  return positions;
}

function fallbackPosition(index: number, direction: DAGLayoutDirection) { const column = index % 4; const row = Math.floor(index / 4); return direction === "RIGHT" ? { x: row * 340, y: column * 168 } : { x: column * 320, y: row * 200 }; }
function parseView(value: string | null): DAGWorkbenchView { return value === "tasks" || value === "timeline" || value === "data" ? value : "graph"; }
function parseInspectorTab(value: string | null): DAGInspectorTab { return value === "events" || value === "logs" || value === "input" || value === "output" || value === "attempts" || value === "artifacts" ? value : "overview"; }
function parseDirection(value: string | null): DAGLayoutDirection { return value === "DOWN" ? "DOWN" : "RIGHT"; }
function updateParams(setter: ReturnType<typeof useSearchParams>[1], updates: Record<string, string | null | undefined>, replace = false) { setter((current) => { const next = new URLSearchParams(current); for (const [key, value] of Object.entries(updates)) { if (value) next.set(key, value); else next.delete(key); } return next; }, { replace }); }
function formatPercent(value?: number) { return `${Math.round(Math.max(0, Math.min(1, value ?? 0)) * 100)}%`; }
function formatMilliseconds(value?: number) { if (value === undefined || !Number.isFinite(value)) return "-"; if (value < 1000) return `${Math.round(value)} ms`; const seconds = value / 1000; if (seconds < 60) return `${seconds.toFixed(seconds < 10 ? 1 : 0)} s`; const minutes = Math.floor(seconds / 60); return `${minutes} m ${Math.round(seconds % 60)} s`; }
function earliestTaskTime(tasks: AtomicTask[]) { return tasks.map((task) => task.started_at || task.created_at).filter(Boolean).sort()[0]; }
function latestTaskTime(tasks: AtomicTask[]) { const values = tasks.map((task) => task.completed_at || task.updated_at).filter(Boolean).sort(); return values[values.length - 1]; }
function dagDurationMs(tasks: AtomicTask[]) { const start = earliestTaskTime(tasks); if (!start) return undefined; const terminal = tasks.length > 0 && tasks.every((task) => ["SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"].includes(task.status)); const end = terminal ? latestTaskTime(tasks) : new Date().toISOString(); return Math.max(0, Date.parse(end || start) - Date.parse(start)); }
function statusColor(status: AtomicTaskStatus) { if (status === "SUCCESS") return "var(--good)"; if (["FAILED", "TIMEOUT"].includes(status)) return "var(--bad)"; if (activeStatuses.has(status)) return "var(--accent)"; return "var(--muted)"; }
function statusIcon(status: AtomicTaskStatus) { const props = { "aria-hidden": true } as const; if (status === "SUCCESS") return <CheckCircle2 {...props} />; if (status === "FAILED") return <XCircle {...props} />; if (status === "TIMEOUT") return <Clock3 {...props} />; if (status === "CANCELED") return <Ban {...props} />; if (status === "SKIPPED") return <SkipForward {...props} />; if (status === "BLOCKED") return <PauseCircle {...props} />; if (status === "READY") return <CircleDot {...props} />; if (status === "RUNNING") return <LoaderCircle className="animate-spin" {...props} />; if (status === "RETRYING") return <RotateCw {...props} />; if (status === "CANCEL_REQUESTED") return <Hourglass {...props} />; return <Circle {...props} />; }
function triggerTypeLabel(value: DAGTaskGroupDetail["trigger_summary"]["type"]) { return i18nText(`dagWorkbench.triggerTypes.${value}`, {}, "task-center"); }

const atomicStatusOptions: AtomicTaskStatus[] = ["PENDING", "BLOCKED", "READY", "RUNNING", "RETRYING", "CANCEL_REQUESTED", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT", "SKIPPED"];
