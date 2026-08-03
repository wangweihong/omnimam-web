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

export interface RegisterStartRequest {
  username: string;
  email: string;
  display_name?: string;
  registration_request: OpaqueMessage;
}

export interface RegisterFinishRequest {
  exchange_id: string;
  registration_record: OpaqueMessage;
}

export interface LoginStartRequest {
  login: string;
  ke1: OpaqueMessage;
  client_id?: string;
  device_info?: string;
}

export interface LoginFinishRequest {
  exchange_id: string;
  ke3: OpaqueMessage;
}

export interface RefreshRequest {
  refresh_token: string;
}

export interface ChangePasswordStartRequest {
  ke1: OpaqueMessage;
  registration_request: OpaqueMessage;
}

export interface ChangePasswordFinishRequest {
  exchange_id: string;
  ke3: OpaqueMessage;
  registration_record: OpaqueMessage;
}

export interface UserSelfUpdateRequest {
  display_name?: string;
  alias?: string;
  email?: string;
  phone?: string;
}

export interface AdminUserRegisterStartRequest {
  username: string;
  email: string;
  display_name: string;
  registration_request: OpaqueMessage;
  role_grants?: RoleGrantItem[];
}

export interface AdminUserRegisterFinishRequest {
  exchange_id: string;
  registration_record: OpaqueMessage;
}

export interface AdminPasswordRegistrationStartRequest {
  registration_request: OpaqueMessage;
}

export interface AdminPasswordRegistrationFinishRequest {
  exchange_id: string;
  registration_record: OpaqueMessage;
}

export interface UserAdminUpdateRequest {
  display_name?: string;
  alias?: string;
  email?: string;
  phone?: string;
}

export interface AdminUserCreatedResponse {
  user: User;
  first_login_required: true;
}

export interface InitialPasswordResponse {
  user_id: string;
  first_login_required: true;
}

export type OpaqueMessage = string;

export interface OpaqueRegistrationStartResponse {
  exchange_id: string;
  registration_response: OpaqueMessage;
}

export interface OpaqueLoginStartResponse {
  exchange_id: string;
  ke2: OpaqueMessage;
}

export interface OpaqueChangePasswordStartResponse {
  exchange_id: string;
  ke2: OpaqueMessage;
  registration_response: OpaqueMessage;
}

export interface User {
  id: string;
  username: string;
  display_name: string;
  alias?: string;
  email?: string | null;
  phone?: string | null;
  status: "ACTIVE" | "PENDING" | "REJECTED" | "DISABLED" | "LOCKED" | "DELETED";
  first_login_required: boolean;
  security_version: number;
  authorization_version: number;
  locked_until?: string | null;
  last_login_at?: string | null;
  online?: boolean | null;
  effective_roles?: EffectiveRole[];
  direct_role_grants?: RoleGrantSummary[];
  latest_registration_application?: RegistrationApplicationSummary;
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
  authorization: PermissionProjection;
}

export interface PendingRegistrationResponse {
  registration_application_id: string;
  user_id: string;
  status: "PENDING";
  submitted_at: string;
}

