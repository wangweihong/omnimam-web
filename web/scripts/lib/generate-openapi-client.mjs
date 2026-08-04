import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import YAML from "yaml";

export async function generateOpenAPIClient({
  domain,
  outputName = `${domain}-client.ts`,
  skipOperations = []
}) {
  const webRoot = path.resolve(import.meta.dirname, "../..");
  const repoRoot = path.resolve(webRoot, "..");
  const sourcePath = path.join(repoRoot, "ssot", "01_contracts", "domains", domain, "openapi.yaml");
  const outputPath = path.join(webRoot, "src", "shared", "api", "generated", outputName);
  const doc = YAML.parse(await readFile(sourcePath, "utf8"));
  const schemas = doc.components?.schemas ?? {};
  const parameters = doc.components?.parameters ?? {};
  const skipped = new Set(skipOperations);
  const operations = [];

  for (const [route, methods] of Object.entries(doc.paths ?? {})) {
    for (const [method, operation] of Object.entries(methods)) {
      if (!operation?.operationId || skipped.has(operation.operationId)) continue;
      const requestContent = operation.requestBody?.content ?? {};
      const responseContent = operation.responses?.["200"]?.content ?? {};
      const requestMediaType = preferredRequestMediaType(requestContent);
      const responseMediaType = preferredResponseMediaType(responseContent);
      operations.push({
        route: normalizeRoute(route),
        method,
        operationId: operation.operationId,
        parameters: operation.parameters ?? [],
        requestBody: requestMediaType ? requestContent[requestMediaType]?.schema : undefined,
        requestMediaType,
        responseSchema: responseMediaType ? responseContent[responseMediaType]?.schema : undefined,
        responseMediaType
      });
    }
  }

  function resolveParameter(parameter) {
    if (!parameter?.$ref) return parameter;
    return parameters[parameter.$ref.replace("#/components/parameters/", "")];
  }

  function operationParameters(operation, location) {
    return operation.parameters.map(resolveParameter).filter((parameter) => parameter?.in === location);
  }

  function pathParamNames(route) {
    return [...route.matchAll(/\{([^}]+)\}/g)].map((match) => match[1]);
  }

  function paramsTypeName(operation) {
    const hasParams = pathParamNames(operation.route).length
      || operationParameters(operation, "query").length
      || operationParameters(operation, "header").length;
    return hasParams ? `${toPascalCase(operation.operationId)}Params` : null;
  }

  function emitParamsInterface(operation) {
    const explicitPathParams = new Map(operationParameters(operation, "path").map((item) => [item.name, item]));
    const params = [
      ...pathParamNames(operation.route).map((name) => explicitPathParams.get(name) ?? { name, required: true, schema: { type: "string" } }),
      ...operationParameters(operation, "query"),
      ...operationParameters(operation, "header")
    ];
    if (!params.length) return "";
    return `export interface ${paramsTypeName(operation)} {\n${params.map((param) => `  ${quoteKey(param.name)}${param.required ? "" : "?"}: ${schemaType(param.schema)};`).join("\n")}\n}\n`;
  }

  function emitOperation(operation) {
    const paramsType = paramsTypeName(operation);
    const requestType = operation.requestBody ? schemaType(operation.requestBody) : null;
    const responseType = operation.responseMediaType === "application/octet-stream"
      ? "Blob"
      : operation.responseMediaType === "text/plain"
        ? "string"
      : schemaType(operation.responseSchema, "unknown");
    const args = [];
    if (paramsType) {
      const required = pathParamNames(operation.route).length > 0
        || operationParameters(operation, "query").some((item) => item.required)
        || operationParameters(operation, "header").some((item) => item.required);
      args.push(`params: ${paramsType}${required ? "" : " = {}"}`);
    }
    if (requestType) args.push(`body: ${requestType}`);
    args.push("options: RequestOptions = {}");

    const method = operation.method.toLowerCase();
    const queryNames = operationParameters(operation, "query").map((item) => item.name);
    const headerNames = operationParameters(operation, "header").map((item) => item.name);
    const query = queryNames.length ? `, query: pickQuery(params, ${JSON.stringify(queryNames)})` : "";
    const headerParts = ["options.headers"];
    if (headerNames.length) headerParts.push(`pickHeaders(params, ${JSON.stringify(headerNames)})`);
    if (operation.requestMediaType === "application/octet-stream") headerParts.push('{ "Content-Type": "application/octet-stream" }');
    const headers = headerParts.length > 1 ? `, headers: mergeHeaders(${headerParts.join(", ")})` : "";
    const body = requestType
      ? operation.requestMediaType === "multipart/form-data" ? "toFormData(body)" : "body"
      : null;
    const route = routeExpression(operation.route);
    const mergedOptions = `{ ...options${query}${headers} }`;

    if (operation.responseMediaType === "application/octet-stream") {
      return `export async function ${operation.operationId}(${args.join(", ")}): Promise<Blob> {\n  return apiClient.requestBlob(${route}, { ...${mergedOptions}, method: ${JSON.stringify(operation.method.toUpperCase())}${body ? `, body: ${body}` : ""} });\n}\n`;
    }
    if (operation.responseMediaType === "text/plain") {
      return `export async function ${operation.operationId}(${args.join(", ")}): Promise<string> {\n  return apiClient.requestText(${route}, { ...${mergedOptions}, method: ${JSON.stringify(operation.method.toUpperCase())}${body ? `, body: ${body}` : ""} });\n}\n`;
    }
    if (method === "delete" && body) {
      return `export async function ${operation.operationId}(${args.join(", ")}): Promise<${responseType}> {\n  return apiClient.request<${responseType}>(${route}, { ...${mergedOptions}, method: "DELETE", body: ${body} });\n}\n`;
    }
    const bodyArg = body ? `${body}, ` : ["post", "patch", "put"].includes(method) ? "undefined, " : "";
    return `export async function ${operation.operationId}(${args.join(", ")}): Promise<${responseType}> {\n  return apiClient.${method}<${responseType}>(${route}, ${bodyArg}${mergedOptions});\n}\n`;
  }

  const lines = [
    "/* eslint-disable */",
    `// Generated from ../ssot/01_contracts/domains/${domain}/openapi.yaml.`,
    "// Do not edit manually.",
    'import { apiClient, mergeHeaders, type RequestOptions } from "../client";',
    "",
    "type QueryValue = string | number | boolean | undefined | null;",
    "function pickQuery<T extends object>(params: T, keys: string[]): Record<string, QueryValue> {",
    "  const values = params as Record<string, QueryValue>;",
    "  return Object.fromEntries(keys.map((key) => [key, values[key]]));",
    "}",
    "function pickHeaders<T extends object>(params: T, keys: string[]): HeadersInit {",
    "  const values = params as Record<string, QueryValue>;",
    "  return Object.fromEntries(keys.filter((key) => values[key] !== undefined && values[key] !== null).map((key) => [key, String(values[key])]));",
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
}

