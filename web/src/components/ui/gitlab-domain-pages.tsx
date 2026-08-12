import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, RefreshCw } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastViewport";
import { formatDateTime, getLocalizedErrorMessage, translate } from "@/i18n";
import {
  create_gitlab_project,
  create_gitlab_server,
  delete_gitlab_project,
  delete_gitlab_server,
  get_gitlab_server,
  list_gitlab_projects,
  list_gitlab_servers,
  test_gitlab_server,
  update_gitlab_server,
  type GitLabProject,
  type GitLabServer,
} from "@/shared/api/generated/gitlab-client";
import { queryKeys } from "@/shared/query-keys";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import { IconButton } from "./icon-button";
import { Input } from "./input";
import { Label } from "./label";
import {
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListFilterBar,
  ListPage,
  ListPagination,
  ListSearch,
  ListSelectFilter,
  ListToolbar,
  type DataTableColumn,
  type RowAction,
} from "./list-system";
import { StatusBadge } from "./status-badge";
import { Textarea } from "./textarea";
import styles from "./gitlab-domain-pages.module.css";

export interface GitLabPermissions {
  canReadRepositories: boolean;
  canManageRepositories: boolean;
  canReadProjects: boolean;
  canManageProjects: boolean;
}

type PageSize = 20 | 50 | 100;
type RepositoryFormValues = z.infer<typeof repositorySchema>;
type ProjectFormValues = z.infer<typeof projectSchema>;

const httpUrl = z.string().trim().min(1, translate("validation.required", {}, "gitlab")).max(2048).refine((value) => {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}, translate("validation.url", {}, "gitlab"));

const repositorySchema = z.object({
  name: z.string().trim().min(1, translate("validation.required", {}, "gitlab")).max(200),
  description: z.string().trim().max(2000),
  api_url: httpUrl,
  external_url: httpUrl,
  namespace_path: z.string().trim().min(1, translate("validation.required", {}, "gitlab")).max(255),
  credential: z.string().max(4096),
});

const projectSchema = z.object({
  name: z.string().trim().min(1, translate("validation.required", {}, "gitlab")).max(255),
  path: z.string().trim().min(1, translate("validation.required", {}, "gitlab")).max(255).regex(/^[a-zA-Z0-9_.-]+$/, translate("validation.projectPath", {}, "gitlab")),
  description: z.string().trim().max(2000),
});

export function GitLabRepositoryPage({ permissions }: { permissions: GitLabPermissions }) {
  const { repositoryId } = useParams();
  return repositoryId
    ? <RepositoryProjects repositoryId={repositoryId} permissions={permissions} />
    : <RepositoryList permissions={permissions} />;
}

