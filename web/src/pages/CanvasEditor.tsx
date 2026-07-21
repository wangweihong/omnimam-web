import { ChangeEvent, DragEvent, MouseEvent, PointerEvent, WheelEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  Archive,
  BoxSelect,
  Brush,
  ChevronLeft,
  ChevronRight,
  Circle,
  CloudLightning,
  Columns2,
  Copy,
  Crop,
  Download,
  Eraser,
  Expand,
  Eye,
  FileJson,
  FileUp,
  Film,
  FolderPlus,
  GitBranch,
  Grid3X3,
  ImageDown,
  ImagePlus,
  Keyboard,
  Library,
  Layers,
  ListTodo,
  MessageSquareText,
  MousePointer2,
  Package,
  PackageOpen,
  Paintbrush,
  Pencil,
  Play,
  RefreshCw,
  Repeat2,
  Redo2,
  RotateCcw,
  Save,
  Search,
  Settings2,
  SkipBack,
  SkipForward,
  Sparkles,
  Square,
  TextCursorInput,
  Trash2,
  Type,
  Undo2,
  Ungroup,
  UploadCloud,
  Workflow,
  Video,
  WandSparkles,
  X
} from "lucide-react";
import {
  assetContentURL,
  canvasAssetDownloadURL,
  assetThumbnailURL,
  exportCanvasWorkflow,
  exportCanvasWorkflowPackage,
  getCanvas,
  importCanvasWorkflow,
  importCanvasWorkflowPackage,
  listAssets,
  registerCanvasOutput,
  runCanvas,
  runCanvasNode,
  saveCanvas,
  uploadAsset,
  type AssetRecord,
  type CanvasConnection,
  type CanvasDetail,
  type CanvasNode,
  type CanvasNodeType,
  type CanvasViewport,
  type CanvasWorkflowPayload
} from "@omnimam/shared";
import { ApiErrorView } from "../components/ApiErrorView";
import { useWorkspaceHeader } from "../components/WorkspaceHeaderContext";

import { translate as i18nText } from "@/i18n";

type DragState =
  | { type: "pan"; sx: number; sy: number; start: CanvasViewport }
  | { type: "node"; id: string; sx: number; sy: number; start: CanvasNode[]; cloned?: boolean }
  | { type: "resize"; id: string; sx: number; sy: number; start: CanvasNode }
  | { type: "select"; sx: number; sy: number; x: number; y: number }
  | { type: "link"; from: string; originKind: "in" | "out" }
  | { type: "minimap"; sx: number; sy: number }
  | { type: "knife"; last: { x: number; y: number }; trail: { x: number; y: number }[] };

type PointerLike = {
  clientX: number;
  clientY: number;
  target: EventTarget | null;
};

type HistoryState = {
  nodes: CanvasNode[];
  connections: CanvasConnection[];
  viewport: CanvasViewport;
};

type NodeMenuState = {
  node: CanvasNode;
  x: number;
  y: number;
  kind: "node" | "output" | "image" | "link";
};

type OutputPreviewState = {
  node: CanvasNode;
  index: number;
};

type ImageEditorState = {
  node: CanvasNode;
  mode: ImageEditMode;
};

type ImageEditMode = "preview" | "crop" | "outpaint" | "mask" | "brush" | "grid";

type PromptTemplate = {
  id: string;
  categoryKey: string;
  titleKey: string;
  text: string;
};

type LinkMenuState = {
  originId: string;
  originKind: "in" | "out";
  x: number;
  y: number;
  point: { x: number; y: number };
};

const DEFAULT_VIEWPORT: CanvasViewport = { x: 120, y: 96, scale: 1 };
const HISTORY_MAX = 40;
const NODE_TYPES: CanvasNodeType[] = [
  "image",
  "prompt",
  "loop",
  "llm",
  "generator",
  "msgen",
  "video",
  "rh",
  "comfy",
  "ltxDirector",
  "output",
  "group",
  "promptGroup",
  "smart-image",
  "smart-prompt",
  "smart-loop",
  "smart-group"
];
const NODE_SIZE: Record<string, { w: number; h: number }> = {
  image: { w: 220, h: 170 },
  prompt: { w: 260, h: 170 },
  loop: { w: 220, h: 140 },
  llm: { w: 280, h: 180 },
  generator: { w: 260, h: 170 },
  msgen: { w: 260, h: 170 },
  video: { w: 260, h: 170 },
  rh: { w: 280, h: 190 },
  comfy: { w: 280, h: 190 },
  ltxDirector: { w: 300, h: 210 },
  output: { w: 220, h: 140 },
  group: { w: 320, h: 220 },
  promptGroup: { w: 320, h: 180 },
  "smart-image": { w: 220, h: 170 },
  "smart-prompt": { w: 280, h: 180 },
  "smart-loop": { w: 252, h: 150 },
  "smart-group": { w: 340, h: 220 }
};
const PROMPT_TEMPLATES: PromptTemplate[] = [
  {
    id: "portrait",
    categoryKey: "templates.categories.photography",
    titleKey: "templates.portrait",
    text: "clean portrait, natural light, detailed texture, controlled background, commercial photography"
  },
  {
    id: "ideogram4",
    categoryKey: "templates.categories.textToImage",
    titleKey: "templates.ideogramPoster",
    text: "bold editorial poster, crisp typography, centered subject, high contrast, refined layout"
  },
  {
    id: "video-story",
    categoryKey: "templates.categories.video",
    titleKey: "templates.videoStoryboard",
    text: "cinematic camera move, consistent character, clear scene transition, realistic lighting, 5 second shot"
  },
  {
    id: "asset-tagging",
    categoryKey: "templates.categories.asset",
    titleKey: "templates.assetTagging",
    text: "analyze media content and produce concise tags for subject, style, usage, quality, and risk"
  }
];

const ENGINES = ["api", "volcengine", "modelscope", "comfy", "runninghub"];
const RATIOS = ["source", "1:1", "4:3", "3:4", "16:9", "9:16", "21:9", "custom"];
const GENERATOR_TYPES = new Set(["generator", "msgen", "video", "rh", "comfy", "ltxDirector"]);
const MEDIA_OUTPUT_TYPES = new Set(["generator", "msgen", "video", "rh", "comfy", "ltxDirector"]);
const UPSTREAM_NODE_TYPES: CanvasNodeType[] = ["image", "prompt", "loop", "group", "promptGroup", "llm"];
const DOWNSTREAM_NODE_TYPES: CanvasNodeType[] = ["output", "generator", "msgen", "comfy", "rh", "ltxDirector", "video", "llm"];

