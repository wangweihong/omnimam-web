import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { ChevronDown, RotateCcw, Upload } from "lucide-react";
import { Controller, type Resolver, useForm } from "react-hook-form";
import { z } from "zod";

import type { CapabilityVariant } from "@/shared/api/generated/application-platform-client";
import { cn } from "@/lib/utils";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

type JsonSchemaNode = {
  type?: string | string[];
  title?: string;
  description?: string;
  format?: string;
  pattern?: string;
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

type PreviewValues = Record<string, unknown>;

const fieldLabels: Record<string, string> = {
  prompt: "提示词",
  input_images: "输入图片",
  reference_images: "参考图片",
  reference_videos: "参考视频",
  reference_audios: "参考音频",
  resolution: "分辨率",
  ratio: "画面比例",
  duration: "视频时长",
  generate_audio: "生成音频",
  watermark: "添加水印",
  callback_url: "回调地址",
  return_last_frame: "返回最后一帧",
  priority: "优先级",
  safety_identifier: "安全标识",
  messages: "消息",
  thinking: "思考模式",
  reasoning_effort: "推理强度",
  max_tokens: "最大输出 Token",
  response_format: "响应格式",
  stop: "停止序列",
  stream: "流式输出",
  stream_options: "流式选项",
  temperature: "Temperature",
  top_p: "Top P",
  tools: "工具",
  tool_choice: "工具选择",
  logprobs: "返回 Logprobs",
  top_logprobs: "Top Logprobs",
  user_id: "用户标识",
};

const primaryFieldNames = new Set([
  "prompt",
  "input_images",
  "reference_images",
  "reference_videos",
  "reference_audios",
  "resolution",
  "ratio",
  "duration",
  "generate_audio",
  "watermark",
  "messages",
  "thinking",
  "reasoning_effort",
  "max_tokens",
  "response_format",
  "stream",
  "temperature",
  "top_p",
]);

const preferredFieldOrder = [
  "messages",
  "input_images",
  "reference_images",
  "reference_videos",
  "reference_audios",
  "prompt",
  "resolution",
  "ratio",
  "duration",
  "thinking",
  "reasoning_effort",
  "max_tokens",
  "response_format",
  "stream",
  "temperature",
  "top_p",
  "generate_audio",
  "watermark",
];

function nodeType(node: JsonSchemaNode) {
  const value = Array.isArray(node.type) ? node.type.find((item) => item !== "null") : node.type;
  return value || (node.properties ? "object" : node.items ? "array" : "unknown");
}

function isNullable(node: JsonSchemaNode) {
  return Array.isArray(node.type) && node.type.includes("null");
}

function readableFieldName(name: string, node: JsonSchemaNode) {
  if (node.title) return node.title;
  if (fieldLabels[name]) return fieldLabels[name];
  return name.replace(/[_-]+/g, " ").replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function buildScalarValidator(node: JsonSchemaNode, required: boolean): z.ZodTypeAny {
  const type = nodeType(node);
  let validator: z.ZodTypeAny;

  if (type === "boolean") {
    validator = z.boolean();
  } else if (type === "integer" || type === "number") {
    let numberValidator = type === "integer" ? z.number().int("请输入整数") : z.number();
    if (typeof node.minimum === "number") numberValidator = numberValidator.min(node.minimum, `不得小于 ${node.minimum}`);
    if (typeof node.maximum === "number") numberValidator = numberValidator.max(node.maximum, `不得大于 ${node.maximum}`);
    validator = numberValidator;
  } else {
    let stringValidator = z.string();
    if (required) stringValidator = stringValidator.min(1, "此项为必填项");
    if (typeof node.minLength === "number") stringValidator = stringValidator.min(node.minLength, `至少 ${node.minLength} 个字符`);
    if (typeof node.maxLength === "number") stringValidator = stringValidator.max(node.maxLength, `最多 ${node.maxLength} 个字符`);
    if (node.format === "uri") stringValidator = stringValidator.url("请输入有效 URL");
    if (node.pattern) {
      try {
        stringValidator = stringValidator.regex(new RegExp(node.pattern), "格式不正确");
      } catch {
        // Invalid contract patterns remain visible in technical details without breaking the preview.
      }
    }
    validator = stringValidator;
  }

  if (node.enum?.length) {
    const allowed = node.enum;
    validator = validator.refine((value) => allowed.some((item) => Object.is(item, value)), "请选择有效选项");
  }
  if (isNullable(node)) validator = validator.nullable();
  if (!required) {
    validator = z.preprocess((value) => value === "" ? undefined : value, validator.optional());
  }
  return validator;
}

function buildPreviewValidator(schema: JsonSchemaNode) {
  const requiredFields = new Set(schema.required || []);
  const shape: Record<string, z.ZodTypeAny> = {};
  Object.entries(schema.properties || {}).forEach(([name, node]) => {
    const type = nodeType(node);
    if (type === "object" || type === "array" || type === "unknown") return;
    shape[name] = buildScalarValidator(node, requiredFields.has(name));
  });
  return z.object(shape).passthrough();
}

function defaultValues(schema: JsonSchemaNode): PreviewValues {
  const values: PreviewValues = {};
  Object.entries(schema.properties || {}).forEach(([name, node]) => {
    if (node.default !== undefined) {
      values[name] = node.default;
      return;
    }
    const type = nodeType(node);
    if (type === "boolean") values[name] = false;
    else if (type === "string") values[name] = "";
    else if (type === "integer" || type === "number") values[name] = "";
  });
  return values;
}

function formatEnumOption(value: unknown, fieldName: string) {
  if (fieldName === "duration" && value === -1) return "自动（4–15 秒）";
  if (fieldName === "duration" && typeof value === "number") return `${value} 秒`;
  if (fieldName === "ratio" && value === "adaptive") return "自适应";
  return String(value);
}

function mediaAccept(format?: string) {
  if (format === "asset_image") return "image/*";
  if (format === "asset_video") return "video/*";
  if (format === "asset_audio") return "audio/*";
  return "";
}

function MediaField({ name, node, required }: { name: string; node: JsonSchemaNode; required: boolean }) {
  const [fileCount, setFileCount] = React.useState(0);
  const label = readableFieldName(name, node);
  const itemFormat = node.items?.format;
  const unit = itemFormat === "asset_image" ? "张" : "个";
  const limit = node.maxItems ? `最多 ${node.maxItems} ${unit}` : "选择文件";
  const range = node.minItems && node.maxItems ? `${node.minItems}–${node.maxItems} ${unit}` : limit;

  return (
    <div className="provider-preview-field provider-preview-field-complex">
      <Label>
        {label}{node.minItems || node.maxItems ? `（${range}）` : ""}
        {required ? <span className="required-mark" aria-hidden="true">*</span> : null}
      </Label>
      <label className={cn(buttonVariants({ variant: "outline" }), "w-fit cursor-pointer") }>
        <Upload aria-hidden="true" />
        {fileCount ? `已选择 ${fileCount} 个文件` : "选择文件"}
        <input
          className="sr-only"
          type="file"
          accept={mediaAccept(itemFormat)}
          multiple={node.maxItems !== 1}
          onChange={(event) => setFileCount(event.target.files?.length || 0)}
        />
      </label>
    </div>
  );
}

function ComplexFieldSummary({ name, node, required }: { name: string; node: JsonSchemaNode; required: boolean }) {
  const type = nodeType(node);
  const details = [type === "array" ? "数组" : "对象"];
  if (typeof node.minItems === "number") details.push(`至少 ${node.minItems} 项`);
  if (typeof node.maxItems === "number") details.push(`最多 ${node.maxItems} 项`);
  if (node.items?.format) details.push(node.items.format);
  if (node.properties) details.push(`${Object.keys(node.properties).length} 个字段`);

  return (
    <div className="provider-preview-field provider-preview-field-complex">
      <Label>
        {readableFieldName(name, node)}
        {required ? <span className="required-mark" aria-hidden="true">*</span> : null}
      </Label>
      <div className="provider-preview-structure-summary">
        <span>{details.join(" · ")}</span>
        <code>{name}</code>
      </div>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  return message ? <small className="provider-preview-error">{message}</small> : null;
}

function ProviderCapabilityParameterPreview({ variant, contextLabel }: { variant: CapabilityVariant; contextLabel: string }) {
  const schema = variant.input_schema as JsonSchemaNode;
  const properties = schema.properties || {};
  const requiredFields = React.useMemo(() => new Set(schema.required || []), [variant.id]);
  const validator = React.useMemo(() => buildPreviewValidator(schema), [variant.id]);
  const defaults = React.useMemo(() => defaultValues(schema), [variant.id]);
  const form = useForm<PreviewValues>({
    defaultValues: defaults,
    mode: "onChange",
    resolver: zodResolver(validator) as Resolver<PreviewValues>,
  });
  const [moreOpen, setMoreOpen] = React.useState(false);

  const entries = Object.entries(properties).sort(([left], [right]) => {
    const requiredDifference = Number(requiredFields.has(right)) - Number(requiredFields.has(left));
    if (requiredDifference) return requiredDifference;
    const leftIndex = preferredFieldOrder.indexOf(left);
    const rightIndex = preferredFieldOrder.indexOf(right);
    if (leftIndex === -1 && rightIndex === -1) return 0;
    if (leftIndex === -1) return 1;
    if (rightIndex === -1) return -1;
    return leftIndex - rightIndex;
  });
  const primaryEntries = entries.filter(([name]) => requiredFields.has(name) || primaryFieldNames.has(name));
  const advancedEntries = entries.filter(([name]) => !requiredFields.has(name) && !primaryFieldNames.has(name));

  function renderField(name: string, node: JsonSchemaNode) {
    const required = requiredFields.has(name);
    const type = nodeType(node);
    const label = readableFieldName(name, node);
    const error = form.formState.errors[name]?.message;
    const errorMessage = typeof error === "string" ? error : undefined;
    const fullWidth = name === "prompt" || name === "resolution" || type === "object" || type === "array";

    if (type === "array" && node.items?.format?.startsWith("asset_")) {
      return <MediaField key={name} name={name} node={node} required={required} />;
    }
    if (type === "object" || type === "array" || type === "unknown") {
      return <ComplexFieldSummary key={name} name={name} node={node} required={required} />;
    }

    return (
      <div className={cn("provider-preview-field", fullWidth && "provider-preview-field-wide")} key={name}>
        <Label htmlFor={`provider-preview-${name}`}>
          {label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}
        </Label>
        <Controller
          name={name}
          control={form.control}
          render={({ field }) => {
            if (name === "resolution" && node.enum?.length) {
              return (
                <div className="provider-preview-segmented" role="group" aria-label={label}>
                  {node.enum.map((option) => (
                    <Button
                      key={String(option)}
                      type="button"
                      variant={Object.is(field.value, option) ? "default" : "outline"}
                      aria-pressed={Object.is(field.value, option)}
                      onClick={() => field.onChange(option)}
                    >
                      {String(option).toUpperCase()}
                    </Button>
                  ))}
                </div>
              );
            }
            if (node.enum?.length) {
              return (
                <Select value={field.value === undefined || field.value === "" ? "__empty" : String(field.value)} onValueChange={(value) => {
                  if (value === "__empty") field.onChange("");
                  else {
                    const original = node.enum?.find((option) => String(option) === value);
                    field.onChange(original ?? value);
                  }
                }}>
                  <SelectTrigger id={`provider-preview-${name}`} className="w-full"><SelectValue placeholder="请选择" /></SelectTrigger>
                  <SelectContent>
                    {!required ? <SelectItem value="__empty">未设置</SelectItem> : null}
                    {node.enum.map((option) => <SelectItem key={String(option)} value={String(option)}>{formatEnumOption(option, name)}</SelectItem>)}
                  </SelectContent>
                </Select>
              );
            }
            if (type === "boolean") {
              return <Switch id={`provider-preview-${name}`} checked={Boolean(field.value)} onCheckedChange={field.onChange} />;
            }
            if (name === "prompt") {
              return <Textarea id={`provider-preview-${name}`} value={String(field.value ?? "")} onChange={field.onChange} placeholder="描述希望生成的内容" />;
            }
            if (type === "integer" || type === "number") {
              return (
                <Input
                  id={`provider-preview-${name}`}
                  type="number"
                  value={field.value === undefined ? "" : String(field.value)}
                  min={node.minimum}
                  max={node.maximum}
                  step={type === "integer" ? 1 : "any"}
                  onChange={(event) => field.onChange(event.target.value === "" ? "" : Number(event.target.value))}
                />
              );
            }
            return <Input id={`provider-preview-${name}`} type={node.format === "uri" ? "url" : "text"} value={String(field.value ?? "")} onChange={field.onChange} />;
          }}
        />
        <FieldError message={errorMessage} />
      </div>
    );
  }

  return (
    <Card size="sm" className="provider-preview-card">
      <CardHeader className="provider-preview-card-header">
        <div>
          <CardTitle>参数</CardTitle>
          <p>{contextLabel}</p>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button type="button" variant="ghost" size="icon" aria-label="恢复参数默认值" onClick={() => form.reset(defaults)}><RotateCcw /></Button>
          </TooltipTrigger>
          <TooltipContent>恢复参数默认值</TooltipContent>
        </Tooltip>
      </CardHeader>
      <CardContent>
        <form onSubmit={(event) => event.preventDefault()}>
          <div className="provider-preview-grid">{primaryEntries.map(([name, node]) => renderField(name, node))}</div>
          {advancedEntries.length ? (
            <div className="provider-preview-more">
              <Button type="button" variant="ghost" className="provider-preview-more-trigger" aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)}>
                更多参数
                <ChevronDown className={cn("transition-transform", moreOpen && "rotate-180")} />
              </Button>
              {moreOpen ? <div className="provider-preview-grid provider-preview-more-content">{advancedEntries.map(([name, node]) => renderField(name, node))}</div> : null}
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}

export { ProviderCapabilityParameterPreview, type JsonSchemaNode };