export interface Session {
  id: string;
  client_id: string;
  device_info?: string;
  ip_address?: string | null;
  user_agent?: string | null;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  is_current: boolean;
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

export interface EffectiveRole {
  id: string;
  code: string;
  name: string;
  source: "DIRECT" | "GROUP";
  source_id?: string | null;
}

export interface RoleGrantItem {
  role_id: string;
  effective_from?: string | null;
  effective_to?: string | null;
}

export interface RoleGrantReplaceRequest {
  items: RoleGrantItem[];
}

export interface RoleGrantSummary {
  id: string;
  role_id: string;
  role: RoleSummary;
  effective_from?: string | null;
  effective_to?: string | null;
  effective: boolean;
}

export interface RoleSummary {
  id: string;
  code: string;
  name: string;
  status: "ACTIVE" | "DISABLED";
}

export interface Role {
  id: string;
  code: string;
  name: string;
  description?: string;
  builtin: boolean;
  status: "ACTIVE" | "DISABLED";
  permission_codes: string[];
  affected_user_count: number;
  affected_service_account_count: number;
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
  items: { permission_code: string; }[];
}

export interface PermissionProjection {
  principal_type: "USER" | "SERVICE_ACCOUNT";
  principal_id: string;
  actor_user_id?: string | null;
  authorization_version: number;
  effective_roles: EffectiveRole[];
  permission_codes: string[];
  session_mode: "NORMAL" | "FIRST_LOGIN_RESTRICTED";
  allowed_actions: string[];
}

export interface RegistrationApplicationSummary {
  id: string;
  attempt_no: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submitted_at: string;
  decided_at?: string | null;
  decision_reason?: string | null;
}

export interface RegistrationApplication {
  id: string;
  user: User;
  attempt_no: number;
  status: "PENDING" | "APPROVED" | "REJECTED";
  submitted_at: string;
  decided_at?: string | null;
  decided_by?: string | null;
  decision_reason?: string | null;
  created_at: string;
  updated_at: string;
}

export interface RegistrationApplicationListResponse {
  total: number;
  items: RegistrationApplication[];
}

export interface RegistrationRejectRequest {
  reason: string;
}

export interface RegistrationDecisionResponse {
  application: RegistrationApplication;
  user: User;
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

export interface UserDirectorySummary {
  id: string;
  username: string;
  display_name: string;
  alias?: string;
  avatar?: string | null;
}

export interface UserDirectoryListResponse {
  total: number;
  items: UserDirectorySummary[];
}

export interface GroupDirectorySummary {
  id: string;
  code: string;
  name: string;
}

export interface GroupDirectoryListResponse {
  total: number;
  items: GroupDirectorySummary[];
}

export interface ResourceGrantSubjectSummary {
  subject_type: "USER" | "GROUP";
  subject_id: string;
  display_name: string;
  state: "AVAILABLE" | "DISABLED" | "DELETED" | "NOT_VISIBLE";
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
  subject: ResourceGrantSubjectSummary;
  access_level: "VIEW" | "USE" | "EDIT" | "MANAGE";
  state: "ACTIVE" | "EXPIRING" | "EXPIRED" | "REVOKED" | "SUBJECT_UNAVAILABLE";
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
  supported_access_levels: ("VIEW" | "USE" | "EDIT" | "MANAGE")[];
  effective_access_items: EffectiveResourceAccess[];
}

export interface EffectiveResourceAccess {
  user: UserDirectorySummary;
  effective_access_level: "VIEW" | "USE" | "EDIT" | "MANAGE";
  sources: ({ source_type: "DIRECT" | "GROUP"; source_id: string; access_level: "VIEW" | "USE" | "EDIT" | "MANAGE"; })[];
}

export interface UserDeletionDependencyItem {
  source_domain: string;
  category: string;
  object_type: string;
  count: number;
  blocking: boolean;
  source_status: "AVAILABLE" | "UNAVAILABLE";
  handling_mode: "TRANSFER" | "DELETE" | "CANCEL" | "REVOKE" | "DISABLE" | "NONE";
  management_entry?: string | null;
  source_version?: string | null;
}

export interface UserDeletionCheck {
  id: string;
  user_id: string;
  status: "COMPLETE" | "INCOMPLETE" | "STALE" | "CONSUMED";
  checked_at: string;
  expires_at: string;
  blocking_count: number;
  items: UserDeletionDependencyItem[];
}

export interface ServiceAccount {
  id: string;
  code: string;
  name: string;
  description?: string;
  owner_type: "SYSTEM" | "WORKER" | "AGENT" | "APPLICATION" | "EXTERNAL";
  owner_id?: string | null;
  owner: ServiceAccountOwnerSummary;
  status: "ACTIVE" | "DISABLED";
  security_version: number;
  authorization_version: number;
  effective_roles: EffectiveRole[];
  direct_role_grants?: RoleGrantSummary[];
  active_credential_count: number;
  last_used_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceAccountOwnerSummary {
  owner_type: "SYSTEM" | "WORKER" | "AGENT" | "APPLICATION" | "EXTERNAL";
  owner_id?: string | null;
  display_name?: string | null;
  state: "AVAILABLE" | "DELETED" | "UNAVAILABLE" | "NOT_VISIBLE";
}

export interface ServiceAccountCreateRequest {
  code: string;
  name: string;
  description?: string;
  owner_type: "SYSTEM" | "WORKER" | "AGENT" | "APPLICATION" | "EXTERNAL";
  owner_id?: string | null;
  role_grants?: RoleGrantItem[];
  credential_expires_at?: string | null;
}

export interface ServiceAccountUpdateRequest {
  name: string;
  description?: string;
}

export interface ServiceAccountListResponse {
  total: number;
  items: ServiceAccount[];
}

export interface ServiceAccountCredentialResponse {
  service_account: ServiceAccount;
  credential: ServiceAccountCredential;
  client_secret: string;
}

export interface ServiceAccountCredentialRotateRequest {
  expires_at?: string | null;
  reason?: string;
}

export interface ServiceAccountCredential {
  id: string;
  prefix: string;
  status: "ACTIVE" | "REVOKED" | "EXPIRED";
  issued_at: string;
  expires_at?: string | null;
  last_used_at?: string | null;
  revoked_at?: string | null;
  revoked_reason?: string | null;
  rotated_from_id?: string | null;
  created_at: string;
}

export interface ServiceAccountCredentialListResponse {
  total: number;
  items: ServiceAccountCredential[];
}

export interface ServiceAccountTokenRequest {
  client_id: string;
  client_secret: string;
}

export interface ServiceAccountTokenResponse {
  access_token: string;
  token_type: "Bearer";
  expires_in: number;
  authorization: PermissionProjection;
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
  items: { permission_code: string; }[];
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
  dependency_check_id: string;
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

export interface ResetInitialPasswordStartParams {
  user_id: string;
}

export interface ResetInitialPasswordFinishParams {
  user_id: string;
}

export interface ReplaceUserRolesParams {
  user_id: string;
}

export interface CheckUserDeletionDependenciesParams {
  user_id: string;
}

export interface ListRegistrationApplicationsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  statuses?: string;
}

export interface GetRegistrationApplicationParams {
  registration_application_id: string;
}

export interface ApproveRegistrationApplicationParams {
  registration_application_id: string;
}

export interface RejectRegistrationApplicationParams {
  registration_application_id: string;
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

export interface SearchShareUserDirectoryParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
}

export interface SearchShareGroupDirectoryParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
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

export interface ReplaceServiceAccountRolesParams {
  service_account_id: string;
}

export interface ListServiceAccountCredentialsParams {
  service_account_id: string;
  page_num?: number;
  page_size?: number;
}

export interface RevokeServiceAccountCredentialParams {
  service_account_id: string;
  credential_id: string;
}

export async function register_start(body: RegisterStartRequest, options: RequestOptions = {}): Promise<OpaqueRegistrationStartResponse | ErrorResponse> {
  return apiClient.post<OpaqueRegistrationStartResponse | ErrorResponse>("/iam/auth/register/start", body, { ...options });
}

export async function register_finish(body: RegisterFinishRequest, options: RequestOptions = {}): Promise<AuthResponse | PendingRegistrationResponse | ErrorResponse> {
  return apiClient.post<AuthResponse | PendingRegistrationResponse | ErrorResponse>("/iam/auth/register/finish", body, { ...options });
}

export async function login_start(body: LoginStartRequest, options: RequestOptions = {}): Promise<OpaqueLoginStartResponse | ErrorResponse> {
  return apiClient.post<OpaqueLoginStartResponse | ErrorResponse>("/iam/auth/login/start", body, { ...options });
}

export async function login_finish(body: LoginFinishRequest, options: RequestOptions = {}): Promise<AuthResponse | ErrorResponse> {
  return apiClient.post<AuthResponse | ErrorResponse>("/iam/auth/login/finish", body, { ...options });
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

export async function change_password_start(body: ChangePasswordStartRequest, options: RequestOptions = {}): Promise<OpaqueChangePasswordStartResponse | ErrorResponse> {
  return apiClient.post<OpaqueChangePasswordStartResponse | ErrorResponse>("/iam/auth/change-password/start", body, { ...options });
}

export async function change_password_finish(body: ChangePasswordFinishRequest, options: RequestOptions = {}): Promise<ActionResult | ErrorResponse> {
  return apiClient.post<ActionResult | ErrorResponse>("/iam/auth/change-password/finish", body, { ...options });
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

export async function exchange_service_account_token(body: ServiceAccountTokenRequest, options: RequestOptions = {}): Promise<ServiceAccountTokenResponse | ErrorResponse> {
  return apiClient.post<ServiceAccountTokenResponse | ErrorResponse>("/iam/service-accounts/token", body, { ...options });
}

export async function list_users(params: ListUsersParams = {}, options: RequestOptions = {}): Promise<UserListResponse | ErrorResponse> {
  return apiClient.get<UserListResponse | ErrorResponse>("/iam/admin/users", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","sort_order","created_after","created_before","statuses"]) });
}

export async function admin_register_start(body: AdminUserRegisterStartRequest, options: RequestOptions = {}): Promise<OpaqueRegistrationStartResponse | ErrorResponse> {
  return apiClient.post<OpaqueRegistrationStartResponse | ErrorResponse>("/iam/admin/users/register/start", body, { ...options });
}

export async function admin_register_finish(body: AdminUserRegisterFinishRequest, options: RequestOptions = {}): Promise<AdminUserCreatedResponse | ErrorResponse> {
  return apiClient.post<AdminUserCreatedResponse | ErrorResponse>("/iam/admin/users/register/finish", body, { ...options });
}

export async function get_user(params: GetUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.get<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id), { ...options });
}

export async function update_user(params: UpdateUserParams, body: UserAdminUpdateRequest, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.put<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id), body, { ...options });
}

export async function delete_user(params: DeleteUserParams, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.delete<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id), { ...options, query: pickQuery(params, ["dependency_check_id"]) });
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

export async function reset_initial_password_start(params: ResetInitialPasswordStartParams, body: AdminPasswordRegistrationStartRequest, options: RequestOptions = {}): Promise<OpaqueRegistrationStartResponse | ErrorResponse> {
  return apiClient.post<OpaqueRegistrationStartResponse | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/reset-initial-password/start", body, { ...options });
}

export async function reset_initial_password_finish(params: ResetInitialPasswordFinishParams, body: AdminPasswordRegistrationFinishRequest, options: RequestOptions = {}): Promise<AdminUserCreatedResponse | ErrorResponse> {
  return apiClient.post<AdminUserCreatedResponse | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/reset-initial-password/finish", body, { ...options });
}

export async function replace_user_roles(params: ReplaceUserRolesParams, body: RoleGrantReplaceRequest, options: RequestOptions = {}): Promise<User | ErrorResponse> {
  return apiClient.put<User | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/roles", body, { ...options });
}

export async function check_user_deletion_dependencies(params: CheckUserDeletionDependenciesParams, options: RequestOptions = {}): Promise<UserDeletionCheck | ErrorResponse> {
  return apiClient.get<UserDeletionCheck | ErrorResponse>("/iam/admin/users/" + encodeURIComponent(params.user_id) + "/deletion-dependencies", { ...options });
}

export async function list_registration_applications(params: ListRegistrationApplicationsParams = {}, options: RequestOptions = {}): Promise<RegistrationApplicationListResponse | ErrorResponse> {
  return apiClient.get<RegistrationApplicationListResponse | ErrorResponse>("/iam/admin/registration-applications", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","statuses"]) });
}

export async function get_registration_application(params: GetRegistrationApplicationParams, options: RequestOptions = {}): Promise<RegistrationApplication | ErrorResponse> {
  return apiClient.get<RegistrationApplication | ErrorResponse>("/iam/admin/registration-applications/" + encodeURIComponent(params.registration_application_id), { ...options });
}

export async function approve_registration_application(params: ApproveRegistrationApplicationParams, options: RequestOptions = {}): Promise<RegistrationDecisionResponse | ErrorResponse> {
  return apiClient.post<RegistrationDecisionResponse | ErrorResponse>("/iam/admin/registration-applications/" + encodeURIComponent(params.registration_application_id) + "/approve", undefined, { ...options });
}

export async function reject_registration_application(params: RejectRegistrationApplicationParams, body: RegistrationRejectRequest, options: RequestOptions = {}): Promise<RegistrationDecisionResponse | ErrorResponse> {
  return apiClient.post<RegistrationDecisionResponse | ErrorResponse>("/iam/admin/registration-applications/" + encodeURIComponent(params.registration_application_id) + "/reject", body, { ...options });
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

export async function search_share_user_directory(params: SearchShareUserDirectoryParams = {}, options: RequestOptions = {}): Promise<UserDirectoryListResponse | ErrorResponse> {
  return apiClient.get<UserDirectoryListResponse | ErrorResponse>("/iam/directory/users", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
}

export async function search_share_group_directory(params: SearchShareGroupDirectoryParams = {}, options: RequestOptions = {}): Promise<GroupDirectoryListResponse | ErrorResponse> {
  return apiClient.get<GroupDirectoryListResponse | ErrorResponse>("/iam/directory/groups", { ...options, query: pickQuery(params, ["page_num","page_size","keyword"]) });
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

export async function rotate_service_account_credential(params: RotateServiceAccountCredentialParams, body: ServiceAccountCredentialRotateRequest, options: RequestOptions = {}): Promise<ServiceAccountCredentialResponse | ErrorResponse> {
  return apiClient.post<ServiceAccountCredentialResponse | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/rotate-credential", body, { ...options });
}

export async function replace_service_account_roles(params: ReplaceServiceAccountRolesParams, body: RoleGrantReplaceRequest, options: RequestOptions = {}): Promise<ServiceAccount | ErrorResponse> {
  return apiClient.put<ServiceAccount | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/roles", body, { ...options });
}

export async function list_service_account_credentials(params: ListServiceAccountCredentialsParams, options: RequestOptions = {}): Promise<ServiceAccountCredentialListResponse | ErrorResponse> {
  return apiClient.get<ServiceAccountCredentialListResponse | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/credentials", { ...options, query: pickQuery(params, ["page_num","page_size"]) });
}

export async function revoke_service_account_credential(params: RevokeServiceAccountCredentialParams, options: RequestOptions = {}): Promise<ServiceAccountCredential | ErrorResponse> {
  return apiClient.post<ServiceAccountCredential | ErrorResponse>("/iam/admin/service-accounts/" + encodeURIComponent(params.service_account_id) + "/credentials/" + encodeURIComponent(params.credential_id) + "/revoke", undefined, { ...options });
}

export async function check_principal(body: PrincipalCheckRequest, options: RequestOptions = {}): Promise<PrincipalCheckResponse | ErrorResponse> {
  return apiClient.post<PrincipalCheckResponse | ErrorResponse>("/iam/internal/principal/check", body, { ...options });
}
