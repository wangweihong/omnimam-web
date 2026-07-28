import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { ComfyWorkflowTemplateConfigurator } from "./comfy-workflow-template-configurator";

const workflow = {
  prompt: { class_type: "CLIPTextEncode", inputs: { text: "a lighthouse" } },
  save: { class_type: "SaveImage", inputs: { images: ["prompt", 0] } },
};

const inputs = [{
  node_id: "prompt",
  input_name: "text",
  classification: "exposable" as const,
  data_type: "STRING",
  current_value: "a lighthouse",
}];

const outputs = [{
  node_id: "save",
  output_index: 0,
  output_name: "images",
  data_type: "IMAGE",
  extractable: true,
  media_type: "image",
}];

describe("ComfyWorkflowTemplateConfigurator", () => {
  it("renders selected inputs and outputs with editable display names", () => {
    const onInputLabelChange = vi.fn();
    const onOutputLabelChange = vi.fn();
    const onInputDefaultValueChange = vi.fn();
    render(
      <ComfyWorkflowTemplateConfigurator
        workflow={workflow}
        inputs={inputs}
        outputs={outputs}
        selectedInputs={new Set(["prompt:text"])}
        selectedOutputs={new Set(["save:0"])}
        inputLabels={{ "prompt:text": "Prompt" }}
        outputLabels={{ "save:0": "Generated image" }}
        inputDefaultValues={{ "prompt:text": "a lighthouse" }}
        onToggleInput={() => undefined}
        onToggleOutput={() => undefined}
        onInputLabelChange={onInputLabelChange}
        onOutputLabelChange={onOutputLabelChange}
        onInputDefaultValueChange={onInputDefaultValueChange}
      />,
    );

    const promptLabel = screen.getByDisplayValue("Prompt");
    const outputLabel = screen.getByDisplayValue("Generated image");
    const defaultValue = screen.getByDisplayValue("a lighthouse");
    expect(screen.queryByText("Conversion type")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("Optional config JSON")).not.toBeInTheDocument();
    fireEvent.change(promptLabel, { target: { value: "Main prompt" } });
    fireEvent.change(outputLabel, { target: { value: "Final image" } });
    fireEvent.change(defaultValue, { target: { value: "a mountain" } });

    expect(onInputLabelChange).toHaveBeenCalledWith("prompt:text", "Main prompt");
    expect(onOutputLabelChange).toHaveBeenCalledWith("save:0", "Final image");
    expect(onInputDefaultValueChange).toHaveBeenCalledWith("prompt:text", "a mountain");
  });

  it("uses workflow node checkboxes to change the input and output selection", () => {
    const onToggleInput = vi.fn();
    const onToggleOutput = vi.fn();
    const { container } = render(
      <ComfyWorkflowTemplateConfigurator
        workflow={workflow}
        inputs={inputs}
        outputs={outputs}
        selectedInputs={new Set()}
        selectedOutputs={new Set()}
        inputLabels={{}}
        outputLabels={{}}
        inputDefaultValues={{}}
        onToggleInput={onToggleInput}
        onToggleOutput={onToggleOutput}
        onInputLabelChange={() => undefined}
        onOutputLabelChange={() => undefined}
        onInputDefaultValueChange={() => undefined}
      />,
    );

    fireEvent.click(container.querySelector(".workflow-input-checkbox") as HTMLElement);
    fireEvent.click(container.querySelector(".workflow-output-checkbox") as HTMLElement);

    expect(onToggleInput).toHaveBeenCalledWith("prompt:text");
    expect(onToggleOutput).toHaveBeenCalledWith("save:0");
  });
});
