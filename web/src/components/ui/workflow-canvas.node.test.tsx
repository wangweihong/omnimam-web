import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ComponentType } from "react";
import type { NodeProps } from "@xyflow/react";

import type { CanvasNodeInstance, NodeDefinition } from "@/shared/api/generated/workflow-canvas-client";
import { TooltipProvider } from "./tooltip";
import { workflowCanvasNodeTypes, type WorkflowCanvasNode } from "./workflow-canvas";

const NodeCard = workflowCanvasNodeTypes.workflowCanvas as ComponentType<NodeProps<WorkflowCanvasNode>>;

describe("workflow canvas node card", () => {
  it("keeps a selected passive group node renderable", () => {
    const definition = groupDefinition();
    const instance = groupInstance();

    const view = render(
      <TooltipProvider>
        <NodeCard
          id={instance.node_id}
          data={{
            instance,
            definition,
            canEdit: true,
            canRun: true,
            onConfigChange: vi.fn(),
          }}
          type="workflowCanvas"
          selected={false}
          isConnectable
          positionAbsoluteX={0}
          positionAbsoluteY={0}
          zIndex={0}
          dragging={false}
          draggable
          selectable
          deletable
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("Group")).toBeInTheDocument();

    view.rerender(
      <TooltipProvider>
        <NodeCard
          id={instance.node_id}
          data={{
            instance,
            definition,
            canEdit: true,
            canRun: true,
            onConfigChange: vi.fn(),
          }}
          type="workflowCanvas"
          selected
          isConnectable
          positionAbsoluteX={0}
          positionAbsoluteY={0}
          zIndex={0}
          dragging={false}
          draggable
          selectable
          deletable
        />
      </TooltipProvider>,
    );

    expect(screen.getByText("Group")).toBeInTheDocument();
  });
});

function groupDefinition(): NodeDefinition {
  return {
    node_type: "group",
    definition_version: "1.0.0",
    title: "Group",
    category: "System",
    node_kind: "orchestrator",
    ports: undefined as unknown as NodeDefinition["ports"],
    config_schema: {
      properties: {
        title: { type: "string" },
      },
    },
    execution_binding: { mode: "passive", binding_version: "1.0.0" },
    availability_scope: "SYSTEM",
    deprecated: false,
    created_at: "2026-07-22T00:00:00Z",
  };
}

function groupInstance(): CanvasNodeInstance {
  return {
    node_id: "group-node",
    node_type: "group",
    definition_version: "1.0.0",
    position: { x: 0, y: 0 },
    config: null as unknown as CanvasNodeInstance["config"],
    literal_inputs: {},
    ui_state: {},
  };
}
