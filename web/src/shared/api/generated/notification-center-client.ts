/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/notification-center/openapi.yaml.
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

export const NotificationCategoryValues = ["system","task","asset","application","provider","storage","security","agent","canvas"] as const;
export type NotificationCategory = typeof NotificationCategoryValues[number];

export const NotificationSeverityValues = ["info","success","warning","error","critical"] as const;
export type NotificationSeverity = typeof NotificationSeverityValues[number];

export const NotificationInboxStatusValues = ["unread","read","archived"] as const;
export type NotificationInboxStatus = typeof NotificationInboxStatusValues[number];

export const NotificationAttentionStatusValues = ["informational","action_required","resolved"] as const;
export type NotificationAttentionStatus = typeof NotificationAttentionStatusValues[number];

export const NotificationSourceTypeValues = ["atomic_task","task_group","dag_task_group","application_run","artifact","asset","asset_version","application_engine_instance","provider_model","storage_backend","canvas_run","scan_run","asset_batch","user_action","agent_run","system"] as const;
export type NotificationSourceType = typeof NotificationSourceTypeValues[number];

export interface NavigationTargetParams {
  [key: string]: unknown;
}

export interface NavigationTarget {
  type: "navigate";
  target_type: NotificationSourceType;
  target_id: string;
  view: string;
  params: NavigationTargetParams;
}

export interface Notification {
  id: string;
  category: NotificationCategory;
  notification_topic: string;
  severity: NotificationSeverity;
  title: string;
  content: string;
  inbox_status: NotificationInboxStatus;
  attention_status: NotificationAttentionStatus;
  source_type: NotificationSourceType;
  source_id: string;
  navigation_target?: NavigationTarget | null;
  action_path?: string | null;
  occurrence_count: number;
  first_occurred_at: string;
  last_occurred_at: string;
  read_at?: string | null;
  archived_at?: string | null;
  resolved_at?: string | null;
  expires_at?: string | null;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface NotificationListResponse {
  total: number;
  items: Notification[];
}

export interface NotificationUnreadCount {
  unread_count: number;
  critical_count: number;
  action_required_count: number;
  resource_version: number;
  updated_at: string;
}

export interface BatchNotificationItem {
  id: string;
}

export interface BatchNotificationRequest {
  items: BatchNotificationItem[];
}

export interface BatchNotificationItemResult {
  id: string;
  success: boolean;
  data?: Notification | null;
  error?: ErrorResponse | null;
}

export interface BatchNotificationResponse {
  total: number;
  success: number;
  fail: number;
  results: BatchNotificationItemResult[];
  unread_count: number;
}

export interface ReadAllNotificationsRequest {
  category?: NotificationCategory;
}

export interface NotificationBulkActionSummary {
  affected_count: number;
  unread_count: number;
  critical_count: number;
  action_required_count: number;
  resource_version: number;
  updated_at: string;
}

export interface NotificationPreferenceItem {
  id: string;
  category: NotificationCategory;
  notification_topic?: string | null;
  in_app_enabled: boolean;
  minimum_severity: NotificationSeverity;
  merge_repeated: boolean;
  mandatory?: boolean;
  resource_version: number;
  created_at: string;
  updated_at: string;
}

export interface NotificationPreferenceItemRequest {
  category: NotificationCategory;
  notification_topic?: string | null;
  in_app_enabled: boolean;
  minimum_severity: NotificationSeverity;
  merge_repeated: boolean;
}

export interface NotificationPreferenceDefaults {
  in_app_enabled: boolean;
  minimum_severity: NotificationSeverity;
  merge_repeated: boolean;
}

export interface NotificationChannelCapabilities {
  in_app: true;
  email: false;
  webhook: false;
  mobile_push: false;
  digest: false;
  quiet_hours: false;
}

export interface NotificationPreferenceSetRequest {
  items: NotificationPreferenceItemRequest[];
}

export interface NotificationPreferenceSet {
  defaults: NotificationPreferenceDefaults;
  capabilities: NotificationChannelCapabilities;
  mandatory_topics: string[];
  total: number;
  items: NotificationPreferenceItem[];
}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
  messages: { "zh-CN": string; "en-US": string; };
  detail?: string;
  causes?: Record<string, unknown>[];
  retryable: boolean;
  data?: Record<string, unknown>;
}

