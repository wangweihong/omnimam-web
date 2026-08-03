import { zodResolver } from "@hookform/resolvers/zod";
import {
  Background,
  BackgroundVariant,
  Controls,
  MiniMap,
  Panel,
  ReactFlow,
  addEdge,
  useEdgesState,
  useNodesState,
  type Connection,
  type NodeChange,
  type EdgeChange,
  type ReactFlowInstance,
  type Viewport,
} from "@xyflow/react";
import {
  ArrowLeft,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleDot,
  GitBranch,
  History,
  LoaderCircle,
  Play,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings2,
  ShieldAlert,
  Square,
  Trash2,
  X,
} from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import { createUUID } from "../shared/uuid";

import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { useWorkspaceHeader } from "../components/WorkspaceHeaderContext";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import {
  NodeConfigInspector,
  connectionToCanvasEdge,
  definitionKey,
  flowToGraph,
  graphToFlow,
  validateWorkflowConnection,
  workflowCanvasNodeTypes,
  type WorkflowCanvasEdge,
  type WorkflowCanvasNode,
  type WorkflowNodeOutputPreview,
} from "../components/ui/workflow-canvas";
import {
  create_canvas_run,
  get_canvas,
  get_canvas_run,
  get_canvas_node_run,
  get_node_definition,
  list_canvas_node_runs,
  list_canvas_runs,
  list_canvas_versions,
  list_node_definitions,
  publish_canvas,
  retry_canvas_run,
  update_canvas_draft,
  validate_canvas_draft,
  validate_canvas_run,
  cancel_canvas_run,
  type Canvas,
  type CanvasGraph,
  type CanvasNodeInstance,
  type CanvasNodeRun,
  type CanvasRun,
  type CanvasRunListItem,
  type CanvasVersionListItem,
  type ErrorResponse,
  type NodeDefinition,
  type RunScopeMode,
  type ValidationIssue,
} from "../shared/api/generated/workflow-canvas-client";
import { ApiError } from "../shared/api/client";
import { useRealtime } from "../shared/realtime/realtime-provider";
import { translate as i18nText } from "@/i18n";
import styles from "./CanvasEditor.module.css";

export interface CanvasPermissions {
  canRead: boolean;
  canEdit: boolean;
  canPublish: boolean;
  canRun: boolean;
  canCancel: boolean;
  canRetry: boolean;
}

const canvasText = (key: string, values: Record<string, unknown> = {}) => i18nText(`v17.${key}`, values, "canvas");
const runSchema = () => z.object({
  scopeMode: z.enum(["all", "flows", "only_nodes", "until_nodes", "from_nodes"]),
  flowIds: z.array(z.string()),
  nodeIds: z.array(z.string()),
  reusePolicy: z.enum(["rerun_all", "reuse_valid_outputs", "reuse_required"]),
  failurePolicy: z.enum(["continue_independent_flows", "fail_fast"]),
}).superRefine((value, context) => {
  if (value.scopeMode === "flows" && value.flowIds.length === 0) context.addIssue({ code: "custom", path: ["flowIds"], message: canvasText("flowRequired") });
  if (!["all", "flows"].includes(value.scopeMode) && value.nodeIds.length === 0) context.addIssue({ code: "custom", path: ["nodeIds"], message: canvasText("nodeRequired") });
});

const metadataSchema = () => z.object({
  name: z.string().trim().min(1, canvasText("nameRequired")).max(120, canvasText("nameTooLong")),
  description: z.string().max(1000, canvasText("descriptionTooLong")),
  visibility: z.enum(["PRIVATE", "PROJECT"]),
});

type RunFormValues = z.infer<ReturnType<typeof runSchema>>;
type MetadataFormValues = z.infer<ReturnType<typeof metadataSchema>>;
type SaveState = "saved" | "dirty" | "saving" | "conflict";

const EMPTY_GRAPH: CanvasGraph = { nodes: [], edges: [], flows: [], groups: [], viewport: {} };

