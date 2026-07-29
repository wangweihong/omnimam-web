import { AlertTriangle, Settings2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import type {
  CapabilityVariant,
  ProviderCapability,
  ProviderModel,
  ProviderOperation,
} from "@/shared/api/generated/application-platform-client";
import { getStatusLabel, translate as i18nText } from "@/i18n";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type JsonSchemaNode = {
  type?: string | string[];
  title?: string;
  description?: string;
  format?: string;
  default?: unknown;
  enum?: unknown[];
  const?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  properties?: Record<string, JsonSchemaNode>;
  required?: string[];
  items?: JsonSchemaNode;
  anyOf?: JsonSchemaNode[];
  allOf?: JsonSchemaNode[];
  roles?: string[];
  [key: string]: unknown;
};

type CapabilitySelection = {
  operationID: string;
  modelID: string;
  variantID: string;
};

const fieldLabels: Record<string, string> = {
  prompt: "fields.prompt",
  input_images: "fields.inputImages",
  reference_images: "fields.referenceImages",
  reference_videos: "fields.referenceVideos",
  reference_audios: "fields.referenceAudios",
  resolution: "fields.resolution",
  ratio: "fields.ratio",
  duration: "fields.duration",
  generate_audio: "fields.generateAudio",
  watermark: "fields.watermark",
  callback_url: "fields.callbackUrl",
  return_last_frame: "fields.returnLastFrame",
  priority: "fields.priority",
  safety_identifier: "fields.safetyIdentifier",
  messages: "fields.messages",
  thinking: "fields.thinking",
  reasoning_effort: "fields.reasoningEffort",
  max_tokens: "fields.maxTokens",
  response_format: "fields.responseFormat",
  stop: "fields.stop",
  stream: "fields.stream",
  stream_options: "fields.streamOptions",
  temperature: "fields.temperature",
  top_p: "fields.topP",
  tools: "fields.tools",
  tool_choice: "fields.toolChoice",
  logprobs: "fields.logprobs",
  top_logprobs: "fields.topLogprobs",
  user_id: "fields.userId",
};

const capabilityDefinitionLabels: Record<string, string> = {
  "video.text_to_video": "capabilities.textToVideo",
  "video.image_to_video": "capabilities.imageToVideo",
  "video.video_edit": "capabilities.videoEdit",
  "image.text_to_image": "capabilities.textToImage",
  "image.edit": "capabilities.imageEdit",
  "image.upscale": "capabilities.imageUpscale",
  "text.chat_completion": "capabilities.chatCompletion",
};

function ProviderCapabilityDetailPanel({ capability, className }: { capability: ProviderCapability; className?: string }) {
  const [selection, setSelection] = useState<CapabilitySelection>(() => selectionForVariant(preferredVariant(capability.variants)));

  useEffect(() => {
    setSelection(selectionForVariant(preferredVariant(capability.variants)));
  }, [capability.id, capability.revision]);

  const operations = useMemo(
    () => capability.operations.filter((operation) => capability.variants.some((variant) => variant.operation_id === operation.id)),
    [capability],
  );
  const selectedOperation = operations.find((operation) => operation.id === selection.operationID) || operations[0] || null;
  const operationVariants = capability.variants.filter((variant) => variant.operation_id === selectedOperation?.id);
  const operationModelIDs = new Set(operationVariants.map((variant) => variant.model_id));
  const models = capability.models.filter((model) => operationModelIDs.has(model.id));
  const selectedModel = models.find((model) => model.id === selection.modelID) || models[0] || null;
  const pairVariants = operationVariants.filter((variant) => variant.model_id === selectedModel?.id);
  const selectedVariant = pairVariants.find((variant) => variant.id === selection.variantID) || preferredVariant(pairVariants);

  function selectOperation(operationID: string) {
    const variants = capability.variants.filter((variant) => variant.operation_id === operationID);
    const retainedModelVariants = variants.filter((variant) => variant.model_id === selection.modelID);
    setSelection(selectionForVariant(preferredVariant(retainedModelVariants) || preferredVariant(variants)));
  }

  function selectModel(modelID: string) {
    if (!selectedOperation) return;
    setSelection(selectionForVariant(preferredVariant(
      capability.variants.filter((variant) => variant.operation_id === selectedOperation.id && variant.model_id === modelID),
    )));
  }

  function selectVariant(variantID: string) {
    const variant = pairVariants.find((item) => item.id === variantID);
    if (variant) setSelection(selectionForVariant(variant));
  }

  if (!selectedOperation || !selectedModel || !selectedVariant) {
    return (
      <Card size="sm" className={cn("provider-capability-panel", className)}>
        <CardHeader><CardTitle>{i18nText("providerCapability.capabilitiesAndParameters", {}, "application-platform")}</CardTitle></CardHeader>
        <CardContent>
          <div className="application-detail-empty">
            {capability.kind === "engine_binding"
              ? i18nText("providerCapability.engineBindingNoCatalog", {}, "application-platform")
              : i18nText("auto.ce6a4a5ddc53", {}, "application-platform")}
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className={cn("provider-capability-panel-stack", className)}>
      <Card size="sm" className="provider-capability-panel">
        <CardHeader className="provider-capability-panel-header">
          <CardTitle className="flex items-center gap-2"><Settings2 aria-hidden="true" />{i18nText("providerCapability.capabilitiesAndParameters", {}, "application-platform")}</CardTitle>
        </CardHeader>
        <CardContent className="provider-capability-panel-content">
          <ModelOverview models={capability.models} />

          <div className="provider-capability-operation-tabs" role="tablist" aria-label={i18nText("providerCapability.operationList", {}, "application-platform")}>
            {operations.map((operation) => (
              <button
                className={cn("provider-capability-operation-tab", operation.id === selectedOperation.id && "is-active")}
                key={operation.id}
                type="button"
                role="tab"
                aria-selected={operation.id === selectedOperation.id}
                onClick={() => selectOperation(operation.id)}
              >
                {capabilityDefinitionLabel(operation)}
              </button>
            ))}
          </div>

          <div className="provider-capability-model-switcher" aria-label={i18nText("providerCapability.modelList", {}, "application-platform")}>
            {models.map((model) => (
              <Button
                className="min-w-23 capitalize"
                key={model.id}
                type="button"
                size="sm"
                variant={model.id === selectedModel.id ? "default" : "outline"}
                aria-pressed={model.id === selectedModel.id}
                onClick={() => selectModel(model.id)}
              >
                {model.variant || model.display_name}
              </Button>
            ))}
          </div>

          {pairVariants.length > 1 ? (
            <div className="provider-capability-variant-select">
              <span>{i18nText("auto.c51bc993a0e1", {}, "application-platform")}</span>
              <Select value={selectedVariant.id} onValueChange={selectVariant}>
                <SelectTrigger aria-label={i18nText("auto.23e044cca787", {}, "application-platform")}><SelectValue /></SelectTrigger>
                <SelectContent>{pairVariants.map((variant) => <SelectItem key={variant.id} value={variant.id}>{variant.id}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          ) : null}

          <VariantSummary operation={selectedOperation} model={selectedModel} variant={selectedVariant} />
          <SchemaTable schema={selectedVariant.input_schema as JsonSchemaNode} kind="input" />
          <ConstraintNotice schema={selectedVariant.input_schema as JsonSchemaNode} />
          <UnsupportedParameters values={selectedVariant.unsupported_parameters || []} />
          <SchemaTable schema={selectedVariant.output_schema as JsonSchemaNode} kind="output" />
        </CardContent>
      </Card>

      {capability.notes?.length || selectedVariant.notes?.length ? (
        <Card size="sm" className="provider-capability-notes-card">
          <CardHeader><CardTitle>{i18nText("auto.e7d0e7ae4326", {}, "application-platform")}</CardTitle></CardHeader>
          <CardContent>
            <ul>{uniqueStrings([...(selectedVariant.notes || []), ...(capability.notes || [])]).map((note) => <li key={note}>{note}</li>)}</ul>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}

function ModelOverview({ models }: { models: ProviderModel[] }) {
  return (
    <div className="provider-capability-model-overview" aria-label={i18nText("providerCapability.modelOverview", {}, "application-platform")}>
      {models.map((model) => {
        const resolutions = asStringArray(asRecord(model.limits).output_resolutions);
        return (
          <div className="provider-capability-model-brief" key={model.id}>
            <strong>{model.display_name}</strong>
            <span className="provider-capability-model-tag">{model.variant || model.lifecycle.status}</span>
            {resolutions.length ? <span>{i18nText("providerCapability.resolutions", { values: resolutions.join(" / ") }, "application-platform")}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

function VariantSummary({ operation, model, variant }: { operation: ProviderOperation; model: ProviderModel; variant: CapabilityVariant }) {
  return (
    <div className="provider-capability-variant-summary">
      <span className="provider-capability-current-variant">{model.display_name} · {variant.id}</span>
      <span>
        {i18nText("providerCapability.ioSummary", {
          input: operation.input_media_types.join(" + ") || "-",
          output: operation.output_media_types.join(" / ") || "-",
          mode: getStatusLabel(operation.execution_mode),
        }, "application-platform")}
      </span>
    </div>
  );
}

function SchemaTable({ schema, kind }: { schema: JsonSchemaNode; kind: "input" | "output" }) {
  const entries = Object.entries(schema.properties || {});
  const required = new Set(schema.required || []);
  const conditional = conditionalRequiredFields(schema);
  const isInput = kind === "input";

  return (
    <div className={cn("provider-capability-schema-block", !isInput && "is-output")}>
      <div className="provider-capability-schema-title">
        {isInput
          ? i18nText("providerCapability.inputParameters", {}, "application-platform")
          : i18nText("providerCapability.outputFields", {}, "application-platform")}
      </div>
      <div className="provider-capability-schema-table-viewport">
        <table className="provider-capability-schema-table">
          <thead>
            <tr>
              <th>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</th>
              <th>{isInput ? i18nText("providerCapability.parameterName", {}, "application-platform") : i18nText("providerCapability.outputField", {}, "application-platform")}</th>
              <th>{i18nText("auto.81cfd1d7322b", {}, "application-platform")}</th>
              <th>{i18nText("providerCapability.requiredColumn", {}, "application-platform")}</th>
              {isInput ? <th>{i18nText("providerCapability.defaultValue", {}, "application-platform")}</th> : null}
              {isInput ? <th>{i18nText("providerCapability.constraints", {}, "application-platform")}</th> : null}
            </tr>
          </thead>
          <tbody>
            {entries.map(([name, node], index) => (
              <tr key={name}>
                <td className="provider-capability-sequence">{index + 1}</td>
                <td><code className={cn("provider-capability-schema-name", !isInput && "is-output")}>{fieldDisplayName(name, node)}</code>{providerParameter(node) ? <small> ↦ {providerParameter(node)}</small> : null}</td>
                <td><code className="provider-capability-schema-type">{schemaType(node)}</code></td>
                <td><RequirementBadge required={required.has(name)} conditional={conditional.has(name)} output={!isInput} /></td>
                {isInput ? <td><DefaultValue value={node.default} /></td> : null}
                {isInput ? <td><SchemaConstraints node={node} name={name} /></td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function RequirementBadge({ required, conditional, output }: { required: boolean; conditional: boolean; output: boolean }) {
  const label = required
    ? (output ? i18nText("providerCapability.yes", {}, "application-platform") : i18nText("providerCapability.required", {}, "application-platform"))
    : conditional
      ? i18nText("providerCapability.conditional", {}, "application-platform")
      : (output ? i18nText("providerCapability.no", {}, "application-platform") : i18nText("providerCapability.optional", {}, "application-platform"));
  return <span className={cn("provider-capability-requirement", required && "is-required", conditional && "is-conditional")}>{label}</span>;
}

function DefaultValue({ value }: { value: unknown }) {
  return <code className={cn("provider-capability-default-value", value === undefined && "is-empty")}>{value === undefined ? "—" : formatValue(value)}</code>;
}

function SchemaConstraints({ node, name }: { node: JsonSchemaNode; name: string }) {
  const enumValues = node.enum || [];
  const constraints: string[] = [];
  if (typeof node.minimum === "number" || typeof node.maximum === "number") constraints.push(formatRange(node.minimum, node.maximum));
  if (typeof node.minLength === "number" || typeof node.maxLength === "number") constraints.push(i18nText("providerCapability.characterRange", { range: formatRange(node.minLength, node.maxLength) }, "application-platform"));
  if (typeof node.minItems === "number" || typeof node.maxItems === "number") constraints.push(i18nText("providerCapability.itemRange", { range: formatRange(node.minItems, node.maxItems) }, "application-platform"));
  if (node.format) constraints.push(node.format);
  if (node.items?.format) constraints.push(node.items.format);
  if (node.items?.roles?.length) constraints.push(node.items.roles.join(" / "));

  return (
    <div className="provider-capability-constraint-values">
      {enumValues.map((value) => <code className={cn("provider-capability-enum-chip", name === "duration" && value === -1 && "is-auto")} key={formatValue(value)}>{name === "duration" && value === -1 ? `${formatValue(value)} · ${i18nText("providerCapability.auto", {}, "application-platform")}` : formatValue(value)}</code>)}
      {constraints.map((constraint) => <span key={constraint}>{constraint}</span>)}
      {!enumValues.length && !constraints.length ? <span>—</span> : null}
    </div>
  );
}

function ConstraintNotice({ schema }: { schema: JsonSchemaNode }) {
  const constraints = asStringArray(schema["x-omnimam-constraints"]);
  if (!constraints.length) return null;
  return (
    <div className="provider-capability-constraint-notice">
      <AlertTriangle aria-hidden="true" />
      <div>
        <strong>{i18nText("providerCapability.constraintNotes", {}, "application-platform")}</strong>
        <ul>{constraints.map((constraint) => <li key={constraint}>{constraint}</li>)}</ul>
      </div>
    </div>
  );
}

function UnsupportedParameters({ values }: { values: string[] }) {
  if (!values.length) return null;
  return (
    <div className="provider-capability-unsupported">
      <strong>{i18nText("auto.b0b6a2bee1ae", {}, "application-platform")}</strong>
      <div>{values.map((value) => <code key={value}>{value}</code>)}</div>
    </div>
  );
}

function preferredVariant(variants: CapabilityVariant[]) {
  return variants.find((variant) => variant.lifecycle.status !== "retired") || variants[0] || null;
}

function selectionForVariant(variant: CapabilityVariant | null): CapabilitySelection {
  return variant ? { operationID: variant.operation_id, modelID: variant.model_id, variantID: variant.id } : { operationID: "", modelID: "", variantID: "" };
}

function capabilityDefinitionLabel(operation: ProviderOperation) {
  return getCapabilityDefinitionLabel(operation.capability_definition_id);
}

function getCapabilityDefinitionLabel(capabilityDefinitionID: string) {
  const key = capabilityDefinitionLabels[capabilityDefinitionID];
  return key ? i18nText(key, {}, "application-platform") : capabilityDefinitionID;
}

function conditionalRequiredFields(schema: JsonSchemaNode) {
  const fields = new Set<string>();
  (schema.anyOf || []).forEach((branch) => branch.required?.forEach((name) => fields.add(name)));
  return fields;
}

function fieldDisplayName(name: string, node: JsonSchemaNode) {
  if (node.title) return node.title;
  if (fieldLabels[name]) return i18nText(fieldLabels[name], {}, "application-platform");
  return name;
}

function providerParameter(node: JsonSchemaNode) {
  const value = node["x-provider-parameter"];
  return typeof value === "string" ? value : "";
}

function schemaType(node: JsonSchemaNode): string {
  const value = Array.isArray(node.type) ? node.type.filter((item) => item !== "null").join(" | ") : node.type;
  const base = value || (node.properties ? "object" : node.items ? "array" : "unknown");
  if (base === "array" && node.items) return `${base} (${schemaType(node.items)})`;
  return node.format ? `${base} (${node.format})` : base;
}

function formatValue(value: unknown) {
  if (typeof value === "string") return JSON.stringify(value);
  if (value === null) return "null";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

function formatRange(minimum?: number, maximum?: number) {
  if (minimum !== undefined && maximum !== undefined) return `${minimum}–${maximum}`;
  if (minimum !== undefined) return `≥ ${minimum}`;
  if (maximum !== undefined) return `≤ ${maximum}`;
  return "—";
}

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String) : [];
}

function uniqueStrings(values: string[]) {
  return [...new Set(values)];
}

export { ProviderCapabilityDetailPanel, getCapabilityDefinitionLabel };
export type { JsonSchemaNode };
