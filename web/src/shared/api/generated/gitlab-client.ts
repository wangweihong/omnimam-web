/* eslint-disable */
// Generated from ../ssot/01_contracts/domains/gitlab/openapi.yaml.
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

export interface GitLabServer {
  id: string;
  name: string;
  description?: string;
  api_url: string;
  external_url: string;
  namespace_path: string;
  status: "UNKNOWN" | "READY" | "ERROR";
  is_appstudio_default: boolean;
  last_checked_at?: string | null;
  last_error?: string;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface GitLabProject {
  id: string;
  gitlab_server_id: string;
  external_project_id: number;
  name: string;
  description?: string;
  path: string;
  path_with_namespace: string;
  web_url: string;
  http_url_to_repo: string;
  ssh_url_to_repo?: string;
  default_branch: string;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

export interface CreateGitLabServerRequest {
  name: string;
  description?: string;
  api_url: string;
  external_url: string;
  namespace_path: string;
  credential: string;
  is_appstudio_default?: boolean;
}

export interface UpdateGitLabServerRequest {
  name?: string;
  description?: string;
  api_url?: string;
  external_url?: string;
  namespace_path?: string;
  credential?: string;
  is_appstudio_default?: boolean;
  resource_version?: number;
}

export interface CreateGitLabProjectRequest {
  gitlab_server_id: string;
  name: string;
  path: string;
  description?: string;
}

export interface GitLabServerListResponse {
  total: number;
  items: GitLabServer[];
}

export interface GitLabProjectListResponse {
  total: number;
  items: GitLabProject[];
}

export interface Empty {

}

export interface ErrorResponse {
  code: string;
  value: number;
  message: string;
}

export interface ListGitlabServersParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  sort_field?: "name" | "created_at" | "updated_at" | "status";
  sort_order?: "asc" | "desc";
  status?: "UNKNOWN" | "READY" | "ERROR";
}

export interface GetGitlabServerParams {
  server_id: string;
}

export interface UpdateGitlabServerParams {
  server_id: string;
}

export interface DeleteGitlabServerParams {
  server_id: string;
}

export interface TestGitlabServerParams {
  server_id: string;
}

export interface ListGitlabProjectsParams {
  page_num?: number;
  page_size?: number;
  keyword?: string;
  sort_field?: "name" | "created_at" | "updated_at";
  sort_order?: "asc" | "desc";
  gitlab_server_id?: string;
}

export interface GetGitlabProjectParams {
  project_id: string;
}

export interface DeleteGitlabProjectParams {
  project_id: string;
}

export async function list_gitlab_servers(params: ListGitlabServersParams = {}, options: RequestOptions = {}): Promise<GitLabServerListResponse> {
  return apiClient.get<GitLabServerListResponse>("/gitlab/servers", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","sort_field","sort_order","status"]) });
}

export async function create_gitlab_server(body: CreateGitLabServerRequest, options: RequestOptions = {}): Promise<GitLabServer> {
  return apiClient.post<GitLabServer>("/gitlab/servers", body, { ...options });
}

export async function get_gitlab_server(params: GetGitlabServerParams, options: RequestOptions = {}): Promise<GitLabServer> {
  return apiClient.get<GitLabServer>("/gitlab/servers/" + encodeURIComponent(params.server_id), { ...options });
}

export async function update_gitlab_server(params: UpdateGitlabServerParams, body: UpdateGitLabServerRequest, options: RequestOptions = {}): Promise<GitLabServer> {
  return apiClient.patch<GitLabServer>("/gitlab/servers/" + encodeURIComponent(params.server_id), body, { ...options });
}

export async function delete_gitlab_server(params: DeleteGitlabServerParams, options: RequestOptions = {}): Promise<Empty> {
  return apiClient.delete<Empty>("/gitlab/servers/" + encodeURIComponent(params.server_id), { ...options });
}

export async function test_gitlab_server(params: TestGitlabServerParams, options: RequestOptions = {}): Promise<GitLabServer> {
  return apiClient.post<GitLabServer>("/gitlab/servers/" + encodeURIComponent(params.server_id) + "/test", undefined, { ...options });
}

export async function list_gitlab_projects(params: ListGitlabProjectsParams = {}, options: RequestOptions = {}): Promise<GitLabProjectListResponse> {
  return apiClient.get<GitLabProjectListResponse>("/gitlab/projects", { ...options, query: pickQuery(params, ["page_num","page_size","keyword","sort_field","sort_order","gitlab_server_id"]) });
}

export async function create_gitlab_project(body: CreateGitLabProjectRequest, options: RequestOptions = {}): Promise<GitLabProject> {
  return apiClient.post<GitLabProject>("/gitlab/projects", body, { ...options });
}

export async function get_gitlab_project(params: GetGitlabProjectParams, options: RequestOptions = {}): Promise<GitLabProject> {
  return apiClient.get<GitLabProject>("/gitlab/projects/" + encodeURIComponent(params.project_id), { ...options });
}

export async function delete_gitlab_project(params: DeleteGitlabProjectParams, options: RequestOptions = {}): Promise<Empty> {
  return apiClient.delete<Empty>("/gitlab/projects/" + encodeURIComponent(params.project_id), { ...options });
}