function preferredRequestMediaType(content) {
  for (const type of ["application/json", "multipart/form-data", "application/octet-stream", "text/event-stream"]) {
    if (content[type]) return type;
  }
  return Object.keys(content)[0];
}

function preferredResponseMediaType(content) {
  for (const type of ["application/octet-stream", "application/json", "text/plain", "text/event-stream"]) {
    if (content[type]) return type;
  }
  return Object.keys(content)[0];
}

function normalizeRoute(route) {
  return route.startsWith("/api/v1/") ? route.slice("/api/v1".length) : route;
}

function quoteKey(name) {
  return /^[a-zA-Z_$][\w$]*$/.test(name) ? name : JSON.stringify(name);
}

function refName(ref) {
  return ref.replace("#/components/schemas/", "");
}

function schemaType(schema, fallback = "unknown") {
  if (!schema) return fallback;
  let type;
  if (schema.$ref) type = refName(schema.$ref);
  else if (schema.oneOf) type = schema.oneOf.map((item) => schemaType(item)).join(" | ");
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
  if (schema.enum) {
    return `export const ${name}Values = ${JSON.stringify(schema.enum)} as const;\nexport type ${name} = typeof ${name}Values[number];\n`;
  }
  if (!schema.properties && (schema.oneOf || schema.allOf || schema.type !== "object")) return `export type ${name} = ${schemaType(schema)};\n`;
  const required = new Set(schema.required ?? []);
  const fields = Object.entries(schema.properties ?? {}).map(([field, property]) => `  ${quoteKey(field)}${required.has(field) ? "" : "?"}: ${schemaType(property)};`);
  if (schema.additionalProperties) fields.push("  [key: string]: unknown;");
  return `export interface ${name} {\n${fields.join("\n")}\n}\n`;
}

function toPascalCase(value) {
  return value.replace(/(^|[-_/])([a-zA-Z0-9])/g, (_, __, char) => char.toUpperCase()).replace(/[^a-zA-Z0-9_$]/g, "");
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
  return parts.join(" + ") || JSON.stringify(route);
}
