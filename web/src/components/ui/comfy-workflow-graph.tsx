import dagre from "@dagrejs/dagre";
import { forwardRef, useImperativeHandle, useRef } from "react";
import {
  Background,
  Controls,
  Handle,
  MiniMap,
  Position,
  ReactFlow,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Checkbox } from "./checkbox";

import { translate as i18nText } from "@/i18n";

type JsonRecord = Record<string, unknown>;
const API_NODE_WIDTH = 320;
const API_NODE_BASE_HEIGHT = 103;
const API_NODE_PARAMETER_HEIGHT = 30;

type GraphData = {
  title: string;
  nodeType: string;
  parameters: Array<{
    name: string;
    value: string;
    valueTitle: string;
    connection: boolean;
    selectable?: boolean;
    selected?: boolean;
    onToggle?: () => void;
  }>;
  outputs: Array<{
    index: number;
    name: string;
    selectable?: boolean;
    selected?: boolean;
    onToggle?: () => void;
  }>;
} & Record<string, unknown>;

type GraphConfiguration = {
  editableKeys: Set<string>;
  selectedKeys: Set<string>;
  onToggle: (nodeID: string, inputName: string) => void;
  outputOptions?: Map<string, string>;
  selectedOutputKeys?: Set<string>;
  onToggleOutput?: (nodeID: string, outputIndex: number) => void;
};

export type NodeHighlight = { id: string; kind: "input" | "output"; key?: string } | null;
export type ComfyWorkflowGraphHandle = {
  setHighlightedNode: (highlightedNode: NodeHighlight) => void;
  toggleHighlightedNode: (highlightedNode: Exclude<NodeHighlight, null>) => void;
};

export type ComfyWorkflowKind = "visual_workflow" | "api_workflow";

export function detectComfyWorkflow(value: unknown): ComfyWorkflowKind {
  if (!record(value)) throw new Error(i18nText("auto.c65fd80d0d7d", {}, "common"));
  if (Array.isArray(value.nodes) && Array.isArray(value.links))
    return "visual_workflow";
  const nodes = Object.values(value);
  if (
    nodes.length > 0 &&
    nodes.every(
      (node) =>
        record(node) &&
        typeof node.class_type === "string" &&
        record(node.inputs),
    )
  )
    return "api_workflow";
  throw new Error(i18nText("auto.c5f57634f3d1", {}, "common"));
}

export const ComfyWorkflowGraph = forwardRef<ComfyWorkflowGraphHandle, {
  value: Record<string, unknown>;
  kind?: ComfyWorkflowKind;
  className?: string;
  configuration?: GraphConfiguration;
}>(function ComfyWorkflowGraph({
  value,
  kind,
  className = "",
  configuration,
}, ref) {
  const graphRef = useRef<HTMLDivElement>(null);
  const highlightedNodeRef = useRef<NodeHighlight>(null);
  const graph = buildGraph(
    value,
    kind ?? detectComfyWorkflow(value),
    configuration,
  );
  useImperativeHandle(ref, () => {
    const setHighlightedNode = (highlightedNode: NodeHighlight) => {
      highlightedNodeRef.current = highlightedNode;
      applyNodeHighlight(graphRef.current, highlightedNode);
    };
    return {
      setHighlightedNode,
      toggleHighlightedNode: (highlightedNode) => {
        const current = highlightedNodeRef.current;
        setHighlightedNode(current?.id === highlightedNode.id && current.kind === highlightedNode.kind && current.key === highlightedNode.key ? null : highlightedNode);
      },
    };
  }, []);
  return (
    <div ref={graphRef} className={`comfy-workflow-graph ${className}`}>
      <ReactFlow
        nodes={graph.nodes}
        edges={graph.edges}
        nodeTypes={nodeTypes}
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable
        fitView
        fitViewOptions={{ padding: 0.18 }}
        minZoom={0.1}
      >
        <Background color="var(--border)" gap={24} size={1} />
        <Controls showInteractive={false} />
        <MiniMap
          pannable
          zoomable
          nodeColor="var(--primary)"
          maskColor="rgba(15, 23, 42, .12)"
        />
      </ReactFlow>
    </div>
  );
});

