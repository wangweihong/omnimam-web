/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/identity/openapi.yaml.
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
  data?: Record<string, unknown>;
}

export interface UnexpectedErrorResponse {
  message: string;
}

export interface ActionResult {
  success: boolean;
  message?: string;
}

export interface RegisterRequest {
  username: string;
  email: string;
  password: string;
  display_name?: string;
}

export interface LoginRequest {
  login: string;
  password: string;
  client_id?: string;
  device_info?: string;
}

export interface RefreshRequest {
  refresh_token: string;
}

export interface ChangePasswordRequest {
  old_password: string;
  new_password: string;
  confirm_password: string;
}

export interface UserSelfUpdateRequest {
  display_name?: string;
  alias?: string;
  email?: string;
  phone?: string;
}

export interface AdminUserCreateRequest {
  username: string;
  email: string;
  display_name: string;
  initial_password?: string | null;
  status?: "ACTIVE" | "PENDING";
  role_ids?: string[];
}

export interface UserAdminUpdateRequest {
  display_name?: string;
  alias?: string;
  email?: string;
  phone?: string;
  status?: "ACTIVE" | "PENDING" | "DISABLED" | "LOCKED";
  role_ids?: string[];
}

export interface User {
  id: string;
  username: string;
  display_name: string;
  alias?: string;
  email?: string | null;
  phone?: string | null;
  status: "ACTIVE" | "PENDING" | "DISABLED" | "LOCKED" | "DELETED";
  first_login_required: boolean;
  security_version: number;
  authorization_version: number;
  last_login_at?: string | null;
  online?: boolean | null;
  created_at: string;
  updated_at: string;
}

export interface UserListResponse {
  total: number;
  items: User[];
}

export interface AuthResponse {
  user: User;
  access_token: string;
  refresh_token: string;
  token_type: "Bearer";
  expires_in: number;
  first_login_required: boolean;
}

export interface Session {
  id: string;
  client_id: string;
  device_info?: string;
  ip_address?: string | null;
  user_agent?: string | null;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  last_active_at?: string | null;
  created_at: string;
  expires_at: string;
}

export interface SessionListResponse {
  total: number;
  items: Session[];
}

export interface PresenceHeartbeatResponse {
  online: boolean;
  last_active_at: string;
}

export interface Role {
  id: string;
  code: string;
  name: string;
  description?: string;
  builtin: boolean;
  status: "ACTIVE" | "DISABLED";
  permission_codes: string[];
  created_at: string;
  updated_at: string;
}

export interface RoleWriteRequest {
  code: string;
  name: string;
  description?: string;
  status?: "ACTIVE" | "DISABLED";
}

export interface RoleListResponse {
  total: number;
  items: Role[];
}

export interface PermissionDefinition {
  id: string;
  code: string;
  domain: string;
  resource: string;
  action: string;
  name?: string;
  description?: string;
  risk_level: "NORMAL" | "SENSITIVE" | "DANGEROUS";
  status: "ACTIVE" | "DEPRECATED";
}

export interface PermissionListResponse {
  total: number;
  items: PermissionDefinition[];
}

export interface PermissionReplaceRequest {
  permission_codes: string[];
}

export interface PermissionProjection {
  principal_type: "USER" | "SERVICE_ACCOUNT";
  principal_id: string;
  actor_user_id?: string | null;
  authorization_version: number;
  permission_codes: string[];
}

export interface Group {
  id: string;
  code: string;
  name: string;
  description?: string;
  status: "ACTIVE" | "DISABLED";
  member_user_ids: string[];
  role_ids: string[];
  created_at: string;
  updated_at: string;
}

export interface GroupWriteRequest {
  code: string;
  name: string;
  description?: string;
  status?: "ACTIVE" | "DISABLED";
}

export interface GroupListResponse {
  total: number;
  items: Group[];
}

export interface GroupMembersReplaceRequest {
  items: { user_id: string; }[];
}

export interface RoleIdsReplaceRequest {
  items: { role_id: string; }[];
}

export interface ResourceGrantCreateRequest {
  subject_type: "USER" | "GROUP";
  subject_id: string;
  access_level: "VIEW" | "USE" | "EDIT" | "MANAGE";
  expires_at?: string | null;
}

export interface ResourceGrantUpdateRequest {
  access_level?: "VIEW" | "USE" | "EDIT" | "MANAGE";
  expires_at?: string | null;
}

