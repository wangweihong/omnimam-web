/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/platform-management/openapi.yaml.
// Do not edit manually.
import { apiClient, mergeHeaders, type RequestOptions } from "../client";

type QueryValue = string | number | boolean | undefined | null;
function pickQuery<T extends object>(params: T, keys: string[]): Record<string, QueryValue> {
  const values = params as Record<string, QueryValue>;
  return Object.fromEntries(keys.map((key) => [key, values[key]]));
}
function pickHeaders<T extends object>(params: T, keys: string[]): HeadersInit {
  const values = params as Record<string, QueryValue>;
  return Object.fromEntries(keys.filter((key) => values[key] !== undefined && values[key] !== null).map((key) => [key, String(values[key])]));
}
function toFormData(value: object): FormData {
  const form = new FormData();
  Object.entries(value as Record<string, unknown>).forEach(([key, item]) => {
    if (item === undefined || item === null) return;
    form.append(key, item instanceof Blob ? item : String(item));
  });
  return form;
}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  messages: Record<string, unknown>;
  detail?: string | null;
  causes?: Record<string, unknown>[];
  retryable: boolean;
  data?: Record<string, unknown>;
}

export interface UnexpectedErrorResponse {
  message: string;
}

export interface PlatformOverview {
  platform: PlatformRuntimeMetadata;
  recent_audit_logs: PlatformAuditLogSummary[];
}

export interface PlatformRuntimeMetadata {
  platform_name: "OmniMAM";
  version: string;
  environment: string;
  deployment_mode: "standalone" | "distributed";
  timezone: string;
  started_at: string;
  uptime_seconds: number;
}

export interface PlatformAuditLogSummary {
  id: string;
  source_domain: string;
  source_module: string;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  result: "SUCCESS" | "FAILED" | "DENIED";
  occurred_at: string;
  created_at: string;
}

export interface PasswordPolicy {
  min_length: number;
  max_length: number;
  require_uppercase: boolean;
  require_lowercase: boolean;
  require_digit: boolean;
  require_special_character: boolean;
  disallow_username: boolean;
}

export interface PasswordHashPolicy {
  algorithm: "ARGON2ID";
  version: 19;
  memory_kib: 65536;
  iterations: 3;
  parallelism: 1;
  output_bytes: 32;
  salt_bytes: number;
}

export interface LoginFailurePolicy {
  max_failed_attempts: number;
  failure_window_seconds: number;
  lockout_duration_seconds: number;
}

export interface SystemAuthConfig {
  id: "default";
  registration_mode: "OPEN" | "ADMIN_APPROVAL";
  allow_registration: boolean;
  password_policy: PasswordPolicy;
  password_hash_policy: PasswordHashPolicy;
  login_failure_policy: LoginFailurePolicy;
  online_presence_window_seconds: number;
  access_token_lifetime: number;
  refresh_token_lifetime: number;
  resource_version: number;
  updated_at: string;
}

export interface SystemAuthConfigReplaceRequest {
  registration_mode: "OPEN" | "ADMIN_APPROVAL";
  password_policy: PasswordPolicy;
  login_failure_policy: LoginFailurePolicy;
  online_presence_window_seconds: number;
  access_token_lifetime: number;
  refresh_token_lifetime: number;
  resource_version: number;
}

export interface AuditRecordRequest {
  source_domain: string;
  source_module: string;
  principal_type: "USER" | "SERVICE_ACCOUNT" | "ANONYMOUS";
  principal_id?: string | null;
  actor_user_id?: string | null;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  owner_user_id?: string | null;
  result: "SUCCESS" | "FAILED" | "DENIED";
  reason_code?: string | null;
  request_id?: string | null;
  trace_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  detail?: Record<string, unknown> | null;
  occurred_at: string;
  idempotency_key: string;
}

export interface AuditLog {
  id: string;
  source_domain: string;
  source_module: string;
  principal_type: "USER" | "SERVICE_ACCOUNT" | "ANONYMOUS";
  principal_id?: string | null;
  actor_user_id?: string | null;
  action: string;
  target_type?: string | null;
  target_id?: string | null;
  owner_user_id?: string | null;
  result: "SUCCESS" | "FAILED" | "DENIED";
  reason_code?: string | null;
  request_id?: string | null;
  trace_id?: string | null;
  ip_address?: string | null;
  user_agent?: string | null;
  detail?: Record<string, unknown> | null;
  idempotency_key: string;
  occurred_at: string;
  created_at: string;
}

export interface AuditLogListResponse {
  total: number;
  items: AuditLog[];
}

export interface ListPlatformAuditLogsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: "occurred_at" | "created_at" | "action" | "result" | "source_domain";
  sort_order?: "asc" | "desc";
  source_domain?: string;
  source_module?: string;
  principal_type?: "USER" | "SERVICE_ACCOUNT" | "ANONYMOUS";
  principal_id?: string;
  action?: string;
  target_type?: string;
  target_id?: string;
  request_id?: string;
  result?: "SUCCESS" | "FAILED" | "DENIED";
  occurred_after?: string;
  occurred_before?: string;
  created_after?: string;
  created_before?: string;
}

export interface GetPlatformAuditLogParams {
  audit_log_id: string;
}

export async function get_platform_overview(options: RequestOptions = {}): Promise<PlatformOverview | ErrorResponse> {
  return apiClient.get<PlatformOverview | ErrorResponse>("/platform/overview", { ...options });
}

export async function get_platform_auth_config(options: RequestOptions = {}): Promise<SystemAuthConfig | ErrorResponse> {
  return apiClient.get<SystemAuthConfig | ErrorResponse>("/platform/auth-config", { ...options });
}

export async function replace_platform_auth_config(body: SystemAuthConfigReplaceRequest, options: RequestOptions = {}): Promise<SystemAuthConfig | ErrorResponse> {
  return apiClient.put<SystemAuthConfig | ErrorResponse>("/platform/auth-config", body, { ...options });
}

export async function list_platform_audit_logs(params: ListPlatformAuditLogsParams = {}, options: RequestOptions = {}): Promise<AuditLogListResponse | ErrorResponse> {
  return apiClient.get<AuditLogListResponse | ErrorResponse>("/platform/audit-logs", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","source_domain","source_module","principal_type","principal_id","action","target_type","target_id","request_id","result","occurred_after","occurred_before","created_after","created_before"]) });
}

export async function get_platform_audit_log(params: GetPlatformAuditLogParams, options: RequestOptions = {}): Promise<AuditLog | ErrorResponse> {
  return apiClient.get<AuditLog | ErrorResponse>("/platform/audit-logs/" + encodeURIComponent(params.audit_log_id), { ...options });
}

export async function read_system_auth_config_internal(options: RequestOptions = {}): Promise<SystemAuthConfig | ErrorResponse> {
  return apiClient.get<SystemAuthConfig | ErrorResponse>("/platform/internal/system-auth-config", { ...options });
}

export async function append_platform_audit_record_internal(body: AuditRecordRequest, options: RequestOptions = {}): Promise<AuditLog | ErrorResponse> {
  return apiClient.post<AuditLog | ErrorResponse>("/platform/internal/audit-records", body, { ...options });
}
