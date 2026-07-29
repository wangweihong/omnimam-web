import { useMemo, useRef } from "react";

import type {
  ComfyUIWorkflowInputCandidate,
  ComfyUIWorkflowOutputCandidate,
} from "../../shared/api/generated/application-platform-client";
import { translate as i18nText } from "@/i18n";
import { ComfyWorkflowGraph, type ComfyWorkflowGraphHandle } from "./comfy-workflow-graph";
import { EmptyState } from "./empty-state";
import { Input } from "./input";
import { Label } from "./label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { Switch } from "./switch";
import { Textarea } from "./textarea";

export function ComfyWorkflowTemplateConfigurator({
  workflow,
  inputs,
  outputs,
  selectedInputs,
  selectedOutputs,
  inputLabels,
  outputLabels,
  inputDefaultValues,
  disabled = false,
  onToggleInput,
  onToggleOutput,
  onInputLabelChange,
  onOutputLabelChange,
  onInputDefaultValueChange,
}: {
  workflow: Record<string, unknown>;
  inputs: ComfyUIWorkflowInputCandidate[];
  outputs: ComfyUIWorkflowOutputCandidate[];
  selectedInputs: Set<string>;
  selectedOutputs: Set<string>;
  inputLabels: Record<string, string>;
  outputLabels: Record<string, string>;
  inputDefaultValues: Record<string, unknown>;
  disabled?: boolean;
  onToggleInput: (id: string) => void;
  onToggleOutput: (id: string) => void;
  onInputLabelChange: (id: string, label: string) => void;
  onOutputLabelChange: (id: string, label: string) => void;
  onInputDefaultValueChange: (id: string, value: unknown) => void;
}) {
  const graphRef = useRef<ComfyWorkflowGraphHandle>(null);
  const editableKeys = useMemo(
    () => new Set(inputs.map(inputID)),
    [inputs],
  );
  const outputOptions = useMemo(
    () => new Map(outputs.map((item) => [outputID(item), outputCandidateLabel(item)])),
    [outputs],
  );
  const selectedInputCandidates = inputs.filter((item) => selectedInputs.has(inputID(item)));
  const selectedOutputCandidates = outputs.filter((item) => selectedOutputs.has(outputID(item)));
  const hasSelection = selectedInputCandidates.length > 0 || selectedOutputCandidates.length > 0;

  return (
    <div className={`workflow-template-configurator${hasSelection ? " has-selection" : ""}`}>
      <section className="workflow-template-canvas-section">
        <div className="workflow-test-section-title">
          <strong>{i18nText("workflow.templateWorkflow", {}, "application-platform")}</strong>
          <span>{i18nText("workflow.selectParametersOnWorkflow", {}, "application-platform")}</span>
        </div>
        <ComfyWorkflowGraph
          key={hasSelection ? "configured" : "selecting"}
          ref={graphRef}
          value={workflow}
          kind="api_workflow"
          className="workflow-template-canvas"
          configuration={{
            editableKeys,
            selectedKeys: selectedInputs,
            onToggle: (nodeID, inputName) => {
              if (!disabled) onToggleInput(`${nodeID}:${inputName}`);
            },
            outputOptions,
            selectedOutputKeys: selectedOutputs,
            onToggleOutput: (nodeID, outputIndex) => {
              if (!disabled) onToggleOutput(`${nodeID}:${outputIndex}`);
            },
          }}
        />
      </section>

      {hasSelection ? <div className="workflow-template-parameter-sections">
        <ParameterSection
          title={i18nText("workflowTest.inputParameters", {}, "application-platform")}
          count={selectedInputCandidates.length}
          emptyText={i18nText("workflow.noSelectedInputs", {}, "application-platform")}
        >
          {selectedInputCandidates.map((item) => {
            const id = inputID(item);
            return (
              <div
                className="workflow-template-parameter"
                key={id}
                tabIndex={0}
                onClick={() => graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "input", key: id })}
                onKeyDown={(event) => {
                  if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
                    event.preventDefault();
                    graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "input", key: id });
                  }
                }}
              >
                <div className="workflow-template-parameter-identity">
                  <strong>{item.input_name}</strong>
                  <span>{i18nText("workflow.parameterLocation", { nodeId: item.node_id }, "application-platform")}</span>
                  <small>{item.data_type}</small>
                </div>
                <ParameterLabelInput
                  value={inputLabels[id] ?? item.input_name}
                  disabled={disabled}
                  parameterName={item.input_name}
                  onChange={(value) => onInputLabelChange(id, value)}
                />
                <div className="workflow-template-label-field" onClick={(event) => event.stopPropagation()}>
                  <Label>{i18nText("workflow.defaultValue", {}, "application-platform")}</Label>
                  <TemplateDefaultValueControl
                    candidate={item}
                    value={inputDefaultValues[id] ?? item.current_value}
                    disabled={disabled}
                    onChange={(value) => onInputDefaultValueChange(id, value)}
                  />
                </div>
              </div>
            );
          })}
        </ParameterSection>

        <ParameterSection
          title={i18nText("workflowTest.outputParameters", {}, "application-platform")}
          count={selectedOutputCandidates.length}
          emptyText={i18nText("workflow.noSelectedOutputs", {}, "application-platform")}
          required
        >
          {selectedOutputCandidates.map((item) => {
            const id = outputID(item);
            return (
              <div
                className="workflow-template-output"
                key={id}
                tabIndex={0}
                onClick={() => graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "output", key: id })}
                onKeyDown={(event) => {
                  if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
                    event.preventDefault();
                    graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "output", key: id });
                  }
                }}
              >
                <div className="workflow-template-parameter-identity">
                  <strong>{outputCandidateLabel(item)}</strong>
                  <span>{i18nText("workflowTest.outputLocation", { nodeId: item.node_id, outputIndex: item.output_index }, "application-platform")}</span>
                  <small>{item.data_type}{item.media_type ? ` · ${item.media_type}` : ""}</small>
                </div>
                <ParameterLabelInput
                  value={outputLabels[id] ?? outputCandidateLabel(item)}
                  disabled={disabled}
                  parameterName={outputCandidateLabel(item)}
                  onChange={(value) => onOutputLabelChange(id, value)}
                />
              </div>
            );
          })}
        </ParameterSection>
      </div> : null}
    </div>
  );
}

