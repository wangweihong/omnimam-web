// Vendored/adapted from Comfy-Org/ComfyUI_frontend v1.48.3
// packages/object-info-parser/src/{schemas/nodeDefSchema,helpers/sanitizeUserContent}.ts
import { z } from "zod";
import { fromZodError } from "zod-validation-error";

const comboOption = z.union([z.string(), z.number()]);
const inputOptions = z.object({ default: z.unknown().optional(), min: z.number().optional(), max: z.number().optional(), step: z.number().optional(), multiline: z.boolean().optional(), options: z.array(comboOption).optional(), image_upload: z.boolean().optional(), video_upload: z.boolean().optional(), animated_image_upload: z.boolean().optional() }).passthrough();
const inputSpec = z.union([z.tuple([z.array(comboOption), inputOptions.optional()]), z.tuple([z.string(), inputOptions.optional()])]);
export type ObjectInfoInputSpec = z.infer<typeof inputSpec>;
export const comfyNodeDefSchema = z.object({ input: z.object({ required: z.record(z.string(), inputSpec).optional(), optional: z.record(z.string(), inputSpec).optional(), hidden: z.record(z.string(), z.unknown()).optional() }).optional(), output: z.array(z.union([z.string(), z.array(comboOption)])).optional(), output_name: z.array(z.string()).optional(), name: z.string(), display_name: z.string(), description: z.string(), category: z.string(), output_node: z.boolean(), python_module: z.string() }).passthrough();
export type ComfyNodeDefinition = z.infer<typeof comfyNodeDefSchema>;

export function isComboInputSpecV1(spec: ObjectInfoInputSpec): boolean { return Array.isArray(spec[0]); }
export function isComboInputSpecV2(spec: ObjectInfoInputSpec): boolean { return spec[0] === "COMBO"; }
export function comboOptions(spec: ObjectInfoInputSpec): Array<string | number> { return isComboInputSpecV1(spec) ? spec[0] as Array<string | number> : isComboInputSpecV2(spec) ? spec[1]?.options ?? [] : []; }

export function parseAndSanitizeObjectInfo(value: unknown, onError: (message: string) => void = console.warn): Record<string, ComfyNodeDefinition> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const result: Record<string, ComfyNodeDefinition> = {};
  for (const [className, raw] of Object.entries(value)) {
    const parsed = comfyNodeDefSchema.safeParse(raw);
    if (!parsed.success) { onError(`Invalid ComfyNodeDef ${className}: ${fromZodError(parsed.error).message}`); continue; }
    result[className] = sanitizeNode(parsed.data);
  }
  return result;
}

const userContent = /\.(png|jpe?g|webp|gif|mp4|mov|webm|wav|mp3|flac|ogg|safetensors|ckpt|pt)$/i;
const uploadNodes = new Set(["LoadImage", "LoadImageMask", "LoadImageOutput", "LoadVideo", "LoadAudio"]);
function sanitizeNode(def: ComfyNodeDefinition): ComfyNodeDefinition {
  if (!def.input) return def;
  const forceEmpty = def.python_module === "nodes" && uploadNodes.has(def.name);
  const sanitizeSection = (section?: Record<string, ObjectInfoInputSpec>) => section && Object.fromEntries(Object.entries(section).map(([key, spec]) => [key, sanitizeSpec(spec, forceEmpty)]));
  return { ...def, input: { ...def.input, required: sanitizeSection(def.input.required), optional: sanitizeSection(def.input.optional) } };
}
function sanitizeSpec(spec: ObjectInfoInputSpec, forceEmpty: boolean): ObjectInfoInputSpec {
  if (isComboInputSpecV1(spec)) return [(forceEmpty ? [] : (spec[0] as Array<string | number>).filter((value) => typeof value !== "string" || !userContent.test(value))), spec[1]];
  if (isComboInputSpecV2(spec) && spec[1]?.options) return ["COMBO", { ...spec[1], options: forceEmpty ? [] : spec[1].options.filter((value) => typeof value !== "string" || !userContent.test(value)) }];
  return spec;
}
