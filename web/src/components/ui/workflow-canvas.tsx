import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Box,
  Boxes,
  Braces,
  CircleDot,
  Database,
  Eye,
  GitBranch,
  MoreHorizontal,
  Play,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import {
  Handle,
  Position,
  type Connection,
  type Edge,
  type Node,
  type NodeProps,
  type NodeTypes,
} from "@xyflow/react";
import { useEffect, type ReactElement } from "react";
import { z } from "zod";

import type {
  CanvasEdge,
  CanvasGraph,
  CanvasNodeInstance,
  CanvasNodeRun,
  ConnectionType,
  NodeDefinition,
  PortDefinition,
  RunScopeMode,
} from "@/shared/api/generated/workflow-canvas-client";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { Input } from "./input";
import { Label } from "./label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./select";
import { Switch } from "./switch";
import { Textarea } from "./textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { translate as i18nText } from "@/i18n";
import { createUUID } from "@/shared/uuid";
import styles from "./workflow-canvas.module.css";

export interface WorkflowNodeOutputPreview {
  artifactId?: string;
  name?: string | null;
  mediaType?: string | null;
  previewRef?: string | null;
  status: string;
}

export interface WorkflowCanvasNodeData extends Record<string, unknown> {
  instance: CanvasNodeInstance;
  definition?: NodeDefinition;
  run?: CanvasNodeRun;
  outputs?: WorkflowNodeOutputPreview[];
  canEdit: boolean;
  canRun: boolean;
  onRun?: (nodeId: string, mode: RunScopeMode) => void;
  onOpenInspector?: (nodeId: string) => void;
  onConfigChange?: (nodeId: string, config: Record<string, unknown>) => void;
}

export type WorkflowCanvasNode = Node<WorkflowCanvasNodeData, "workflowCanvas">;
export type WorkflowCanvasEdgeData = Record<string, unknown> & {
  connectionType: ConnectionType;
  order?: number | null;
  enabled: boolean;
  display?: Record<string, unknown>;
};
export type WorkflowCanvasEdge = Edge<WorkflowCanvasEdgeData>;

const configFormSchema = z.object({
  config: z.record(z.string(), z.unknown()),
});

const canvasText = (key: string, values: Record<string, unknown> = {}) => i18nText(`v17.${key}`, values, "canvas");