export interface ResourceAccessGrant {
  id: string;
  resource_type: string;
  resource_id: string;
  subject_type: "USER" | "GROUP";
  subject_id: string;
  access_level: "VIEW" | "USE" | "EDIT" | "MANAGE";
  granted_by_principal_type?: "USER" | "SERVICE_ACCOUNT";
  granted_by_principal_id: string;
  expires_at?: string | null;
  revoked_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ResourceGrantListResponse {
  total: number;
  items: ResourceAccessGrant[];
}

export interface ServiceAccount {
  id: string;
  code: string;
  name: string;
  description?: string;
  owner_type: "SYSTEM" | "WORKER" | "AGENT" | "APPLICATION" | "EXTERNAL";
  owner_id?: string | null;
  status: "ACTIVE" | "DISABLED";
  security_version: number;
  authorization_version: number;
  created_at: string;
  updated_at: string;
}

export interface ServiceAccountCreateRequest {
  code: string;
  name: string;
  description?: string;
  owner_type: "SYSTEM" | "WORKER" | "AGENT" | "APPLICATION" | "EXTERNAL";
  owner_id?: string | null;
  permission_codes?: string[];
}

export interface ServiceAccountUpdateRequest {
  name: string;
  description?: string;
  permission_codes?: string[];
}

export interface ServiceAccountListResponse {
  total: number;
  items: ServiceAccount[];
}

export interface ServiceAccountCredentialResponse {
  service_account: ServiceAccount;
  credential: string;
  expires_at: string | null;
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

export interface ActionReasonRequest {
  reason?: string;
}

export interface PrincipalCheckRequest {
  permission_codes: string[];
  actor_user_id?: string | null;
  resource_type?: string | null;
  resource_id?: string | null;
}

export interface PrincipalCheckResponse {
  principal_type: "USER" | "SERVICE_ACCOUNT";
  principal_id: string;
  actor_user_id?: string | null;
  authorization_version: number;
  results: { permission_code: string; allowed: boolean; }[];
}

export interface ListCurrentSessionsParams {
  page_num?: number;
  page_size?: number;
}

export interface RevokeSessionParams {
  session_id: string;
}

export interface ListUsersParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  sort_order?: "asc" | "desc";
  created_after?: string;
  created_before?: string;
  statuses?: string;
}

export interface GetUserParams {
  user_id: string;
}

export interface UpdateUserParams {
  user_id: string;
}

export interface DeleteUserParams {
  user_id: string;
}

export interface DisableUserParams {
  user_id: string;
}

export interface EnableUserParams {
  user_id: string;
}

export interface UnlockUserParams {
  user_id: string;
}

export interface ListPermissionDefinitionsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
}

export interface ListRolesParams {
  page_num?: number;
  page_size?: number;
}

export interface GetRoleParams {
  role_id: string;
}

export interface UpdateRoleParams {
  role_id: string;
}

export interface ReplaceRolePermissionsParams {
  role_id: string;
}

export interface ListGroupsParams {
  page_num?: number;
  page_size?: number;
}

export interface GetGroupParams {
  group_id: string;
}

export interface UpdateGroupParams {
  group_id: string;
}

export interface ReplaceGroupMembersParams {
  group_id: string;
}

export interface ReplaceGroupRolesParams {
  group_id: string;
}

export interface ListResourceGrantsParams {
  resource_type: string;
  resource_id: string;
  page_num?: number;
  page_size?: number;
}

export interface CreateResourceGrantParams {
  resource_type: string;
  resource_id: string;
}

export interface UpdateResourceGrantParams {
  resource_type: string;
  resource_id: string;
  grant_id: string;
}

export interface RevokeResourceGrantParams {
  resource_type: string;
  resource_id: string;
  grant_id: string;
}

export interface ListServiceAccountsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
}

export interface GetServiceAccountParams {
  service_account_id: string;
}

export interface UpdateServiceAccountParams {
  service_account_id: string;
}

export interface DisableServiceAccountParams {
  service_account_id: string;
}

export interface EnableServiceAccountParams {
  service_account_id: string;
}

export interface RotateServiceAccountCredentialParams {
  service_account_id: string;
}

export async function register_user(body: RegisterRequest, options: RequestOptions = {}): Promise<AuthResponse | ErrorResponse> {
  return apiClient.post<AuthResponse | ErrorResponse>("/iam/auth/register", body, { ...options });
}

export async function login_user(body: LoginRequest, options: RequestOptions = {}): Promise<AuthResponse | ErrorResponse> {
  return apiClient.post<AuthResponse | ErrorResponse>("/iam/auth/login", body, { ...options });
}

export async function refresh_token(body: RefreshRequest, options: RequestOptions = {}): Promise<AuthResponse | ErrorResponse> {
  return apiClient.post<AuthResponse | ErrorResponse>("/iam/auth/refresh", body, { ...options });
}

export async function heartbeat_presence(options: RequestOptions = {}): Promise<PresenceHeartbeatResponse | ErrorResponse> {
  return apiClient.post<PresenceHeartbeatResponse | ErrorResponse>("/iam/auth/presence/heartbeat", undefined, { ...options });
}