function ParameterSection({
  title,
  count,
  emptyText,
  required = false,
  children,
}: {
  title: string;
  count: number;
  emptyText: string;
  required?: boolean;
  children: React.ReactNode;
}) {
  return (
    <section className="workflow-test-config-section">
      <div className="workflow-test-section-title">
        <strong>{title}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</strong>
        <span>{i18nText("workflow.selectedCount", { count }, "application-platform")}</span>
      </div>
      {count ? <div className="workflow-template-parameters">{children}</div> : <EmptyState variant="compact">{emptyText}</EmptyState>}
    </section>
  );
}

function ParameterLabelInput({
  value,
  parameterName,
  disabled,
  onChange,
}: {
  value: string;
  parameterName: string;
  disabled: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <div className="workflow-template-label-field" onClick={(event) => event.stopPropagation()}>
      <Label>{i18nText("workflow.displayName", {}, "application-platform")}</Label>
      <Input
        value={value}
        disabled={disabled}
        aria-label={i18nText("workflow.displayNameFor", { name: parameterName }, "application-platform")}
        onClick={(event) => event.stopPropagation()}
        onFocus={(event) => event.stopPropagation()}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}

function TemplateDefaultValueControl({
  candidate,
  value,
  disabled,
  onChange,
}: {
  candidate: ComfyUIWorkflowInputCandidate;
  value: unknown;
  disabled: boolean;
  onChange: (value: unknown) => void;
}) {
  const ariaLabel = i18nText("workflow.defaultValueFor", { name: candidate.input_name }, "application-platform");
  if (typeof candidate.current_value === "boolean" || candidate.data_type === "BOOLEAN") {
    return <Switch aria-label={ariaLabel} disabled={disabled} checked={Boolean(value)} onCheckedChange={onChange} />;
  }
  if (candidate.options?.length) {
    return (
      <Select
        disabled={disabled}
        value={String(value ?? "")}
        onValueChange={(next) => onChange(candidate.options?.find((option) => String(option) === next) ?? next)}
      >
        <SelectTrigger aria-label={ariaLabel}><SelectValue /></SelectTrigger>
        <SelectContent>
          {candidate.options.map((option) => <SelectItem key={String(option)} value={String(option)}>{String(option)}</SelectItem>)}
        </SelectContent>
      </Select>
    );
  }
  if (candidate.data_type === "STRING" && typeof candidate.current_value === "string" && candidate.current_value.includes("\n")) {
    return <Textarea aria-label={ariaLabel} disabled={disabled} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)} rows={3} />;
  }
  return (
    <Input
      aria-label={ariaLabel}
      disabled={disabled}
      type={typeof candidate.current_value === "number" ? "number" : "text"}
      min={candidate.minimum}
      max={candidate.maximum}
      step={candidate.step}
      value={String(value ?? "")}
      onChange={(event) => onChange(coerceDefaultValue(event.target.value, candidate.current_value))}
    />
  );
}

function coerceDefaultValue(value: string, currentValue: unknown) {
  if (typeof currentValue === "number") return value === "" ? "" : Number(value);
  return value;
}

function inputID(item: { node_id: string; input_name: string }) {
  return `${item.node_id}:${item.input_name}`;
}

function outputID(item: { node_id: string; output_index: number }) {
  return `${item.node_id}:${item.output_index}`;
}

function outputCandidateLabel(item: ComfyUIWorkflowOutputCandidate) {
  return item.output_name || i18nText("workflowTest.outputIndex", { index: item.output_index }, "application-platform");
}
