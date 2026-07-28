import { createRef } from "react";
import { act, render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  apiGraph,
  apiNodeHeight,
  apiParameterPreview,
  ComfyWorkflowGraph,
  nodeHighlightClass,
  type ComfyWorkflowGraphHandle,
} from "./comfy-workflow-graph";

describe("Comfy workflow graph layout", () => {
  it("accounts for the header, output, and every parameter row", () => {
    expect(apiNodeHeight(0)).toBe(103);
    expect(apiNodeHeight(2)).toBe(163);
    expect(apiNodeHeight(10)).toBe(403);
    expect(apiNodeHeight(2, 3)).toBe(223);
  });

  it("keeps nodes with different parameter counts from overlapping", () => {
    const inputs = Object.fromEntries(
      Array.from({ length: 10 }, (_, index) => [`input_${index}`, index]),
    );
    const graph = apiGraph({
      tall: { class_type: "TallNode", inputs },
      short: { class_type: "ShortNode", inputs: { value: 1 } },
    });
    const nodes = [...graph.nodes].sort(
      (left, right) => left.position.y - right.position.y,
    );
    const firstBottom =
      nodes[0].position.y + apiNodeHeight(nodes[0].data.parameters.length);

    expect(firstBottom).toBeLessThan(nodes[1].position.y);
  });

  it("exposes configured outputs independently from input parameters", () => {
    const onToggleOutput = vi.fn();
    const graph = apiGraph(
      { save: { class_type: "SaveImage", inputs: { images: ["source", 0] } } },
      {
        editableKeys: new Set(),
        selectedKeys: new Set(),
        onToggle: () => undefined,
        outputOptions: new Map([["save:1", "Preview image"]]),
        selectedOutputKeys: new Set(["save:1"]),
        onToggleOutput,
      },
    );

    expect(graph.nodes[0].data.outputs).toMatchObject([
      { index: 1, name: "Preview image", selectable: true, selected: true },
    ]);
    const output = graph.nodes[0].data.outputs[0];
    if (!("onToggle" in output)) throw new Error("output is not selectable");
    output.onToggle?.();
    expect(onToggleOutput).toHaveBeenCalledWith("save", 1);
  });

  it("renders API connections as readable references instead of raw arrays", () => {
    expect(apiParameterPreview(["170", 28], true)).toBe("Node 170 · output 28");
    expect(apiParameterPreview(["170", 28], true)).not.toContain("[");

    const { container } = render(
      <ComfyWorkflowGraph
        value={{
          source: { class_type: "LoadImage", inputs: {} },
          save: { class_type: "SaveImage", inputs: { images: ["source", 0] } },
        }}
        kind="api_workflow"
      />,
    );
    const connection = container.querySelector("code.is-connection");

    expect(connection).toHaveTextContent("Node source · output 0");
    expect(connection).toHaveAttribute("title", "Node source · output 0");
  });

  it("keeps a stable selection column for non-selectable API parameters", () => {
    const { container } = render(
      <ComfyWorkflowGraph
        value={{ sampler: { class_type: "KSampler", inputs: { seed: 42, steps: 30 } } }}
        kind="api_workflow"
      />,
    );

    expect(container.querySelectorAll(".workflow-parameter-selection-slot")).toHaveLength(2);
    expect(container.querySelectorAll(".workflow-parameter-name")).toHaveLength(2);
  });

  it("maps an external parameter highlight without changing graph nodes", () => {
    expect(nodeHighlightClass("source", { id: "source", kind: "input" })).toBe("is-highlighted-input");
    expect(nodeHighlightClass("source", { id: "preview", kind: "output" })).toBeNull();
  });

  it("highlights the mounted node without rebuilding the graph", () => {
    const ref = createRef<ComfyWorkflowGraphHandle>();
    const { container } = render(
      <ComfyWorkflowGraph
        ref={ref}
        value={{ source: { class_type: "TextNode", inputs: { text: "hello" } } }}
        kind="api_workflow"
        configuration={{
          editableKeys: new Set(["source:text"]),
          selectedKeys: new Set(),
          onToggle: () => undefined,
        }}
      />,
    );
    const node = container.querySelector('.react-flow__node[data-id="source"]');

    expect(node).not.toBeNull();
    act(() => ref.current?.setHighlightedNode({ id: "source", kind: "input" }));
    expect(node?.classList.contains("is-highlighted-input")).toBe(true);
    expect(container.querySelector(".comfy-workflow-graph")?.classList.contains("has-highlighted-node")).toBe(true);
    expect(container.querySelectorAll(".react-flow__node")).toHaveLength(1);
    act(() => ref.current?.setHighlightedNode(null));
    expect(node?.classList.contains("is-highlighted-input")).toBe(false);
    expect(container.querySelector(".comfy-workflow-graph")?.classList.contains("has-highlighted-node")).toBe(false);
  });

  it("toggles the same external parameter highlight off on the second activation", () => {
    const ref = createRef<ComfyWorkflowGraphHandle>();
    const { container } = render(
      <ComfyWorkflowGraph
        ref={ref}
        value={{ source: { class_type: "TextNode", inputs: { text: "hello" } } }}
        kind="api_workflow"
      />,
    );
    const node = container.querySelector('.react-flow__node[data-id="source"]');

    act(() => ref.current?.toggleHighlightedNode({ id: "source", kind: "output" }));
    expect(node?.classList.contains("is-highlighted-output")).toBe(true);
    act(() => ref.current?.toggleHighlightedNode({ id: "source", kind: "output" }));
    expect(node?.classList.contains("is-highlighted-output")).toBe(false);
    expect(container.querySelector(".comfy-workflow-graph")?.classList.contains("has-highlighted-node")).toBe(false);
  });
});
