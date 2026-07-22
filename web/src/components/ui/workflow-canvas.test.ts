import { describe, expect, it } from "vitest";
import type { CanvasGraph, NodeDefinition } from "@/shared/api/generated/workflow-canvas-client";
import {
  connectionToCanvasEdge,
  definitionKey,
  flowToGraph,
  graphToFlow,
  validateWorkflowConnection,
} from "./workflow-canvas";

const sourceDefinition = definition({
  node_type: "text.input",
  ports: [{ key: "text", label: "Text", direction: "output", data_type: "string", required: true, cardinality: "single", connection_type: "data" }],
});
const targetDefinition = definition({
  node_type: "text.consume",
  ports: [{ key: "prompt", label: "Prompt", direction: "input", data_type: "string", required: true, cardinality: "single", connection_type: "data" }],
});

const graph: CanvasGraph = {
  nodes: [
    { node_id: "source", node_type: sourceDefinition.node_type, definition_version: "1.0.0", position: { x: 10, y: 20 }, config: {}, literal_inputs: {}, ui_state: {} },
    { node_id: "target", node_type: targetDefinition.node_type, definition_version: "1.0.0", position: { x: 320, y: 20 }, config: {}, literal_inputs: {}, ui_state: {} },
  ],
  edges: [],
  flows: [{ flow_id: "main", name: "Main", entry_node_ids: ["source"], output_node_ids: ["target"] }],
  groups: [],
  viewport: { x: 4, y: 8, zoom: .8 },
};

const definitions = new Map([
  [definitionKey(sourceDefinition.node_type, "1.0.0"), sourceDefinition],
  [definitionKey(targetDefinition.node_type, "1.0.0"), targetDefinition],
]);

describe("workflow canvas graph", () => {
  it("preserves stable node and port keys through React Flow conversion", () => {
    const flow = graphToFlow(graph, definitions, { canEdit: true, canRun: true });
    const connection = { source: "source", sourceHandle: "text", target: "target", targetHandle: "prompt" };
    const validation = validateWorkflowConnection(connection, flow.nodes, flow.edges);
    expect(validation).toMatchObject({ valid: true, connectionType: "data" });

    const edge = connectionToCanvasEdge(connection, "data");
    const restored = flowToGraph(flow.nodes, [edge], graph, { x: 20, y: 30, zoom: 1.2 });
    expect(restored.edges[0]).toMatchObject({
      source_node_id: "source",
      source_port_key: "text",
      target_node_id: "target",
      target_port_key: "prompt",
      connection_type: "data",
    });
    expect(restored.flows).toEqual(graph.flows);
    expect(restored.viewport).toEqual({ x: 20, y: 30, zoom: 1.2 });
  });

  it("rejects a second edge into a single-cardinality input", () => {
    const flow = graphToFlow(graph, definitions, { canEdit: true, canRun: true });
    const connection = { source: "source", sourceHandle: "text", target: "target", targetHandle: "prompt" };
    const existing = connectionToCanvasEdge(connection, "data");
    expect(validateWorkflowConnection(connection, flow.nodes, [existing]).valid).toBe(false);
  });

  it("rejects a connection that closes a cycle", () => {
    const reverseSource = definition({
      node_type: "text.consume",
      ports: [
        ...targetDefinition.ports,
        { key: "result", label: "Result", direction: "output", data_type: "string", required: true, cardinality: "single", connection_type: "data" },
      ],
    });
    const reverseTarget = definition({
      node_type: "text.input",
      ports: [
        { key: "input", label: "Input", direction: "input", data_type: "string", required: false, cardinality: "single", connection_type: "data" },
        ...sourceDefinition.ports,
      ],
    });
    const localDefinitions = new Map([
      [definitionKey(reverseTarget.node_type, "1.0.0"), reverseTarget],
      [definitionKey(reverseSource.node_type, "1.0.0"), reverseSource],
    ]);
    const flow = graphToFlow(graph, localDefinitions, { canEdit: true, canRun: true });
    const forward = connectionToCanvasEdge({ source: "source", sourceHandle: "text", target: "target", targetHandle: "prompt" }, "data");
    expect(validateWorkflowConnection({ source: "target", sourceHandle: "result", target: "source", targetHandle: "input" }, flow.nodes, [forward]).valid).toBe(false);
  });
});

function definition(overrides: { node_type: string; ports: NodeDefinition["ports"] }): NodeDefinition {
  return {
    node_type: overrides.node_type,
    definition_version: "1.0.0",
    title: overrides.node_type,
    category: "test",
    node_kind: "data",
    ports: overrides.ports,
    config_schema: {},
    execution_binding: { mode: "passive", binding_version: "1.0.0" },
    availability_scope: "SYSTEM",
    deprecated: false,
    created_at: "2026-07-22T00:00:00Z",
  };
}
