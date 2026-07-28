import { SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useState } from "react";

import { translate as i18nText } from "@/i18n";
import type {
  CapabilityVariant,
  ProviderCapability,
} from "@/shared/api/generated/application-platform-client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

type JsonSchemaNode = {
  type?: string | string[];
  title?: string;
  format?: string;
  enum?: unknown[];
  default?: unknown;
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  minItems?: number;
  maxItems?: number;
  required?: string[];
  properties?: Record<string, JsonSchemaNode>;
};

function ProviderCapabilityParameterDialog({
  capability,
  operationID,
  initialFields,
  onCancel,
  onConfirm,
}: {
  capability: ProviderCapability;
  operationID: string;
  initialFields?: string[];
  onCancel: () => void;
  onConfirm: (fields: string[]) => void;
}) {
  const variants = useMemo(
    () => capability.variants.filter((variant) => variant.operation_id === operationID && variant.lifecycle.status !== "retired"),
    [capability, operationID],
  );
  const availableFields = useMemo(() => collectAvailableFields(variants), [variants]);
  const requiredFields = useMemo(() => collectRequiredFields(variants), [variants]);
  const [selectedVariantID, setSelectedVariantID] = useState(variants[0]?.id || "");
  const [selectedFields, setSelectedFields] = useState<Set<string>>(
    () => new Set(initialFields || availableFields),
  );

  useEffect(() => {
    setSelectedVariantID(variants[0]?.id || "");
    setSelectedFields(new Set(initialFields || collectAvailableFields(variants)));
  }, [capability.id, capability.revision, operationID]);

  const selectedVariant = variants.find((variant) => variant.id === selectedVariantID) || variants[0];
  const schema = asSchema(selectedVariant?.input_schema);
  const properties = Object.entries(schema.properties || {});
  const selectedModel = capability.models.find((model) => model.id === selectedVariant?.model_id);
  const allOptionalSelected = availableFields.every((field) => selectedFields.has(field));

  function toggleField(name: string, checked: boolean) {
    if (requiredFields.has(name)) return;
    setSelectedFields((current) => {
      const next = new Set(current);
      if (checked) next.add(name);
      else next.delete(name);
      return next;
    });
  }

  function toggleAll(checked: boolean) {
    setSelectedFields(checked ? new Set(availableFields) : new Set(requiredFields));
  }

  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="provider-parameter-dialog" aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{i18nText("templateBuilder.parameterDialogTitle", {}, "application-platform")}</DialogTitle>
        </DialogHeader>

        <div className="provider-parameter-dialog-body">
          <Card size="sm">
            <CardHeader className="border-b">
              <CardTitle>{capability.name}</CardTitle>
            </CardHeader>
            <CardContent className="provider-parameter-summary">
              <span><strong>{i18nText("templateBuilder.provider", {}, "application-platform")}</strong>{providerName(capability)}</span>
              <span><strong>Revision</strong>{capability.revision}</span>
              <span><strong>Operation</strong>{operationID}</span>
              <span><strong>{i18nText("templateBuilder.selectedParameters", {}, "application-platform")}</strong>{selectedFields.size}</span>
            </CardContent>
          </Card>

          {variants.length > 0 ? (
            <Tabs value={selectedVariant?.id} onValueChange={setSelectedVariantID}>
              <TabsList className="provider-parameter-variant-tabs">
                {variants.map((variant) => {
                  const model = capability.models.find((item) => item.id === variant.model_id);
                  return <TabsTrigger key={variant.id} value={variant.id}>{model?.display_name || variant.model_id}</TabsTrigger>;
                })}
              </TabsList>
            </Tabs>
          ) : null}

          <div className="provider-parameter-table-shell">
            <div className="provider-parameter-table-toolbar">
              <div className="provider-parameter-select-all">
                <Checkbox
                  checked={allOptionalSelected}
                  aria-label={i18nText("templateBuilder.selectAllParameters", {}, "application-platform")}
                  onCheckedChange={(checked) => toggleAll(checked === true)}
                />
                <span>{i18nText("templateBuilder.selectAllParameters", {}, "application-platform")}</span>
              </div>
              <span>{selectedModel?.display_name || selectedVariant?.model_id || "-"}</span>
            </div>
            <div className="provider-parameter-table" role="table" aria-label={i18nText("templateBuilder.parameterList", {}, "application-platform")}>
              <div className="provider-parameter-row provider-parameter-head" role="row">
                <span />
                <span>{i18nText("templateBuilder.parameter", {}, "application-platform")}</span>
                <span>{i18nText("templateBuilder.type", {}, "application-platform")}</span>
                <span>{i18nText("templateBuilder.requirement", {}, "application-platform")}</span>
                <span>{i18nText("templateBuilder.constraints", {}, "application-platform")}</span>
                <span>{i18nText("templateBuilder.control", {}, "application-platform")}</span>
              </div>
              {properties.map(([name, field]) => {
                const required = requiredFields.has(name);
                return (
                  <label className="provider-parameter-row" key={name}>
                    <span>
                      <Checkbox
                        checked={selectedFields.has(name)}
                        disabled={required}
                        aria-label={i18nText("templateBuilder.selectParameterNamed", { name }, "application-platform")}
                        onCheckedChange={(checked) => toggleField(name, checked === true)}
                      />
                    </span>
                    <span><strong>{field.title || name}</strong><small>{name}</small></span>
                    <span><code>{schemaType(field)}</code></span>
                    <span>{required ? i18nText("providerCapability.required", {}, "application-platform") : i18nText("providerCapability.optional", {}, "application-platform")}</span>
                    <span>{fieldConstraints(field)}</span>
                    <span className="provider-parameter-control-placeholder"><SlidersHorizontal size={14} />{i18nText("templateBuilder.controlPlaceholder", {}, "application-platform")}</span>
                  </label>
                );
              })}
              {properties.length === 0 ? <div className="provider-parameter-empty">{i18nText("templateBuilder.noParameters", {}, "application-platform")}</div> : null}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" type="button" onClick={onCancel}>{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
          <Button type="button" disabled={selectedFields.size === 0} onClick={() => onConfirm(availableFields.filter((field) => selectedFields.has(field)))}>
            {i18nText("templateBuilder.confirmParameters", {}, "application-platform")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function collectAvailableFields(variants: CapabilityVariant[]) {
  return [...new Set(variants.flatMap((variant) => Object.keys(asSchema(variant.input_schema).properties || {})))];
}

function collectRequiredFields(variants: CapabilityVariant[]) {
  return new Set(variants.flatMap((variant) => asSchema(variant.input_schema).required || []));
}

function asSchema(value: Record<string, unknown> | undefined): JsonSchemaNode {
  return value && typeof value === "object" ? value as JsonSchemaNode : {};
}

function schemaType(field: JsonSchemaNode) {
  const type = Array.isArray(field.type) ? field.type.join(" | ") : field.type || "unknown";
  return field.format ? `${type} / ${field.format}` : type;
}

function fieldConstraints(field: JsonSchemaNode) {
  const parts: string[] = [];
  if (field.enum?.length) parts.push(field.enum.map(String).join(" / "));
  if (field.minimum !== undefined || field.maximum !== undefined) parts.push(`${field.minimum ?? "-∞"} - ${field.maximum ?? "+∞"}`);
  if (field.minLength !== undefined || field.maxLength !== undefined) parts.push(`${field.minLength ?? 0} - ${field.maxLength ?? "∞"} chars`);
  if (field.minItems !== undefined || field.maxItems !== undefined) parts.push(`${field.minItems ?? 0} - ${field.maxItems ?? "∞"} items`);
  if (field.default !== undefined) parts.push(`default: ${String(field.default)}`);
  return parts.join(" · ") || "-";
}

function providerName(capability: ProviderCapability) {
  const name = capability.provider.name;
  return typeof name === "string" && name ? name : capability.application_engine_type_id;
}

export { ProviderCapabilityParameterDialog, collectAvailableFields, collectRequiredFields };