function uid(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 9)}`;
}

function asNodes(value: unknown): CanvasNode[] {
  return Array.isArray(value) ? (value as CanvasNode[]) : [];
}

function asConnections(value: unknown): CanvasConnection[] {
  return Array.isArray(value) ? (value as CanvasConnection[]) : [];
}

function asViewport(value: unknown): CanvasViewport {
  const v = value as Partial<CanvasViewport> | undefined;
  return {
    x: Number.isFinite(Number(v?.x)) ? Number(v?.x) : DEFAULT_VIEWPORT.x,
    y: Number.isFinite(Number(v?.y)) ? Number(v?.y) : DEFAULT_VIEWPORT.y,
    scale: Number.isFinite(Number(v?.scale)) ? Math.max(0.25, Math.min(2.5, Number(v?.scale))) : DEFAULT_VIEWPORT.scale
  };
}

function nodeSize(node: CanvasNode) {
  const fallback = NODE_SIZE[node.type] || NODE_SIZE.prompt;
  return { w: Number(node.w) || fallback.w, h: Number(node.h) || fallback.h };
}

function nodeCenter(node: CanvasNode, side: "left" | "right") {
  const size = nodeSize(node);
  return {
    x: node.x + (side === "right" ? size.w : 0),
    y: node.y + size.h / 2
  };
}

function downloadJSON(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  downloadBlob(blob, name);
}

function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

function nodeTitle(type: string) {
  const labels: Record<string, string> = {
    image: i18nText("auto.9a8525551f0c", {}, "canvas"),
    prompt: i18nText("auto.afcd29f264d4", {}, "canvas"),
    loop: i18nText("auto.2e671e0d8aa5", {}, "canvas"),
    llm: "LLM",
    generator: i18nText("auto.54841e3bf0cf", {}, "canvas"),
    msgen: "ModelScope",
    video: i18nText("auto.fc612ee91cca", {}, "canvas"),
    rh: "RunningHub",
    comfy: "ComfyUI",
    ltxDirector: "LTX Director",
    output: "Output",
    group: i18nText("auto.b9a7d9598f16", {}, "canvas"),
    promptGroup: i18nText("auto.84f7a6b2b1b5", {}, "canvas"),
    "smart-image": i18nText("auto.099018a969f3", {}, "canvas"),
    "smart-prompt": i18nText("auto.2d0113d7c23c", {}, "canvas"),
    "smart-loop": i18nText("auto.ed64de30cb31", {}, "canvas"),
    "smart-group": i18nText("auto.fb24c03e424c", {}, "canvas")
  };
  return labels[type] || type;
}

function nodeIcon(type: string) {
  switch (type) {
    case "image":
      return <ImagePlus size={15} />;
    case "loop":
      return <Repeat2 size={15} />;
    case "llm":
      return <MessageSquareText size={15} />;
    case "generator":
      return <WandSparkles size={15} />;
    case "msgen":
      return <CloudLightning size={15} />;
    case "video":
      return <Video size={15} />;
    case "rh":
    case "comfy":
      return <Workflow size={15} />;
    case "ltxDirector":
      return <Film size={15} />;
    case "output":
      return <GitBranch size={15} />;
    case "group":
    case "promptGroup":
    case "smart-group":
      return <BoxSelect size={15} />;
    case "smart-prompt":
      return <Sparkles size={15} />;
    default:
      return <MousePointer2 size={15} />;
  }
}

function mediaTypeForFile(file: File) {
  if (file.type.startsWith("audio/")) return "audio";
  if (file.type.startsWith("video/")) return "video";
  return "image";
}

function outputItems(node: CanvasNode) {
  return Array.isArray(node.images) ? (node.images as Record<string, unknown>[]) : [];
}

export function CanvasEditor() {
  const { canvasId = "" } = useParams();
  const navigate = useNavigate();
  const boardRef = useRef<HTMLDivElement | null>(null);
  const workflowInputRef = useRef<HTMLInputElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const historyRef = useRef<HistoryState[]>([]);
  const redoRef = useRef<HistoryState[]>([]);
  const clipboardRef = useRef<{ nodes: CanvasNode[]; connections: CanvasConnection[] } | null>(null);
  const lastMouseWorldRef = useRef<{ x: number; y: number }>(DEFAULT_VIEWPORT);
  const rKeyRef = useRef(false);
  const [canvas, setCanvas] = useState<CanvasDetail | null>(null);
  const [nodes, setNodes] = useState<CanvasNode[]>([]);
  const [connections, setConnections] = useState<CanvasConnection[]>([]);
  const [viewport, setViewport] = useState<CanvasViewport>(DEFAULT_VIEWPORT);
  const [selected, setSelected] = useState<string[]>([]);
  const [linkingFrom, setLinkingFrom] = useState("");
  const [tempLinkPoint, setTempLinkPoint] = useState<{ x: number; y: number } | null>(null);
  const [selectionBox, setSelectionBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null);
  const [assets, setAssets] = useState<AssetRecord[]>([]);
  const [assetPanelOpen, setAssetPanelOpen] = useState(false);
  const [workflowOpen, setWorkflowOpen] = useState(false);
  const [logOpen, setLogOpen] = useState(false);
  const [shortcutOpen, setShortcutOpen] = useState(false);
  const [assetManagerOpen, setAssetManagerOpen] = useState(false);
  const [promptTemplateOpen, setPromptTemplateOpen] = useState(false);
  const [promptPresetOpen, setPromptPresetOpen] = useState(false);
  const [runSettingsOpen, setRunSettingsOpen] = useState(false);
  const [assetManagerTab, setAssetManagerTab] = useState<"assets" | "workflows" | "prompts">("assets");
  const [assetTab, setAssetTab] = useState<"image" | "workflow">("image");
  const [promptTemplateSearch, setPromptTemplateSearch] = useState("");
  const [promptPresetName, setPromptPresetName] = useState(i18nText("auto.206797c18b1d", {}, "canvas"));
  const [promptPresetText, setPromptPresetText] = useState("");
  const [smartPrompt, setSmartPrompt] = useState("");
  const [smartEngine, setSmartEngine] = useState("api");
  const [smartKind, setSmartKind] = useState("image");
  const [nodeMenu, setNodeMenu] = useState<NodeMenuState | null>(null);
  const [linkMenu, setLinkMenu] = useState<LinkMenuState | null>(null);
  const [hoveredConnectionID, setHoveredConnectionID] = useState("");
  const [zoomPreview, setZoomPreview] = useState(false);
  const [knifeTrail, setKnifeTrail] = useState<{ x: number; y: number }[]>([]);
  const [outputPreview, setOutputPreview] = useState<OutputPreviewState | null>(null);
  const [imageEditor, setImageEditor] = useState<ImageEditorState | null>(null);
  const [compareEnabled, setCompareEnabled] = useState(false);
  const [comparePos, setComparePos] = useState(50);
  const [brushTool, setBrushTool] = useState<"free" | "rect" | "ellipse" | "label" | "text">("free");
  const [gridRows, setGridRows] = useState(2);
  const [gridCols, setGridCols] = useState(2);
  const [gridGap, setGridGap] = useState(0);
  const [createMenu, setCreateMenu] = useState<{ x: number; y: number; point: { x: number; y: number } } | null>(null);
  const [error, setError] = useState<unknown>(null);
  const [status, setStatus] = useState("ready");
  const nodesRef = useRef<CanvasNode[]>([]);
  const connectionsRef = useRef<CanvasConnection[]>([]);
  const selectedRef = useRef<string[]>([]);
  const viewportRef = useRef<CanvasViewport>(DEFAULT_VIEWPORT);
  const workspaceActionRef = useRef<Record<string, () => void>>({
    back: () => {},
    openWorkflow: () => {},
    openAssetPanel: () => {},
    openAssetManager: () => {},
    openPromptTemplate: () => {},
    openRunSettings: () => {},
    openLog: () => {},
    openShortcuts: () => {},
    undo: () => {},
    redo: () => {},
    load: () => {},
    persist: () => {},
    run: () => {},
    runSelectedNode: () => {}
  });

  const selectedSet = useMemo(() => new Set(selected), [selected]);
  const selectedNodes = useMemo(() => nodes.filter((node) => selectedSet.has(node.id)), [nodes, selectedSet]);
  const activeNode = selectedNodes.length === 1 ? selectedNodes[0] : null;
  const promptTemplates = PROMPT_TEMPLATES.map((item) => ({ ...item, category: i18nText(item.categoryKey, {}, "canvas"), title: i18nText(item.titleKey, {}, "canvas") }));
  const templateCategories = [...new Set(promptTemplates.map((item) => item.category))];
  const filteredTemplates = useMemo(() => {
    const keyword = promptTemplateSearch.trim().toLowerCase();
    if (!keyword) return promptTemplates;
    return promptTemplates.filter((item) => `${item.category} ${item.title} ${item.text}`.toLowerCase().includes(keyword));
  }, [promptTemplateSearch, promptTemplates]);
  const selectedBounds = useMemo(() => {
    if (!selectedNodes.length) return null;
    const rects = selectedNodes.map((node) => ({ ...node, ...nodeSize(node) }));
    const x1 = Math.min(...rects.map((rect) => rect.x));
    const y1 = Math.min(...rects.map((rect) => rect.y));
    const x2 = Math.max(...rects.map((rect) => rect.x + rect.w));
    const y2 = Math.max(...rects.map((rect) => rect.y + rect.h));
    return { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
  }, [selectedNodes]);
  const minimap = useMemo(() => {
    const board = boardRef.current?.getBoundingClientRect();
    const view = {
      x: -viewport.x / viewport.scale,
      y: -viewport.y / viewport.scale,
      w: (board?.width || 1000) / viewport.scale,
      h: (board?.height || 700) / viewport.scale
    };
    const rects = [...nodes.map((node) => ({ ...node, ...nodeSize(node) })), view];
    const minX = Math.min(...rects.map((rect) => rect.x));
    const minY = Math.min(...rects.map((rect) => rect.y));
    const maxX = Math.max(...rects.map((rect) => rect.x + rect.w));
    const maxY = Math.max(...rects.map((rect) => rect.y + rect.h));
    const pad = 180;
    const bounds = { x: minX - pad, y: minY - pad, w: Math.max(1, maxX - minX + pad * 2), h: Math.max(1, maxY - minY + pad * 2) };
    return { bounds, view };
  }, [nodes, viewport]);

  function cloneState(): HistoryState {
    return {
      nodes: JSON.parse(JSON.stringify(nodes)) as CanvasNode[],
      connections: JSON.parse(JSON.stringify(connections)) as CanvasConnection[],
      viewport: { ...viewport }
    };
  }

  function pushHistory() {
    historyRef.current = [...historyRef.current.slice(-(HISTORY_MAX - 1)), cloneState()];
    redoRef.current = [];
  }

  function restoreState(state: HistoryState) {
    setNodes(state.nodes);
    setConnections(state.connections);
    setViewport(state.viewport);
    setSelected([]);
  }

  function undo() {
    const prev = historyRef.current.pop();
    if (!prev) return;
    redoRef.current = [...redoRef.current.slice(-(HISTORY_MAX - 1)), cloneState()];
    restoreState(prev);
    setStatus("undo");
  }

  function redo() {
    const next = redoRef.current.pop();
    if (!next) return;
    historyRef.current = [...historyRef.current.slice(-(HISTORY_MAX - 1)), cloneState()];
    restoreState(next);
    setStatus("redo");
  }

  useEffect(() => {
    nodesRef.current = nodes;
    connectionsRef.current = connections;
    selectedRef.current = selected;
    viewportRef.current = viewport;
  }, [nodes, connections, selected, viewport]);

  function screenToWorld(clientX: number, clientY: number, view = viewportRef.current) {
    const rect = boardRef.current?.getBoundingClientRect();
    return {
      x: (clientX - (rect?.left || 0) - view.x) / view.scale,
      y: (clientY - (rect?.top || 0) - view.y) / view.scale
    };
  }

  function wouldCreateCycle(fromID: string, toID: string) {
    const walk = (id: string, seen = new Set<string>()): boolean => {
      if (id === fromID) return true;
      if (seen.has(id)) return false;
      seen.add(id);
      return connections.some((conn) => conn.from === id && walk(conn.to, seen));
    };
    return walk(toID);
  }

  function canConnect(fromID: string, toID: string) {
    if (!fromID || !toID || fromID === toID) return false;
    const from = nodes.find((node) => node.id === fromID);
    const to = nodes.find((node) => node.id === toID);
    if (!from || !to) return false;
    return canConnectPair(from, to, fromID, toID);
  }

  function canConnectPair(from: CanvasNode, to: CanvasNode, fromID = from.id, toID = to.id) {
    if (GENERATOR_TYPES.has(String(from.type))) {
      if (to.type === "output") return true;
      if (MEDIA_OUTPUT_TYPES.has(String(from.type)) && GENERATOR_TYPES.has(String(to.type))) return !wouldCreateCycle(fromID, toID);
      return false;
    }
    if (to.type === "loop" || to.type === "smart-loop") {
      const allowImage = Boolean(to.imageInput) && ["image", "smart-image", "group", "smart-group", "output"].includes(String(from.type));
      const allowPrompt = Boolean(to.showPrompt) && ["prompt", "smart-prompt", "promptGroup", "loop", "smart-loop", "llm"].includes(String(from.type));
      return allowImage || allowPrompt;
    }
    if (to.type === "llm") return ["prompt", "smart-prompt", "loop", "smart-loop", "promptGroup", "llm", "image", "smart-image", "group", "smart-group", "output"].includes(String(from.type));
    if (from.type === "llm") return GENERATOR_TYPES.has(String(to.type));
    return GENERATOR_TYPES.has(String(to.type)) && ["image", "smart-image", "prompt", "smart-prompt", "loop", "smart-loop", "group", "smart-group", "promptGroup", "output", "llm"].includes(String(from.type));
  }

  function linkCreateOptions(originID: string, originKind: "in" | "out") {
    const node = nodes.find((item) => item.id === originID);
    if (!node) return [];
    if (originKind === "out" && ["image", "smart-image", "prompt", "smart-prompt", "loop", "smart-loop", "group", "smart-group", "promptGroup", "llm", "output"].includes(String(node.type))) {
      return DOWNSTREAM_NODE_TYPES.filter((type) => type !== "llm" || node.type !== "output");
    }
    if (originKind === "in" && (GENERATOR_TYPES.has(String(node.type)) || node.type === "llm")) {
      return UPSTREAM_NODE_TYPES;
    }
    return [];
  }

  function deleteConnection(id?: string) {
    if (!id) return;
    pushHistory();
    setConnections((prev) => prev.filter((conn) => conn.id !== id));
    setHoveredConnectionID("");
  }

  function distanceToSegment(point: { x: number; y: number }, a: { x: number; y: number }, b: { x: number; y: number }) {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = dx * dx + dy * dy;
    if (!len) return Math.hypot(point.x - a.x, point.y - a.y);
    const t = Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / len));
    return Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t));
  }

  function knifeCutConnections(from: { x: number; y: number }, to: { x: number; y: number }) {
    const threshold = Math.max(8, 12 / viewport.scale);
    const kept = connections.filter((conn) => {
      const aNode = nodes.find((node) => node.id === conn.from);
      const bNode = nodes.find((node) => node.id === conn.to);
      if (!aNode || !bNode) return false;
      const a = nodeCenter(aNode, "right");
      const b = nodeCenter(bNode, "left");
      const d1 = distanceToSegment(a, from, to);
      const d2 = distanceToSegment(b, from, to);
      const dm = distanceToSegment({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, from, to);
      return Math.min(d1, d2, dm) > threshold;
    });
    if (kept.length !== connections.length) {
      pushHistory();
      setConnections(kept);
    }
  }

  async function load() {
    setStatus("loading");
    setError(null);
    try {
      const resp = await getCanvas(canvasId);
      const data = resp.canvas;
      setCanvas(data);
      setNodes(asNodes(data.nodes));
      setConnections(asConnections(data.connections));
      setViewport(asViewport(data.viewport));
      setSelected([]);
      historyRef.current = [];
      redoRef.current = [];
      setStatus("ready");
    } catch (err) {
      setError(err);
      setStatus("failed");
    }
  }

  async function loadAssets() {
    try {
      const resp = await listAssets({ page_size: 48 });
      setAssets(resp.assets || []);
    } catch {
      setAssets([]);
    }
  }

  async function persist() {
    if (!canvas) return;
    setStatus("saving");
    setError(null);
    try {
      const updated = await saveCanvas(canvas.id, {
        title: canvas.title || i18nText("auto.301a29fe00b9", {}, "canvas"),
        icon: canvas.icon || (canvas.kind === "smart" ? "sparkles" : "layers"),
        kind: canvas.kind || "classic",
        nodes,
        connections,
        viewport,
        logs: Array.isArray(canvas.logs) ? canvas.logs : [],
        settings: canvas.settings || {}
      });
      setCanvas((prev) => ({ ...(prev || canvas), ...updated, nodes, connections, viewport }));
      setStatus("saved");
    } catch (err) {
      setError(err);
      setStatus("failed");
    }
  }

  function addNode(type: CanvasNodeType, point?: { x: number; y: number }, patch: Partial<CanvasNode> = {}, recordHistory = true) {
    if (recordHistory) pushHistory();
    const size = NODE_SIZE[type] || NODE_SIZE.prompt;
    const p = point || screenToWorld(window.innerWidth / 2, window.innerHeight / 2);
    const node: CanvasNode = {
      id: uid(type),
      type,
      x: Math.round(p.x - size.w / 2),
      y: Math.round(p.y - size.h / 2),
      w: size.w,
      h: size.h,
      title: nodeTitle(type),
      ...patch
    };
    setNodes((prev) => [...prev, node]);
    setSelected([node.id]);
    setCreateMenu(null);
  }

  function addNodeFromCreateMenu(event: MouseEvent<HTMLButtonElement>, type: CanvasNodeType, point: { x: number; y: number }) {
    event.preventDefault();
    event.stopPropagation();
    addNode(type, point);
    setCreateMenu(null);
  }

  function updateNode(id: string, patch: Partial<CanvasNode>) {
    setNodes((prev) => prev.map((node) => (node.id === id ? { ...node, ...patch } : node)));
  }

  function deleteSelected() {
    if (!selected.length) return;
    pushHistory();
    const ids = new Set(selected);
    setNodes((prev) => prev.filter((node) => !ids.has(node.id)));
    setConnections((prev) => prev.filter((conn) => !ids.has(conn.from) && !ids.has(conn.to)));
    setSelected([]);
  }

  function createConnection(from: string, to: string) {
    if (!canConnect(from, to)) {
      setStatus("connection not allowed");
      return;
    }
    pushHistory();
    setConnections((prev) => [
      ...prev.filter((conn) => !(conn.from === from && conn.to === to)),
      { id: uid("link"), from, to, kind: "flow" }
    ]);
  }

  function connect(to: string) {
    if (!linkingFrom || linkingFrom === to) return;
    createConnection(linkingFrom, to);
    setLinkingFrom("");
  }

  function addLinkedNode(type: CanvasNodeType, origin: CanvasNode, direction: "downstream" | "upstream", point?: { x: number; y: number }) {
    const size = nodeSize(origin);
    const fallback =
      direction === "downstream"
        ? { x: origin.x + size.w + 180, y: origin.y + size.h / 2 }
        : { x: origin.x - 180, y: origin.y + size.h / 2 };
    const p = point || fallback;
    pushHistory();
    const nextSize = NODE_SIZE[type] || NODE_SIZE.prompt;
    const node: CanvasNode = {
      id: uid(type),
      type,
      title: nodeTitle(type),
      x: Math.round(p.x - nextSize.w / 2),
      y: Math.round(p.y - nextSize.h / 2),
      w: nextSize.w,
      h: nextSize.h
    };
    setNodes((prev) => [...prev, node]);
    const from = direction === "downstream" ? origin.id : node.id;
    const to = direction === "downstream" ? node.id : origin.id;
    const fromNode = direction === "downstream" ? origin : node;
    const toNode = direction === "downstream" ? node : origin;
    if (canConnectPair(fromNode, toNode, from, to)) {
      setConnections((prev) => [...prev, { id: uid("link"), from, to, kind: "flow" }]);
    }
    setSelected([node.id]);
    setNodeMenu(null);
    setLinkMenu(null);
  }

  function openNodeContext(event: MouseEvent<HTMLDivElement>, node: CanvasNode) {
    event.preventDefault();
    event.stopPropagation();
    const kind = node.type === "output" ? "output" : node.type === "image" || node.type === "smart-image" ? "image" : "node";
    setSelected([node.id]);
    setNodeMenu({ node, x: event.clientX, y: event.clientY, kind });
    setCreateMenu(null);
  }

  function openNodePreview(node: CanvasNode, index = 0) {
    if (node.type === "output") {
      setOutputPreview({ node, index });
      return;
    }
    if (node.type === "image" || node.type === "smart-image" || node.asset_id || node.url) {
      setImageEditor({ node, mode: "preview" });
    }
  }

  function openEditorForSelected(mode: ImageEditMode = "preview") {
    const node = activeNode || selectedNodes.find((item) => item.asset_id || item.url);
    if (!node) return;
    setImageEditor({ node, mode });
    setNodeMenu(null);
  }

  function currentMediaURL(node?: CanvasNode | null) {
    if (!node) return "";
    return node.asset_id ? assetContentURL(String(node.asset_id)) : String(node.url || "");
  }

  function currentThumbnailURL(node?: CanvasNode | null) {
    if (!node) return "";
    return node.asset_id ? assetThumbnailURL(String(node.asset_id)) : String(node.url || "");
  }

  function insertTemplateText(text: string) {
    const node = activeNode;
    if (node && ["prompt", "llm", "smart-prompt"].includes(String(node.type))) {
      updateNode(node.id, { text: `${String(node.text || "")}${String(node.text || "").trim() ? "\n" : ""}${text}` });
    } else {
      addNode(canvas?.kind === "smart" ? "smart-prompt" : "prompt", lastMouseWorldRef.current, { text });
    }
    setPromptTemplateOpen(false);
  }

  function saveActivePromptAsPreset() {
    const text = String(activeNode?.text || smartPrompt || "");
    setPromptPresetText(text);
    setPromptPresetOpen(true);
  }

  function applyPromptPreset() {
    if (!promptPresetText.trim()) return;
    insertTemplateText(promptPresetText);
    setPromptPresetOpen(false);
  }

  async function runSmartComposer(cascade = false) {
    const point = lastMouseWorldRef.current;
    const promptText = smartPrompt.trim();
    if (promptText) {
      addNode("smart-prompt", point, { text: promptText, engine: smartEngine, kind: smartKind }, true);
    }
    setCanvas((prev) =>
      prev
        ? {
            ...prev,
            settings: {
              ...(prev.settings || {}),
              smart_engine: smartEngine,
              smart_kind: smartKind,
              smart_prompt: promptText,
              cascade
            }
          }
        : prev
    );
    await run();
  }

  function updateCanvasSetting(key: string, value: unknown) {
    setCanvas((prev) => (prev ? { ...prev, settings: { ...(prev.settings || {}), [key]: value } } : prev));
  }

  function canvasToFile(canvasEl: HTMLCanvasElement, filename: string) {
    return new Promise<File>((resolve, reject) => {
      canvasEl.toBlob((blob) => {
        if (!blob) reject(new Error("canvas export failed"));
        else resolve(new File([blob], filename, { type: "image/png" }));
      }, "image/png");
    });
  }

  async function imageBitmapFromURL(url: string) {
    const resp = await fetch(url);
    if (!resp.ok) throw new Error(await resp.text());
    return createImageBitmap(await resp.blob());
  }

  async function videoFrameFile(url: string, filename: string) {
    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.muted = true;
    video.playsInline = true;
    video.src = url;
    await new Promise<void>((resolve, reject) => {
      video.onloadedmetadata = () => resolve();
      video.onerror = () => reject(new Error("video load failed"));
    });
    video.currentTime = Math.min(Math.max(0.1, video.duration / 2), Math.max(0.1, video.duration - 0.1));
    await new Promise<void>((resolve, reject) => {
      video.onseeked = () => resolve();
      video.onerror = () => reject(new Error("video seek failed"));
    });
    const canvasEl = document.createElement("canvas");
    canvasEl.width = video.videoWidth || 1280;
    canvasEl.height = video.videoHeight || 720;
    canvasEl.getContext("2d")?.drawImage(video, 0, 0, canvasEl.width, canvasEl.height);
    return canvasToFile(canvasEl, filename);
  }

  async function uploadDerivedImage(file: File, sourceNode: CanvasNode, pointOffset = { x: 36, y: 36 }) {
    const resp = await uploadAsset(file, "canvas,derived", "generated");
    const point = { x: sourceNode.x + pointOffset.x, y: sourceNode.y + pointOffset.y };
    addNode("image", point, {
      name: resp.asset.name,
      asset_id: resp.asset.id,
      url: assetContentURL(resp.asset.id),
      media_type: resp.asset.media_type || "image",
      mime_type: resp.asset.mime_type || file.type
    }, false);
    return resp.asset;
  }

  async function applyImageEdit() {
    if (!imageEditor) return;
    const source = currentMediaURL(imageEditor.node) || currentThumbnailURL(imageEditor.node);
    if (!source) return;
    setStatus(`${imageEditor.mode} editing`);
    try {
      if (imageEditor.mode === "preview" && String(imageEditor.node.media_type || imageEditor.node.mime_type || "").startsWith("video")) {
        const file = await videoFrameFile(source, `${imageEditor.node.name || "video-frame"}.png`);
        await uploadDerivedImage(file, imageEditor.node);
      } else if (imageEditor.mode === "crop" || imageEditor.mode === "brush") {
        const bitmap = await imageBitmapFromURL(source);
        const canvasEl = document.createElement("canvas");
        const crop = imageEditor.mode === "crop";
        const sx = crop ? Math.round(bitmap.width * 0.1) : 0;
        const sy = crop ? Math.round(bitmap.height * 0.1) : 0;
        const sw = crop ? Math.round(bitmap.width * 0.8) : bitmap.width;
        const sh = crop ? Math.round(bitmap.height * 0.8) : bitmap.height;
        canvasEl.width = sw;
        canvasEl.height = sh;
        const ctx = canvasEl.getContext("2d");
        ctx?.drawImage(bitmap, sx, sy, sw, sh, 0, 0, sw, sh);
        if (imageEditor.mode === "brush" && ctx) {
          ctx.fillStyle = "rgba(255,45,85,.28)";
          ctx.beginPath();
          ctx.ellipse(sw / 2, sh / 2, sw / 4, sh / 6, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = "#111827";
          ctx.font = "24px sans-serif";
          ctx.fillText(String(brushTool), 24, 42);
        }
        const file = await canvasToFile(canvasEl, `${imageEditor.node.name || imageEditor.mode}.png`);
        await uploadDerivedImage(file, imageEditor.node);
      } else if (imageEditor.mode === "grid") {
        const bitmap = await imageBitmapFromURL(source);
        const rows = Math.max(1, gridRows);
        const cols = Math.max(1, gridCols);
        const cellW = Math.floor(bitmap.width / cols);
        const cellH = Math.floor(bitmap.height / rows);
        for (let row = 0; row < rows; row += 1) {
          for (let col = 0; col < cols; col += 1) {
            const canvasEl = document.createElement("canvas");
            canvasEl.width = cellW;
            canvasEl.height = cellH;
            canvasEl.getContext("2d")?.drawImage(bitmap, col * cellW, row * cellH, cellW, cellH, 0, 0, cellW, cellH);
            const file = await canvasToFile(canvasEl, `${imageEditor.node.name || "grid"}-${row + 1}-${col + 1}.png`);
            await uploadDerivedImage(file, imageEditor.node, { x: 36 + col * 48, y: 36 + row * 48 });
          }
        }
      } else if (canvas) {
        await runCanvasNode(canvas.id, imageEditor.node.id, { node: imageEditor.node, edit_mode: imageEditor.mode, settings: canvas.settings || {} });
      }
      updateNode(imageEditor.node.id, {
        edit_state: {
          ...((imageEditor.node.edit_state as Record<string, unknown>) || {}),
          last_edit_mode: imageEditor.mode,
          grid_rows: gridRows,
          grid_cols: gridCols,
          grid_gap: gridGap,
          brush_tool: brushTool,
          edited_at: new Date().toISOString()
        }
      });
      await loadAssets();
      setStatus(`${imageEditor.mode} edit applied`);
      setImageEditor(null);
    } catch (err) {
      setError(err);
      setStatus("failed");
    }
  }

  function startLink(event: PointerEvent<HTMLButtonElement>, from: string, originKind: "in" | "out" = "out") {
    event.preventDefault();
    event.stopPropagation();
    setLinkingFrom(from);
    setTempLinkPoint(screenToWorld(event.clientX, event.clientY));
    setLinkMenu(null);
    dragRef.current = { type: "link", from, originKind };
  }

  function onWheel(event: WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    const nextScale = Math.max(0.25, Math.min(2.5, viewport.scale * (event.deltaY < 0 ? 1.1 : 0.9)));
    const rect = boardRef.current?.getBoundingClientRect();
    const mx = event.clientX - (rect?.left || 0);
    const my = event.clientY - (rect?.top || 0);
    const wx = (mx - viewport.x) / viewport.scale;
    const wy = (my - viewport.y) / viewport.scale;
    setViewport({ x: mx - wx * nextScale, y: my - wy * nextScale, scale: nextScale });
  }

  function onBoardPointerDown(event: PointerEvent<HTMLDivElement>) {
    if ((event.target as HTMLElement).closest(".canvas-node,.canvas-create-menu,.canvas-node-menu,.canvas-minimap,.canvas-selection-hub")) return;
    if (event.button !== 0 && event.button !== 1) return;
    const world = screenToWorld(event.clientX, event.clientY);
    lastMouseWorldRef.current = world;
    setCreateMenu(null);
    setLinkMenu(null);
    setNodeMenu(null);
    if (event.shiftKey && event.button === 0) {
      dragRef.current = { type: "knife", last: world, trail: [world] };
      setKnifeTrail([world]);
      return;
    }
    if (event.ctrlKey || event.metaKey || rKeyRef.current) {
      dragRef.current = { type: "select", sx: event.clientX, sy: event.clientY, x: world.x, y: world.y };
      setSelectionBox({ x: world.x, y: world.y, w: 1, h: 1 });
    } else {
      dragRef.current = { type: "pan", sx: event.clientX, sy: event.clientY, start: viewport };
      if (event.button === 0) setSelected([]);
    }
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function onNodePointerDown(event: PointerEvent<HTMLDivElement>, node: CanvasNode) {
    if ((event.target as HTMLElement).closest("button,input,textarea,select")) return;
    event.stopPropagation();
    let startNodes = nodes;
    let dragID = node.id;
    if (event.altKey) {
      pushHistory();
      const clone: CanvasNode = { ...JSON.parse(JSON.stringify(node)), id: uid(String(node.type)), x: node.x + 28, y: node.y + 28 };
      startNodes = [...nodes, clone];
      setNodes(startNodes);
      setSelected([clone.id]);
      dragID = clone.id;
    }
    const nextSelected = event.shiftKey
      ? selectedSet.has(node.id)
        ? selected.filter((id) => id !== node.id)
        : [...selected, node.id]
      : selectedSet.has(node.id)
        ? selected
        : [dragID];
    if (!event.altKey) setSelected(nextSelected);
    dragRef.current = { type: "node", id: dragID, sx: event.clientX, sy: event.clientY, start: startNodes, cloned: event.altKey };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function startResize(event: PointerEvent<HTMLButtonElement>, node: CanvasNode) {
    event.preventDefault();
    event.stopPropagation();
    pushHistory();
    dragRef.current = { type: "resize", id: node.id, sx: event.clientX, sy: event.clientY, start: { ...node } };
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function updateGroupMembership(movedNodes: CanvasNode[]) {
    if (!movedNodes.length) return;
    const currentNodes = nodesRef.current;
    const groups = currentNodes.filter((node) => node.type === "group" || node.type === "smart-group" || node.type === "promptGroup");
    if (!groups.length) return;
    const movedIDs = new Set(movedNodes.map((node) => node.id));
    const next = currentNodes.map((node) => {
      if (!groups.some((group) => group.id === node.id)) return node;
      const groupSize = nodeSize(node);
      const members = new Set(Array.isArray(node.items) ? node.items.map(String) : []);
      movedNodes.forEach((moved) => {
        if (moved.id === node.id) return;
        const movedSize = nodeSize(moved);
        const inside =
          moved.x >= node.x &&
          moved.y >= node.y &&
          moved.x + movedSize.w <= node.x + groupSize.w &&
          moved.y + movedSize.h <= node.y + groupSize.h;
        if (inside) members.add(moved.id);
        else if (movedIDs.has(moved.id)) members.delete(moved.id);
      });
      return { ...node, items: [...members] };
    });
    setNodes(next);
  }

  function handlePointerMove(event: PointerLike) {
    lastMouseWorldRef.current = screenToWorld(event.clientX, event.clientY);
    const drag = dragRef.current;
    if (!drag) return;
    if (drag.type === "pan") {
      setViewport({ ...drag.start, x: drag.start.x + event.clientX - drag.sx, y: drag.start.y + event.clientY - drag.sy });
      return;
    }
    if (drag.type === "node") {
      const scale = viewportRef.current.scale;
      const dx = (event.clientX - drag.sx) / scale;
      const dy = (event.clientY - drag.sy) / scale;
      const currentSelected = selectedRef.current;
      const ids = currentSelected.length && !drag.cloned ? new Set(currentSelected) : new Set([drag.id]);
      drag.start.forEach((node) => {
        if (ids.has(node.id) && Array.isArray(node.items)) node.items.map(String).forEach((id) => ids.add(id));
      });
      setNodes(drag.start.map((node) => (ids.has(node.id) ? { ...node, x: Math.round(node.x + dx), y: Math.round(node.y + dy) } : node)));
      return;
    }
    if (drag.type === "resize") {
      const scale = viewportRef.current.scale;
      const dx = (event.clientX - drag.sx) / scale;
      const dy = (event.clientY - drag.sy) / scale;
      setNodes((prev) =>
        prev.map((node) =>
          node.id === drag.id
            ? { ...node, w: Math.max(160, Math.round(Number(drag.start.w || nodeSize(drag.start).w) + dx)), h: Math.max(96, Math.round(Number(drag.start.h || nodeSize(drag.start).h) + dy)) }
            : node
        )
      );
      return;
    }
    if (drag.type === "minimap") {
      centerFromMinimap(event.clientX, event.clientY);
      return;
    }
    if (drag.type === "link") {
      setTempLinkPoint(screenToWorld(event.clientX, event.clientY));
      return;
    }
    if (drag.type === "knife") {
      const point = screenToWorld(event.clientX, event.clientY);
      knifeCutConnections(drag.last, point);
      const trail = [...drag.trail.slice(-80), point];
      dragRef.current = { ...drag, last: point, trail };
      setKnifeTrail(trail);
      return;
    }
    const world = screenToWorld(event.clientX, event.clientY);
    const x = Math.min(drag.x, world.x);
    const y = Math.min(drag.y, world.y);
    const w = Math.abs(world.x - drag.x);
    const h = Math.abs(world.y - drag.y);
    setSelectionBox({ x, y, w, h });
    setSelected(
      nodesRef.current
        .filter((node) => {
          const size = nodeSize(node);
          return node.x >= x && node.y >= y && node.x + size.w <= x + w && node.y + size.h <= y + h;
        })
        .map((node) => node.id)
    );
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    handlePointerMove(event);
  }

  function handlePointerUp(event: PointerLike) {
    const drag = dragRef.current;
    if (drag?.type === "node") {
      const currentSelected = selectedRef.current;
      const movedIDs = currentSelected.length && !drag.cloned ? new Set(currentSelected) : new Set([drag.id]);
      updateGroupMembership(nodesRef.current.filter((node) => movedIDs.has(node.id)));
    }
    if (drag?.type === "link") {
      const target = (event.target as HTMLElement).closest<HTMLElement>("[data-node-id]");
      const to = target?.dataset.nodeId || "";
      if (to && to !== drag.from) {
        const fromID = drag.originKind === "out" ? drag.from : to;
        const toID = drag.originKind === "out" ? to : drag.from;
        createConnection(fromID, toID);
        setLinkingFrom("");
      } else {
        const origin = nodesRef.current.find((node) => node.id === drag.from);
        const point = screenToWorld(event.clientX, event.clientY);
        if (drag.originKind === "out" && origin && GENERATOR_TYPES.has(String(origin.type))) {
          addLinkedNode("output", origin, "downstream", point);
        } else if (origin && linkCreateOptions(origin.id, drag.originKind).length) {
          const rect = boardRef.current?.getBoundingClientRect();
          setLinkMenu({
            originId: origin.id,
            originKind: drag.originKind,
            x: event.clientX - (rect?.left || 0),
            y: event.clientY - (rect?.top || 0),
            point
          });
        }
      }
      setTempLinkPoint(null);
      setLinkingFrom("");
    }
    dragRef.current = null;
    setSelectionBox(null);
    setKnifeTrail([]);
  }

  function onPointerUp(event: PointerEvent<HTMLDivElement>) {
    handlePointerUp(event);
  }

  async function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    const assetJSON = event.dataTransfer.getData("application/json");
    if (assetJSON) {
      try {
        const asset = JSON.parse(assetJSON) as AssetRecord;
        const point = screenToWorld(event.clientX, event.clientY);
        addNode("image", point, { name: asset.name, asset_id: asset.id, url: assetContentURL(asset.id), media_type: asset.media_type, mime_type: asset.mime_type });
        return;
      } catch {
        // Continue with file handling when drag data is not an OmniMAM asset.
      }
    }
    const files = Array.from(event.dataTransfer.files || []).filter((file) => /^(image|audio|video|text|application)\//.test(file.type));
    if (!files.length) return;
    pushHistory();
    const point = screenToWorld(event.clientX, event.clientY);
    setStatus("uploading");
    try {
      for (const [index, file] of files.entries()) {
        const resp = await uploadAsset(file, "canvas");
        addNode("image", { x: point.x + index * 28, y: point.y + index * 28 }, {
          name: resp.asset.name,
          asset_id: resp.asset.id,
          url: assetContentURL(resp.asset.id),
          media_type: mediaTypeForFile(file),
          mime_type: file.type
        }, false);
      }
      await loadAssets();
      setStatus("ready");
    } catch (err) {
      setError(err);
      setStatus("failed");
    }
  }

  async function exportWorkflowJSON() {
    if (!canvas) return;
    const ids = new Set(selected);
    const payload = {
      nodes: nodes.filter((node) => ids.has(node.id)),
      connections: connections.filter((conn) => ids.has(conn.from) && ids.has(conn.to)),
      metadata: { title: canvas.title || canvas.id }
    };
    const resp = await exportCanvasWorkflow(canvas.id, payload);
    downloadJSON(`${canvas.title || canvas.id}.workflow.json`, resp.workflow);
  }

  async function importWorkflowPayloadFile(file: File) {
    if (!file || !canvas) return;
    try {
      pushHistory();
      const workflow = JSON.parse(await file.text()) as
        | CanvasWorkflowPayload
        | { workflow?: CanvasWorkflowPayload }
        | { package?: Record<string, unknown> };
      const resp =
        typeof workflow === "object" && workflow !== null && "package" in workflow && workflow.package
          ? await importCanvasWorkflowPackage(canvas.id, workflow.package)
          : await importCanvasWorkflow(
              canvas.id,
              (typeof workflow === "object" && workflow !== null && "workflow" in workflow && workflow.workflow ? workflow.workflow : workflow) as CanvasWorkflowPayload
            );
      setNodes(asNodes(resp.canvas.nodes));
      setConnections(asConnections(resp.canvas.connections));
      setCanvas((prev) => ({ ...(prev || canvas), ...resp.canvas }));
      setWorkflowOpen(false);
    } catch (err) {
      setError(err);
    }
  }

  async function importWorkflowFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    await importWorkflowPayloadFile(file);
  }

  async function run() {
    if (!canvas) return;
    try {
      await persist();
      const resp = await runCanvas(canvas.id);
      setStatus(`task ${resp.task.id}`);
    } catch (err) {
      setError(err);
      setStatus("failed");
    }
  }

  async function runSelectedNode() {
    if (!canvas || selectedNodes.length !== 1) return;
    await runNode(selectedNodes[0]);
  }

  async function runNode(node: CanvasNode) {
    if (!canvas || !node) return;
    try {
      await persist();
      const resp = await runCanvasNode(canvas.id, node.id, { node, settings: canvas.settings || {} });
      setStatus(`node task ${resp.task.id}`);
    } catch (err) {
      setError(err);
      setStatus("failed");
    }
  }

  function nodeAssetIDs(items: CanvasNode[] = nodes) {
    const ids = new Set<string>();
    const visit = (value: unknown) => {
      if (!value) return;
      if (typeof value === "object") {
        const record = value as Record<string, unknown>;
        if (typeof record.asset_id === "string" && record.asset_id) ids.add(record.asset_id);
        Object.values(record).forEach(visit);
      } else if (Array.isArray(value)) {
        value.forEach(visit);
      }
    };
    items.forEach(visit);
    return [...ids];
  }

  async function exportWorkflowPackageJSON() {
    if (!canvas) return;
    const ids = new Set(selected);
    const picked = nodes.filter((node) => ids.has(node.id));
    const payload = {
      nodes: picked,
      connections: connections.filter((conn) => ids.has(conn.from) && ids.has(conn.to)),
      metadata: { title: canvas.title || canvas.id },
      asset_ids: nodeAssetIDs(picked),
      filename: `${canvas.title || canvas.id}.workflow-package.json`
    };
    const resp = await exportCanvasWorkflowPackage(canvas.id, payload);
    downloadJSON(`${canvas.title || canvas.id}.workflow-package.json`, { package: resp.package });
  }

  async function downloadSelectedAssets() {
    const ids = nodeAssetIDs(selectedNodes);
    if (!ids.length) {
      setStatus("no assets selected");
      return;
    }
    try {
      const resp = await fetch(canvasAssetDownloadURL(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asset_ids: ids, filename: `${canvas?.title || "canvas-assets"}.zip` })
      });
      if (!resp.ok) throw new Error(await resp.text());
      const blob = await resp.blob();
      downloadBlob(blob, `${canvas?.title || "canvas-assets"}.zip`);
    } catch (err) {
      setError(err);
    }
  }

  async function downloadOutputAssets(node: CanvasNode) {
    const items = outputItems(node);
    const assetIDs = items.map((item) => String(item.asset_id || "")).filter(Boolean);
    if (!assetIDs.length) {
      setStatus("no output assets");
      return;
    }
    try {
      const resp = await fetch(canvasAssetDownloadURL(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ asset_ids: assetIDs, filename: `${node.name || node.title || "output-assets"}.zip` })
      });
      if (!resp.ok) throw new Error(await resp.text());
      downloadBlob(await resp.blob(), `${node.name || node.title || "output-assets"}.zip`);
    } catch (err) {
      setError(err);
    }
  }

  function convertOutput(copyOnly: boolean) {
    const output = selectedNodes.find((node) => node.type === "output");
    if (!output) return;
    const items = outputItems(output).filter((item) => typeof item.asset_id === "string" || typeof item.url === "string");
    if (!items.length) return;
    pushHistory();
    const created = items.map((item, index) => ({
      id: uid("image"),
      type: "image",
      x: output.x + 28 + index * 28,
      y: output.y + 60 + index * 28,
      w: NODE_SIZE.image.w,
      h: NODE_SIZE.image.h,
      title: i18nText("auto.9a8525551f0c", {}, "canvas"),
      name: String(item.name || `output-${index + 1}`),
      asset_id: item.asset_id,
      url: item.asset_id ? assetContentURL(String(item.asset_id)) : item.url,
      media_type: item.media_type || "image",
      mime_type: item.mime_type
    })) as CanvasNode[];
    const group: CanvasNode = {
      id: uid("group"),
      type: "group",
      title: i18nText("auto.0deba67267bb", {}, "canvas"),
      x: output.x,
      y: output.y + 40,
      w: Math.max(320, NODE_SIZE.image.w + 56),
      h: Math.max(180, created.length * 44 + 120),
      items: created.map((node) => node.id)
    };
    setNodes((prev) => (copyOnly ? [...prev, ...created, group] : prev.filter((node) => node.id !== output.id).concat(created, group)));
    setConnections((prev) => (copyOnly ? prev : prev.filter((conn) => conn.from !== output.id && conn.to !== output.id)));
    setSelected([group.id]);
  }

  async function registerSelectedOutput() {
    if (!canvas) return;
    const node = selectedNodes[0];
    const assetID = String(node?.asset_id || "");
    if (!node || !assetID) return;
    try {
      const resp = await registerCanvasOutput({ canvas_id: canvas.id, node_id: node.id, asset_id: assetID, metadata: { node_type: node.type } });
      setStatus(`registered ${resp.asset.id}`);
    } catch (err) {
      setError(err);
    }
  }

  function copySelected() {
    if (!selected.length) return;
    const ids = new Set(selected);
    clipboardRef.current = {
      nodes: JSON.parse(JSON.stringify(nodes.filter((node) => ids.has(node.id)))) as CanvasNode[],
      connections: JSON.parse(JSON.stringify(connections.filter((conn) => ids.has(conn.from) && ids.has(conn.to)))) as CanvasConnection[]
    };
    setStatus(`copied ${clipboardRef.current.nodes.length}`);
  }

  function pasteSelected() {
    const clip = clipboardRef.current;
    if (!clip?.nodes.length) return;
    pushHistory();
    const xs = clip.nodes.map((node) => node.x);
    const ys = clip.nodes.map((node) => node.y);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const target = lastMouseWorldRef.current;
    const idMap = new Map<string, string>();
    const copied = clip.nodes.map((node) => {
      const next: CanvasNode = { ...node, id: uid(String(node.type)), x: Math.round(node.x + target.x - cx), y: Math.round(node.y + target.y - cy) };
      idMap.set(node.id, next.id);
      if (Array.isArray(next.items)) next.items = next.items.map((id: unknown) => idMap.get(String(id)) || id);
      return next;
    });
    const copiedConnections = clip.connections
      .map((conn) => ({ ...conn, id: uid("link"), from: idMap.get(conn.from) || "", to: idMap.get(conn.to) || "" }))
      .filter((conn) => conn.from && conn.to);
    setNodes((prev) => [...prev, ...copied]);
    setConnections((prev) => [...prev, ...copiedConnections]);
    setSelected(copied.map((node) => node.id));
    setStatus(`pasted ${copied.length}`);
  }

  function groupSelected() {
    if (!selectedNodes.length || !selectedBounds) return;
    pushHistory();
    const group: CanvasNode = {
      id: uid("group"),
      type: "group",
      title: i18nText("auto.b9a7d9598f16", {}, "canvas"),
      x: Math.round(selectedBounds.x - 24),
      y: Math.round(selectedBounds.y - 54),
      w: Math.round(Math.max(320, selectedBounds.w + 48)),
      h: Math.round(Math.max(180, selectedBounds.h + 84)),
      items: selectedNodes.map((node) => node.id)
    };
    setNodes((prev) => [...prev, group]);
    setSelected([group.id]);
  }

  function ungroupSelected() {
    const groups = selectedNodes.filter((node) => node.type === "group");
    if (!groups.length) return;
    pushHistory();
    const ids = new Set(groups.map((node) => node.id));
    setNodes((prev) => prev.filter((node) => !ids.has(node.id)));
    setConnections((prev) => prev.filter((conn) => !ids.has(conn.from) && !ids.has(conn.to)));
    setSelected(groups.flatMap((node) => (Array.isArray(node.items) ? node.items.map(String) : [])));
  }

  function fitAllNodes() {
    const rect = boardRef.current?.getBoundingClientRect();
    if (!rect) return;
    if (!nodes.length) {
      setViewport({ x: rect.width / 2, y: rect.height / 2, scale: 0.5 });
      return;
    }
    const rects = nodes.map((node) => ({ ...node, ...nodeSize(node) }));
    const minX = Math.min(...rects.map((item) => item.x));
    const minY = Math.min(...rects.map((item) => item.y));
    const maxX = Math.max(...rects.map((item) => item.x + item.w));
    const maxY = Math.max(...rects.map((item) => item.y + item.h));
    const scale = Math.max(0.25, Math.min(1.2, (rect.width - 96) / Math.max(1, maxX - minX + 240), (rect.height - 96) / Math.max(1, maxY - minY + 240)));
    setViewport({ x: rect.width / 2 - ((minX + maxX) / 2) * scale, y: rect.height / 2 - ((minY + maxY) / 2) * scale, scale });
  }

  function centerFromMinimap(clientX: number, clientY: number) {
    const rect = (document.querySelector(".canvas-minimap") as HTMLElement | null)?.getBoundingClientRect();
    const board = boardRef.current?.getBoundingClientRect();
    if (!rect || !board) return;
    const { bounds } = minimap;
    const world = {
      x: bounds.x + ((clientX - rect.left) / rect.width) * bounds.w,
      y: bounds.y + ((clientY - rect.top) / rect.height) * bounds.h
    };
    setViewport((prev) => ({ ...prev, x: board.width / 2 - world.x * prev.scale, y: board.height / 2 - world.y * prev.scale }));
  }

  function onMinimapPointerDown(event: PointerEvent<HTMLDivElement>) {
    event.stopPropagation();
    dragRef.current = { type: "minimap", sx: event.clientX, sy: event.clientY };
    centerFromMinimap(event.clientX, event.clientY);
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function openCreateMenu(event: MouseEvent<HTMLDivElement>) {
    const target = event.target as HTMLElement;
    if (target.closest(".canvas-node,.canvas-create-menu,.canvas-node-menu,.canvas-minimap,.canvas-side-panel,.canvas-selection-hub")) return;
    event.preventDefault();
    event.stopPropagation();
    const rect = boardRef.current?.getBoundingClientRect();
    const point = screenToWorld(event.clientX, event.clientY);
    setSelected([]);
    setCreateMenu({ x: event.clientX - (rect?.left || 0), y: event.clientY - (rect?.top || 0), point });
  }

  function workflowDrop(event: DragEvent<HTMLElement>) {
    event.preventDefault();
    const file = Array.from(event.dataTransfer.files || []).find((item) => item.name.toLowerCase().endsWith(".json"));
    if (!file) return;
    void importWorkflowPayloadFile(file);
  }

  async function importClipboardFiles(files: FileList | null) {
    const list = Array.from(files || []).filter((file) => /^(image|audio|video|text|application)\//.test(file.type));
    if (!list.length) return false;
    pushHistory();
    const point = lastMouseWorldRef.current;
    setStatus("pasting");
    try {
      for (const [index, file] of list.entries()) {
        const resp = await uploadAsset(file, "canvas,paste");
        addNode("image", { x: point.x + index * 28, y: point.y + index * 28 }, {
          name: resp.asset.name,
          asset_id: resp.asset.id,
          url: assetContentURL(resp.asset.id),
          media_type: mediaTypeForFile(file),
          mime_type: file.type
        }, false);
      }
      await loadAssets();
      setStatus("ready");
      return true;
    } catch (err) {
      setError(err);
      setStatus("failed");
      return true;
    }
  }

  useEffect(() => {
    void load();
    void loadAssets();
  }, [canvasId]);

  useEffect(() => {
    async function onPaste(event: ClipboardEvent) {
      if ((event.target as HTMLElement | null)?.closest("input,textarea,[contenteditable='true']")) return;
      const handled = await importClipboardFiles(event.clipboardData?.files || null);
      if (handled) event.preventDefault();
    }
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [nodes, connections, viewport]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if ((event.target as HTMLElement | null)?.closest("input,textarea,[contenteditable='true']")) return;
      if (event.key.toLowerCase() === "r") rKeyRef.current = true;
      if (event.key === "Escape") {
        setCreateMenu(null);
        setLinkingFrom("");
        setAssetPanelOpen(false);
        setWorkflowOpen(false);
        setLogOpen(false);
        setShortcutOpen(false);
        setAssetManagerOpen(false);
        setPromptTemplateOpen(false);
        setPromptPresetOpen(false);
        setRunSettingsOpen(false);
        setNodeMenu(null);
        setOutputPreview(null);
        setImageEditor(null);
      }
      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        deleteSelected();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) redo();
        else undo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "y") {
        event.preventDefault();
        redo();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "c") {
        event.preventDefault();
        copySelected();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "v") {
        event.preventDefault();
        pasteSelected();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "g") {
        event.preventDefault();
        if (event.shiftKey) ungroupSelected();
        else groupSelected();
      }
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        void persist();
      }
      if (!event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "a") {
        event.preventDefault();
        setAssetPanelOpen((open) => !open);
      }
      if (!event.ctrlKey && !event.metaKey && event.key.toLowerCase() === "z") {
        event.preventDefault();
        setZoomPreview((value) => !value);
      }
    }
    function onKeyUp(event: KeyboardEvent) {
      if (event.key.toLowerCase() === "r") rKeyRef.current = false;
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("keyup", onKeyUp);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKeyUp);
    };
  }, [selected, nodes, connections, viewport, canvas]);

  useEffect(() => {
    function onWindowPointerMove(event: globalThis.PointerEvent) {
      if (!dragRef.current) return;
      handlePointerMove(event);
    }

    function onWindowPointerUp(event: globalThis.PointerEvent) {
      if (!dragRef.current) return;
      handlePointerUp(event);
    }

    window.addEventListener("pointermove", onWindowPointerMove);
    window.addEventListener("pointerup", onWindowPointerUp);
    window.addEventListener("pointercancel", onWindowPointerUp);
    return () => {
      window.removeEventListener("pointermove", onWindowPointerMove);
      window.removeEventListener("pointerup", onWindowPointerUp);
      window.removeEventListener("pointercancel", onWindowPointerUp);
    };
  });

  useEffect(() => {
    workspaceActionRef.current = {
      back: () => navigate("/canvases"),
      openWorkflow: () => setWorkflowOpen(true),
      openAssetPanel: () => setAssetPanelOpen(true),
      openAssetManager: () => setAssetManagerOpen(true),
      openPromptTemplate: () => setPromptTemplateOpen(true),
      openRunSettings: () => setRunSettingsOpen(true),
      openLog: () => setLogOpen(true),
      openShortcuts: () => setShortcutOpen(true),
      undo,
      redo,
      load: () => void load(),
      persist: () => void persist(),
      run: () => void run(),
      runSelectedNode: () => void runSelectedNode()
    };
  });

  const paths = connections
    .map((conn) => {
      const from = nodes.find((node) => node.id === conn.from);
      const to = nodes.find((node) => node.id === conn.to);
      if (!from || !to) return null;
      const a = nodeCenter(from, "right");
      const b = nodeCenter(to, "left");
      const mid = Math.max(40, Math.abs(b.x - a.x) / 2);
      return { conn, a, b, d: `M ${a.x} ${a.y} C ${a.x + mid} ${a.y}, ${b.x - mid} ${b.y}, ${b.x} ${b.y}` };
    })
    .filter(Boolean) as { conn: CanvasConnection; a: { x: number; y: number }; b: { x: number; y: number }; d: string }[];

  const headerActions = useMemo(() => (
    <>
      <button className="icon-button" type="button" title={i18nText("auto.cdd6806040fb", {}, "canvas")} aria-label={i18nText("auto.cdd6806040fb", {}, "canvas")} onClick={() => workspaceActionRef.current.back()}>
        <ArrowLeft size={16} />
      </button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openWorkflow()}>
        <PackageOpen size={16} />{i18nText("auto.58c10c22a498", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openAssetPanel()}>
        <Library size={16} />{i18nText("auto.3c5b5da6df43", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openAssetManager()}>
        <Layers size={16} />{i18nText("auto.9786647c3165", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openPromptTemplate()}>
        <TextCursorInput size={16} />{i18nText("auto.d12ca4d6d1c4", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openRunSettings()}>
        <Settings2 size={16} />{i18nText("auto.eb81235a78d1", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openLog()}>
        <ListTodo size={16} />{i18nText("auto.c360c57c46b1", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.openShortcuts()}>
        <Keyboard size={16} />{i18nText("auto.1f5fb2d5629c", {}, "canvas")}</button>
      <button className="icon-button" type="button" title={i18nText("auto.33feea115164", {}, "canvas")} aria-label={i18nText("auto.33feea115164", {}, "canvas")} onClick={() => workspaceActionRef.current.undo()}>
        <Undo2 size={16} />
      </button>
      <button className="icon-button" type="button" title={i18nText("auto.7b92bca2d853", {}, "canvas")} aria-label={i18nText("auto.7b92bca2d853", {}, "canvas")} onClick={() => workspaceActionRef.current.redo()}>
        <Redo2 size={16} />
      </button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.load()}>
        <RefreshCw size={16} />{i18nText("auto.2418dba99912", {}, "canvas")}</button>
      <button className="button" type="button" onClick={() => workspaceActionRef.current.persist()}>
        <Save size={16} />{i18nText("auto.f8b3b4d9b5f8", {}, "canvas")}</button>
      <button className="button primary" type="button" onClick={() => workspaceActionRef.current.run()}>
        <Play size={16} />{i18nText("auto.18c6945a3791", {}, "canvas")}</button>
      <button className="button" type="button" disabled={selectedNodes.length !== 1} onClick={() => workspaceActionRef.current.runSelectedNode()}>
        <Play size={16} />{i18nText("auto.906cb51371f8", {}, "canvas")}</button>
    </>
  ), [selectedNodes.length]);

  const workspaceHeader = useMemo(() => ({
    title: canvas?.title || i18nText("auto.0c5025a9741f", {}, "canvas"),
    status,
    actions: headerActions,
    layoutMode: "canvas" as const,
    fullscreenAvailable: true
  }), [canvas?.title, headerActions, status]);

  useWorkspaceHeader(workspaceHeader);

  return (
    <section className="canvas-editor-page">
      <ApiErrorView error={error} />
      {canvas?.kind === "smart" && (
        <div className="canvas-smart-composer">
          <div className="canvas-smart-composer-head">
            <select value={smartEngine} onChange={(event) => setSmartEngine(event.target.value)}>
              {ENGINES.map((engine) => (
                <option key={engine} value={engine}>
                  {engine}
                </option>
              ))}
            </select>
            <div className="canvas-segmented">
              <button className={smartKind === "image" ? "active" : ""} type="button" onClick={() => setSmartKind("image")}>{i18nText("auto.9a8525551f0c", {}, "canvas")}</button>
              <button className={smartKind === "video" ? "active" : ""} type="button" onClick={() => setSmartKind("video")}>{i18nText("auto.ff9b3c6b9df2", {}, "canvas")}</button>
            </div>
          </div>
          <textarea
            value={smartPrompt}
            placeholder={i18nText("auto.494461ae6138", {}, "canvas")}
            onChange={(event) => setSmartPrompt(event.target.value)}
          />
          <div className="canvas-smart-composer-actions">
            <button className="button" type="button" onClick={() => setPromptTemplateOpen(true)}>
              <Library size={16} />{i18nText("auto.536c66e8d5aa", {}, "canvas")}</button>
            <button className="button" type="button" onClick={() => setPromptPresetOpen(true)}>
              <Pencil size={16} />{i18nText("auto.5862660d878a", {}, "canvas")}</button>
            <button className="button" type="button" onClick={() => void runSmartComposer(true)}>
              <Workflow size={16} />{i18nText("auto.bc34ce35dc0e", {}, "canvas")}</button>
            <button className="button primary" type="button" onClick={() => void runSmartComposer(false)}>
              <Sparkles size={16} />{i18nText("auto.18c6945a3791", {}, "canvas")}</button>
          </div>
        </div>
      )}
      <div
        ref={boardRef}
        className={`canvas-board ${zoomPreview ? "zoom-preview" : ""}`}
        onWheel={onWheel}
        onPointerDown={onBoardPointerDown}
        onDoubleClick={openCreateMenu}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        onContextMenu={openCreateMenu}
        onDrop={(event) => void onDrop(event)}
        onDragOver={(event) => event.preventDefault()}
      >
        <div className="canvas-floating-toolbar">
          <button className="icon-button" type="button" title="Fit all" onClick={fitAllNodes}>
            <Expand size={15} />
          </button>
        </div>
        <div className="canvas-world" style={{ transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.scale})` }}>
          <svg className="canvas-links">
            {paths.map(({ conn, d }) => (
              <g key={conn.id || `${conn.from}-${conn.to}`}>
                <path d={d} className={`canvas-link ${hoveredConnectionID === conn.id ? "hovered" : ""}`} />
                <path
                  d={d}
                  className="canvas-link-hit"
                  onPointerEnter={() => setHoveredConnectionID(conn.id || "")}
                  onPointerLeave={() => setHoveredConnectionID("")}
                  onClick={() => deleteConnection(conn.id)}
                />
              </g>
            ))}
            {knifeTrail.length > 1 && <polyline className="canvas-knife-trail" points={knifeTrail.map((point) => `${point.x},${point.y}`).join(" ")} />}
          </svg>
          <div className="canvas-link-controls">
            {paths.map(({ conn, a, b }) => (
              <button
                key={`${conn.id}-delete`}
                className={`canvas-link-delete ${hoveredConnectionID === conn.id ? "visible" : ""}`}
                style={{ left: (a.x + b.x) / 2, top: (a.y + b.y) / 2 }}
                type="button"
                title={i18nText("auto.11d8dfac379d", {}, "canvas")}
                onPointerEnter={() => setHoveredConnectionID(conn.id || "")}
                onPointerLeave={() => setHoveredConnectionID("")}
                onClick={() => deleteConnection(conn.id)}
              >
                ×
              </button>
            ))}
          </div>
          {nodes.map((node) => {
            const size = nodeSize(node);
            return (
              <div
                key={node.id}
                data-node-id={node.id}
                className={`canvas-node canvas-node-${node.type} ${selectedSet.has(node.id) ? "selected" : ""}`}
                style={{ left: node.x, top: node.y, width: size.w, minHeight: size.h }}
                onPointerDown={(event) => onNodePointerDown(event, node)}
                onDoubleClick={(event) => {
                  event.stopPropagation();
                  openNodePreview(node);
                }}
                onContextMenu={(event) => openNodeContext(event, node)}
              >
                {node.type === "group" && Array.isArray(node.items) && (
                  <div className="canvas-group-count">{node.items.length} items</div>
                )}
                <div className="canvas-node-head">
                  <span>{nodeIcon(node.type)}</span>
                  <strong>{node.title || nodeTitle(node.type)}</strong>
                  <button className="canvas-port out" type="button" title={i18nText("auto.268ae1ff1fb5", {}, "canvas")} onPointerDown={(event) => startLink(event, node.id, "out")} />
                </div>
                <button className="canvas-port in" type="button" title={i18nText("auto.81c3bf194914", {}, "canvas")} onPointerDown={(event) => startLink(event, node.id, "in")} onClick={() => connect(node.id)} />
                <NodeBody
                  node={node}
                  onChange={(patch) => updateNode(node.id, patch)}
                  onTemplate={() => {
                    setSelected([node.id]);
                    setPromptTemplateOpen(true);
                  }}
                  onPreview={() => openNodePreview(node)}
                  onEdit={(mode) => {
                    setSelected([node.id]);
                    setImageEditor({ node, mode });
                  }}
                  onRun={() => void runNode(node)}
                />
                <button className="canvas-resize-handle" type="button" title={i18nText("auto.6c6a6d520162", {}, "canvas")} onPointerDown={(event) => startResize(event, node)} />
              </div>
            );
          })}
          {linkingFrom && tempLinkPoint && (() => {
            const from = nodes.find((node) => node.id === linkingFrom);
            if (!from) return null;
            const a = nodeCenter(from, "right");
            const b = tempLinkPoint;
            const mid = Math.max(40, Math.abs(b.x - a.x) / 2);
            return <svg className="canvas-links"><path className="canvas-link pending" d={`M ${a.x} ${a.y} C ${a.x + mid} ${a.y}, ${b.x - mid} ${b.y}, ${b.x} ${b.y}`} /></svg>;
          })()}
          {selectionBox && (
            <div
              className="canvas-selection-box"
              style={{ left: selectionBox.x, top: selectionBox.y, width: selectionBox.w, height: selectionBox.h }}
            />
          )}
        </div>
        <div className="canvas-minimap" onPointerDown={onMinimapPointerDown}>
          <div
            className="canvas-minimap-viewport"
            style={{
              left: `${((minimap.view.x - minimap.bounds.x) / minimap.bounds.w) * 100}%`,
              top: `${((minimap.view.y - minimap.bounds.y) / minimap.bounds.h) * 100}%`,
              width: `${(minimap.view.w / minimap.bounds.w) * 100}%`,
              height: `${(minimap.view.h / minimap.bounds.h) * 100}%`
            }}
          />
          {nodes.map((node) => (
            <span
              key={node.id}
              style={{
                left: `${((node.x - minimap.bounds.x) / minimap.bounds.w) * 100}%`,
                top: `${((node.y - minimap.bounds.y) / minimap.bounds.h) * 100}%`,
                width: `${Math.max(4, (nodeSize(node).w / minimap.bounds.w) * 100)}%`,
                height: `${Math.max(3, (nodeSize(node).h / minimap.bounds.h) * 100)}%`
              }}
            />
          ))}
        </div>
        <div className="canvas-hint">{i18nText("auto.ce888c00d7a3", {}, "canvas")}</div>
        {selectedBounds && (
          <div
            className="canvas-selection-hub"
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            style={{
              left: selectedBounds.x * viewport.scale + viewport.x,
              top: selectedBounds.y * viewport.scale + viewport.y - 46
            }}
          >
            <span>{selected.length} selected</span>
            <button type="button" title={i18nText("auto.28aea1875313", {}, "canvas")} onClick={copySelected}>
              <Copy size={14} />
            </button>
            <button type="button" title={i18nText("auto.b9a7d9598f16", {}, "canvas")} onClick={groupSelected}>
              <BoxSelect size={14} />
            </button>
            <button type="button" title={i18nText("auto.f918cf389bb5", {}, "canvas")} onClick={ungroupSelected}>
              <Ungroup size={14} />
            </button>
            <button type="button" title={i18nText("auto.94c2720830cd", {}, "canvas")} onClick={() => void downloadSelectedAssets()}>
              <Download size={14} />
            </button>
            <button type="button" title={i18nText("auto.28b946990964", {}, "canvas")} onClick={deleteSelected}>
              <Trash2 size={14} />
            </button>
            {selectedNodes.some((node) => node.type === "output") && (
              <>
                <button type="button" title={i18nText("auto.98713cbac66f", {}, "canvas")} onClick={() => convertOutput(false)}>
                  <GitBranch size={14} />
                </button>
                <button type="button" title={i18nText("auto.67a7bdcceda5", {}, "canvas")} onClick={() => convertOutput(true)}>
                  <Copy size={14} />
                </button>
              </>
            )}
            {selectedNodes.length === 1 && selectedNodes[0].asset_id && (
              <button type="button" title={i18nText("auto.5496579f517a", {}, "canvas")} onClick={() => void registerSelectedOutput()}>
                <Sparkles size={14} />
              </button>
            )}
          </div>
        )}
        {createMenu && (
          <div
            className="canvas-create-menu"
            style={{ left: createMenu.x, top: createMenu.y }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            {NODE_TYPES.map((type) => (
              <button key={type} type="button" onClick={(event) => addNodeFromCreateMenu(event, type, createMenu.point)}>
                {nodeIcon(type)}
                <span>{nodeTitle(type)}</span>
              </button>
            ))}
          </div>
        )}
        {linkMenu && (
          <div
            className="canvas-create-menu link-menu"
            style={{ left: linkMenu.x, top: linkMenu.y }}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={(event) => event.stopPropagation()}
            onContextMenu={(event) => {
              event.preventDefault();
              event.stopPropagation();
            }}
          >
            <strong>{linkMenu.originKind === "out" ? i18nText("auto.0cb399675a34", {}, "canvas") : i18nText("auto.7b4c82d6a33e", {}, "canvas")}</strong>
            {linkCreateOptions(linkMenu.originId, linkMenu.originKind).map((type) => {
              const origin = nodes.find((node) => node.id === linkMenu.originId);
              if (!origin) return null;
              return (
                <button
                  key={type}
                  type="button"
                  onClick={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    addLinkedNode(type, origin, linkMenu.originKind === "out" ? "downstream" : "upstream", linkMenu.point);
                  }}
                >
                  {nodeIcon(type)}
                  <span>{nodeTitle(type)}</span>
                </button>
              );
            })}
          </div>
        )}
        {nodeMenu && (
          <div className="canvas-node-menu" style={{ left: nodeMenu.x - (boardRef.current?.getBoundingClientRect().left || 0), top: nodeMenu.y - (boardRef.current?.getBoundingClientRect().top || 0) }}>
            <strong>{nodeMenu.node.title || nodeTitle(nodeMenu.node.type)}</strong>
            <button type="button" onClick={() => void runSelectedNode()}>
              <Play size={15} />{i18nText("auto.906cb51371f8", {}, "canvas")}</button>
            {(nodeMenu.kind === "image" || nodeMenu.node.asset_id || nodeMenu.node.url) && (
              <>
                <button type="button" onClick={() => openNodePreview(nodeMenu.node)}>
                  <Eye size={15} />{i18nText("auto.e4e4243cc741", {}, "canvas")}</button>
                <button type="button" onClick={() => setImageEditor({ node: nodeMenu.node, mode: "crop" })}>
                  <Crop size={15} />{i18nText("auto.08f028a70b80", {}, "canvas")}</button>
              </>
            )}
            {nodeMenu.kind === "output" && (
              <>
                <button type="button" onClick={() => setOutputPreview({ node: nodeMenu.node, index: 0 })}>
                  <Eye size={15} />{i18nText("auto.9dc5249aefb1", {}, "canvas")}</button>
                <button type="button" onClick={() => convertOutput(false)}>
                  <GitBranch size={15} />{i18nText("auto.ee8200cffaec", {}, "canvas")}</button>
                <button type="button" onClick={() => convertOutput(true)}>
                  <Copy size={15} />{i18nText("auto.67a7bdcceda5", {}, "canvas")}</button>
                <button type="button" onClick={() => void downloadSelectedAssets()}>
                  <Archive size={15} />{i18nText("auto.4ba26ab74ba9", {}, "canvas")}</button>
              </>
            )}
            <div className="canvas-node-menu-grid">
              <span>{i18nText("auto.baa05bebc97a", {}, "canvas")}</span>
              {(["generator", "video", "llm", "output"] as CanvasNodeType[]).map((type) => (
                <button key={type} type="button" title={nodeTitle(type)} onClick={() => addLinkedNode(type, nodeMenu.node, "downstream")}>
                  {nodeIcon(type)}
                </button>
              ))}
              <span>{i18nText("auto.b02039be5a0f", {}, "canvas")}</span>
              {(["image", "prompt", "loop", "smart-prompt"] as CanvasNodeType[]).map((type) => (
                <button key={type} type="button" title={nodeTitle(type)} onClick={() => addLinkedNode(type, nodeMenu.node, "upstream")}>
                  {nodeIcon(type)}
                </button>
              ))}
            </div>
            <button type="button" onClick={copySelected}>
              <Copy size={15} />{i18nText("auto.28aea1875313", {}, "canvas")}</button>
            <button type="button" onClick={deleteSelected}>
              <Trash2 size={15} />{i18nText("auto.28b946990964", {}, "canvas")}</button>
          </div>
        )}
      </div>
      {assetPanelOpen && (
        <aside className="canvas-side-panel">
          <PanelHead title={i18nText("auto.8bc3f3ba1ebc", {}, "canvas")} onClose={() => setAssetPanelOpen(false)} />
          <div className="canvas-asset-panel-body">
            <div className="canvas-tabs compact">
              <button className={assetTab === "image" ? "active" : ""} type="button" onClick={() => setAssetTab("image")}>{i18nText("auto.baffe60bec0e", {}, "canvas")}</button>
              <button className={assetTab === "workflow" ? "active" : ""} type="button" onClick={() => setAssetTab("workflow")}>{i18nText("auto.58c10c22a498", {}, "canvas")}</button>
            </div>
            <select className="canvas-asset-select" defaultValue="default">
              <option value="default">{i18nText("auto.026a8bcf9671", {}, "canvas")}</option>
              <option value="project">{i18nText("auto.21be5c91a155", {}, "canvas")}</option>
            </select>
            <div className="canvas-asset-category-row">
              <select className="canvas-asset-select" defaultValue="all">
                <option value="all">{i18nText("auto.59c9e8bab531", {}, "canvas")}</option>
                <option value="uploads">{i18nText("auto.4d1c1a5d0b56", {}, "canvas")}</option>
                <option value="outputs">{i18nText("auto.242f0da38f33", {}, "canvas")}</option>
              </select>
              <button className="icon-button" type="button" title={i18nText("auto.1b30771c0a8a", {}, "canvas")}><FolderPlus size={16} /></button>
              <button className="icon-button" type="button" title={i18nText("auto.dc2577ec8936", {}, "canvas")}><Pencil size={16} /></button>
            </div>
            <div className="canvas-asset-drop-zone" onDragOver={(event) => event.preventDefault()} onDrop={(event) => void onDrop(event)}>{i18nText("auto.6024cc536fab", {}, "canvas")}</div>
            {assetTab === "workflow" ? (
              <div className="canvas-manager-empty">
                <Package size={26} />
                <strong>{i18nText("auto.b09ebf47212d", {}, "canvas")}</strong>
                <p>{i18nText("auto.c4e0b59a6b16", {}, "canvas")}</p>
                <button className="button primary" type="button" onClick={() => setWorkflowOpen(true)}>{i18nText("auto.8581785aa032", {}, "canvas")}</button>
              </div>
            ) : (
              <div className="canvas-asset-list">
                {assets.map((asset) => (
                  <button
                    type="button"
                    key={asset.id}
                    className="canvas-asset-item"
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("application/json", JSON.stringify(asset))}
                    onClick={() =>
                      addNode("image", undefined, { name: asset.name, asset_id: asset.id, url: assetContentURL(asset.id), media_type: asset.media_type, mime_type: asset.mime_type })
                    }
                  >
                    <img src={assetThumbnailURL(asset.id)} alt={asset.name} />
                    <span>{asset.name}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </aside>
      )}
      {workflowOpen && (
        <aside className="canvas-side-panel workflow">
          <PanelHead title={i18nText("auto.58c10c22a498", {}, "canvas")} onClose={() => setWorkflowOpen(false)} />
          <div className="canvas-workflow-actions">
            <p>{i18nText("auto.503e6c220ab4", {}, "canvas")}</p>
            <div className="canvas-workflow-drop" onClick={() => workflowInputRef.current?.click()} onDragOver={(event) => event.preventDefault()} onDrop={workflowDrop}>{i18nText("auto.f9f8b440351c", {}, "canvas")}</div>
            <button className="button" type="button" disabled={!selectedNodes.length} onClick={() => void exportWorkflowJSON()}>
              <Download size={16} />{i18nText("auto.90308670f32a", {}, "canvas")}</button>
            <button className="button" type="button" disabled={!selectedNodes.length} onClick={() => void exportWorkflowPackageJSON()}>
              <Download size={16} />{i18nText("auto.ab93e1fb1ba8", {}, "canvas")}</button>
            <button className="button primary" type="button" onClick={() => workflowInputRef.current?.click()}>
              <FileUp size={16} />{i18nText("auto.83c68a5c293b", {}, "canvas")}</button>
            <input ref={workflowInputRef} hidden type="file" accept="application/json,.json" onChange={importWorkflowFile} />
          </div>
        </aside>
      )}
      {logOpen && (
        <aside className="canvas-side-panel">
          <PanelHead title={i18nText("auto.c360c57c46b1", {}, "canvas")} onClose={() => setLogOpen(false)} />
          <pre className="canvas-log">{JSON.stringify(canvas?.logs || [], null, 2)}</pre>
        </aside>
      )}
      {shortcutOpen && (
        <aside className="canvas-side-panel shortcuts">
          <PanelHead title={i18nText("auto.1f5fb2d5629c", {}, "canvas")} onClose={() => setShortcutOpen(false)} />
          <div className="canvas-shortcuts">
            <Shortcut keys={i18nText("auto.45b0a4454b97", {}, "canvas")} text={i18nText("auto.0652e0e89835", {}, "canvas")} />
            <Shortcut keys="Ctrl + G" text={i18nText("auto.0642cbe8cdf8", {}, "canvas")} />
            <Shortcut keys="Ctrl + Shift + G" text={i18nText("auto.ee745c3ddb4d", {}, "canvas")} />
            <Shortcut keys="Ctrl + Z / Y" text={i18nText("auto.a5942518736f", {}, "canvas")} />
            <Shortcut keys="Ctrl + C / V" text={i18nText("auto.383e67c2aab1", {}, "canvas")} />
            <Shortcut keys="A" text={i18nText("auto.ab44e8dd48cf", {}, "canvas")} />
            <Shortcut keys="Z" text={i18nText("auto.fbd36386d1f3", {}, "canvas")} />
            <Shortcut keys={i18nText("auto.4e163b577873", {}, "canvas")} text={i18nText("auto.3f4e305d7cbf", {}, "canvas")} />
            <Shortcut keys={i18nText("auto.e24daadb3c99", {}, "canvas")} text={i18nText("auto.76628e71e33e", {}, "canvas")} />
            <Shortcut keys="Del" text={i18nText("auto.3cb9550592c8", {}, "canvas")} />
          </div>
        </aside>
      )}
      {assetManagerOpen && (
        <div className="canvas-modal-backdrop" onMouseDown={() => setAssetManagerOpen(false)}>
          <div className="canvas-manager-panel" onMouseDown={(event) => event.stopPropagation()}>
            <PanelHead title={i18nText("auto.ec22cd77680c", {}, "canvas")} onClose={() => setAssetManagerOpen(false)} />
            <div className="canvas-tabs">
              {(["assets", "workflows", "prompts"] as const).map((tab) => (
                <button key={tab} className={assetManagerTab === tab ? "active" : ""} type="button" onClick={() => setAssetManagerTab(tab)}>
                  {tab === "assets" ? i18nText("auto.baffe60bec0e", {}, "canvas") : tab === "workflows" ? i18nText("auto.58c10c22a498", {}, "canvas") : i18nText("auto.d8117fd5fd8e", {}, "canvas")}
                </button>
              ))}
            </div>
            <div className="canvas-manager-body">
              {assetManagerTab === "assets" && (
                <div className="canvas-manager-grid">
                  {assets.map((asset) => (
                    <button key={asset.id} type="button" onClick={() => addNode("image", undefined, { name: asset.name, asset_id: asset.id, media_type: asset.media_type })}>
                      <img src={assetThumbnailURL(asset.id)} alt={asset.name} />
                      <span>{asset.name}</span>
                    </button>
                  ))}
                </div>
              )}
              {assetManagerTab === "workflows" && (
                <div className="canvas-manager-empty">
                  <Workflow size={28} />
                  <strong>{i18nText("auto.b09ebf47212d", {}, "canvas")}</strong>
                  <p>{i18nText("auto.c4e3a2618a1e", {}, "canvas")}</p>
                  <button className="button primary" type="button" onClick={() => setWorkflowOpen(true)}>{i18nText("auto.8581785aa032", {}, "canvas")}</button>
                </div>
              )}
              {assetManagerTab === "prompts" && (
                <div className="canvas-template-list">
                  {promptTemplates.map((template) => (
                    <button key={template.id} type="button" onClick={() => insertTemplateText(template.text)}>
                      <span>{template.category}</span>
                      <strong>{template.title}</strong>
                      <p>{template.text}</p>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      {promptTemplateOpen && (
        <aside className="canvas-side-panel template-panel">
          <PanelHead title={i18nText("auto.e78a34d71855", {}, "canvas")} onClose={() => setPromptTemplateOpen(false)} />
          <div className="canvas-template-panel-body">
            <label className="canvas-search">
              <Search size={15} />
              <input value={promptTemplateSearch} placeholder={i18nText("auto.d4dbfa1fb109", {}, "canvas")} onChange={(event) => setPromptTemplateSearch(event.target.value)} />
            </label>
            <div className="canvas-template-cats">
              {templateCategories.map((category) => (
                <span key={category}>{category}</span>
              ))}
            </div>
            <div className="canvas-template-list">
              {filteredTemplates.map((template) => (
                <button key={template.id} type="button" onClick={() => insertTemplateText(template.text)}>
                  <span>{template.category}</span>
                  <strong>{template.title}</strong>
                  <p>{template.text}</p>
                </button>
              ))}
            </div>
            <button className="button" type="button" onClick={saveActivePromptAsPreset}>
              <Save size={16} />{i18nText("auto.3a0f67b4a104", {}, "canvas")}</button>
          </div>
        </aside>
      )}
      {promptPresetOpen && (
        <aside className="canvas-side-panel preset-panel">
          <PanelHead title={i18nText("auto.b7f3c541fd69", {}, "canvas")} onClose={() => setPromptPresetOpen(false)} />
          <div className="canvas-form-grid">
            <input value={promptPresetName} placeholder={i18nText("auto.bb673aaa962e", {}, "canvas")} onChange={(event) => setPromptPresetName(event.target.value)} />
            <textarea value={promptPresetText} placeholder={i18nText("auto.a1cd793b13c0", {}, "canvas")} onChange={(event) => setPromptPresetText(event.target.value)} />
            <div className="canvas-form-row">
              <button className="button danger" type="button" onClick={() => setPromptPresetText("")}>{i18nText("auto.28b946990964", {}, "canvas")}</button>
              <button className="button primary" type="button" onClick={applyPromptPreset}>{i18nText("auto.3da693be7e73", {}, "canvas")}</button>
            </div>
          </div>
        </aside>
      )}
      {runSettingsOpen && (
        <aside className="canvas-side-panel settings-panel">
          <PanelHead title={i18nText("auto.b484f4827e37", {}, "canvas")} onClose={() => setRunSettingsOpen(false)} />
          <div className="canvas-form-grid">
            <label>Provider / Engine</label>
            <select value={String(canvas?.settings?.engine || smartEngine)} onChange={(event) => updateCanvasSetting("engine", event.target.value)}>
              {ENGINES.map((engine) => (
                <option key={engine} value={engine}>
                  {engine}
                </option>
              ))}
            </select>
            <label>Ratio</label>
            <select value={String(canvas?.settings?.ratio || "source")} onChange={(event) => updateCanvasSetting("ratio", event.target.value)}>
              {RATIOS.map((ratio) => (
                <option key={ratio} value={ratio}>
                  {ratio}
                </option>
              ))}
            </select>
            <label>Resolution</label>
            <input value={String(canvas?.settings?.resolution || "1024x1024")} onChange={(event) => updateCanvasSetting("resolution", event.target.value)} />
            <label>Count</label>
            <input type="number" min={1} max={16} value={Number(canvas?.settings?.count || 1)} onChange={(event) => updateCanvasSetting("count", Number(event.target.value))} />
            <label>Quality</label>
            <select value={String(canvas?.settings?.quality || "standard")} onChange={(event) => updateCanvasSetting("quality", event.target.value)}>
              <option value="standard">standard</option>
              <option value="high">high</option>
              <option value="draft">draft</option>
            </select>
          </div>
        </aside>
      )}
      {outputPreview && (
        <OutputLightbox
          preview={outputPreview}
          compareEnabled={compareEnabled}
          comparePos={comparePos}
          onCompare={() => setCompareEnabled((value) => !value)}
          onComparePos={setComparePos}
          onClose={() => setOutputPreview(null)}
          onPrev={() => setOutputPreview((prev) => (prev ? { ...prev, index: Math.max(0, prev.index - 1) } : prev))}
          onNext={() =>
            setOutputPreview((prev) =>
              prev ? { ...prev, index: Math.min(Math.max(0, outputItems(prev.node).length - 1), prev.index + 1) } : prev
            )
          }
          onDownload={() => void downloadOutputAssets(outputPreview.node)}
          onRerun={() => void runSelectedNode()}
        />
      )}
      {imageEditor && (
        <ImageEditorModal
          state={imageEditor}
          brushTool={brushTool}
          gridRows={gridRows}
          gridCols={gridCols}
          gridGap={gridGap}
          setBrushTool={setBrushTool}
          setGridRows={setGridRows}
          setGridCols={setGridCols}
          setGridGap={setGridGap}
          onMode={(mode) => setImageEditor((prev) => (prev ? { ...prev, mode } : prev))}
          onClose={() => setImageEditor(null)}
          onApply={applyImageEdit}
          url={currentMediaURL(imageEditor.node) || currentThumbnailURL(imageEditor.node)}
        />
      )}
    </section>
  );
}

function PanelHead({ title, onClose }: { title: string; onClose: () => void }) {
  return (
    <div className="canvas-panel-head">
      <strong>{title}</strong>
      <button className="icon-button" type="button" onClick={onClose}>
        <X size={16} />
      </button>
    </div>
  );
}

function Shortcut({ keys, text }: { keys: string; text: string }) {
  return (
    <div className="canvas-shortcut-item">
      <kbd>{keys}</kbd>
      <span>{text}</span>
    </div>
  );
}

function OutputLightbox({
  preview,
  compareEnabled,
  comparePos,
  onCompare,
  onComparePos,
  onClose,
  onPrev,
  onNext,
  onDownload,
  onRerun
}: {
  preview: OutputPreviewState;
  compareEnabled: boolean;
  comparePos: number;
  onCompare: () => void;
  onComparePos: (value: number) => void;
  onClose: () => void;
  onPrev: () => void;
  onNext: () => void;
  onDownload: () => void;
  onRerun: () => void;
}) {
  const items = outputItems(preview.node);
  const item = items[preview.index] || {};
  const url = String(item.asset_id ? assetContentURL(String(item.asset_id)) : item.url || preview.node.url || "");
  const mime = String(item.mime_type || item.media_type || "");
  return (
    <div className="canvas-modal-backdrop output" onMouseDown={onClose}>
      <div className="canvas-output-shell" onMouseDown={(event) => event.stopPropagation()}>
        <div className="canvas-output-preview">
          {mime.startsWith("video") || url.match(/\.(mp4|webm|mov)(\?|$)/i) ? (
            <video src={url} controls playsInline />
          ) : (
            <div className="canvas-output-compare">
              <img src={url} alt="output" />
              {compareEnabled && (
                <div className="canvas-output-compare-layer" style={{ width: `${comparePos}%` }}>
                  <img src={String(item.source_url || url)} alt="source" />
                </div>
              )}
            </div>
          )}
          <button className="preview-nav-btn prev" type="button" onClick={onPrev}>
            <ChevronLeft size={18} />
          </button>
          <button className="preview-nav-btn next" type="button" onClick={onNext}>
            <ChevronRight size={18} />
          </button>
        </div>
        <aside className="canvas-output-side">
          <PanelHead title={i18nText("auto.31ae697bff3e", {}, "canvas")} onClose={onClose} />
          <div className="canvas-form-grid">
            <div className="canvas-output-meta">
              <strong>{String(item.name || preview.node.name || "output")}</strong>
              <span>{preview.index + 1} / {Math.max(1, items.length)}</span>
            </div>
            <label>Compare</label>
            <input type="range" min={1} max={99} value={comparePos} onChange={(event) => onComparePos(Number(event.target.value))} />
            <button className="button" type="button" onClick={onCompare}>
              <Columns2 size={16} />{i18nText("auto.9df1f47385a1", {}, "canvas")}</button>
            <button className="button" type="button" onClick={onDownload}>
              <Archive size={16} />{i18nText("auto.8fb1740a0970", {}, "canvas")}</button>
            <button className="button primary" type="button" onClick={onRerun}>
              <RefreshCw size={16} />{i18nText("auto.20b957fb608c", {}, "canvas")}</button>
            <pre>{String(item.prompt || preview.node.prompt || preview.node.text || "")}</pre>
          </div>
        </aside>
      </div>
    </div>
  );
}

function ImageEditorModal({
  state,
  brushTool,
  gridRows,
  gridCols,
  gridGap,
  setBrushTool,
  setGridRows,
  setGridCols,
  setGridGap,
  onMode,
  onClose,
  onApply,
  url
}: {
  state: ImageEditorState;
  brushTool: "free" | "rect" | "ellipse" | "label" | "text";
  gridRows: number;
  gridCols: number;
  gridGap: number;
  setBrushTool: (value: "free" | "rect" | "ellipse" | "label" | "text") => void;
  setGridRows: (value: number) => void;
  setGridCols: (value: number) => void;
  setGridGap: (value: number) => void;
  onMode: (mode: ImageEditMode) => void;
  onClose: () => void;
  onApply: () => void;
  url: string;
}) {
  const mediaType = String(state.node.media_type || state.node.mime_type || "");
  const isVideo = mediaType.startsWith("video") || url.match(/\.(mp4|webm|mov)(\?|$)/i);
  return (
    <div className="canvas-modal-backdrop" onMouseDown={onClose}>
      <div className="canvas-image-editor" onMouseDown={(event) => event.stopPropagation()}>
        <div className="canvas-image-editor-head">
          <div>
            <strong>{i18nText("auto.08f028a70b80", {}, "canvas")}</strong>
            <span>{state.node.name || state.node.title || "media"}</span>
          </div>
          <div className="canvas-image-editor-modes">
            {(["preview", "crop", "outpaint", "mask", "brush", "grid"] as ImageEditMode[]).map((mode) => (
              <button key={mode} className={state.mode === mode ? "active" : ""} type="button" onClick={() => onMode(mode)}>
                {mode === "preview" ? <Eye size={15} /> : mode === "crop" ? <Crop size={15} /> : mode === "outpaint" ? <Expand size={15} /> : mode === "mask" ? <Brush size={15} /> : mode === "brush" ? <Paintbrush size={15} /> : <Grid3X3 size={15} />}
                {mode}
              </button>
            ))}
          </div>
          <button className="icon-button" type="button" onClick={onClose}>
            <X size={16} />
          </button>
        </div>
        <div className="canvas-image-editor-tools">
          {state.mode === "preview" && (
            <>
              <button className="button" type="button">
                <Columns2 size={16} />{i18nText("auto.9df1f47385a1", {}, "canvas")}</button>
              <button className="button" type="button">
                <ImageDown size={16} />{i18nText("auto.880aa6e421c2", {}, "canvas")}</button>
              {isVideo && (
                <>
                  <button className="button" type="button">
                    <SkipBack size={16} />{i18nText("auto.2a62175ee69c", {}, "canvas")}</button>
                  <button className="button" type="button">
                    <SkipForward size={16} />{i18nText("auto.fe613f2d23fa", {}, "canvas")}</button>
                </>
              )}
            </>
          )}
          {state.mode === "mask" && (
            <>
              <label>{i18nText("auto.b64f5224d5a0", {}, "canvas")}<input type="range" min={4} max={160} defaultValue={42} /></label>
              <button className="button" type="button"><Undo2 size={16} />{i18nText("auto.33feea115164", {}, "canvas")}</button>
              <button className="button" type="button"><Redo2 size={16} />{i18nText("auto.110c21da8c7c", {}, "canvas")}</button>
              <button className="button" type="button"><Eraser size={16} />{i18nText("auto.cb915b76b5fc", {}, "canvas")}</button>
            </>
          )}
          {state.mode === "brush" && (
            <>
              {(["free", "rect", "ellipse", "label", "text"] as const).map((tool) => (
                <button key={tool} className={`button ${brushTool === tool ? "primary" : ""}`} type="button" onClick={() => setBrushTool(tool)}>
                  {tool === "rect" ? <Square size={16} /> : tool === "ellipse" ? <Circle size={16} /> : tool === "text" ? <Type size={16} /> : <Paintbrush size={16} />}
                  {tool}
                </button>
              ))}
              <input type="color" defaultValue="#ff2d55" />
              <label>{i18nText("auto.b64f5224d5a0", {}, "canvas")}<input type="range" min={2} max={80} defaultValue={14} /></label>
            </>
          )}
          {state.mode === "grid" && (
            <>
              <button className="button" type="button" onClick={() => { setGridRows(1); setGridCols(2); }}>1x2</button>
              <button className="button" type="button" onClick={() => { setGridRows(2); setGridCols(1); }}>2x1</button>
              <button className="button" type="button" onClick={() => { setGridRows(2); setGridCols(2); }}>2x2</button>
              <label>{i18nText("auto.7a521e71e37f", {}, "canvas")}<input type="number" min={0} max={20} value={gridRows} onChange={(event) => setGridRows(Number(event.target.value))} /></label>
              <label>{i18nText("auto.b5a3a786ae9d", {}, "canvas")}<input type="number" min={0} max={20} value={gridCols} onChange={(event) => setGridCols(Number(event.target.value))} /></label>
              <label>{i18nText("auto.f7632b784634", {}, "canvas")}<input type="range" min={0} max={240} value={gridGap} onChange={(event) => setGridGap(Number(event.target.value))} /></label>
            </>
          )}
          {state.mode === "outpaint" && <span>{i18nText("auto.065a7180878f", {}, "canvas")}</span>}
        </div>
        <div className={`canvas-image-editor-stage mode-${state.mode}`}>
          {isVideo ? <video src={url} controls playsInline /> : <img src={url} alt={state.node.name || "edit"} />}
          {state.mode === "crop" && <div className="canvas-crop-box"><span /></div>}
          {state.mode === "outpaint" && <div className="canvas-outpaint-box"><span /><span /><span /><span /></div>}
          {state.mode === "mask" && <canvas className="canvas-edit-overlay" />}
          {state.mode === "brush" && <canvas className="canvas-edit-overlay brush" />}
          {state.mode === "grid" && (
            <div className="canvas-grid-overlay" style={{ gridTemplateColumns: `repeat(${Math.max(1, gridCols)}, 1fr)`, gridTemplateRows: `repeat(${Math.max(1, gridRows)}, 1fr)`, gap: gridGap }} />
          )}
        </div>
        <div className="canvas-image-editor-actions">
          <span>100%</span>
          <button className="button" type="button"><RotateCcw size={16} />{i18nText("auto.4759634b8447", {}, "canvas")}</button>
          <button className="button" type="button" onClick={onClose}>{i18nText("auto.503ad898dbbe", {}, "canvas")}</button>
          <button className="button primary" type="button" onClick={onApply}><Crop size={16} />{i18nText("auto.3da693be7e73", {}, "canvas")}</button>
        </div>
      </div>
    </div>
  );
}

function NodeBody({
  node,
  onChange,
  onTemplate,
  onPreview,
  onEdit,
  onRun
}: {
  node: CanvasNode;
  onChange: (patch: Partial<CanvasNode>) => void;
  onTemplate: () => void;
  onPreview: () => void;
  onEdit: (mode: ImageEditMode) => void;
  onRun: () => void;
}) {
  if (node.type === "image" || node.type === "smart-image") {
    const mediaType = String(node.media_type || node.mime_type || "");
    return (
      <div className="canvas-node-body">
        {mediaType.startsWith("audio") ? (
          <div className="canvas-node-audio">
            <strong>{node.name || "audio"}</strong>
            <audio src={node.asset_id ? assetContentURL(String(node.asset_id)) : String(node.url)} controls preload="metadata" />
          </div>
        ) : mediaType.startsWith("video") ? (
          <video className="canvas-node-image" src={node.asset_id ? assetContentURL(String(node.asset_id)) : String(node.url)} controls preload="metadata" />
        ) : mediaType.includes("json") || mediaType.includes("text") || mediaType.includes("markdown") ? (
          <iframe className="canvas-node-doc" src={node.asset_id ? assetContentURL(String(node.asset_id)) : String(node.url)} title={node.name || "document"} />
        ) : node.asset_id || node.url ? (
          <img className="canvas-node-image" src={node.asset_id ? assetThumbnailURL(String(node.asset_id)) : String(node.url)} alt={node.name || "asset"} />
        ) : (
          <div className="canvas-node-placeholder">{i18nText("auto.6f237146ae22", {}, "canvas")}</div>
        )}
        <input value={node.name || ""} placeholder={i18nText("auto.c1c6deaa4f07", {}, "canvas")} onChange={(event) => onChange({ name: event.target.value })} />
        <div className="canvas-node-actions">
          <button type="button" onClick={onPreview}><Eye size={14} />{i18nText("auto.e4e4243cc741", {}, "canvas")}</button>
          <button type="button" onClick={() => onEdit("crop")}><Crop size={14} />{i18nText("auto.5f7dcc1eec16", {}, "canvas")}</button>
          <button type="button" onClick={() => onEdit("mask")}><Brush size={14} />{i18nText("auto.ddb0fd98448b", {}, "canvas")}</button>
          <button type="button" onClick={() => onEdit("grid")}><Grid3X3 size={14} />{i18nText("auto.702ea533d7fb", {}, "canvas")}</button>
        </div>
      </div>
    );
  }
  if (node.type === "prompt" || node.type === "llm" || node.type === "smart-prompt") {
    return (
      <div className="canvas-node-body">
        <div className="canvas-prompt-toolbar">
          <span>{String(node.text || "").length} / 20,000</span>
        </div>
        <textarea value={node.text || ""} placeholder={i18nText("auto.d89c9a5c4c4d", {}, "canvas")} onChange={(event) => onChange({ text: event.target.value })} />
        <div className="canvas-node-actions">
          <button type="button" onClick={onTemplate}><Library size={14} />{i18nText("auto.d12ca4d6d1c4", {}, "canvas")}</button>
          <button type="button" onClick={() => onChange({ text: `${String(node.text || "")}\n--style cinematic --quality high` })}>
            <Sparkles size={14} />{i18nText("auto.5862660d878a", {}, "canvas")}</button>
        </div>
        {node.type === "llm" && (
          <div className="canvas-node-subpanel">
            <label>Chat input</label>
            <textarea value={String(node.chatInput || "")} placeholder={i18nText("auto.99eb1fd7d7d6", {}, "canvas")} onChange={(event) => onChange({ chatInput: event.target.value })} />
            <label>System prompt</label>
            <input value={String(node.systemPrompt || "")} onChange={(event) => onChange({ systemPrompt: event.target.value })} />
          </div>
        )}
      </div>
    );
  }
  if (node.type === "loop" || node.type === "smart-loop") {
    return (
      <div className="canvas-node-body compact">
        <label>{i18nText("auto.b46a4d687055", {}, "canvas")}</label>
        <input type="number" min={1} max={99} value={Number(node.count || 3)} onChange={(event) => onChange({ count: Number(event.target.value) })} />
        <label>{i18nText("auto.5095011e2683", {}, "canvas")}</label>
        <select value={String(node.mode || "serial")} onChange={(event) => onChange({ mode: event.target.value })}>
          <option value="serial">serial</option>
          <option value="batch">batch</option>
          <option value="cascade">cascade</option>
        </select>
        <label>{i18nText("auto.65440c4de82b", {}, "canvas")}</label>
        <textarea value={String(node.variables || "")} placeholder={i18nText("auto.44437a2a7e6d", {}, "canvas")} onChange={(event) => onChange({ variables: event.target.value })} />
        <label className="canvas-check"><input type="checkbox" checked={Boolean(node.showPrompt)} onChange={(event) => onChange({ showPrompt: event.target.checked })} />{i18nText("auto.3a826d68c9c5", {}, "canvas")}</label>
        <label className="canvas-check"><input type="checkbox" checked={Boolean(node.imageInput)} onChange={(event) => onChange({ imageInput: event.target.checked })} />{i18nText("auto.4b2d2214a1a5", {}, "canvas")}</label>
      </div>
    );
  }
  if (["generator", "msgen", "video"].includes(String(node.type))) {
    return (
      <div className="canvas-node-body compact">
        <label>Provider</label>
        <select value={String(node.provider || (node.type === "msgen" ? "modelscope" : "api"))} onChange={(event) => onChange({ provider: event.target.value })}>
          <option value="api">api</option>
          <option value="volcengine">volcengine</option>
          <option value="modelscope">modelscope</option>
          <option value="deepseek">deepseek</option>
        </select>
        <label>Model</label>
        <input value={node.model || ""} placeholder="model" onChange={(event) => onChange({ model: event.target.value })} />
        <label>Ratio / Resolution</label>
        <div className="canvas-node-row">
          <select value={String(node.ratio || "source")} onChange={(event) => onChange({ ratio: event.target.value })}>
            {RATIOS.map((ratio) => <option key={ratio} value={ratio}>{ratio}</option>)}
          </select>
          <input value={String(node.resolution || "1024x1024")} onChange={(event) => onChange({ resolution: event.target.value })} />
        </div>
        <label>Count / Quality</label>
        <div className="canvas-node-row">
          <input type="number" min={1} max={16} value={Number(node.count || 1)} onChange={(event) => onChange({ count: Number(event.target.value) })} />
          <select value={String(node.quality || "standard")} onChange={(event) => onChange({ quality: event.target.value })}>
            <option value="draft">draft</option>
            <option value="standard">standard</option>
            <option value="high">high</option>
          </select>
        </div>
        {node.type === "video" && (
          <>
            <label>Duration / FPS</label>
            <div className="canvas-node-row">
              <input type="number" min={1} max={30} value={Number(node.duration || 5)} onChange={(event) => onChange({ duration: Number(event.target.value) })} />
              <input type="number" min={1} max={60} value={Number(node.fps || 24)} onChange={(event) => onChange({ fps: Number(event.target.value) })} />
            </div>
          </>
        )}
        <div className="canvas-node-actions">
          <button type="button" onClick={onRun}><Play size={14} />{i18nText("auto.18c6945a3791", {}, "canvas")}</button>
          <button type="button" onClick={onRun}><Workflow size={14} />{i18nText("auto.d56975e6e4c4", {}, "canvas")}</button>
        </div>
      </div>
    );
  }
  if (node.type === "rh" || node.type === "comfy") {
    return (
      <div className="canvas-node-body compact">
        <label>{node.type === "rh" ? "RunningHub workflow/app" : "Comfy workflow"}</label>
        <input value={String(node.workflowId || node.workflow || "")} placeholder="workflow id / name" onChange={(event) => onChange({ workflowId: event.target.value })} />
        <label>Inputs</label>
        <textarea value={String(node.inputsText || "")} placeholder="prompt/image/video/audio field mapping" onChange={(event) => onChange({ inputsText: event.target.value })} />
        <label>Params JSON</label>
        <textarea value={String(node.paramsText || "{}")} onChange={(event) => onChange({ paramsText: event.target.value })} />
        <label className="canvas-check"><input type="checkbox" checked={Boolean(node.randomSeed)} onChange={(event) => onChange({ randomSeed: event.target.checked })} />{i18nText("auto.3de7bfbe5476", {}, "canvas")}</label>
        <div className="canvas-node-actions">
          <button type="button" onClick={onRun}><Play size={14} />{i18nText("auto.18c6945a3791", {}, "canvas")}</button>
          <button type="button" onClick={onRun}><Workflow size={14} />{i18nText("auto.d56975e6e4c4", {}, "canvas")}</button>
        </div>
      </div>
    );
  }
  if (node.type === "ltxDirector") {
    return (
      <div className="canvas-node-body compact">
        <label>Global prompt</label>
        <textarea value={String(node.globalPrompt || "")} onChange={(event) => onChange({ globalPrompt: event.target.value })} />
        <label>Timeline segments</label>
        <textarea value={String(node.timelineText || "0-5s: scene description")} onChange={(event) => onChange({ timelineText: event.target.value })} />
        <label>Frame rate</label>
        <input type="number" min={1} max={60} value={Number(node.frameRate || 24)} onChange={(event) => onChange({ frameRate: Number(event.target.value) })} />
        <div className="canvas-node-actions">
          <button type="button" onClick={onRun}><Play size={14} />{i18nText("auto.18c6945a3791", {}, "canvas")}</button>
          <button type="button" onClick={() => onChange({ timeline_exported_at: new Date().toISOString() })}><Download size={14} />{i18nText("auto.4cb8fc57003d", {}, "canvas")}</button>
        </div>
      </div>
    );
  }
  if (["output", "group", "promptGroup", "smart-group"].includes(String(node.type))) {
    return (
      <div className="canvas-node-body compact">
        <input value={node.model || ""} placeholder="model / output name" onChange={(event) => onChange({ model: event.target.value })} />
        {String(node.type).includes("group") ? (
          <div className="canvas-node-subpanel">
            <p>{i18nText("auto.765b6d88d183", {}, "canvas")}</p>
            <label>{i18nText("auto.bd66457b953c", {}, "canvas")}</label>
            <textarea value={Array.isArray(node.items) ? node.items.map(String).join("\n") : ""} onChange={(event) => onChange({ items: event.target.value.split("\n").filter(Boolean) })} />
          </div>
        ) : node.type === "output" ? (
          <p>{outputItems(node).length ? i18nText("auto.6977244630ad", {
            value0: outputItems(node).length
          }, "canvas") : i18nText("auto.3440fb252192", {}, "canvas")}</p>
        ) : (
          <p>{i18nText("auto.093ac3c6d464", {}, "canvas")}</p>
        )}
        {node.type === "output" && (
          <textarea
            value={JSON.stringify(node.images || [], null, 2)}
            placeholder={i18nText("auto.316055bef872", {}, "canvas")}
            onChange={(event) => {
              try {
                onChange({ images: JSON.parse(event.target.value) });
              } catch {
                onChange({ output_text: event.target.value });
              }
            }}
          />
        )}
      </div>
    );
  }
  return null;
}