export function CanvasEditor({ permissions }: { permissions: CanvasPermissions }) {
  const { canvasId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const { subscribe } = useRealtime();
  const [canvas, setCanvas] = useState<Canvas | null>(null);
  const [definitions, setDefinitions] = useState(new Map<string, NodeDefinition>());
  const [nodes, setNodes, baseOnNodesChange] = useNodesState<WorkflowCanvasNode>([]);
  const [edges, setEdges, baseOnEdgesChange] = useEdgesState<WorkflowCanvasEdge>([]);
  const [viewport, setViewport] = useState<Viewport>({ x: 0, y: 0, zoom: 1 });
  const [flowInstance, setFlowInstance] = useState<ReactFlowInstance<WorkflowCanvasNode, WorkflowCanvasEdge> | null>(null);
  const [selectedNodeId, setSelectedNodeId] = useState("");
  const [nodeRuns, setNodeRuns] = useState(new Map<string, CanvasNodeRun>());
  const [nodeOutputs, setNodeOutputs] = useState(new Map<string, WorkflowNodeOutputPreview[]>());
  const [runs, setRuns] = useState<CanvasRunListItem[]>([]);
  const [versions, setVersions] = useState<CanvasVersionListItem[]>([]);
  const [activeRun, setActiveRun] = useState<CanvasRun | null>(null);
  const [validationIssues, setValidationIssues] = useState<ValidationIssue[]>([]);
  const [saveState, setSaveState] = useState<SaveState>("saved");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState<unknown>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [paletteSearch, setPaletteSearch] = useState("");
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [inspectorOpen, setInspectorOpen] = useState(false);
  const [toolbarExpanded, setToolbarExpanded] = useState(false);
  const [inspectorTab, setInspectorTab] = useState("node");
  const [runDialogOpen, setRunDialogOpen] = useState(false);
  const [metadataOpen, setMetadataOpen] = useState(false);
  const [publishConfirm, setPublishConfirm] = useState(false);
  const [cancelConfirm, setCancelConfirm] = useState(false);
  const [retryConfirm, setRetryConfirm] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const changeVersion = useRef(0);
  const saveInFlight = useRef(false);
  const eventRefreshTimer = useRef<number | null>(null);
  const activeRunIdRef = useRef("");
  const graphRef = useRef<CanvasGraph>(EMPTY_GRAPH);

  const runForm = useForm<RunFormValues>({
    resolver: zodResolver(runSchema()),
    defaultValues: { scopeMode: "all", flowIds: [], nodeIds: [], reusePolicy: "reuse_valid_outputs", failurePolicy: "continue_independent_flows" },
  });
  const metadataForm = useForm<MetadataFormValues>({
    resolver: zodResolver(metadataSchema()),
    defaultValues: { name: "", description: "", visibility: "PRIVATE" },
  });
  const watchedScope = runForm.watch("scopeMode");

  const markDirty = useCallback(() => {
    changeVersion.current += 1;
    setSaveState((state) => state === "conflict" ? state : "dirty");
  }, []);

  const openNodeRun = useCallback((nodeId: string, mode: RunScopeMode) => {
    runForm.reset({
      scopeMode: mode,
      flowIds: [],
      nodeIds: [nodeId],
      reusePolicy: "reuse_valid_outputs",
      failurePolicy: "continue_independent_flows",
    });
    setDialogError(null);
    setRunDialogOpen(true);
  }, [runForm]);

  const openInspector = useCallback((nodeId: string) => {
    setSelectedNodeId(nodeId);
    setInspectorOpen(true);
    if (isCompactCanvas()) setPaletteOpen(false);
    setInspectorTab("node");
  }, []);

  const updateNodeConfig = useCallback((nodeId: string, config: Record<string, unknown>) => {
    setNodes((current) => current.map((node) => node.id === nodeId
      ? { ...node, data: { ...node.data, instance: { ...node.data.instance, config } } }
      : node));
    markDirty();
  }, [markDirty, setNodes]);

  useEffect(() => {
    const media = window.matchMedia("(max-width: 820px)");
    const sync = (event: MediaQueryListEvent | MediaQueryList) => {
      if (event.matches) {
        setPaletteOpen(false);
        setInspectorOpen(false);
      }
    };
    sync(media);
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const loadRuns = useCallback(async (selectRunId?: string) => {
    if (!canvasId || !permissions.canRead) return;
    const response = unwrap(await list_canvas_runs({ canvas_id: canvasId, page_num: 0, page_size: 20, sort_field: "created_at", sort_order: "desc" }));
    setRuns(response.items);
    const nextActiveId = selectRunId || activeRunIdRef.current || response.items[0]?.canvas_run_id;
    if (!nextActiveId) {
      activeRunIdRef.current = "";
      setActiveRun(null);
      setNodeRuns(new Map());
      return;
    }
    const detail = unwrap(await get_canvas_run({ canvas_run_id: nextActiveId }));
    activeRunIdRef.current = detail.canvas_run_id;
    setActiveRun(detail);
    const nodeResponse = unwrap(await list_canvas_node_runs({ canvas_run_id: detail.canvas_run_id, page_num: 0, page_size: 200 }));
    setNodeRuns(new Map(nodeResponse.items.map((item) => [item.node_id, item])));
  }, [canvasId, permissions.canRead]);

  const load = useCallback(async () => {
    if (!permissions.canRead || !canvasId) return;
    setLoading(true);
    activeRunIdRef.current = "";
    setError(null);
    try {
      const [canvasResponse, catalogResponse, versionResponse] = await Promise.all([
        get_canvas({ canvas_id: canvasId }).then(unwrap),
        list_node_definitions({ page_num: 0, page_size: 200, include_deprecated: false, sort_field: "category", sort_order: "asc" }).then(unwrap),
        list_canvas_versions({ canvas_id: canvasId, page_num: 0, page_size: 50, sort_field: "published_at", sort_order: "desc" }).then(unwrap),
      ]);
      const graph = canvasResponse.draft_graph || EMPTY_GRAPH;
      const definitionRefs = new Map<string, { nodeType: string; version: string }>();
      catalogResponse.items.forEach((item) => definitionRefs.set(definitionKey(item.node_type, item.definition_version), { nodeType: item.node_type, version: item.definition_version }));
      graph.nodes.forEach((node) => definitionRefs.set(definitionKey(node.node_type, node.definition_version), { nodeType: node.node_type, version: node.definition_version }));
      const fullDefinitions = await Promise.all([...definitionRefs.values()].map((item) => get_node_definition({ node_type: item.nodeType, definition_version: item.version }).then(unwrap)));
      const definitionMap = new Map(fullDefinitions.map((definition) => [definitionKey(definition.node_type, definition.definition_version), definition]));
      graphRef.current = graph;
      setCanvas(canvasResponse);
      setDefinitions(definitionMap);
      setVersions(versionResponse.items);
      const savedViewport = parseViewport(graph.viewport);
      setViewport(savedViewport);
      const flow = graphToFlow(graph, definitionMap, { canEdit: permissions.canEdit, canRun: permissions.canRun, onRun: openNodeRun, onOpenInspector: openInspector, onConfigChange: updateNodeConfig });
      setNodes(flow.nodes);
      setEdges(flow.edges);
      setSaveState("saved");
      changeVersion.current = 0;
      metadataForm.reset({ name: canvasResponse.name, description: canvasResponse.description, visibility: canvasResponse.visibility });
      await loadRuns();
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }, [canvasId, loadRuns, metadataForm, openInspector, openNodeRun, permissions.canEdit, permissions.canRead, permissions.canRun, setEdges, setNodes, updateNodeConfig]);

  useEffect(() => { void load(); }, [load]);

  const saveDraft = useCallback(async (showToast = false) => {
    if (!canvas || !permissions.canEdit || saveInFlight.current || saveState === "conflict") return canvas;
    const capturedVersion = changeVersion.current;
    saveInFlight.current = true;
    setSaveState("saving");
    try {
      const draftGraph = flowToGraph(nodes, edges, graphRef.current, viewport);
      const updated = unwrap(await update_canvas_draft(
        { canvas_id: canvas.canvas_id },
        { expected_draft_revision: canvas.draft_revision, draft_graph: draftGraph },
      ));
      graphRef.current = updated.draft_graph;
      setCanvas(updated);
      if (capturedVersion === changeVersion.current) setSaveState("saved");
      else setSaveState("dirty");
      if (showToast) toast.success(canvasText("draftSaved"), `revision ${updated.draft_revision}`);
      return updated;
    } catch (nextError) {
      if (nextError instanceof ApiError && String(nextError.code).includes("REVISION_CONFLICT")) {
        setSaveState("conflict");
      } else {
        setSaveState("dirty");
      }
      if (showToast) toast.error(canvasText("saveFailed"), nextError);
      throw nextError;
    } finally {
      saveInFlight.current = false;
    }
  }, [canvas, edges, nodes, permissions.canEdit, saveState, toast, viewport]);

  useEffect(() => {
    if (saveState !== "dirty" || !permissions.canEdit) return undefined;
    const timer = window.setTimeout(() => { void saveDraft(false).catch(() => undefined); }, 1200);
    return () => window.clearTimeout(timer);
  }, [permissions.canEdit, saveDraft, saveState]);

  useEffect(() => {
    setNodes((current) => current.map((node) => ({
      ...node,
      data: {
        ...node.data,
        definition: definitions.get(definitionKey(node.data.instance.node_type, node.data.instance.definition_version)),
        run: nodeRuns.get(node.id),
        outputs: nodeOutputs.get(node.id),
        canEdit: permissions.canEdit,
        canRun: permissions.canRun,
        onRun: openNodeRun,
        onOpenInspector: openInspector,
        onConfigChange: updateNodeConfig,
      },
    })));
  }, [definitions, nodeOutputs, nodeRuns, openInspector, openNodeRun, permissions.canEdit, permissions.canRun, setNodes, updateNodeConfig]);

  useEffect(() => {
    const selectedRun = nodeRuns.get(selectedNodeId);
    if (!selectedRun) return;
    let cancelled = false;
    void get_canvas_node_run({ canvas_node_run_id: selectedRun.canvas_node_run_id }).then(unwrap).then((detail) => {
      if (cancelled) return;
      setNodeOutputs((current) => new Map(current).set(selectedNodeId, detail.output_bindings.map((output) => ({
        artifactId: output.artifact_id || undefined,
        name: output.artifact?.name,
        mediaType: output.artifact?.media_type,
        previewRef: output.artifact?.preview_ref,
        status: output.availability_status,
      }))));
    }).catch(() => undefined);
    return () => { cancelled = true; };
  }, [nodeRuns, selectedNodeId]);

  useEffect(() => subscribe((event) => {
    if (!event.event_type.startsWith("canvas.")) return;
    const payload = event.payload as { canvas_id?: string | null; canvas_run_id?: string };
    if (payload.canvas_id !== canvasId && payload.canvas_run_id !== activeRun?.canvas_run_id) return;
    if (eventRefreshTimer.current) window.clearTimeout(eventRefreshTimer.current);
    eventRefreshTimer.current = window.setTimeout(() => { void loadRuns(payload.canvas_run_id).catch(() => undefined); }, 250);
  }), [activeRun?.canvas_run_id, canvasId, loadRuns, subscribe]);

  const workspaceHeader = useMemo(() => ({
    title: canvas ? `${canvasText("canvas")} / ${canvas.name}` : canvasText("canvas"),
    status: canvas ? `Draft r${canvas.draft_revision} · v${canvas.latest_version}` : undefined,
    layoutMode: "canvas" as const,
    fullscreenAvailable: true,
  }), [canvas]);
  useWorkspaceHeader(workspaceHeader);

  const selectedNode = nodes.find((node) => node.id === selectedNodeId);
  const selectedDefinition = selectedNode?.data.definition;
  const filteredDefinitions = [...definitions.values()].filter((definition) => {
    const keyword = paletteSearch.trim().toLowerCase();
    return !keyword || `${definition.title} ${definition.node_type} ${definition.category}`.toLowerCase().includes(keyword);
  });
  const catalog = groupDefinitions(filteredDefinitions);

  const onNodesChange = useCallback((changes: NodeChange<WorkflowCanvasNode>[]) => {
    baseOnNodesChange(changes);
    if (changes.some((change) => ["add", "remove", "replace", "position"].includes(change.type))) markDirty();
  }, [baseOnNodesChange, markDirty]);

  const onEdgesChange = useCallback((changes: EdgeChange<WorkflowCanvasEdge>[]) => {
    baseOnEdgesChange(changes);
    if (changes.some((change) => ["add", "remove", "replace"].includes(change.type))) markDirty();
  }, [baseOnEdgesChange, markDirty]);

  const isValidConnection = useCallback((connection: Connection | WorkflowCanvasEdge) => {
    if (!("source" in connection)) return false;
    return validateWorkflowConnection(connection as Connection, nodes, edges).valid;
  }, [edges, nodes]);

  const onConnect = useCallback((connection: Connection) => {
    const result = validateWorkflowConnection(connection, nodes, edges);
    const connectionType = result.connectionType;
    if (!result.valid || !connectionType) {
      setConnectionError(result.reason || canvasText("connectionFailed"));
      return;
    }
    setConnectionError("");
    setEdges((current) => addEdge(connectionToCanvasEdge(connection, connectionType), current));
    markDirty();
  }, [edges, markDirty, nodes, setEdges]);

  function addDefinition(definition: NodeDefinition, position?: { x: number; y: number }) {
    if (!permissions.canEdit) return;
    const nodeId = `node-${createUUID()}`;
    const canvasPosition = position || flowInstance?.screenToFlowPosition({ x: window.innerWidth / 2, y: window.innerHeight / 2 }) || { x: 120, y: 120 };
    const instance: CanvasNodeInstance = {
      node_id: nodeId,
      node_type: definition.node_type,
      definition_version: definition.definition_version,
      position: canvasPosition,
      config: defaultConfig(definition),
      literal_inputs: {},
      ui_state: {},
    };
    setNodes((current) => [...current, {
      id: nodeId,
      type: "workflowCanvas",
      position: canvasPosition,
      data: { instance, definition, canEdit: permissions.canEdit, canRun: permissions.canRun, onRun: openNodeRun, onOpenInspector: openInspector, onConfigChange: updateNodeConfig },
      selected: true,
    }]);
    setSelectedNodeId(nodeId);
    setInspectorOpen(true);
    if (isCompactCanvas()) setPaletteOpen(false);
    setInspectorTab("node");
    markDirty();
  }

  function onDrop(event: React.DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const key = event.dataTransfer.getData("application/x-omnimam-node-definition");
    const definition = definitions.get(key);
    if (!definition || !flowInstance) return;
    addDefinition(definition, flowInstance.screenToFlowPosition({ x: event.clientX, y: event.clientY }));
  }

  async function validateDraft(showSuccess = true) {
    if (!canvas) return false;
    setBusy("validate");
    setError(null);
    try {
      const current = saveState === "saved" ? canvas : await saveDraft(false);
      if (!current) return false;
      const result = unwrap(await validate_canvas_draft({ canvas_id: canvas.canvas_id }, { expected_draft_revision: current.draft_revision }));
      setValidationIssues(result.issues);
      setInspectorOpen(true);
      setInspectorTab("validation");
      if (result.valid && showSuccess) toast.success(canvasText("validationPassed"), canvasText("validationPassedDetail", { nodes: result.node_count, edges: result.edge_count }));
      if (!result.valid) toast.warning(canvasText("validationFailed"), canvasText("validationFailedDetail", { count: result.issues.filter((issue) => issue.severity === "error").length }));
      return result.valid;
    } catch (nextError) {
      setError(nextError);
      return false;
    } finally {
      setBusy("");
    }
  }

  async function publish() {
    if (!canvas) return;
    setBusy("publish");
    setDialogError(null);
    try {
      const current = saveState === "saved" ? canvas : await saveDraft(false);
      if (!current) return;
      const validation = unwrap(await validate_canvas_draft({ canvas_id: canvas.canvas_id }, { expected_draft_revision: current.draft_revision }));
      setValidationIssues(validation.issues);
      if (!validation.valid) {
        setInspectorOpen(true);
        setInspectorTab("validation");
        setPublishConfirm(false);
        return;
      }
      const version = unwrap(await publish_canvas({ canvas_id: canvas.canvas_id }, { expected_draft_revision: current.draft_revision }));
      toast.success(canvasText("versionPublished"), `v${version.version}`);
      setPublishConfirm(false);
      await load();
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy("");
    }
  }

  async function createRun(values: RunFormValues) {
    if (!canvas?.latest_published_version_id) return;
    setBusy("run");
    setDialogError(null);
    const scope = {
      mode: values.scopeMode,
      flow_ids: values.scopeMode === "flows" ? values.flowIds : undefined,
      node_ids: values.scopeMode !== "all" && values.scopeMode !== "flows" ? values.nodeIds : undefined,
    } as const;
    const runPolicy = { reuse_policy: values.reusePolicy, failure_policy: values.failurePolicy };
    try {
      const validation = unwrap(await validate_canvas_run(
        { canvas_version_id: canvas.latest_published_version_id },
        { scope, run_policy: runPolicy, runtime_inputs: {} },
      ));
      if (!validation.valid) {
        setValidationIssues(validation.issues);
        throw new Error(validation.issues.map((issue) => issue.message).join("；"));
      }
      const run = unwrap(await create_canvas_run({
        canvas_version_id: canvas.latest_published_version_id,
        idempotency_key: createUUID(),
        scope,
        run_policy: runPolicy,
        runtime_inputs: {},
      }));
      setRunDialogOpen(false);
      setInspectorOpen(true);
      setInspectorTab("runs");
      toast.success(canvasText("runCreated"), canvasText("runCreatedDetail", { version: run.canvas_version?.version ?? canvas.latest_version }));
      await loadRuns(run.canvas_run_id);
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy("");
    }
  }

  async function cancelRun() {
    if (!activeRun) return;
    setBusy("cancel");
    setDialogError(null);
    try {
      const run = unwrap(await cancel_canvas_run({ canvas_run_id: activeRun.canvas_run_id }, { reason: "user_requested" }));
      setActiveRun(run);
      setCancelConfirm(false);
      toast.success(canvasText("cancelRequested"), run.canvas_run_id);
      await loadRuns(run.canvas_run_id);
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy("");
    }
  }

  async function retryFailed() {
    if (!activeRun) return;
    setBusy("retry");
    setDialogError(null);
    try {
      const run = unwrap(await retry_canvas_run({ canvas_run_id: activeRun.canvas_run_id }, {
        idempotency_key: createUUID(),
        intent: "retry_failed",
        reuse_policy: "reuse_valid_outputs",
      }));
      setRetryConfirm(false);
      toast.success(canvasText("retryCreated"), run.canvas_run_id);
      await loadRuns(run.canvas_run_id);
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy("");
    }
  }

  async function saveMetadata(values: MetadataFormValues) {
    if (!canvas) return;
    setBusy("metadata");
    setDialogError(null);
    try {
      const current = saveState === "saved" ? canvas : await saveDraft(false);
      if (!current) return;
      const updated = unwrap(await update_canvas_draft({ canvas_id: canvas.canvas_id }, {
        expected_draft_revision: current.draft_revision,
        name: values.name,
        description: values.description,
        visibility: values.visibility,
      }));
      setCanvas(updated);
      setMetadataOpen(false);
      toast.success(canvasText("metadataUpdated"));
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy("");
    }
  }

  if (!permissions.canRead) return <ApiErrorView error={new Error(canvasText("noReadPermission"))} title={canvasText("cannotAccess")} />;
  if (loading) return <div className={styles.loading}><LoaderCircle className="spin" />{canvasText("loading")}</div>;
  if (!canvas) return <ApiErrorView error={error || new Error(canvasText("notFound"))} title={canvasText("cannotOpen")} />;

  return (
    <section className={styles.root}>
      <main className={styles.stage} onDrop={onDrop} onDragOver={(event) => { event.preventDefault(); event.dataTransfer.dropEffect = "copy"; }}>
        <ReactFlow<WorkflowCanvasNode, WorkflowCanvasEdge>
          className="omnimam-canvas-flow"
          nodes={nodes}
          edges={edges}
          nodeTypes={workflowCanvasNodeTypes}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          isValidConnection={isValidConnection}
          onInit={setFlowInstance}
          onSelectionChange={({ nodes: selected }) => {
            const id = selected.length === 1 ? selected[0].id : "";
            setSelectedNodeId(id);
          }}
          onMoveEnd={(event, nextViewport) => { setViewport(nextViewport); if (event) markDirty(); }}
          defaultViewport={viewport}
          nodesDraggable={permissions.canEdit}
          nodesConnectable={permissions.canEdit}
          edgesReconnectable={permissions.canEdit}
          elementsSelectable
          selectionOnDrag
          panOnScroll
          minZoom={0.08}
          maxZoom={2.5}
          deleteKeyCode={permissions.canEdit ? ["Backspace", "Delete"] : null}
          fitView={!Object.keys(graphRef.current.viewport || {}).length}
          fitViewOptions={{ padding: 0.2 }}
        >
          <Background variant={BackgroundVariant.Dots} gap={24} size={1} />
          <Controls showInteractive={false} position="bottom-left" />
          {nodes.length ? <MiniMap pannable zoomable nodeColor={(node) => runColor(String((node.data as WorkflowCanvasNode["data"]).run?.status || "PENDING"))} /> : null}
          {connectionError ? <Panel position="bottom-center"><div className={styles.connectionError} role="alert">{connectionError}</div></Panel> : null}
        </ReactFlow>
        {!nodes.length && definitions.size ? (
          <div className={styles.emptyState}>
            <CircleDot />
            <strong>{canvasText("emptyCanvasTitle")}</strong>
            <p>{canvasText("emptyCanvasDescription")}</p>
            <Button onClick={() => setToolbarExpanded(true)}><Plus />{canvasText("expandTools")}</Button>
          </div>
        ) : null}
      </main>

      <div className={styles.topbar}>
        <div className={`${styles.studioPanel} ${styles.navigation}`}>
          <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={canvasText("backToList")} onClick={() => navigate("/canvases")}><ArrowLeft /></Button></TooltipTrigger><TooltipContent>{canvasText("backToList")}</TooltipContent></Tooltip>
          <div className={styles.navigationIdentity}>
            <strong>{canvas.name}</strong>
            <span className={styles.technicalId}>Draft r{canvas.draft_revision} · Published v{canvas.latest_version}</span>
          </div>
          <div className={styles.saveState} data-status={saveState} role="status">
            {saveState === "saving" ? <LoaderCircle className="spin" /> : saveState === "saved" ? <CheckCircle2 /> : saveState === "conflict" ? <ShieldAlert /> : <CircleDot />}
            {saveState === "saving" ? canvasText("saving") : saveState === "saved" ? canvasText("draftSaved") : saveState === "conflict" ? canvasText("revisionConflict") : canvasText("unsaved")}
          </div>
        </div>

        <div className={`${styles.studioPanel} ${styles.toolbar}`}>
          <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={canvasText(toolbarExpanded ? "collapseTools" : "expandTools")} onClick={() => setToolbarExpanded((expanded) => !expanded)}>{toolbarExpanded ? <ChevronRight /> : <ChevronLeft />}</Button></TooltipTrigger><TooltipContent>{canvasText(toolbarExpanded ? "collapseTools" : "expandTools")}</TooltipContent></Tooltip>
          {toolbarExpanded ? (
            <div className={styles.toolbarItems}>
              {[...definitions.values()].map((definition) => (
                <Button className="shrink-0" key={definitionKey(definition.node_type, definition.definition_version)} variant="ghost" size="sm" disabled={!permissions.canEdit} onClick={() => addDefinition(definition)}>
                  <CircleDot />{definition.title}
                </Button>
              ))}
              {!definitions.size ? <span>{canvasText("catalogEmptyShort")}</span> : null}
            </div>
          ) : null}
          <div className={styles.toolbarFixed}>
            <Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" variant="ghost" size="sm" aria-label={canvasText("nodeCatalog")} onClick={() => { setInspectorOpen(false); setPaletteOpen((open) => !open); }}><Plus /><span className={styles.toolbarLabel}>{canvasText("nodeCatalog")}</span></Button>
            <Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" variant="ghost" size="sm" aria-label={canvasText("runRecords")} onClick={() => { setPaletteOpen(false); setInspectorTab("runs"); setInspectorOpen(true); }}><History /><span className={styles.toolbarLabel}>{canvasText("runRecords")}</span></Button>
            <Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" variant="ghost" size="sm" aria-label={canvasText("validate")} disabled={busy === "validate"} onClick={() => void validateDraft()}><CheckCircle2 /><span className={styles.toolbarLabel}>{canvasText("validate")}</span></Button>
            <Tooltip><TooltipTrigger asChild><Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" variant="ghost" size="icon-sm" aria-label={canvasText("canvasSettings")} disabled={!permissions.canEdit} onClick={() => { setDialogError(null); setMetadataOpen(true); }}><Settings2 /></Button></TooltipTrigger><TooltipContent>{canvasText("canvasSettings")}</TooltipContent></Tooltip>
            <Tooltip><TooltipTrigger asChild><Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" variant="ghost" size="icon-sm" aria-label={canvasText("save")} disabled={!permissions.canEdit || saveState === "saved" || saveState === "saving" || saveState === "conflict"} onClick={() => void saveDraft(true).catch(() => undefined)}><Save /></Button></TooltipTrigger><TooltipContent>{canvasText("save")}</TooltipContent></Tooltip>
            <Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" variant="outline" size="sm" aria-label={canvasText("publish")} disabled={!permissions.canPublish || busy === "publish" || saveState === "conflict"} onClick={() => { setDialogError(null); setPublishConfirm(true); }}><Send /><span className={styles.toolbarLabel}>{canvasText("publish")}</span></Button>
            <Button className="max-[520px]:w-8 max-[520px]:min-w-8 max-[520px]:px-0" size="sm" aria-label={canvasText("run")} disabled={!permissions.canRun || !canvas.latest_published_version_id} onClick={() => { runForm.reset({ scopeMode: "all", flowIds: [], nodeIds: [], reusePolicy: "reuse_valid_outputs", failurePolicy: "continue_independent_flows" }); setDialogError(null); setRunDialogOpen(true); }}><Play /><span className={styles.toolbarLabel}>{canvasText("run")}</span></Button>
          </div>
        </div>
      </div>

      {saveState === "conflict" ? <div className={styles.conflict} role="alert"><ShieldAlert /><span>{canvasText("conflictMessage")}</span><Button size="sm" variant="outline" onClick={() => void load()}><RefreshCw />{canvasText("reload")}</Button></div> : null}
      {error ? <div className={styles.canvasError}><ApiErrorView error={error} title={canvasText("operationFailed")} /></div> : null}

      {paletteOpen ? (
        <aside className={`${styles.drawer} ${styles.drawerLeft}`}>
          <div className={styles.panelHead}><div className={styles.panelIdentity}><strong>{canvasText("nodeCatalog")}</strong><span>{canvasText("availableDefinitions", { count: definitions.size })}</span></div><Button variant="ghost" size="icon-sm" aria-label={canvasText("closeCatalog")} onClick={() => setPaletteOpen(false)}><X /></Button></div>
          <div className={styles.paletteSearch}><Search /><Input className="pl-[30px]" value={paletteSearch} onChange={(event) => setPaletteSearch(event.target.value)} placeholder={canvasText("searchNode")} aria-label={canvasText("searchNode")} /></div>
          <div className={styles.paletteGroups}>
            {catalog.map(([category, items]) => <section key={category}><h3>{category}</h3>{items.map((definition) => <button key={definitionKey(definition.node_type, definition.definition_version)} type="button" draggable={permissions.canEdit} disabled={!permissions.canEdit} onDragStart={(event) => { event.dataTransfer.effectAllowed = "copy"; event.dataTransfer.setData("application/x-omnimam-node-definition", definitionKey(definition.node_type, definition.definition_version)); }} onClick={() => addDefinition(definition)}><span className={styles.paletteIcon}><CircleDot /></span><div className={styles.paletteItemText}><strong>{definition.title}</strong><small>{definition.node_type} · {definition.node_kind}</small></div><Plus /></button>)}</section>)}
            {!catalog.length ? <div className={styles.drawerEmpty}><strong>{canvasText("catalogEmptyTitle")}</strong><p>{canvasText("catalogEmptyDescription")}</p><Button variant="outline" size="sm" onClick={() => void load()}><RefreshCw />{canvasText("refreshDefinitions")}</Button></div> : null}
          </div>
        </aside>
      ) : null}

      {inspectorOpen ? (
        <aside className={`${styles.drawer} ${styles.drawerRight}`}>
          <div className={styles.drawerHead}><strong>{inspectorTab === "runs" ? canvasText("runHistory") : inspectorTab === "validation" ? canvasText("draftValidation") : selectedDefinition?.title || canvasText("nodeTab")}</strong><Button variant="ghost" size="icon-sm" aria-label={canvasText("closeInspector")} onClick={() => setInspectorOpen(false)}><X /></Button></div>
          <Tabs value={inspectorTab} onValueChange={setInspectorTab}>
            <TabsList variant="line" className={styles.inspectorTabs}>
              <TabsTrigger value="node"><Settings2 />{canvasText("nodeTab")}</TabsTrigger>
              <TabsTrigger value="runs"><History />{canvasText("runsTab")}</TabsTrigger>
              <TabsTrigger value="validation"><CheckCircle2 />{canvasText("validationTab")}</TabsTrigger>
            </TabsList>
              <TabsContent value="node" className={styles.inspectorContent}>
                {selectedNode ? (
                  <>
                    <div className={styles.inspectorTitle}><div className={styles.panelIdentity}><strong>{selectedDefinition?.title || selectedNode.data.instance.node_type}</strong><span className={styles.technicalId}>{selectedNode.id}</span></div><StatusBadge value={selectedNode.data.run?.status || "draft"} /></div>
                    <NodeConfigInspector
                      node={selectedNode.data.instance}
                      definition={selectedDefinition}
                      disabled={!permissions.canEdit}
                      onChange={(config) => {
                        setNodes((current) => current.map((node) => node.id === selectedNode.id ? { ...node, data: { ...node.data, instance: { ...node.data.instance, config } } } : node));
                        markDirty();
                      }}
                    />
                    <div className={styles.inspectorSection}><h3>{canvasText("ports")}</h3>{selectedDefinition?.ports?.map((port) => <div className={styles.portDetail} key={`${port.direction}-${port.key}`}><CircleDot /><div className={styles.detailIdentity}><strong className={styles.technicalId}>{port.label}</strong><span className={styles.technicalId}>{port.direction} · {port.data_type} · {port.cardinality}</span></div>{port.required ? <b className={styles.requiredMark}>*</b> : null}</div>)}</div>
                    {nodeOutputs.get(selectedNode.id)?.length ? <div className={styles.inspectorSection}><h3>{canvasText("runOutputs")}</h3>{nodeOutputs.get(selectedNode.id)?.map((output, index) => <div className={styles.outputItem} key={`${output.artifactId || "value"}-${index}`}>{output.previewRef ? <img src={output.previewRef} alt={output.name || canvasText("nodeOutput")} /> : <CircleDot />}<div className={styles.detailIdentity}><strong>{output.name || output.artifactId || canvasText("outputCount", { count: index + 1 })}</strong><span>{output.mediaType || output.status}</span></div><StatusBadge value={output.status} /></div>)}</div> : null}
                    <div className={styles.inspectorActions}><Button variant="outline" disabled={!permissions.canRun || !canvas.latest_published_version_id} onClick={() => openNodeRun(selectedNode.id, "only_nodes")}><Play />{canvasText("runNode")}</Button><Button variant="danger" disabled={!permissions.canEdit} onClick={() => { setNodes((current) => current.filter((node) => node.id !== selectedNode.id)); setEdges((current) => current.filter((edge) => edge.source !== selectedNode.id && edge.target !== selectedNode.id)); setSelectedNodeId(""); markDirty(); }}><Trash2 />{canvasText("deleteNode")}</Button></div>
                  </>
                ) : <p className={styles.inspectorEmpty}>{canvasText("selectNodeHint")}</p>}
              </TabsContent>
              <TabsContent value="runs" className={styles.inspectorContent}>
                <div className={styles.inspectorTitle}><div className={styles.panelIdentity}><strong>{canvasText("runHistory")}</strong><span>{canvasText("fixedVersionScope")}</span></div><Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={canvasText("refreshRuns")} onClick={() => void loadRuns()}><RefreshCw /></Button></TooltipTrigger><TooltipContent>{canvasText("refreshRuns")}</TooltipContent></Tooltip></div>
                {activeRun ? <div className={styles.activeRun}><div className={styles.activeRunSummary}><StatusBadge value={activeRun.status} /><span>v{activeRun.canvas_version?.version ?? "—"}</span><span>{scopeLabel(activeRun.scope.mode)}</span></div><div className={styles.runProgress}><i className={styles.progressFill} style={{ width: `${Math.round(activeRun.progress * 100)}%` }} /></div><small>{Math.round(activeRun.progress * 100)}% · {canvasText("nodeProgress", { completed: activeRun.summary.completed, total: activeRun.summary.total })}</small>{permissions.canCancel && ["PENDING", "RUNNING"].includes(activeRun.status) ? <Button variant="danger" size="sm" onClick={() => { setDialogError(null); setCancelConfirm(true); }}><Square />{canvasText("cancelRun")}</Button> : null}{permissions.canRetry && ["FAILED", "PARTIAL_SUCCESS", "CANCELED", "TIMEOUT"].includes(activeRun.status) ? <Button variant="outline" size="sm" onClick={() => { setDialogError(null); setRetryConfirm(true); }}><RefreshCw />{canvasText("retryFailed")}</Button> : null}</div> : null}
                <div className={styles.runList}>{runs.map((run, index) => <button type="button" data-active={run.canvas_run_id === activeRun?.canvas_run_id ? "true" : "false"} key={run.canvas_run_id} onClick={() => void loadRuns(run.canvas_run_id)}><span>{index + 1}</span><div className={styles.runIdentity}><strong>v{run.canvas_version?.version ?? "—"} · {scopeLabel(run.canvas_version ? activeRun?.scope.mode : undefined)}</strong><small>{new Date(run.created_at).toLocaleString()}</small></div><StatusBadge value={run.status} /><b>{Math.round(run.progress * 100)}%</b></button>)}</div>
                {!runs.length ? <p className={styles.inspectorEmpty}>{canvasText("noRuns")}</p> : null}
              </TabsContent>
              <TabsContent value="validation" className={styles.inspectorContent}>
                <div className={styles.inspectorTitle}><div className={styles.panelIdentity}><strong>{canvasText("draftValidation")}</strong><span>{validationIssues.length ? canvasText("issueCount", { count: validationIssues.length }) : canvasText("notValidated")}</span></div><Button variant="outline" size="sm" disabled={busy === "validate"} onClick={() => void validateDraft()}><CheckCircle2 />{canvasText("validate")}</Button></div>
                <div className={styles.validationList}>{validationIssues.map((issue, index) => <button type="button" key={`${issue.code}-${index}`} onClick={() => { if (issue.node_id) { setSelectedNodeId(issue.node_id); setInspectorTab("node"); flowInstance?.fitView({ nodes: [{ id: issue.node_id }], padding: 0.5, duration: 300 }); } }}><span className={styles.validationSeverity} data-severity={issue.severity}>{issue.severity === "error" ? <ShieldAlert /> : <CircleDot />}</span><div className={styles.validationDetail}><strong className={styles.technicalId}>{issue.code}</strong><p>{issue.message}</p><small className={styles.technicalId}>{[issue.node_id, issue.port_key, issue.edge_id].filter(Boolean).join(" · ")}</small></div></button>)}</div>
                {!validationIssues.length ? <p className={styles.inspectorEmpty}>{canvasText("validationHint")}</p> : null}
              </TabsContent>
            </Tabs>
          </aside>
        ) : null}

      <Dialog open={runDialogOpen} onOpenChange={(open) => !busy && setRunDialogOpen(open)}>
        <DialogContent variant="panel" className="overflow-hidden" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{canvasText("createRun")}</DialogTitle></DialogHeader>
          <form className="workflow-dialog-form" onSubmit={runForm.handleSubmit(createRun)}>
            <div className="workflow-run-version"><GitBranch /><div><strong>{canvasText("fixedVersion", { version: canvas.latest_version })}</strong><span>{canvas.latest_published_version_id || canvasText("unpublished")}</span></div></div>
            <div className="workflow-form-grid">
              <div><Label>{canvasText("runScope")}<span className="required-mark" aria-hidden="true">*</span></Label><Select value={watchedScope} onValueChange={(value) => runForm.setValue("scopeMode", value as RunFormValues["scopeMode"])}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">{canvasText("allFlows")}</SelectItem><SelectItem value="flows">{canvasText("selectedFlows")}</SelectItem><SelectItem value="only_nodes">{canvasText("onlyNodes")}</SelectItem><SelectItem value="until_nodes">{canvasText("untilNodes")}</SelectItem><SelectItem value="from_nodes">{canvasText("fromNodes")}</SelectItem></SelectContent></Select></div>
              <div><Label>{canvasText("resultReuse")}<span className="required-mark" aria-hidden="true">*</span></Label><Select value={runForm.watch("reusePolicy")} onValueChange={(value) => runForm.setValue("reusePolicy", value as RunFormValues["reusePolicy"])}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="reuse_valid_outputs">{canvasText("reuseValid")}</SelectItem><SelectItem value="rerun_all">{canvasText("rerunAll")}</SelectItem><SelectItem value="reuse_required">{canvasText("reuseRequired")}</SelectItem></SelectContent></Select></div>
              <div className="full"><Label>{canvasText("failurePolicy")}<span className="required-mark" aria-hidden="true">*</span></Label><Select value={runForm.watch("failurePolicy")} onValueChange={(value) => runForm.setValue("failurePolicy", value as RunFormValues["failurePolicy"])}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="continue_independent_flows">{canvasText("continueIndependent")}</SelectItem><SelectItem value="fail_fast">{canvasText("failFast")}</SelectItem></SelectContent></Select></div>
            </div>
            {watchedScope === "flows" ? <div className="workflow-run-targets"><Label>{canvasText("selectFlows")}<span className="required-mark" aria-hidden="true">*</span></Label>{graphRef.current.flows.map((flow) => <label key={flow.flow_id}><Checkbox checked={runForm.watch("flowIds").includes(flow.flow_id)} onCheckedChange={(checked) => toggleArrayValue(runForm, "flowIds", flow.flow_id, Boolean(checked))} /><span>{flow.name}</span><small>{flow.flow_id}</small></label>)}{runForm.formState.errors.flowIds ? <small className="field-error">{runForm.formState.errors.flowIds.message}</small> : null}</div> : null}
            {!["all", "flows"].includes(watchedScope) ? <div className="workflow-run-targets"><Label>{canvasText("targetNodes")}<span className="required-mark" aria-hidden="true">*</span></Label>{nodes.map((node) => <label key={node.id}><Checkbox checked={runForm.watch("nodeIds").includes(node.id)} onCheckedChange={(checked) => toggleArrayValue(runForm, "nodeIds", node.id, Boolean(checked))} /><span>{node.data.definition?.title || node.data.instance.node_type}</span><small>{node.id}</small></label>)}{runForm.formState.errors.nodeIds ? <small className="field-error">{runForm.formState.errors.nodeIds.message}</small> : null}</div> : null}
            {dialogError ? <ApiErrorView error={dialogError} title={canvasText("runCreateFailed")} /> : null}
            <DialogFooter><Button variant="outline" type="button" disabled={busy === "run"} onClick={() => setRunDialogOpen(false)}>{canvasText("cancel")}</Button><Button type="submit" disabled={busy === "run" || !canvas.latest_published_version_id}>{busy === "run" ? <LoaderCircle className="spin" /> : <Play />}{canvasText("createRunAction")}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={metadataOpen} onOpenChange={(open) => !busy && setMetadataOpen(open)}>
        <DialogContent variant="panel" className="overflow-hidden" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{canvasText("canvasSettings")}</DialogTitle></DialogHeader>
          <form className="workflow-dialog-form" onSubmit={metadataForm.handleSubmit(saveMetadata)}>
            <div className="workflow-form-grid"><div><Label htmlFor="canvas-name">{canvasText("name")}<span className="required-mark" aria-hidden="true">*</span></Label><Input id="canvas-name" {...metadataForm.register("name")} aria-invalid={Boolean(metadataForm.formState.errors.name)} />{metadataForm.formState.errors.name ? <small className="field-error">{metadataForm.formState.errors.name.message}</small> : null}</div><div><Label>{canvasText("visibility")}<span className="required-mark" aria-hidden="true">*</span></Label><Select value={metadataForm.watch("visibility")} onValueChange={(value) => metadataForm.setValue("visibility", value as MetadataFormValues["visibility"])}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PRIVATE">{canvasText("private")}</SelectItem><SelectItem value="PROJECT">{canvasText("project")}</SelectItem></SelectContent></Select></div><div className="full"><Label htmlFor="canvas-description">{canvasText("description")}</Label><Textarea id="canvas-description" {...metadataForm.register("description")} />{metadataForm.formState.errors.description ? <small className="field-error">{metadataForm.formState.errors.description.message}</small> : null}</div></div>
            {dialogError ? <ApiErrorView error={dialogError} title={canvasText("updateFailed")} /> : null}
            <DialogFooter><Button variant="outline" type="button" disabled={busy === "metadata"} onClick={() => setMetadataOpen(false)}>{canvasText("cancel")}</Button><Button type="submit" disabled={busy === "metadata"}>{busy === "metadata" ? <LoaderCircle className="spin" /> : <Save />}{canvasText("save")}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {publishConfirm ? <ConfirmDialog title={canvasText("publishImmutable")} description={canvasText("publishDescription", { revision: canvas.draft_revision })} confirmLabel={canvasText("validatePublish")} busy={busy === "publish"} error={dialogError} onCancel={() => setPublishConfirm(false)} onConfirm={publish} /> : null}
      {cancelConfirm ? <ConfirmDialog title={canvasText("cancelAllRun")} description={canvasText("cancelDescription")} confirmLabel={canvasText("cancelRun")} tone="danger" busy={busy === "cancel"} error={dialogError} onCancel={() => setCancelConfirm(false)} onConfirm={cancelRun} /> : null}
      {retryConfirm ? <ConfirmDialog title={canvasText("retryTitle")} description={canvasText("retryDescription")} confirmLabel={canvasText("retryFailed")} busy={busy === "retry"} error={dialogError} onCancel={() => setRetryConfirm(false)} onConfirm={retryFailed} /> : null}
    </section>
  );
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (value && typeof value === "object" && "code" in value && "retryable" in value) {
    const error = value as ErrorResponse;
    throw new Error(error.detail || error.message);
  }
  return value as T;
}

function groupDefinitions(definitions: NodeDefinition[]) {
  const groups = new Map<string, NodeDefinition[]>();
  definitions.forEach((definition) => groups.set(definition.category || canvasText("other"), [...(groups.get(definition.category || canvasText("other")) || []), definition]));
  return [...groups.entries()];
}

function defaultConfig(definition: NodeDefinition) {
  const schema = definition.config_schema as { properties?: Record<string, { default?: unknown }> };
  return Object.fromEntries(Object.entries(schema.properties || {}).filter(([, property]) => property.default !== undefined).map(([key, property]) => [key, property.default]));
}

function parseViewport(value: unknown): Viewport {
  const viewport = value && typeof value === "object" ? value as Record<string, unknown> : {};
  return {
    x: Number.isFinite(Number(viewport.x)) ? Number(viewport.x) : 0,
    y: Number.isFinite(Number(viewport.y)) ? Number(viewport.y) : 0,
    zoom: Number.isFinite(Number(viewport.zoom ?? viewport.scale)) ? Number(viewport.zoom ?? viewport.scale) : 1,
  };
}

function runColor(status: string) {
  if (["SUCCESS", "PARTIAL_SUCCESS", "REUSED"].includes(status)) return "var(--good)";
  if (["FAILED", "TIMEOUT", "CANCELED"].includes(status)) return "var(--bad)";
  if (["RUNNING", "RETRYING"].includes(status)) return "var(--accent)";
  return "var(--muted)";
}

function scopeLabel(mode?: RunScopeMode) {
  return ({ all: canvasText("scopeAll"), flows: canvasText("scopeFlows"), only_nodes: canvasText("scopeNode"), until_nodes: canvasText("scopeUntil"), from_nodes: canvasText("scopeFrom") } as Record<string, string>)[mode || ""] || canvasText("scopeFallback");
}

function toggleArrayValue(form: ReturnType<typeof useForm<RunFormValues>>, field: "flowIds" | "nodeIds", value: string, checked: boolean) {
  const current = form.getValues(field);
  form.setValue(field, checked ? [...new Set([...current, value])] : current.filter((item) => item !== value), { shouldValidate: true });
}

function isCompactCanvas() {
  return typeof window !== "undefined" && window.matchMedia("(max-width: 820px)").matches;
}
