import { describe, expect, it } from "vitest";
import { apiGraph, apiNodeHeight } from "./comfy-workflow-graph";

describe("Comfy workflow graph layout", () => {
  it("accounts for the header, output, and every parameter row", () => {
    expect(apiNodeHeight(0)).toBe(103);
    expect(apiNodeHeight(2)).toBe(163);
    expect(apiNodeHeight(10)).toBe(403);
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
});