function RepositoryList({ permissions }: { permissions: GitLabPermissions }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [formTarget, setFormTarget] = useState<GitLabServer | "create" | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GitLabServer | null>(null);
  const params = { page_num: page, page_size: pageSize, keyword: keyword || undefined, status: (status || undefined) as GitLabServer["status"] | undefined };
  const repositoriesQuery = useQuery({
    queryKey: queryKeys.gitlab.repositories(params),
    queryFn: () => list_gitlab_servers(params),
  });
  const testMutation = useMutation({
    mutationFn: (repository: GitLabServer) => test_gitlab_server({ server_id: repository.id }),
    onSuccess: (repository) => {
      if (repository.status === "READY") toast.success(translate("toast.connectionReady", {}, "gitlab"));
      else toast.error(translate("toast.connectionError", {}, "gitlab"), repository.last_error);
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitlab.root });
    },
    onError: (error) => toast.error(translate("actions.testConnection", {}, "gitlab"), error),
  });
  const deleteMutation = useMutation({
    mutationFn: (repository: GitLabServer) => delete_gitlab_server({ server_id: repository.id }),
    onSuccess: () => {
      setDeleteTarget(null);
      toast.success(translate("toast.repositoryDeleted", {}, "gitlab"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitlab.root });
    },
  });
  const defaultMutation = useMutation({
    mutationFn: (repository: GitLabServer) => update_gitlab_server(
      { server_id: repository.id },
      { is_appstudio_default: true, resource_version: repository.resource_version },
    ),
    onSuccess: () => {
      toast.success(translate("toast.appStudioDefaultUpdated", {}, "gitlab"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitlab.root });
    },
    onError: (error) => toast.error(translate("actions.setAppStudioDefault", {}, "gitlab"), error),
  });
  const rows = repositoriesQuery.data?.items ?? [];
  const busy = testMutation.isPending || deleteMutation.isPending || defaultMutation.isPending;
  const rowActions = permissions.canManageRepositories
    ? (repository: GitLabServer): RowAction<GitLabServer>[] => [
      { id: "test", label: translate("actions.testConnection", {}, "gitlab"), disabled: busy, onSelect: (item) => testMutation.mutate(item) },
      { id: "appstudio-default", label: translate("actions.setAppStudioDefault", {}, "gitlab"), disabled: busy || repository.status !== "READY" || repository.is_appstudio_default, onSelect: (item) => defaultMutation.mutate(item) },
      { id: "edit", label: translate("actions.editRepository", {}, "gitlab"), disabled: busy, onSelect: setFormTarget },
      { id: "delete", label: translate("actions.deleteRepository", {}, "gitlab"), variant: "danger", disabled: busy, onSelect: setDeleteTarget },
    ]
    : undefined;

  return <section className={styles.root}>
    <header className={styles.header}><h1>{translate("title", {}, "gitlab")}</h1></header>
    <ListPage
      aria-label={translate("title", {}, "gitlab")}
      toolbar={<ListToolbar
        search={<ListSearch value={keywordInput} onChange={(event) => setKeywordInput(event.target.value)} onSearch={() => { setKeyword(keywordInput.trim()); setPage(0); }} placeholder={translate("placeholders.searchRepositories", {}, "gitlab")} aria-label={translate("placeholders.searchRepositories", {}, "gitlab")} />}
        filters={<ListFilterBar><ListSelectFilter label={translate("fields.status", {}, "gitlab")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("status.all", {}, "gitlab")], ...(["UNKNOWN", "READY", "ERROR"] as const).map((value) => [value, translate(`status.${value}`, {}, "gitlab")] as const)]} /></ListFilterBar>}
        utilityActions={<IconButton size="table" label={translate("actions.refreshRepositories", {}, "gitlab")} disabled={repositoriesQuery.isFetching} onClick={() => void repositoriesQuery.refetch()}><RefreshCw className={repositoriesQuery.isFetching ? "animate-spin" : ""} /></IconButton>}
        primaryActions={permissions.canManageRepositories ? <Button onClick={() => setFormTarget("create")}><Plus />{translate("actions.createRepository", {}, "gitlab")}</Button> : undefined}
      />}
      pagination={<ListPagination pagination={{ page, pageSize, total: repositoriesQuery.data?.total ?? 0 }} itemCount={rows.length} loading={repositoriesQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
    >
      <DataTable aria-label={translate("title", {}, "gitlab")} rows={rows} columns={repositoryColumns()} getRowId={(repository) => repository.id} getRowLabel={(repository) => repository.name} onRowClick={permissions.canReadProjects ? (repository) => navigate(`/platform/code-repositories/${repository.id}`) : undefined} rowActions={rowActions} loading={repositoriesQuery.isLoading} busy={busy} errorState={repositoriesQuery.error ? <ListErrorState message={getLocalizedErrorMessage(repositoriesQuery.error)} onRetry={() => void repositoriesQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("empty.repositories", {}, "gitlab")} />} minWidth={980} />
    </ListPage>
    {formTarget ? <RepositoryDialog repository={formTarget === "create" ? null : formTarget} onClose={() => setFormTarget(null)} /> : null}
    {deleteTarget ? <ConfirmDialog title={translate("confirm.deleteRepositoryTitle", {}, "gitlab")} description={translate("confirm.deleteRepositoryDescription", { name: deleteTarget.name }, "gitlab")} confirmLabel={translate("actions.deleteRepository", {}, "gitlab")} tone="danger" busy={deleteMutation.isPending} error={deleteMutation.error} onCancel={() => { deleteMutation.reset(); setDeleteTarget(null); }} onConfirm={async () => { await deleteMutation.mutateAsync(deleteTarget); }} /> : null}
  </section>;
}

function RepositoryProjects({ repositoryId, permissions }: { repositoryId: string; permissions: GitLabPermissions }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const toast = useToast();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [keywordInput, setKeywordInput] = useState("");
  const [keyword, setKeyword] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<GitLabProject | null>(null);
  const repositoryQuery = useQuery({ queryKey: queryKeys.gitlab.repository(repositoryId), queryFn: () => get_gitlab_server({ server_id: repositoryId }) });
  const params = { page_num: page, page_size: pageSize, keyword: keyword || undefined, gitlab_server_id: repositoryId };
  const projectsQuery = useQuery({ queryKey: queryKeys.gitlab.projects(repositoryId, params), queryFn: () => list_gitlab_projects(params) });
  const deleteMutation = useMutation({
    mutationFn: (project: GitLabProject) => delete_gitlab_project({ project_id: project.id }),
    onSuccess: () => {
      setDeleteTarget(null);
      toast.success(translate("toast.projectDeleted", {}, "gitlab"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitlab.root });
    },
  });
  const repository = repositoryQuery.data;
  const rows = projectsQuery.data?.items ?? [];
  const rowActions = permissions.canManageProjects
    ? (project: GitLabProject): RowAction<GitLabProject>[] => [
      { id: "open", label: translate("actions.openProject", {}, "gitlab"), onSelect: (item) => window.open(item.web_url, "_blank", "noopener,noreferrer") },
      { id: "delete", label: translate("actions.deleteProject", {}, "gitlab"), variant: "danger", disabled: deleteMutation.isPending, onSelect: setDeleteTarget },
    ]
    : undefined;

  return <section className={styles.root}>
    <header className={styles.header}>
      <div className={styles.titleRow}><IconButton label={translate("actions.back", {}, "gitlab")} onClick={() => navigate("/platform/code-repositories")}><ArrowLeft /></IconButton><h1>{repository?.name ?? translate("title", {}, "gitlab")}</h1></div>
    </header>
    <ListPage
      aria-label={repository?.name ?? translate("title", {}, "gitlab")}
      toolbar={<ListToolbar
        search={<ListSearch value={keywordInput} onChange={(event) => setKeywordInput(event.target.value)} onSearch={() => { setKeyword(keywordInput.trim()); setPage(0); }} placeholder={translate("placeholders.searchProjects", {}, "gitlab")} aria-label={translate("placeholders.searchProjects", {}, "gitlab")} />}
        utilityActions={<IconButton size="table" label={translate("actions.refreshProjects", {}, "gitlab")} disabled={projectsQuery.isFetching} onClick={() => void projectsQuery.refetch()}><RefreshCw className={projectsQuery.isFetching ? "animate-spin" : ""} /></IconButton>}
        primaryActions={permissions.canManageProjects ? <Button disabled={!repository || repository.status !== "READY"} title={repository?.status !== "READY" ? translate("hints.projectRequiresReady", {}, "gitlab") : undefined} onClick={() => setCreateOpen(true)}><Plus />{translate("actions.createProject", {}, "gitlab")}</Button> : undefined}
      />}
      pagination={<ListPagination pagination={{ page, pageSize, total: projectsQuery.data?.total ?? 0 }} itemCount={rows.length} loading={projectsQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
    >
      <DataTable aria-label={repository?.name ?? translate("title", {}, "gitlab")} rows={rows} columns={projectColumns(repository?.name ?? "-")} getRowId={(project) => project.id} getRowLabel={(project) => project.name} rowActions={rowActions} loading={repositoryQuery.isLoading || projectsQuery.isLoading} busy={deleteMutation.isPending} errorState={repositoryQuery.error || projectsQuery.error ? <ListErrorState message={getLocalizedErrorMessage(repositoryQuery.error ?? projectsQuery.error)} onRetry={() => { void repositoryQuery.refetch(); void projectsQuery.refetch(); }} /> : undefined} emptyState={<ListEmptyState title={translate("empty.projects", {}, "gitlab")} />} minWidth={900} />
    </ListPage>
    {createOpen && repository ? <ProjectDialog repository={repository} onClose={() => setCreateOpen(false)} /> : null}
    {deleteTarget ? <ConfirmDialog title={translate("confirm.deleteProjectTitle", {}, "gitlab")} description={translate("confirm.deleteProjectDescription", { name: deleteTarget.name }, "gitlab")} confirmLabel={translate("actions.deleteProject", {}, "gitlab")} tone="danger" busy={deleteMutation.isPending} error={deleteMutation.error} onCancel={() => { deleteMutation.reset(); setDeleteTarget(null); }} onConfirm={async () => { await deleteMutation.mutateAsync(deleteTarget); }} /> : null}
  </section>;
}

function RepositoryDialog({ repository, onClose }: { repository: GitLabServer | null; onClose: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const editing = Boolean(repository);
  const form = useForm<RepositoryFormValues>({
    resolver: zodResolver(repositorySchema.superRefine((values, context) => {
      if (!editing && !values.credential.trim()) context.addIssue({ code: "custom", path: ["credential"], message: translate("validation.required", {}, "gitlab") });
    })),
    defaultValues: { name: repository?.name ?? "", description: repository?.description ?? "", api_url: repository?.api_url ?? "", external_url: repository?.external_url ?? "", namespace_path: repository?.namespace_path ?? "", credential: "" },
  });
  const mutation = useMutation({
    mutationFn: async (values: RepositoryFormValues) => {
      const body = { ...values, description: values.description || undefined, credential: values.credential || undefined };
      if (repository) return update_gitlab_server({ server_id: repository.id }, { ...body, resource_version: repository.resource_version });
      return create_gitlab_server({ ...body, credential: values.credential });
    },
    onSuccess: () => {
      toast.success(translate(editing ? "toast.repositoryUpdated" : "toast.repositoryCreated", {}, "gitlab"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitlab.root });
      onClose();
    },
  });

  return <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}><DialogContent variant="panel" aria-describedby={undefined}><DialogHeader><DialogTitle>{translate(editing ? "actions.editRepository" : "actions.createRepository", {}, "gitlab")}</DialogTitle></DialogHeader><form className={styles.dialogForm} onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
    <FormSection title={translate("sections.basic", {}, "gitlab")}>
      <div className={styles.formGrid}>
        <FormField id="gitlab-repository-name" label={translate("fields.name", {}, "gitlab")} required error={form.formState.errors.name?.message}><Input id="gitlab-repository-name" {...form.register("name")} placeholder={translate("placeholders.name", {}, "gitlab")} /></FormField>
        <FormField id="gitlab-namespace-path" label={translate("fields.namespacePath", {}, "gitlab")} required hint={translate("hints.namespace", {}, "gitlab")} error={form.formState.errors.namespace_path?.message}><Input id="gitlab-namespace-path" {...form.register("namespace_path")} placeholder={translate("placeholders.namespacePath", {}, "gitlab")} /></FormField>
        <FormField id="gitlab-repository-description" className={styles.fullField} label={translate("fields.description", {}, "gitlab")} error={form.formState.errors.description?.message}><Textarea id="gitlab-repository-description" {...form.register("description")} rows={3} /></FormField>
      </div>
    </FormSection>
    <FormSection title={translate("sections.connection", {}, "gitlab")}>
      <div className={styles.formGrid}>
        <FormField id="gitlab-api-url" className={styles.fullField} label={translate("fields.apiUrl", {}, "gitlab")} required error={form.formState.errors.api_url?.message}><Input id="gitlab-api-url" {...form.register("api_url")} placeholder={translate("placeholders.apiUrl", {}, "gitlab")} /></FormField>
        <FormField id="gitlab-external-url" className={styles.fullField} label={translate("fields.externalUrl", {}, "gitlab")} required error={form.formState.errors.external_url?.message}><Input id="gitlab-external-url" {...form.register("external_url")} placeholder={translate("placeholders.externalUrl", {}, "gitlab")} /></FormField>
        <FormField id="gitlab-credential" className={styles.fullField} label={translate("fields.credential", {}, "gitlab")} required={!editing} hint={translate(editing ? "hints.credentialEdit" : "hints.credentialCreate", {}, "gitlab")} error={form.formState.errors.credential?.message}><Input id="gitlab-credential" {...form.register("credential")} type="password" autoComplete="new-password" placeholder={editing ? translate("placeholders.credentialOptional", {}, "gitlab") : undefined} /></FormField>
      </div>
    </FormSection>
    {mutation.error ? <p className={styles.formError} role="alert">{getLocalizedErrorMessage(mutation.error)}</p> : null}
    <DialogFooter><Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>{translate("actions.cancel")}</Button><Button type="submit" disabled={mutation.isPending}>{translate(editing ? "actions.save" : "actions.createRepository", {}, "gitlab")}</Button></DialogFooter>
  </form></DialogContent></Dialog>;
}

function ProjectDialog({ repository, onClose }: { repository: GitLabServer; onClose: () => void }) {
  const queryClient = useQueryClient();
  const toast = useToast();
  const form = useForm<ProjectFormValues>({ resolver: zodResolver(projectSchema), defaultValues: { name: "", path: "", description: "" } });
  const mutation = useMutation({
    mutationFn: (values: ProjectFormValues) => create_gitlab_project({ gitlab_server_id: repository.id, name: values.name, path: values.path, description: values.description || undefined }),
    onSuccess: () => {
      toast.success(translate("toast.projectCreated", {}, "gitlab"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.gitlab.root });
      onClose();
    },
  });

  return <Dialog open onOpenChange={(open) => !open && !mutation.isPending && onClose()}><DialogContent variant="panel" aria-describedby={undefined}><DialogHeader><DialogTitle>{translate("actions.createProject", {}, "gitlab")}</DialogTitle></DialogHeader><form className={styles.dialogForm} onSubmit={form.handleSubmit((values) => mutation.mutate(values))}>
    <FormSection title={translate("sections.basic", {}, "gitlab")}>
      <div className={styles.formGrid}>
        <FormField id="gitlab-project-name" label={translate("fields.projectName", {}, "gitlab")} required error={form.formState.errors.name?.message}><Input id="gitlab-project-name" {...form.register("name")} placeholder={translate("placeholders.projectName", {}, "gitlab")} /></FormField>
        <FormField id="gitlab-project-path" label={translate("fields.projectPath", {}, "gitlab")} required error={form.formState.errors.path?.message}><Input id="gitlab-project-path" {...form.register("path")} placeholder={translate("placeholders.projectPath", {}, "gitlab")} /></FormField>
        <FormField id="gitlab-project-description" className={styles.fullField} label={translate("fields.description", {}, "gitlab")} error={form.formState.errors.description?.message}><Textarea id="gitlab-project-description" {...form.register("description")} rows={3} /></FormField>
      </div>
    </FormSection>
    {mutation.error ? <p className={styles.formError} role="alert">{getLocalizedErrorMessage(mutation.error)}</p> : null}
    <DialogFooter><Button type="button" variant="outline" disabled={mutation.isPending} onClick={onClose}>{translate("actions.cancel")}</Button><Button type="submit" disabled={mutation.isPending}>{translate("actions.createProject", {}, "gitlab")}</Button></DialogFooter>
  </form></DialogContent></Dialog>;
}

function FormSection({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className={styles.formSection}><h2>{title}</h2>{children}</section>;
}

function FormField({ id, label, required, hint, error, className, children }: { id: string; label: string; required?: boolean; hint?: string; error?: string; className?: string; children: React.ReactNode }) {
  return <div className={`${styles.field} ${className ?? ""}`}><Label htmlFor={id}>{label}{required ? <span className={styles.required} aria-hidden="true">*</span> : null}</Label>{children}{hint ? <small>{hint}</small> : null}{error ? <p role="alert">{error}</p> : null}</div>;
}

function repositoryColumns(): DataTableColumn<GitLabServer>[] {
  return [
    { id: "name", header: translate("fields.name", {}, "gitlab"), width: "minmax(180px, 1.2fr)", render: (repository) => <strong>{repository.name}</strong> },
    { id: "api_url", header: translate("fields.apiUrl", {}, "gitlab"), width: "minmax(260px, 1.6fr)", render: (repository) => <span className={styles.mono}>{repository.api_url}</span> },
    { id: "namespace", header: translate("fields.namespacePath", {}, "gitlab"), width: "minmax(140px, 0.8fr)", render: (repository) => <span className={styles.mono}>{repository.namespace_path}</span> },
    { id: "status", header: translate("fields.status", {}, "gitlab"), width: "110px", render: (repository) => <StatusBadge value={repository.status} label={translate(`status.${repository.status}`, {}, "gitlab")} /> },
    { id: "appstudio-default", header: translate("fields.appStudioDefault", {}, "gitlab"), width: "140px", render: (repository) => repository.is_appstudio_default ? <strong>{translate("fields.defaultYes", {}, "gitlab")}</strong> : "-" },
    { id: "checked", header: translate("fields.lastCheckedAt", {}, "gitlab"), width: "180px", render: (repository) => repository.last_checked_at ? formatDateTime(repository.last_checked_at) : "-" },
  ];
}

function projectColumns(repositoryName: string): DataTableColumn<GitLabProject>[] {
  return [
    { id: "name", header: translate("fields.projectName", {}, "gitlab"), width: "minmax(190px, 1.2fr)", render: (project) => <strong>{project.name}</strong> },
    { id: "path", header: translate("fields.pathWithNamespace", {}, "gitlab"), width: "minmax(240px, 1.4fr)", render: (project) => <span className={styles.mono}>{project.path_with_namespace}</span> },
    { id: "repository", header: translate("fields.repository", {}, "gitlab"), width: "minmax(160px, 1fr)", render: () => repositoryName },
    { id: "branch", header: translate("fields.defaultBranch", {}, "gitlab"), width: "130px", render: (project) => <span className={styles.mono}>{project.default_branch}</span> },
    { id: "updated", header: translate("fields.updatedAt", {}, "gitlab"), width: "180px", render: (project) => formatDateTime(project.updated_at) },
  ];
}