export async function logout_current_session(options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.post<ActionResult | ErrorResponse>("/iam/auth/logout", undefined, { ...options });
}

export async function logout_all_sessions(options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.post<ActionResult | ErrorResponse>("/iam/auth/logout-all", undefined, { ...options });
}

export async function change_password(body: ChangePasswordRequest, options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.post<ActionResult | ErrorResponse>("/iam/auth/change-password", body, { ...options });
}

export async function get_current_user(options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.get<User | ErrorResponse>("/iam/auth/me", { ...options });
}

export async function update_current_user(body: UserSelfUpdateRequest, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.put<User | ErrorResponse>("/iam/auth/me", body, { ...options });
}

export async function list_current_sessions(params: ListCurrentSessionsParams = {}, options: RequestOptions = {}): Promise<SessionListResponse | ErrorResponse> {
  return apiClient.get<SessionListResponse | ErrorResponse>("/iam/auth/sessions", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function revoke_session(params: RevokeSessionParams, options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.delete<ActionResult | ErrorResponse>("/iam/auth/sessions/" + encodeURIComponent(params.session_id), { ...options });
}

export async function list_users(params: ListUsersParams = {}, options: RequestOptions = {}): Promise<UserListResponse | ErrorResponse> {
  return apiClient.get<UserListResponse | ErrorResponse>("/iam/admin/users", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","sort_order","created_after","created_before","statuses"]) });
}

export async function admin_create_user(body: AdminUserCreateRequest, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.post<User | ErrorResponse>("/iam/admin/users", body, { ...options });
}

export async function get_user(params: GetUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.get<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id), { ...options });
}

export async function update_user(params: UpdateUserParams, body: UserAdminUpdateRequest, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.put<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id), body, { ...options });
}

export async function delete_user(params: DeleteUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.delete<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id), { ...options });
}

export async function disable_user(params: DisableUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.post<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/disable", undefined, { ...options });
}

export async function enable_user(params: EnableUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.post<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/enable", undefined, { ...options });
}

export async function unlock_user(params: UnlockUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.post<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/unlock", undefined, { ...options });
}

export async function get_current_permissions(options: RequestOptions = {}): Promise<PermissionProjection | ErrorResponse> {
  return apiClient.get<PermissionProjection | ErrorResponse>("/iam/auth/permissions", { ...options });
}