function ComfyNode({ data }: NodeProps<Node<GraphData>>) {
  const hasSelectedParameter = data.parameters.some(
    (parameter) => parameter.selectable && parameter.selected,
  ) || data.outputs.some((output) => output.selectable && output.selected);
  return (
    <div
      className={`comfy-workflow-node${hasSelectedParameter ? " is-configured" : ""}`}
    >
      <header>
        <strong>{data.title}</strong>
        <span>{data.nodeType}</span>
      </header>
      <div className="comfy-workflow-node-body">
        {data.parameters.map((parameter) => (
          <div
            className={`comfy-workflow-parameter${parameter.selectable ? " is-selectable" : ""}${parameter.selected ? " is-selected" : ""}`}
            key={parameter.name}
          >
            {parameter.connection ? (
              <Handle
                type="target"
                position={Position.Left}
                id={`input-${parameter.name}`}
              />
            ) : null}
            {parameter.selectable ? (
              <Checkbox
                className="workflow-input-checkbox nodrag nopan"
                checked={parameter.selected}
                aria-label={i18nText("auto.a0a3bd653d61", {
                  value0: parameter.name
                }, "common")}
                onCheckedChange={parameter.onToggle}
                onPointerDown={(event) => event.stopPropagation()}
              />
            ) : (
              <span className="workflow-parameter-selection-slot" aria-hidden="true" />
            )}
            <span className="workflow-parameter-name" title={parameter.name}>
              {parameter.name}
            </span>
            <code
              className={parameter.connection ? "is-connection" : undefined}
              title={parameter.valueTitle}
            >
              {parameter.value}
            </code>
          </div>
        ))}
        {data.outputs.map((output) => (
          <div
            className={`comfy-workflow-output${output.selectable ? " is-selectable" : ""}${output.selected ? " is-selected" : ""}`}
            key={`${output.name}-${output.index}`}
          >
            {output.selectable ? (
              <Checkbox
                className="workflow-output-checkbox nodrag nopan"
                checked={output.selected}
                aria-label={i18nText("workflowGraph.selectOutput", {
                  name: output.name,
                }, "common")}
                onCheckedChange={output.onToggle}
                onPointerDown={(event) => event.stopPropagation()}
              />
            ) : null}
            <span>{output.name}</span>
            <Handle
              type="source"
              position={Position.Right}
              id={`output-${output.index}`}
            />
          </div>
        ))}
      </div>
    </div>
  );
}

const nodeTypes: NodeTypes = { comfyWorkflow: ComfyNode };

function buildGraph(
  value: JsonRecord,
  kind: ComfyWorkflowKind,
  configuration?: GraphConfiguration,
): { nodes: Node<GraphData>[]; edges: Edge[] } {
  return kind === "visual_workflow"
    ? visualGraph(value)
    : apiGraph(value, configuration);
}

function visualGraph(value: JsonRecord) {
  const rawNodes = value.nodes as JsonRecord[];
  const rawLinks = value.links as unknown[][];
  const nodes: Node<GraphData>[] = rawNodes.filter(record).map((node) => {
    const id = String(node.id);
    const position = Array.isArray(node.pos) ? node.pos : [0, 0];
    const inputs = Array.isArray(node.inputs) ? node.inputs.filter(record) : [];
    const outputs = Array.isArray(node.outputs)
      ? node.outputs.filter(record)
      : [];
    return {
      id,
      type: "comfyWorkflow",
      position: { x: number(position[0]), y: number(position[1]) },
      data: {
        title: typeof node.title === "string" ? node.title : String(node.type),
        nodeType: String(node.type),
        parameters: inputs.map((input) => ({
          name: String(input.name ?? i18nText("auto.71ef3600c677", {}, "common")),
          value: input.link == null ? i18nText("auto.399ebc651db1", {}, "common") : i18nText("auto.b120a505b570", {
            value0: String(input.link)
          }, "common"),
          valueTitle: input.link == null ? i18nText("auto.399ebc651db1", {}, "common") : i18nText("auto.b120a505b570", {
            value0: String(input.link)
          }, "common"),
          connection: input.link != null,
        })),
        outputs: outputs.map((output, index) => ({
          index,
          name: String(output.name ?? i18nText("auto.e6d0947a7bf3", {}, "common")),
        })),
      },
    };
  });
  const edges: Edge[] = rawLinks
    .filter((link) => Array.isArray(link) && link.length >= 5)
    .map((link) => ({
      id: `link-${String(link[0])}`,
      source: String(link[1]),
      sourceHandle: `output-${String(link[2])}`,
      target: String(link[3]),
      targetHandle: `input-${inputName(rawNodes, link[3], link[4])}`,
    }));
  return { nodes, edges };
}