type ConfigValues = z.infer<typeof configFormSchema>;
type JsonSchemaProperty = {
  type?: string;
  title?: string;
  description?: string;
  enum?: unknown[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  format?: string;
};

export const workflowCanvasNodeTypes: NodeTypes = {
  workflowCanvas: WorkflowCanvasNodeCard,
};

export function definitionKey(nodeType: string, version: string) {
  return `${nodeType}@${version}`;
}

export function graphToFlow(
  graph: CanvasGraph,
  definitions: Map<string, NodeDefinition>,
  options: {
    canEdit: boolean;
    canRun: boolean;
    runs?: Map<string, CanvasNodeRun>;
    outputs?: Map<string, WorkflowNodeOutputPreview[]>;
    onRun?: WorkflowCanvasNodeData["onRun"];
    onOpenInspector?: WorkflowCanvasNodeData["onOpenInspector"];
    onConfigChange?: WorkflowCanvasNodeData["onConfigChange"];
  },
): { nodes: WorkflowCanvasNode[]; edges: WorkflowCanvasEdge[] } {
  return {
    nodes: graph.nodes.map((instance) => ({
      id: instance.node_id,
      type: "workflowCanvas",
      position: instance.position,
      width: instance.size?.width,
      height: instance.size?.height,
      data: {
        instance,
        definition: definitions.get(definitionKey(instance.node_type, instance.definition_version)),
        run: options.runs?.get(instance.node_id),
        outputs: options.outputs?.get(instance.node_id),
        canEdit: options.canEdit,
        canRun: options.canRun,
        onRun: options.onRun,
        onOpenInspector: options.onOpenInspector,
        onConfigChange: options.onConfigChange,
      },
    })),
    edges: graph.edges.map((edge) => ({
      id: edge.edge_id,
      className: "omnimam-canvas-edge",
      source: edge.source_node_id,
      sourceHandle: edge.source_port_key,
      target: edge.target_node_id,
      targetHandle: edge.target_port_key,
      type: "smoothstep",
      animated: edge.connection_type === "control",
      data: {
        connectionType: edge.connection_type,
        order: edge.order,
        enabled: edge.enabled,
        display: edge.display,
      },
    })),
  };
}

export function flowToGraph(
  nodes: WorkflowCanvasNode[],
  edges: WorkflowCanvasEdge[],
  previous: CanvasGraph,
  viewport: Record<string, unknown>,
): CanvasGraph {
  return {
    nodes: nodes.map((node) => ({
      ...node.data.instance,
      position: { x: node.position.x, y: node.position.y },
      size: node.width && node.height
        ? { width: node.width, height: node.height }
        : node.data.instance.size,
    })),
    edges: edges.map((edge) => ({
      edge_id: edge.id,
      source_node_id: edge.source,
      source_port_key: edge.sourceHandle || "",
      target_node_id: edge.target,
      target_port_key: edge.targetHandle || "",
      connection_type: edge.data?.connectionType || "data",
      order: edge.data?.order,
      enabled: edge.data?.enabled ?? true,
      display: edge.data?.display,
    })),
    flows: previous.flows,
    groups: previous.groups,
    viewport,
  };
}

export function validateWorkflowConnection(
  connection: Connection,
  nodes: WorkflowCanvasNode[],
  edges: WorkflowCanvasEdge[],
): { valid: boolean; reason?: string; connectionType?: ConnectionType } {
  if (!connection.source || !connection.target || !connection.sourceHandle || !connection.targetHandle) {
    return { valid: false, reason: canvasText("connectionIncomplete") };
  }
  if (connection.source === connection.target) return { valid: false, reason: canvasText("selfConnection") };

  const source = nodes.find((node) => node.id === connection.source);
  const target = nodes.find((node) => node.id === connection.target);
  const sourcePort = source?.data.definition?.ports.find((port) => port.direction === "output" && port.key === connection.sourceHandle);
  const targetPort = target?.data.definition?.ports.find((port) => port.direction === "input" && port.key === connection.targetHandle);
  if (!sourcePort || !targetPort) return { valid: false, reason: canvasText("portUnavailable") };
  if (sourcePort.connection_type !== targetPort.connection_type) return { valid: false, reason: canvasText("portKindMismatch") };
  if (!portTypesCompatible(sourcePort, targetPort)) return { valid: false, reason: canvasText("typeMismatch", { source: sourcePort.data_type, target: targetPort.data_type }) };
  if (targetPort.cardinality === "single" && edges.some((edge) => edge.target === connection.target && edge.targetHandle === connection.targetHandle)) {
    return { valid: false, reason: canvasText("singleInput") };
  }
  if (createsCycle(connection.source, connection.target, edges)) return { valid: false, reason: canvasText("cycleDisabled") };
  return { valid: true, connectionType: sourcePort.connection_type };
}

export function connectionToCanvasEdge(connection: Connection, connectionType: ConnectionType): WorkflowCanvasEdge {
  return {
    id: createUUID(),
    source: connection.source || "",
    sourceHandle: connection.sourceHandle,
    target: connection.target || "",
    targetHandle: connection.targetHandle,
    type: "smoothstep",
    animated: connectionType === "control",
    data: { connectionType, enabled: true },
  };
}

export function NodeConfigInspector({
  node,
  definition,
  disabled,
  onChange,
}: {
  node: CanvasNodeInstance;
  definition?: NodeDefinition;
  disabled: boolean;
  onChange: (config: Record<string, unknown>) => void;
}) {
  const form = useForm<ConfigValues>({
    resolver: zodResolver(configFormSchema),
    defaultValues: { config: asRecord(node.config) },
  });

  useEffect(() => {
    form.reset({ config: asRecord(node.config) });
  }, [form, node.config, node.node_id]);

  const schema = asRecord(definition?.config_schema);
  const properties = Object.entries(asRecord(schema.properties))
    .filter((entry): entry is [string, JsonSchemaProperty] => Boolean(entry[1] && typeof entry[1] === "object"));
  const required = new Set(Array.isArray(schema.required) ? schema.required.map(String) : []);

  function update(key: string, value: unknown) {
    const next = { ...asRecord(form.getValues("config")), [key]: value };
    form.setValue("config", next, { shouldDirty: true, shouldValidate: true });
    onChange(next);
  }

  if (!definition) return <p className={styles.inspectorEmpty}>{canvasText("definitionUnavailable")}</p>;
  if (!properties.length) return <p className={styles.inspectorEmpty}>{canvasText("noEditableConfig")}</p>;

  return (
    <form className={`${styles.configForm} nodrag nowheel`} onSubmit={(event) => event.preventDefault()}>
      {properties.map(([key, property]) => (
        <div className={styles.configField} key={key}>
          <Label htmlFor={`workflow-config-${node.node_id}-${key}`}>
            {property.title || key}
            {required.has(key) ? <span className={styles.requiredMark} aria-hidden="true">*</span> : null}
          </Label>
          <Controller
            control={form.control}
            name="config"
            render={({ field }) => renderConfigControl({
              id: `workflow-config-${node.node_id}-${key}`,
              property,
              value: asRecord(field.value)[key] ?? property.default,
              disabled,
              onChange: (value) => update(key, value),
            })}
          />
          {property.description ? <small>{property.description}</small> : null}
        </div>
      ))}
    </form>
  );
}

function WorkflowCanvasNodeCard({ data, selected }: NodeProps<WorkflowCanvasNode>) {
  const definition = data.definition;
  const inputs = definition?.ports?.filter((port) => port.direction === "input") || [];
  const outputs = definition?.ports?.filter((port) => port.direction === "output") || [];
  const Icon = nodeKindIcon(definition?.node_kind);
  const preview = data.outputs?.find((output) => output.previewRef);
  const configEntries = Object.entries(asRecord(data.instance.config)).slice(0, 3);
  return (
    <article
      className={styles.nodeCard}
      data-selected={selected ? "true" : "false"}
      data-status={data.run?.status ?? "IDLE"}
    >
      <header className={styles.nodeHeader}>
        <span className={styles.nodeKindIcon}><Icon /></span>
        <div className={styles.nodeIdentity}>
          <strong className={styles.nodeTitle}>{definition?.title || data.instance.node_type}</strong>
          <span className={styles.nodeTechnicalId}>{data.instance.node_type} · {data.instance.definition_version}</span>
        </div>
        {data.run ? <StatusBadge value={data.run.status} /> : null}
        <DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <DropdownMenuTrigger asChild>
                <Button className="nodrag" variant="ghost" size="icon-xs" aria-label={canvasText("nodeActions")}><MoreHorizontal /></Button>
              </DropdownMenuTrigger>
            </TooltipTrigger>
            <TooltipContent>{canvasText("nodeActions")}</TooltipContent>
          </Tooltip>
          <DropdownMenuContent align="end">
            <DropdownMenuItem disabled={!data.canEdit} onSelect={() => data.onOpenInspector?.(data.instance.node_id)}><SlidersHorizontal />{canvasText("editConfig")}</DropdownMenuItem>
            <DropdownMenuItem disabled={!data.canRun} onSelect={() => data.onRun?.(data.instance.node_id, "only_nodes")}><Play />{canvasText("runNode")}</DropdownMenuItem>
            <DropdownMenuItem disabled={!data.canRun} onSelect={() => data.onRun?.(data.instance.node_id, "until_nodes")}><GitBranch />{canvasText("runUntilNode")}</DropdownMenuItem>
            <DropdownMenuItem disabled={!data.canRun} onSelect={() => data.onRun?.(data.instance.node_id, "from_nodes")}><GitBranch />{canvasText("runFromNode")}</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </header>
      <div className={styles.nodeBody}>
        {inputs.map((port) => <PortRow key={`input-${port.key}`} port={port} side="input" />)}
        {preview ? (
          <div className={styles.nodePreview}>
            {preview.mediaType?.startsWith("video") ? <video src={preview.previewRef || undefined} muted /> : <img src={preview.previewRef || undefined} alt={preview.name || definition?.title || canvasText("nodeOutput")} />}
          </div>
        ) : definition && data.onConfigChange ? (
          <div className={styles.inlineConfig}>
            <NodeConfigInspector
              node={data.instance}
              definition={definition}
              disabled={!data.canEdit}
              onChange={(config) => data.onConfigChange?.(data.instance.node_id, config)}
            />
          </div>
        ) : configEntries.length ? (
          <dl className={styles.configSummary}>
            {configEntries.map(([key, value]) => <div className={styles.configSummaryRow} key={key}><dt>{key}</dt><dd>{previewValue(value)}</dd></div>)}
          </dl>
        ) : <div className={styles.nodeEmpty}><Braces />{canvasText("waitingConfig")}</div>}
        {outputs.map((port) => <PortRow key={`output-${port.key}`} port={port} side="output" />)}
      </div>
      {data.run ? <footer className={styles.nodeFooter}><span>{Math.round(data.run.progress * 100)}%</span><div className={styles.progressTrack}><i className={styles.progressFill} style={{ width: `${Math.max(0, Math.min(100, data.run.progress * 100))}%` }} /></div><span>{canvasText("outputCount", { count: data.run.output_count })}</span></footer> : null}
    </article>
  );
}

function PortRow({ port, side }: { port: PortDefinition; side: "input" | "output" }) {
  const target = side === "input";
  return (
    <div className={styles.portRow} data-side={side}>
      <Handle className={styles.portHandle} id={port.key} type={target ? "target" : "source"} position={target ? Position.Left : Position.Right} />
      <span className={styles.portLabel}>{port.label}</span>
      <code className={styles.portType}>{port.data_type}</code>
      {port.required ? <b className={styles.requiredMark} title={canvasText("required")}>*</b> : null}
    </div>
  );
}

function renderConfigControl({ id, property, value, disabled, onChange }: {
  id: string;
  property: JsonSchemaProperty;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
}): ReactElement {
  if (Array.isArray(property.enum) && property.enum.length) {
    return (
      <Select value={value == null ? undefined : String(value)} disabled={disabled} onValueChange={(next) => onChange(coerce(next, property.type))}>
        <SelectTrigger id={id} size="compact" className="w-full"><SelectValue placeholder={canvasText("choose")} /></SelectTrigger>
        <SelectContent>{property.enum.map((option) => <SelectItem key={String(option)} value={String(option)}>{String(option)}</SelectItem>)}</SelectContent>
      </Select>
    );
  }
  if (property.type === "boolean") return <Switch id={id} checked={Boolean(value)} disabled={disabled} onCheckedChange={onChange} />;
  if (property.type === "object" || property.type === "array") {
    return <Textarea id={id} variant="code" size="compact" value={JSON.stringify(value ?? (property.type === "array" ? [] : {}), null, 2)} disabled={disabled} onChange={(event) => { try { onChange(JSON.parse(event.target.value)); } catch { /* Keep the last valid structured value. */ } }} />;
  }
  return (
    <Input
      id={id}
      variant="compact"
      type={property.type === "number" || property.type === "integer" ? "number" : "text"}
      min={property.minimum}
      max={property.maximum}
      step={property.type === "integer" ? 1 : undefined}
      value={value == null ? "" : String(value)}
      disabled={disabled}
      onChange={(event) => onChange(coerce(event.target.value, property.type))}
    />
  );
}

function portTypesCompatible(source: PortDefinition, target: PortDefinition) {
  if (source.data_type === target.data_type) return true;
  if (source.data_type === "integer" && target.data_type === "number") return true;
  return target.data_type === "json" && source.connection_type === "data";
}

function createsCycle(source: string, target: string, edges: WorkflowCanvasEdge[]) {
  const adjacency = new Map<string, string[]>();
  edges.filter((edge) => edge.data?.enabled !== false).forEach((edge) => adjacency.set(edge.source, [...(adjacency.get(edge.source) || []), edge.target]));
  adjacency.set(source, [...(adjacency.get(source) || []), target]);
  const stack = [target];
  const visited = new Set<string>();
  while (stack.length) {
    const current = stack.pop() || "";
    if (current === source) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    stack.push(...(adjacency.get(current) || []));
  }
  return false;
}

function nodeKindIcon(kind?: NodeDefinition["node_kind"]) {
  if (kind === "data") return Database;
  if (kind === "generator") return Sparkles;
  if (kind === "controller") return SlidersHorizontal;
  if (kind === "orchestrator") return GitBranch;
  if (kind === "viewer") return Eye;
  if (kind === "processor") return Boxes;
  return Box;
}

function coerce(value: string, type?: string) {
  if (type === "integer") return Number.parseInt(value, 10);
  if (type === "number") return Number(value);
  return value;
}

function previewValue(value: unknown) {
  if (value == null) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

function asRecord(value: unknown): Record<string, any> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, any> : {};
}
