import { describe, expect, it, vi } from "vitest";
import { apiGraph, apiNodeHeight } from "./comfy-workflow-graph";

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
});