export interface ListNotificationsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  search_fields?: string;
  sort_field?: "created_at" | "last_occurred_at" | "severity";
  sort_order?: "asc" | "desc";
  inbox_statuses?: string;
  categories?: string;
  severities?: string;
  attention_statuses?: string;
  notification_topics?: string;
  created_after?: string;
  created_before?: string;
}

export interface ReadNotificationParams {
  notification_id: string;
}

export interface UnreadNotificationParams {
  notification_id: string;
}

export interface ArchiveNotificationParams {
  notification_id: string;
}

export interface UnarchiveNotificationParams {
  notification_id: string;
}

export async function list_notifications(params: ListNotificationsParams = {}, options: RequestOptions = {}): Promise<NotificationListResponse | ErrorResponse> {
  return apiClient.get<NotificationListResponse | ErrorResponse>("/notifications", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","search_fields","sort_field","sort_order","inbox_statuses","categories","severities","attention_statuses","notification_topics","created_after","created_before"]) });
}

export async function get_notification_unread_count(options: RequestOptions = {}): Promise<NotificationUnreadCount | ErrorResponse> {
  return apiClient.get<NotificationUnreadCount | ErrorResponse>("/notifications/unread-count", { ...options });
}

export async function batch_read_notifications(body: BatchNotificationRequest, options: RequestOptions = {}): Promise<BatchNotificationResponse | ErrorResponse> {
  return apiClient.post<BatchNotificationResponse | ErrorResponse>("/notifications/read", body, { ...options });
}

export async function read_all_notifications(body: ReadAllNotificationsRequest, options: RequestOptions = {}): Promise<NotificationBulkActionSummary | ErrorResponse> {
  return apiClient.post<NotificationBulkActionSummary | ErrorResponse>("/notifications/read-all", body, { ...options });
}

export async function read_notification(params: ReadNotificationParams, options: RequestOptions = {}): Promise<Notification | ErrorResponse> {
  return apiClient.post<Notification | ErrorResponse>("/notifications/" + encodeURIComponent(params.notification_id) + "/read", undefined, { ...options });
}

export async function unread_notification(params: UnreadNotificationParams, options: RequestOptions = {}): Promise<Notification | ErrorResponse> {
  return apiClient.post<Notification | ErrorResponse>("/notifications/" + encodeURIComponent(params.notification_id) + "/unread", undefined, { ...options });
}

export async function archive_notification(params: ArchiveNotificationParams, options: RequestOptions = {}): Promise<Notification | ErrorResponse> {
  return apiClient.post<Notification | ErrorResponse>("/notifications/" + encodeURIComponent(params.notification_id) + "/archive", undefined, { ...options });
}

export async function unarchive_notification(params: UnarchiveNotificationParams, options: RequestOptions = {}): Promise<Notification | ErrorResponse> {
  return apiClient.post<Notification | ErrorResponse>("/notifications/" + encodeURIComponent(params.notification_id) + "/unarchive", undefined, { ...options });
}

export async function get_notification_preferences(options: RequestOptions = {}): Promise<NotificationPreferenceSet | ErrorResponse> {
  return apiClient.get<NotificationPreferenceSet | ErrorResponse>("/notification-preferences", { ...options });
}

export async function put_notification_preferences(body: NotificationPreferenceSetRequest, options: RequestOptions = {}): Promise<NotificationPreferenceSet | ErrorResponse> {
  return apiClient.put<NotificationPreferenceSet | ErrorResponse>("/notification-preferences", body, { ...options });
}