export function apiGraph(
  value: JsonRecord,
  configuration?: GraphConfiguration,
) {
  const layout = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}));
  layout.setGraph({ rankdir: "LR", nodesep: 42, ranksep: 86 });
  const entries = Object.entries(value).filter(
    (entry): entry is [string, JsonRecord] => record(entry[1]),
  );
  const edges: Edge[] = [];
  for (const [id, node] of entries) {
    const inputCount = Object.keys(
      record(node.inputs) ? node.inputs : {},
    ).length;
    const outputCount = configuredOutputs(id, configuration).length || 1;
    layout.setNode(id, {
      width: API_NODE_WIDTH,
      height: apiNodeHeight(inputCount, outputCount),
    });
  }
  for (const [target, node] of entries)
    for (const [name, input] of Object.entries(
      record(node.inputs) ? node.inputs : {},
    )) {
      if (
        Array.isArray(input) &&
        input.length === 2 &&
        value[String(input[0])]
      ) {
        layout.setEdge(String(input[0]), target);
        edges.push({
          id: `${input[0]}-${target}-${name}`,
          source: String(input[0]),
          sourceHandle: `output-${String(input[1])}`,
          target,
          targetHandle: `input-${name}`,
        });
      }
    }
  dagre.layout(layout);
  const nodes = entries.map(([id, node]) => {
    const point = layout.node(id);
    const inputs = record(node.inputs) ? node.inputs : {};
    const outputs = configuredOutputs(id, configuration);
    const height = apiNodeHeight(
      Object.keys(inputs).length,
      outputs.length || 1,
    );
    return {
      id,
      type: "comfyWorkflow",
      position: {
        x: point.x - API_NODE_WIDTH / 2,
        y: point.y - height / 2,
      },
      data: {
        title:
          record(node._meta) && typeof node._meta.title === "string"
            ? node._meta.title
            : String(node.class_type),
        nodeType: String(node.class_type),
        parameters: Object.entries(inputs).map(([name, input]) => {
          const key = `${id}:${name}`;
          const selectable = Boolean(configuration?.editableKeys.has(key));
          const connection =
            Array.isArray(input) &&
            input.length === 2 &&
            Boolean(value[String(input[0])]);
          const valuePreview = apiParameterPreview(input, connection);
          return {
            name,
            value: valuePreview,
            valueTitle: connection ? valuePreview : fullPreview(input),
            connection,
            selectable,
            selected: configuration?.selectedKeys.has(key),
            onToggle: selectable
              ? () => configuration?.onToggle(id, name)
              : undefined,
          };
        }),
        outputs: outputs.length
          ? outputs.map(({ index, key, name }) => ({
              index,
              name,
              selectable: true,
              selected: configuration?.selectedOutputKeys?.has(key),
              onToggle: () => configuration?.onToggleOutput?.(id, index),
            }))
          : [{ index: 0, name: i18nText("auto.e6d0947a7bf3", {}, "common") }],
      },
    } satisfies Node<GraphData>;
  });
  return { nodes, edges };
}

export function nodeHighlightClass(nodeID: string, highlightedNode: NodeHighlight) {
  return highlightedNode?.id === nodeID
    ? `is-highlighted-${highlightedNode.kind}`
    : null;
}

function applyNodeHighlight(root: HTMLDivElement | null, highlightedNode: NodeHighlight) {
  const nodeElements = root?.querySelectorAll<HTMLElement>(".react-flow__node") ?? [];
  let matched = false;
  nodeElements.forEach((element) => {
    element.classList.remove("is-highlighted-input", "is-highlighted-output");
    const highlightClass = nodeHighlightClass(element.dataset.id || "", highlightedNode);
    if (highlightClass) {
      element.classList.add(highlightClass);
      matched = true;
    }
  });
  root?.classList.toggle("has-highlighted-node", matched);
}

export function apiNodeHeight(inputCount: number, outputCount = 1) {
  return (
    API_NODE_BASE_HEIGHT +
    (inputCount + Math.max(1, outputCount) - 1) * API_NODE_PARAMETER_HEIGHT
  );
}

function configuredOutputs(
  nodeID: string,
  configuration?: GraphConfiguration,
) {
  const prefix = `${nodeID}:`;
  return [...(configuration?.outputOptions ?? new Map())]
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, name]) => ({
      key,
      name,
      index: Number(key.slice(prefix.length)),
    }))
    .sort((left, right) => left.index - right.index);
}

function inputName(nodes: JsonRecord[], nodeID: unknown, index: unknown) {
  const node = nodes.find((item) => String(item.id) === String(nodeID));
  const inputs =
    node && Array.isArray(node.inputs) ? node.inputs.filter(record) : [];
  return String(inputs[number(index)]?.name ?? index);
}
function record(value: unknown): value is JsonRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function number(value: unknown) {
  return typeof value === "number" ? value : Number(value) || 0;
}
function preview(value: unknown) {
  const text = fullPreview(value);
  return text.length > 42 ? `${text.slice(0, 39)}...` : text;
}

export function apiParameterPreview(value: unknown, connection: boolean) {
  if (connection && Array.isArray(value) && value.length === 2) {
    return i18nText("workflowGraph.connectionSource", {
      nodeId: String(value[0]),
      outputIndex: String(value[1]),
    }, "common");
  }
  return preview(value);
}

function fullPreview(value: unknown) {
  if (typeof value === "string") return value;
  const serialized = JSON.stringify(value);
  return serialized === undefined ? String(value) : serialized;
}