export async function list_permission_definitions(params: ListPermissionDefinitionsParams = {}, options: RequestOptions = {}): Promise<PermissionListResponse | ErrorResponse> {
  return apiClient.get<PermissionListResponse | ErrorResponse>("/iam/admin/permissions", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
}

export async function list_roles(params: ListRolesParams = {}, options: RequestOptions = {}): Promise<RoleListResponse | ErrorResponse> {
  return apiClient.get<RoleListResponse | ErrorResponse>("/iam/admin/roles", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_role(body: RoleWriteRequest, options: RequestOptions = {}): Promise<Role | ErrorResponse> {
  return apiClient.post<Role | ErrorResponse>("/iam/admin/roles", body, { ...options });
}

export async function get_role(params: GetRoleParams, options: RequestOptions = {}): Promise<Role | ErrorResponse> {
  return apiClient.get<Role | ErrorResponse>("/iam/admin/roles/" + encodeURIComponent(params.role_id), { ...options });
}

export async function update_role(params: UpdateRoleParams, body: RoleWriteRequest, options: RequestOptions = {}): Promise<Role | ErrorResponse> {
  return apiClient.put<Role | ErrorResponse>("/iam/admin/roles/" + encodeURIComponent(params.role_id), body, { ...options });
}

export async function replace_role_permissions(params: ReplaceRolePermissionsParams, body: PermissionReplaceRequest, options: RequestOptions = {}): Promise<Role | ErrorResponse> {
  return apiClient.put<Role | ErrorResponse>("/iam/admin/roles/" + encodeURIComponent(params.role_id) + "/permissions", body, { ...options });
}

export async function list_groups(params: ListGroupsParams = {}, options: RequestOptions = {}): Promise<GroupListResponse | ErrorResponse> {
  return apiClient.get<GroupListResponse | ErrorResponse>("/iam/admin/groups", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_group(body: GroupWriteRequest, options: RequestOptions = {}): Promise<Group | ErrorResponse> {
  return apiClient.post<Group | ErrorResponse>("/iam/admin/groups", body, { ...options });
}

export async function get_group(params: GetGroupParams, options: RequestOptions = {}): Promise<Group | ErrorResponse> {
  return apiClient.get<Group | ErrorResponse>("/iam/admin/groups/" + encodeURIComponent(params.group_id), { ...options });
}

export async function update_group(params: UpdateGroupParams, body: GroupWriteRequest, options: RequestOptions = {}): Promise<Group | ErrorResponse> {
  return apiClient.put<Group | ErrorResponse>("/iam/admin/groups/" + encodeURIComponent(params.group_id), body, { ...options });
}

export async function replace_group_members(params: ReplaceGroupMembersParams, body: GroupMembersReplaceRequest, options: RequestOptions = {}): Promise<Group | ErrorResponse> {
  return apiClient.put<Group | ErrorResponse>("/iam/admin/groups/" + encodeURIComponent(params.group_id) + "/members", body, { ...options });
}

export async function replace_group_roles(params: ReplaceGroupRolesParams, body: RoleIdsReplaceRequest, options: RequestOptions = {}): Promise<Group | ErrorResponse> {
  return apiClient.put<Group | ErrorResponse>("/iam/admin/groups/" + encodeURIComponent(params.group_id) + "/roles", body, { ...options });
}

export async function list_resource_grants(params: ListResourceGrantsParams, options: RequestOptions = {}): Promise<ResourceGrantListResponse | ErrorResponse> {
  return apiClient.get<ResourceGrantListResponse | ErrorResponse>("/iam/resources/" + encodeURIComponent(params.resource_type) + "/" + encodeURIComponent(params.resource_id) + "/grants", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function create_resource_grant(params: CreateResourceGrantParams, body: ResourceGrantCreateRequest, options: RequestOptions = {}): Promise<ResourceAccessGrant | ErrorResponse> {
  return apiClient.post<ResourceAccessGrant | ErrorResponse>("/iam/resources/" + encodeURIComponent(params.resource_type) + "/" + encodeURIComponent(params.resource_id) + "/grants", body, { ...options });
}

export async function update_resource_grant(params: UpdateResourceGrantParams, body: ResourceGrantUpdateRequest, options: RequestOptions = {}): Promise<ResourceAccessGrant | ErrorResponse> {
  return apiClient.patch<ResourceAccessGrant | ErrorResponse>("/iam/resources/" + encodeURIComponent(params.resource_type) + "/" + encodeURIComponent(params.resource_id) + "/grants/" + encodeURIComponent(params.grant_id), body, { ...options });
}

export async function revoke_resource_grant(params: RevokeResourceGrantParams, options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.delete<ActionResult | ErrorResponse>("/iam/resources/" + encodeURIComponent(params.resource_type) + "/" + encodeURIComponent(params.resource_id) + "/grants/" + encodeURIComponent(params.grant_id), { ...options });
}

export async function list_service_accounts(params: ListServiceAccountsParams = {}, options: RequestOptions = {}): Promise<ServiceAccountListResponse | ErrorResponse> {
  return apiClient.get<ServiceAccountListResponse | ErrorResponse>("/iam/admin/service-accounts", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
}

export async function create_service_account(body: ServiceAccountCreateRequest, options: RequestOptions = {}): Promise<ServiceAccountCredentialResponse | ErrorResponse> {
  return apiClient.post<ServiceAccountCredentialResponse | ErrorResponse>("/iam/admin/service-accounts", body, { ...options });
}

export async function get_service_account(params: GetServiceAccountParams, options: RequestOptions = {}): Promise<ServiceAccount | ErrorResponse> {
  return apiClient.get<ServiceAccount | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id), { ...options });
}

export async function update_service_account(params: UpdateServiceAccountParams, body: ServiceAccountUpdateRequest, options: RequestOptions = {}): Promise<ServiceAccount | ErrorResponse> {
  return apiClient.put<ServiceAccount | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id), body, { ...options });
}

export async function disable_service_account(params: DisableServiceAccountParams, options: RequestOptions = {}): Promise<ServiceAccount | ErrorResponse> {
  return apiClient.post<ServiceAccount | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/disable", undefined, { ...options });
}

export async function enable_service_account(params: EnableServiceAccountParams, options: RequestOptions = {}): Promise<ServiceAccount | ErrorResponse> {
  return apiClient.post<ServiceAccount | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/enable", undefined, { ...options });
}

export async function rotate_service_account_credential(params: RotateServiceAccountCredentialParams, options: RequestOptions = {}): Promise<ServiceAccountCredentialResponse | ErrorResponse> {
  return apiClient.post<ServiceAccountCredentialResponse | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/rotate-credential", undefined, { ...options });
}

export async function check_principal(body: PrincipalCheckRequest, options: RequestOptions = {}): Promise<PrincipalCheckResponse | ErrorResponse> {
  return apiClient.post<PrincipalCheckResponse | ErrorResponse>("/iam/internal/principal/check", body, { ...options });
}
