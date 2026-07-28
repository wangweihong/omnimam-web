export type JsonObject = Record<string, unknown>;

export type ApplicationContractField = {
  key: string;
  label: string;
  type: string;
  required: boolean;
  connectable: boolean;
  defaultValue?: unknown;
  hasDefaultValue: boolean;
};

export type ApplicationVersionContract = {
  input_schema: JsonObject;
  output_schema: JsonObject;
  parameter_policies: JsonObject;
  inputs: ApplicationContractField[];
  outputs: ApplicationContractField[];
};

export function buildApplicationVersionContract(templateContract: JsonObject): ApplicationVersionContract {
  const inputs = contractFields(templateContract.inputs, templateContract.fields, true);
  const outputs = contractFields(templateContract.outputs, undefined, false);

  return {
    input_schema: objectSchema(inputs, true),
    output_schema: objectSchema(outputs, false),
    parameter_policies: {},
    inputs,
    outputs,
  };
}

function contractFields(value: unknown, fallbackFields: unknown, input: boolean): ApplicationContractField[] {
  const items = Array.isArray(value) ? value.filter(isRecord) : [];
  if (items.length > 0) {
    return items.flatMap((item) => {
      const key = stringValue(item.key) || stringValue(item.name);
      if (!key) return [];
      return [{
        key,
        label: stringValue(item.label) || key,
        type: jsonSchemaType(item.data_type ?? item.type),
        required: input ? item.required === true : true,
        connectable: input && item.connectable === true,
        defaultValue: item.default_value,
        hasDefaultValue: input && Object.prototype.hasOwnProperty.call(item, "default_value"),
      }];
    });
  }

  if (!Array.isArray(fallbackFields)) return [];
  return fallbackFields.flatMap((field) => {
    const key = stringValue(field);
    return key ? [{ key, label: key, type: "string", required: false, connectable: false, hasDefaultValue: false }] : [];
  });
}

function objectSchema(fields: ApplicationContractField[], includeInputMetadata: boolean): JsonObject {
  const properties = Object.fromEntries(fields.map((field) => [field.key, {
    type: field.type,
    title: field.label,
    ...(field.hasDefaultValue ? { default: field.defaultValue } : {}),
    ...(includeInputMetadata ? {
      connectable: field.connectable,
      literal_allowed: true,
    } : {}),
  }]));
  const required = fields.filter((field) => field.required).map((field) => field.key);

  return {
    type: "object",
    properties,
    ...(required.length > 0 ? { required } : {}),
  };
}

function jsonSchemaType(value: unknown) {
  switch (stringValue(value).toLowerCase()) {
    case "int":
    case "integer":
      return "integer";
    case "float":
    case "number":
      return "number";
    case "bool":
    case "boolean":
      return "boolean";
    case "array":
      return "array";
    case "object":
      return "object";
    default:
      return "string";
  }
}

function isRecord(value: unknown): value is JsonObject {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function stringValue(value: unknown) {
  return typeof value === "string" ? value.trim() : "";
}
