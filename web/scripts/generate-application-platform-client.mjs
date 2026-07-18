import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";

const root = path.resolve(import.meta.dirname, "..");
const repoRoot = path.resolve(root, "..");
const sourcePath = path.join(repoRoot, "ssot", "01_contracts", "domains", "application-platform", "openapi.yaml");
const outputPath = path.join(root, "src", "shared", "api", "generated", "application-platform-client.ts");

const source = await readFile(sourcePath, "utf8");
const doc = YAML.parse(source);
const schemas = doc.components?.schemas ?? {};
const parameters = doc.components?.parameters ?? {};
const operations = [];

for (const [route, methods] of Object.entries(doc.paths ?? {})) {
  for (const [method, operation] of Object.entries(methods)) {
    if (!operation?.operationId) continue;
    operations.push({
      route: normalizeRoute(route),
      method,
      operationId: operation.operationId,
      parameters: operation.parameters ?? [],
      requestBody: operation.requestBody?.content?.["application/json"]?.schema
        ?? operation.requestBody?.content?.["multipart/form-data"]?.schema,
      requestMediaType: operation.requestBody?.content?.["multipart/form-data"] ? "multipart/form-data" : "application/json",
      responseSchema: operation.responses?.["200"]?.content?.["application/json"]?.schema
    });
  }
}

function normalizeRoute(route) {
  return route.startsWith("/api/v1/") ? route.slice("/api/v1".length) : route;
}

function refName(ref) {
  return ref.replace("#/components/schemas/", "");
}

function resolveParameter(parameter) {
  if (!parameter.$ref) return parameter;
  return parameters[parameter.$ref.replace("#/components/parameters/", "")];
}

function quoteKey(name) {
  return /^[a-zA-Z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}

function schemaType(schema, fallback = "unknown") {
  if (!schema) return fallback;
  let type;
  if (schema.$ref) type = refName(schema.$ref);
  else if (schema.oneOf && !schema.properties) type = schema.oneOf.map((item) => schemaType(item)).join(" | ");
  else if (schema.allOf) type = schema.allOf.map((item) => schemaType(item)).join(" & ");
  else if (schema.enum) type = schema.enum.map((value) => JSON.stringify(value)).join(" | ");
  else if (schema.type === "array") {
    const item = schemaType(schema.items);
    type = item.includes(" | ") ? `(${item})[]` : `${item}[]`;
  } else if (schema.type === "integer" || schema.type === "number") type = "number";
  else if (schema.type === "boolean") type = "boolean";
  else if (schema.type === "string" && schema.format === "binary") type = "Blob";
  else if (schema.type === "string") type = "string";
  else if (schema.type === "object") {
    if (!schema.properties) type = "Record<string, unknown>";
    else {
      const required = new Set(schema.required ?? []);
      type = `{ ${Object.entries(schema.properties).map(([name, property]) => `${quoteKey(name)}${required.has(name) ? "" : "?"}: ${schemaType(property)};`).join(" ")} }`;
    }
  } else type = fallback;
  return schema.nullable ? `${type} | null` : type;
}

function emitSchema(name, schema) {
  if ((schema.oneOf && !schema.properties) || schema.type !== "object") return `export type ${name} = ${schemaType(schema)};\n`;
  const required = new Set(schema.required ?? []);
  const fields = Object.entries(schema.properties ?? {}).map(([name, property]) => `  ${quoteKey(name)}${required.has(name) ? "" : "?"}: ${schemaType(property)};`);
  if (schema.additionalProperties) fields.push("  [key: string]: unknown;");
  const ownType = `{\n${fields.join("\n")}\n}`;
  return `export interface ${name} ${ownType}\n`;
}

function toPascalCase(value) {
  return value.replace(/(^|[-_/])([a-zA-Z0-9])/g, (_, __, char) => char.toUpperCase()).replace(/[^a-zA-Z0-9_$]/g, "");
}

function pathParamNames(route) {
  return [...route.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
}

function queryParameters(operation) {
  return operation.parameters.map(resolveParameter).filter((parameter) => parameter?.in === "query");
}

function paramsTypeName(operation) {
  return pathParamNames(operation.route).length || queryParameters(operation).length ? `${toPascalCase(operation.operationId)}Params` : null;
}

function routeExpression(route) {
  const parts = [];
  let cursor = 0;
  for (const match of route.matchAll(/\{([^}]+)\}/g)) {
    const [token, name] = match;
    if (match.index > cursor) parts.push(JSON.stringify(route.slice(cursor, match.index)));
    parts.push(`encodeURIComponent(params.${name})`);
    cursor = match.index + token.length;
  }
  if (cursor < route.length) parts.push(JSON.stringify(route.slice(cursor)));
  return parts.join(" + ");
}

function emitParamsInterface(operation) {
  const params = [
    ...pathParamNames(operation.route).map((name) => ({ name, required: true, schema: { type: "string" } })),
    ...queryParameters(operation)
  ];
  if (!params.length) return "";
  return `export interface ${paramsTypeName(operation)} {\n${params.map((param) => `  ${quoteKey(param.name)}${param.required ? "" : "?"}: ${schemaType(param.schema)};`).join("\n")}\n}\n`;
}

function emitOperation(operation) {
  const paramsType = paramsTypeName(operation);
  const requestType = operation.requestBody ? schemaType(operation.requestBody) : null;
  const responseType = schemaType(operation.responseSchema, "unknown");
  const args = [];
  if (paramsType) args.push(`params: ${paramsType}${pathParamNames(operation.route).length ? "" : " = {}"}`);
  if (requestType) args.push(`body: ${requestType}`);
  args.push("options: RequestOptions = {}");
  const method = operation.method.toLowerCase();
  const queryNames = queryParameters(operation).map((item) => item.name);
  const query = queryNames.length ? `, query: pickQuery(params, ${JSON.stringify(queryNames)})` : "";
  const serializedBody = operation.requestMediaType === "multipart/form-data" ? "toFormData(body)" : "body";
  const bodyArg = requestType ? `${serializedBody}, ` : ["post", "patch", "put"].includes(method) ? "undefined, " : "";
  return `export async function ${operation.operationId}(${args.join(", ")}): Promise<${responseType}> {
  return apiClient.${method}<${responseType}>(${routeExpression(operation.route)}, ${bodyArg}{ ...options${query} });
}
`;
}

const lines = [
  "/* eslint-disable */",
  "// Generated by scripts/generate-application-platform-client.mjs.",
  "// Source: ../ssot/01_contracts/domains/application-platform/openapi.yaml.",
  "// Do not edit manually.",
  'import { apiClient, type RequestOptions } from "../client";',
  "",
  "type QueryValue = string | number | boolean | undefined | null;",
  "function pickQuery<T extends object>(params: T, keys: string[]): Record<string, QueryValue> {",
  "  const query: Record<string, QueryValue> = {};",
  "  const values = params as Record<string, QueryValue>;",
  "  keys.forEach((key) => { query[key] = values[key]; });",
  "  return query;",
  "}",
  "function toFormData(value: object): FormData {",
  "  const form = new FormData();",
  "  Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {",
  "    if (item === undefined || item === null) return;",
  "    form.append(key, item instanceof Blob ? item : String(item));",
  "  });",
  "  return form;",
  "}",
  ""
];

for (const [name, schema] of Object.entries(schemas)) lines.push(emitSchema(name, schema));
for (const operation of operations) {
  const params = emitParamsInterface(operation);
  if (params) lines.push(params);
}
for (const operation of operations) lines.push(emitOperation(operation));

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${lines.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd()}\n`, "utf8");
