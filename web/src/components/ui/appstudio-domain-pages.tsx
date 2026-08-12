import { useCallback, useEffect, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  ArrowUp,
  ArrowUpRight,
  Archive,
  Braces,
  CirclePlay,
  ExternalLink,
  Hammer,
  LoaderCircle,
  PackageCheck,
  Plus,
  RefreshCw,
  Rocket,
  Server,
  Send,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastViewport";
import { ApiError } from "@/shared/api/client";
import {
  archive_studio_application,
  cancel_studio_agent_invocation,
  cancel_studio_build,
  create_studio_application,
  create_studio_application_version,
  create_studio_build,
  create_studio_release,
  create_studio_source_snapshot,
  get_runtime_config,
  get_studio_agent_status,
  get_studio_agent_runtime,
  get_studio_agent_runtime_health,
  get_studio_application,
  get_studio_application_initialization,
  get_studio_preview_runtime,
  get_studio_source_snapshot,
  get_studio_source_state,
  list_studio_applications,
  list_studio_agent_messages,
  list_studio_agent_invocations,
  list_studio_agent_runtimes,
  list_studio_agent_runtime_logs,
  list_studio_application_versions,
  list_studio_builds,
  list_studio_releases,
  list_studio_runtime_instances,
  replace_runtime_config,
  refresh_studio_preview,
  replace_studio_agent,
  restore_studio_source_revision,
  retry_studio_application_initialization,
  resume_studio_agent,
  send_studio_agent_message,
  suspend_studio_agent,
  update_studio_application,
  type ErrorResponse as AppStudioErrorResponse,
  type StudioApplication,
  type StudioApplicationInitialization,
  type StudioApplicationInitializationStage,
  type StudioApplicationVersion,
  type StudioAgentInvocationEventEnvelope,
  type StudioAgentInvocation,
  type StudioAgentInvocationListResponse,
  type StudioAgentRuntime,
  type StudioAgentRuntimeHealth,
  type StudioAgentRuntimeListResponse,
  type StudioAgentRuntimeLogListResponse,
  type StudioAgentMessage,
  type StudioAgentMessageListResponse,
  type StudioBuild,
  type StudioRelease,
  type StudioRuntimeInstance,
  type StudioSourceSnapshot,
  type StudioSourceState,
} from "@/shared/api/generated/appstudio-client";
import { listModelOptions, type ProviderModel } from "@/shared/api/generated/user-model-client";
import { formatDateTime, formatNumber, getLocalizedErrorMessage, i18n, translate } from "@/i18n";
import { queryKeys } from "@/shared/query-keys";
import { Button } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { Input } from "./input";
import { Label } from "./label";
import {
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListPage,
  ListPagination,
  ListSearch,
  ListToolbar,
  type DataTableColumn,
} from "./list-system";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { StatusBadge } from "./status-badge";
import { Textarea } from "./textarea";
import { shouldPollStudioAgentQuery, useStudioAgentInvocationStream } from "./appstudio-agent-stream";
import { AppStudioWorkbench } from "./appstudio-workbench";
import type { AppStudioWorkbenchView } from "./appstudio-workbench";
import styles from "./studio-domains.module.css";

import type { StudioDomainPermissions } from "./studio-domain-types";


type ConfirmTarget =
  | { kind: "cancel-studio-invocation" | "restore-studio-invocation"; invocation: StudioAgentInvocation }
  | { kind: "replace-studio-agent" }
  | { kind: "archive-application"; application: StudioApplication }
  | { kind: "cancel-build"; build: StudioBuild };

const codingModelSchema = z.string().trim().min(1, translate("validation.model", {}, "appstudio"));
const codingModelPreferenceKey = "omnimam-appstudio-coding-model";
const quickCreateSchema = z.object({
  requirement: z.string().trim().min(1, translate("validation.requirement", {}, "appstudio")),
  application_type: z.enum(["STATIC_WEB", "WEB_WITH_LIGHT_BACKEND"]),
  coding_model_id: codingModelSchema,
});
const appCreateSchema = z.object({
  name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")),
  description: z.string().trim(),
  initial_requirement: z.string().trim().min(1, translate("validation.requirement", {}, "appstudio")),
  coding_model_id: codingModelSchema,
});
const appEditSchema = z.object({ name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")), description: z.string().trim() });
const studioMessageSchema = z.object({ instruction: z.string().trim().min(1, translate("validation.instruction", {}, "appstudio")) });
const versionCreateSchema = z.object({ version: z.string().trim().min(1, translate("validation.version", {}, "appstudio")) });
const buildCreateSchema = z.object({ studio_application_version_id: z.string().trim().min(1, translate("validation.version", {}, "appstudio")) });
const runtimeConfigSchema = z.object({
  studio_application_version_id: z.string().trim().min(1, translate("validation.version", {}, "appstudio")),
  environment: z.enum(["preview", "production"]),
  public_config: z.string().trim().refine((value) => {
    try {
      const parsed = JSON.parse(value || "{}");
      return Boolean(parsed) && typeof parsed === "object" && !Array.isArray(parsed);
    } catch {
      return false;
    }
  }, translate("validation.jsonObject", {}, "appstudio")),
  secret_references: z.string(),
  integration_references: z.string(),
});
const releaseCreateSchema = z.object({
  studio_build_id: z.string().trim().min(1, translate("validation.build", {}, "appstudio")),
  studio_application_version_id: z.string().trim().min(1, translate("validation.version", {}, "appstudio")),
  environment: z.enum(["preview", "production"]),
});

export function AppStudioOverview({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [suggestionOffset, setSuggestionOffset] = useState(0);
  const quickForm = useForm<z.infer<typeof quickCreateSchema>>({ resolver: zodResolver(quickCreateSchema), defaultValues: { requirement: "", application_type: "STATIC_WEB", coding_model_id: "" } });
  const codingModelQuery = useQuery({
    queryKey: queryKeys.appStudio.codingModels,
    enabled: permissions.canManageStudioApplications,
    queryFn: () => listModelOptions({ usage: "agent.coding", sort_field: "display_name", sort_order: "asc" }),
  });
  const recentApplicationsQuery = useQuery({
    queryKey: queryKeys.appStudio.applications({ page_num: 0, page_size: 4 }),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications({ page_num: 0, page_size: 4 })),
  });
  const codingModels = codingModelQuery.data?.items ?? [];
  const suggestionKeys = ["imageTool", "contentDashboard", "reviewWorkspace", "eventWebsite", "dataViewer", "portfolio"];
  const visibleSuggestionKeys = Array.from({ length: 4 }, (_, index) => suggestionKeys[(suggestionOffset + index) % suggestionKeys.length]);
  const quickCreate = useMutation({
    mutationFn: async ({ requirement, application_type, coding_model_id }: z.infer<typeof quickCreateSchema>) => {
      const description = requirement.trim();
      return unwrapAppStudio(await create_studio_application({
        name: deriveApplicationName(description),
        description,
        initial_requirement: description,
        application_type,
        backend_required: application_type === "WEB_WITH_LIGHT_BACKEND",
        coding_model_selection: { source_type: "USER_PROVIDER_MODEL", source_ref: coding_model_id },
        idempotency_key: createIdempotencyKey(),
      }));
    },
    onSuccess: (created) => {
      quickForm.reset();
      toast.success(translate("toast.created", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: ["appstudio", "applications"] });
      navigate(`/studio/appstudio/${encodeURIComponent(created.application.id)}`);
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });

  return (
    <section className={`${styles.root} ${styles.appstudio} ${styles.appstudioCanvas}`}>
      <AppStudioLocalToolbar context={translate("quickCreate.context", {}, "appstudio")} />
      <div className={styles.quickCreateView}>
        <div className={styles.quickCreateHero}>
          <div className={styles.quickCreateHeading}>
            <h1>{translate("quickCreate.title", {}, "appstudio")}</h1>
          </div>
          {permissions.canManageStudioApplications ? <>
            <form className={styles.quickCreateForm} aria-label={translate("quickCreate.formLabel", {}, "appstudio")} onSubmit={quickForm.handleSubmit((values) => quickCreate.mutate(values))}>
              <Textarea
                className={styles.quickCreateInput}
                rows={4}
                placeholder={translate("quickCreate.placeholder", {}, "appstudio")}
                aria-invalid={Boolean(quickForm.formState.errors.requirement)}
                {...quickForm.register("requirement")}
              />
              <div className={styles.quickCreateControls}>
                <Controller control={quickForm.control} name="application_type" render={({ field }) => <Select value={field.value} onValueChange={field.onChange} disabled={quickCreate.isPending}><SelectTrigger className={styles.applicationTypeTrigger} variant="toolbar" aria-label={translate("fields.applicationType", {}, "appstudio")}><SelectValue /></SelectTrigger><SelectContent><SelectItem value="STATIC_WEB">{translate("applicationTypes.staticWeb", {}, "appstudio")}</SelectItem><SelectItem value="WEB_WITH_LIGHT_BACKEND">{translate("applicationTypes.lightBackend", {}, "appstudio")}</SelectItem></SelectContent></Select>} />
                <span className={styles.quickCreateControlSpacer} />
                <Controller control={quickForm.control} name="coding_model_id" render={({ field }) => <CodingModelSelect models={codingModels} value={field.value} onValueChange={field.onChange} disabled={codingModelQuery.isLoading || quickCreate.isPending} canvasTone />} />
                <Button className={styles.quickCreateSubmit} size="icon-lg" type="submit" aria-label={translate("quickCreate.submit", {}, "appstudio")} title={translate("quickCreate.submit", {}, "appstudio")} disabled={quickCreate.isPending || codingModelQuery.isLoading || !codingModels.length}>
                  {quickCreate.isPending ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
                </Button>
              </div>
              {quickForm.formState.errors.requirement ? <span className={styles.quickCreateError}>{quickForm.formState.errors.requirement.message}</span> : null}
              {quickForm.formState.errors.coding_model_id ? <span className={styles.quickCreateError}>{quickForm.formState.errors.coding_model_id.message}</span> : null}
            </form>
            {quickCreate.isPending ? <div className={styles.quickCreatePending} role="status"><LoaderCircle className="animate-spin" />{translate("quickCreate.pending", {}, "appstudio")}</div> : null}
            <div className={styles.suggestionBar}>
              <span>{translate("quickCreate.suggestionHint", {}, "appstudio")}</span>
              <Button className={styles.canvasGhostButton} variant="ghost" size="sm" type="button" onClick={() => setSuggestionOffset((offset) => (offset + 4) % suggestionKeys.length)}><RefreshCw />{translate("quickCreate.refreshSuggestions", {}, "appstudio")}</Button>
            </div>
            <div className={styles.suggestionActions}>
              {visibleSuggestionKeys.map((key) => <Button key={key} variant="outline" size="sm" type="button" onClick={() => quickForm.setValue("requirement", translate(`quickCreate.suggestions.${key}`, {}, "appstudio"), { shouldValidate: true })}>{translate(`quickCreate.suggestions.${key}`, {}, "appstudio")}</Button>)}
            </div>
          </> : null}
          <section className={styles.recentApplications} aria-label={translate("sections.recent", {}, "appstudio")}>
            <header className={styles.sectionHeading}><h2>{translate("sections.recent", {}, "appstudio")}</h2><Button className={styles.canvasGhostButton} asChild variant="ghost" size="sm"><Link to="/studio/appstudio/projects">{translate("quickCreate.showAll", {}, "appstudio")}<ArrowUpRight /></Link></Button></header>
            {recentApplicationsQuery.isLoading ? <div className={styles.recentApplicationsState}><LoaderCircle className="animate-spin" />{translate("loading", {}, "appstudio")}</div> : recentApplicationsQuery.error ? <ListErrorState message={getLocalizedErrorMessage(recentApplicationsQuery.error)} onRetry={() => void recentApplicationsQuery.refetch()} /> : recentApplicationsQuery.data?.items.length ? <div className={styles.recentApplicationGrid}>{recentApplicationsQuery.data.items.map((application) => <Link className={styles.recentApplicationCard} key={application.id} to={`/studio/appstudio/${encodeURIComponent(application.id)}`}><span className={styles.recentApplicationPreview}><Braces /><StatusBadge value={application.status} /></span><strong>{application.name}</strong><small>{translate("fields.updatedAt", {}, "appstudio")} {formatDateTime(application.updated_at)}</small></Link>)}</div> : <ListEmptyState title={translate("empty", {}, "appstudio")} />}
          </section>
        </div>
      </div>
    </section>
  );
}

export function AppStudioProjectsPage({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const listParams = { page_num: page, page_size: pageSize, keyword: submittedKeyword || undefined };
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.applications(listParams),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications(listParams)),
  });
  const applications = applicationQuery.data?.items ?? [];
  const pageStats = {
    ready: applications.filter((application) => application.status === "READY").length,
    creating: applications.filter((application) => application.status === "CREATING").length,
    attention: applications.filter((application) => application.status === "ERROR" || application.status === "ARCHIVED").length,
  };

  return (
    <section className={`${styles.root} ${styles.appstudio} ${styles.appstudioCanvas}`}>
      <AppStudioLocalToolbar context={translate("projects.context", {}, "appstudio")} />
      <header className={styles.projectListHeader}>
        <div><h1>{translate("sections.all", {}, "appstudio")}</h1><p>{translate("projects.description", {}, "appstudio")}</p></div>
        {permissions.canManageStudioApplications ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{translate("projects.new", {}, "appstudio")}</Button> : null}
      </header>
      <div className={styles.projectStats} aria-label={translate("projects.summary", {}, "appstudio")}>
        <ProjectStat label={translate("projects.total", {}, "appstudio")} value={applicationQuery.data?.total ?? 0} />
        <ProjectStat label={translate("projects.ready", {}, "appstudio")} value={pageStats.ready} pageScoped />
        <ProjectStat label={translate("projects.creating", {}, "appstudio")} value={pageStats.creating} pageScoped />
        <ProjectStat label={translate("projects.attention", {}, "appstudio")} value={pageStats.attention} pageScoped />
      </div>
      <ListPage
        className={styles.projectList}
        aria-label={translate("sections.all", {}, "appstudio")}
        toolbar={<ListToolbar
          search={<ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={() => { setSubmittedKeyword(keyword.trim()); setPage(0); }} placeholder={translate("actions.search")} aria-label={translate("actions.search")} />}
          utilityActions={<Button variant="outline" size="icon" type="button" aria-label={translate("actions.refresh", {}, "appstudio")} title={translate("actions.refresh", {}, "appstudio")} disabled={applicationQuery.isFetching} onClick={() => void applicationQuery.refetch()}><RefreshCw className={applicationQuery.isFetching ? "animate-spin" : ""} /></Button>}
          primaryActions={null}
        />}
        pagination={<ListPagination pagination={{ page, pageSize, total: applicationQuery.data?.total ?? 0 }} itemCount={applications.length} loading={applicationQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
      >
        <DataTable
          className={styles.projectTable}
          aria-label={translate("sections.all", {}, "appstudio")}
          rows={applications}
          columns={studioApplicationColumns()}
          getRowId={(application) => application.id}
          getRowLabel={(application) => application.name}
          onRowClick={(application) => navigate(`/studio/appstudio/${encodeURIComponent(application.id)}`)}
          loading={applicationQuery.isLoading}
          errorState={applicationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(applicationQuery.error)} onRetry={() => void applicationQuery.refetch()} /> : undefined}
          emptyState={<ListEmptyState title={translate("empty", {}, "appstudio")} />}
          minWidth={880}
        />
      </ListPage>
      <AppCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(created) => {
          void queryClient.invalidateQueries({ queryKey: ["appstudio", "applications"] });
          navigate(`/studio/appstudio/${encodeURIComponent(created.id)}`);
        }}
      />
    </section>
  );
}

function AppStudioLocalToolbar({ context }: { context: string }) {
  return <header className={styles.studioLocalToolbar}>
    <Link className={styles.studioLocalBrand} to="/studio/appstudio"><span><Braces /></span><strong>OmniMAM AppStudio</strong><small>{context}</small></Link>
    <nav className={styles.studioLocalActions} aria-label={translate("conversation.projects", {}, "appstudio")}>
      <Button asChild variant="ghost" size="sm"><Link to="/studio/appstudio">{translate("conversation.newProject", {}, "appstudio")}</Link></Button>
      <Button asChild variant="ghost" size="sm"><Link to="/studio/appstudio/projects">{translate("sections.all", {}, "appstudio")}</Link></Button>
    </nav>
  </header>;
}

function ProjectStat({ label, value, pageScoped = false }: { label: string; value: number; pageScoped?: boolean }) {
  return <div className={styles.projectStat}><span>{label}</span><strong>{formatNumber(value)}</strong>{pageScoped ? <small>{translate("projects.currentPage", {}, "appstudio")}</small> : <small>{translate("projects.allPages", {}, "appstudio")}</small>}</div>;
}

export function AppStudioDetailPage({ permissions }: { permissions: StudioDomainPermissions }) {
  const { studioApplicationId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [versionOpen, setVersionOpen] = useState(false);
  const [buildOpen, setBuildOpen] = useState(false);
  const [runtimeConfigOpen, setRuntimeConfigOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [lifecycleList, setLifecycleList] = useState<"builds" | "releases" | "runtimes" | null>(null);
  const [latestSnapshot, setLatestSnapshot] = useState<StudioSourceSnapshot | null>(null);
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const [selectedSourcePath, setSelectedSourcePath] = useState<string | null>(null);
  const [workbenchView, setWorkbenchView] = useState<AppStudioWorkbenchView>("conversation");
  const studioMessageForm = useForm<z.infer<typeof studioMessageSchema>>({ resolver: zodResolver(studioMessageSchema), defaultValues: { instruction: "" } });
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.application(studioApplicationId),
    enabled: Boolean(studioApplicationId),
    queryFn: async () => unwrapAppStudio(await get_studio_application({ studio_application_id: studioApplicationId })),
    refetchInterval: (query) => query.state.data?.status === "CREATING" ? 2_000 : false,
  });
  const application = applicationQuery.data;
  const initializationQuery = useQuery({
    queryKey: [...queryKeys.appStudio.application(studioApplicationId), "initialization"],
    enabled: Boolean(studioApplicationId && application && (application.status === "CREATING" || application.status === "ERROR")),
    queryFn: async () => unwrapAppStudio(await get_studio_application_initialization({ studio_application_id: studioApplicationId })),
    refetchInterval: (query) => application?.status === "CREATING" && query.state.data?.status !== "ERROR" ? 2_000 : false,
  });
  const retryInitialization = useMutation({
    mutationFn: async () => unwrapAppStudio(await retry_studio_application_initialization(
      { studio_application_id: studioApplicationId },
      { idempotency_key: createIdempotencyKey() },
    )),
    onSuccess: (initialization) => {
      queryClient.setQueryData([...queryKeys.appStudio.application(studioApplicationId), "initialization"], initialization);
      void applicationQuery.refetch();
    },
    onError: (error) => toast.error(translate("initialization.retryFailed", {}, "appstudio"), error),
  });
  const applicationInitialized = Boolean(application && application.status !== "CREATING" && application.status !== "ERROR");
  const sourceStateQuery = useQuery({
    queryKey: queryKeys.appStudio.source(studioApplicationId),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioSource,
    queryFn: async () => unwrapAppStudio(await get_studio_source_state({ studio_application_id: studioApplicationId })),
  });
  const studioAgentQuery = useQuery({
    queryKey: queryKeys.appStudio.agent(studioApplicationId),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await get_studio_agent_status({ studio_application_id: studioApplicationId })),
  });
  const studioRuntimeQuery = useQuery({
    queryKey: [...queryKeys.appStudio.agent(studioApplicationId), "runtime"],
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await get_studio_agent_runtime({ studio_application_id: studioApplicationId })),
  });
  const studioRuntimeHistoryQuery = useQuery({
    queryKey: [...queryKeys.appStudio.agent(studioApplicationId), "runtimes"],
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await list_studio_agent_runtimes({ studio_application_id: studioApplicationId, page_num: 0, page_size: 20 })),
  });
  const studioRuntimeLogsQuery = useQuery({
    queryKey: [...queryKeys.appStudio.agent(studioApplicationId), "runtime-logs"],
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioRuntimeLogs !== false,
    queryFn: async () => unwrapAppStudio(await list_studio_agent_runtime_logs({ studio_application_id: studioApplicationId, page_num: 0, page_size: 50 })),
  });
  const studioRuntimeHealthQuery = useQuery({
    queryKey: [...queryKeys.appStudio.agent(studioApplicationId), "runtime-health"],
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await get_studio_agent_runtime_health({ studio_application_id: studioApplicationId, probe: false })),
  });
  const studioMessageQuery = useQuery({
    queryKey: queryKeys.appStudio.messages(studioApplicationId, { page_num: 0, page_size: 100 }),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await list_studio_agent_messages({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const studioInvocationQuery = useQuery({
    queryKey: queryKeys.appStudio.invocations(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await list_studio_agent_invocations({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const buildQuery = useQuery({
    queryKey: queryKeys.appStudio.builds(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canManageBuilds,
    queryFn: async () => unwrapAppStudio(await list_studio_builds({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const releaseQuery = useQuery({
    queryKey: queryKeys.appStudio.releases(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canManageReleases,
    queryFn: async () => unwrapAppStudio(await list_studio_releases({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const versionQuery = useQuery({
    queryKey: queryKeys.appStudio.versions(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canManageSnapshots,
    queryFn: async () => unwrapAppStudio(await list_studio_application_versions({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const runtimeQuery = useQuery({
    queryKey: queryKeys.appStudio.runtimes(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canManageReleases,
    queryFn: async () => unwrapAppStudio(await list_studio_runtime_instances({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const sourceState = sourceStateQuery.data;
  const previewQuery = useQuery({
    queryKey: queryKeys.appStudio.preview(studioApplicationId),
    enabled: Boolean(studioApplicationId) && applicationInitialized && permissions.canOperatePreview,
    queryFn: async () => unwrapAppStudio(await get_studio_preview_runtime({ studio_application_id: studioApplicationId })),
  });
  const builds = buildQuery.data?.items ?? [];
  const releases = releaseQuery.data?.items ?? [];
  const versions = versionQuery.data?.items ?? [];
  const runtimes = runtimeQuery.data?.items ?? [];
  const preview = previewQuery.data ?? null;
  const studioAgent = studioAgentQuery.data;
  const studioInvocations = [...(studioInvocationQuery.data?.items ?? [])].sort((left, right) => Date.parse(left.created_at) - Date.parse(right.created_at));
  const studioMessages = [...(studioMessageQuery.data?.items ?? [])].sort(compareStudioMessages);
  const currentInvocation = studioInvocations.find((invocation) => invocation.id === studioAgent?.current_invocation_id);
  const activeInvocation = currentInvocation && isStudioInvocationActive(currentInvocation)
    ? currentInvocation
    : [...studioInvocations].reverse().find(isStudioInvocationActive);
  function openLifecycleList(kind: "builds" | "releases" | "runtimes") {
    setLifecycleList(kind);
    if (kind === "builds") void buildQuery.refetch();
    if (kind === "releases") void releaseQuery.refetch();
    if (kind === "runtimes") void runtimeQuery.refetch();
  }
  const handleStudioAgentEvent = useCallback((event: StudioAgentInvocationEventEnvelope) => {
    const invocationKey = queryKeys.appStudio.invocations(studioApplicationId, { detail: true });
    queryClient.setQueryData<StudioAgentInvocationListResponse>(invocationKey, (current) => updateInvocationFromEvent(current, event));

    const messageKey = queryKeys.appStudio.messages(studioApplicationId, { page_num: 0, page_size: 100 });
    if (event.event === "message.delta") {
      queryClient.setQueryData<StudioAgentMessageListResponse>(messageKey, (current) => mergeStudioMessage(current, {
        id: event.payload.message_id,
        invocation_id: event.invocation_id,
        role: "ASSISTANT",
        content: event.payload.delta,
        attachments: [],
        created_at: event.occurred_at,
      }, true));
    }
    if (event.event === "message.completed") {
      queryClient.setQueryData<StudioAgentMessageListResponse>(messageKey, (current) => mergeStudioMessage(current, {
        id: event.payload.message_id,
        invocation_id: event.invocation_id,
        role: event.payload.role,
        content: event.payload.content,
        attachments: event.payload.attachments,
        created_at: event.payload.created_at,
      }));
    }
    if (isStudioTerminalEvent(event)) {
      void queryClient.invalidateQueries({ queryKey: messageKey });
      void queryClient.invalidateQueries({ queryKey: invocationKey });
      void queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.agent(studioApplicationId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.source(studioApplicationId) });
    }
  }, [queryClient, studioApplicationId]);
  const studioAgentStreamState = useStudioAgentInvocationStream({
    applicationId: studioApplicationId,
    invocationId: activeInvocation?.id,
    initialSequence: activeInvocation?.last_event_sequence ?? 0,
    enabled: applicationInitialized && permissions.canReadStudioAgents,
    onEvent: handleStudioAgentEvent,
  });
  const canPollStudioMessages = shouldPollStudioAgentQuery(studioMessageQuery.error);
  const canPollStudioInvocations = shouldPollStudioAgentQuery(studioInvocationQuery.error);
  const canPollStudioAgent = shouldPollStudioAgentQuery(studioAgentQuery.error);
  const canPollStudioSource = shouldPollStudioAgentQuery(sourceStateQuery.error);
  useEffect(() => {
    if (studioAgentStreamState !== "degraded" || !activeInvocation) return undefined;
    const poll = () => {
      if (canPollStudioMessages) void queryClient.refetchQueries({ queryKey: queryKeys.appStudio.messages(studioApplicationId, { page_num: 0, page_size: 100 }) });
      if (canPollStudioInvocations) void queryClient.refetchQueries({ queryKey: queryKeys.appStudio.invocations(studioApplicationId, { detail: true }) });
      if (canPollStudioAgent) void queryClient.refetchQueries({ queryKey: queryKeys.appStudio.agent(studioApplicationId) });
      if (canPollStudioSource) void queryClient.refetchQueries({ queryKey: queryKeys.appStudio.source(studioApplicationId) });
    };
    poll();
    const timer = window.setInterval(poll, 3_000);
    return () => window.clearInterval(timer);
  }, [activeInvocation?.id, canPollStudioAgent, canPollStudioInvocations, canPollStudioMessages, canPollStudioSource, queryClient, studioAgentStreamState, studioApplicationId]);
  const snapshotQuery = useQuery({
    queryKey: queryKeys.appStudio.snapshots(studioApplicationId, { id: latestSnapshot?.id }),
    enabled: Boolean(studioApplicationId && latestSnapshot?.id && latestSnapshot.status === "PENDING"),
    queryFn: async () => unwrapAppStudio(await get_studio_source_snapshot({ studio_application_id: studioApplicationId, source_snapshot_id: latestSnapshot!.id })),
    refetchInterval: (query) => query.state.data?.status === "PENDING" ? 2000 : false,
  });
  useEffect(() => {
    if (snapshotQuery.data) setLatestSnapshot(snapshotQuery.data);
  }, [snapshotQuery.data]);
  const snapshot = useMutation({
    mutationFn: async () => {
      if (!sourceState) throw new Error(translate("states.unavailable"));
      return unwrapAppStudio(await create_studio_source_snapshot(
        { studio_application_id: studioApplicationId },
        { source_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
      ));
    },
    onSuccess: (createdSnapshot) => {
      setLatestSnapshot(createdSnapshot);
      toast.success(translate("toast.snapshotCreated", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.snapshots(studioApplicationId, { detail: true }) });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });
  const sendStudioMessage = useMutation({
    mutationFn: async ({ instruction }: z.infer<typeof studioMessageSchema>) => unwrapAppStudio(await send_studio_agent_message(
      { studio_application_id: studioApplicationId },
      { instruction, idempotency_key: createIdempotencyKey() },
    )),
    onSuccess: (invocation, variables) => {
      studioMessageForm.reset();
      toast.success(translate("toast.messageSent", {}, "appstudio"));
      queryClient.setQueryData<StudioAgentInvocationListResponse>(
        queryKeys.appStudio.invocations(studioApplicationId, { detail: true }),
        (current) => upsertStudioInvocation(current, invocation),
      );
      queryClient.setQueryData<StudioAgentMessageListResponse>(
        queryKeys.appStudio.messages(studioApplicationId, { page_num: 0, page_size: 100 }),
        (current) => mergeStudioMessage(mergeStudioMessage(current, {
          id: invocation.user_message_id,
          invocation_id: invocation.id,
          role: "USER",
          content: variables.instruction,
          attachments: [],
          created_at: invocation.created_at,
        }), {
          id: invocation.assistant_message_id,
          invocation_id: invocation.id,
          role: "ASSISTANT",
          content: "",
          attachments: [],
          created_at: invocation.created_at,
        }),
      );
      queryClient.setQueryData(
        queryKeys.appStudio.agent(studioApplicationId),
        (current: typeof studioAgent | undefined) => current ? { ...current, current_invocation_id: invocation.id } : current,
      );
      void studioAgentQuery.refetch();
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });
  const operateStudioAgent = useMutation({
    mutationFn: async (action: "suspend" | "resume") => action === "suspend"
      ? unwrapAppStudio(await suspend_studio_agent({ studio_application_id: studioApplicationId }, { request_id: createIdempotencyKey() }))
      : unwrapAppStudio(await resume_studio_agent({ studio_application_id: studioApplicationId }, { request_id: createIdempotencyKey() })),
    onSuccess: (_, action) => {
      toast.success(translate(action === "suspend" ? "toast.agentSuspended" : "toast.agentResumed", {}, "appstudio"));
      void studioAgentQuery.refetch();
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "archive-application") {
        await archive_studio_application({ studio_application_id: confirm.application.id }, { request_id: createIdempotencyKey() });
        toast.success(translate("toast.archived", {}, "appstudio"));
        navigate("/studio/appstudio");
        return;
      }
      if (confirm.kind === "cancel-build") {
        await cancel_studio_build({ studio_build_id: confirm.build.id }, { request_id: createIdempotencyKey() });
        toast.success(translate("toast.buildCancelled", {}, "appstudio"));
        void buildQuery.refetch();
      }
      if (confirm.kind === "cancel-studio-invocation") {
        await cancel_studio_agent_invocation(
          { studio_application_id: studioApplicationId, agent_invocation_id: confirm.invocation.id },
          { request_id: createIdempotencyKey() },
        );
        toast.success(translate("toast.invocationCancelled", {}, "appstudio"));
        void studioInvocationQuery.refetch();
        void studioAgentQuery.refetch();
      }
      if (confirm.kind === "restore-studio-invocation" && sourceState && confirm.invocation.resulting_source_revision != null) {
        await restore_studio_source_revision(
          { studio_application_id: studioApplicationId },
          { source_revision: confirm.invocation.resulting_source_revision, base_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
        );
        toast.success(translate("toast.revisionRestored", {}, "appstudio"));
        void queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.source(studioApplicationId) });
        void studioInvocationQuery.refetch();
      }
      if (confirm.kind === "replace-studio-agent") {
        await replace_studio_agent({ studio_application_id: studioApplicationId }, { idempotency_key: createIdempotencyKey() });
        toast.success(translate("toast.agentReplaced", {}, "appstudio"));
        void studioAgentQuery.refetch();
        void studioMessageQuery.refetch();
        void studioInvocationQuery.refetch();
      }
      setConfirm(null);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }

  if (applicationQuery.isLoading) return <div className={styles.pageState}><LoaderCircle className="animate-spin" />{translate("states.loading")}</div>;
  if (applicationQuery.error || !application) return <ListErrorState message={applicationQuery.error ? getLocalizedErrorMessage(applicationQuery.error) : translate("notFound", {}, "appstudio")} onRetry={() => void applicationQuery.refetch()} />;
  if (application.status === "CREATING" || application.status === "ERROR") return <AppStudioInitializationState
    application={application}
    initialization={initializationQuery.data}
    loading={initializationQuery.isLoading}
    error={initializationQuery.error}
    canManage={permissions.canManageStudioApplications}
    canViewDAG={Boolean(permissions.canOperateTaskGroups)}
    retrying={retryInitialization.isPending}
    onRefresh={() => { void applicationQuery.refetch(); void initializationQuery.refetch(); }}
    onRetry={() => retryInitialization.mutate()}
  />;

  return (
    <section className={`${styles.root} ${styles.appstudio} ${styles.appstudioCanvas}`}>
      <AppStudioWorkbench
        application={application}
        sourceState={sourceState}
        preview={preview}
        previewLoading={previewQuery.isLoading}
        previewError={previewQuery.error}
        studioAgent={studioAgent}
        studioRuntime={studioRuntimeQuery.data}
        studioRuntimeHistory={studioRuntimeHistoryQuery.data}
        studioRuntimeLogs={studioRuntimeLogsQuery.data}
        studioRuntimeHealth={studioRuntimeHealthQuery.data}
        runtimeDiagnosticsLoading={studioRuntimeQuery.isLoading || studioRuntimeHealthQuery.isLoading}
        runtimeDiagnosticsError={studioRuntimeQuery.error || studioRuntimeHealthQuery.error}
        onRefreshRuntimeDiagnostics={() => { void studioRuntimeQuery.refetch(); void studioRuntimeHistoryQuery.refetch(); void studioRuntimeLogsQuery.refetch(); void studioRuntimeHealthQuery.refetch(); }}
        messages={studioMessages}
        invocations={studioInvocations}
        messagesLoading={studioMessageQuery.isLoading}
        messagesError={studioMessageQuery.error || studioInvocationQuery.error}
        streamDegraded={studioAgentStreamState === "degraded" && Boolean(activeInvocation)}
        permissions={permissions}
        selectedSourcePath={selectedSourcePath}
        workbenchView={workbenchView}
        agentOperationPending={operateStudioAgent.isPending}
        onNewProject={() => navigate("/studio/appstudio")}
        onSelectedSourcePathChange={setSelectedSourcePath}
        onWorkbenchViewChange={setWorkbenchView}
        onAgentOperation={(action) => operateStudioAgent.mutate(action)}
        onReplaceAgent={() => setConfirm({ kind: "replace-studio-agent" })}
        onEditApplication={() => setEditOpen(true)}
        onRetryMessages={() => {
          void studioMessageQuery.refetch();
          void studioInvocationQuery.refetch();
        }}
        onRetryPreview={() => void previewQuery.refetch()}
        onRefreshPreview={() => setPreviewOpen(true)}
        onCancelInvocation={(invocation) => setConfirm({ kind: "cancel-studio-invocation", invocation })}
        onRestoreInvocation={(invocation) => setConfirm({ kind: "restore-studio-invocation", invocation })}
        primaryActions={<>
          {permissions.canManageBuilds ? <Button className={styles.canvasGhostButton} variant="ghost" size="sm" type="button" disabled={!versions.length} onClick={() => setBuildOpen(true)}>{translate("actions.createBuild", {}, "appstudio")}</Button> : null}
          {permissions.canManageReleases ? <Button size="sm" type="button" disabled={!builds.some((build) => build.status === "SUCCEEDED") || !versions.length} onClick={() => setReleaseOpen(true)}>{translate("actions.createRelease", {}, "appstudio")}</Button> : null}
        </>}
        composer={permissions.canOperateStudioAgents ? <form className={styles.conversationComposer} onSubmit={studioMessageForm.handleSubmit((values) => sendStudioMessage.mutate(values))}>
            <Textarea rows={3} placeholder={translate("conversation.messagePlaceholder", {}, "appstudio")} aria-invalid={Boolean(studioMessageForm.formState.errors.instruction)} disabled={sendStudioMessage.isPending || studioAgent?.status === "SUSPENDED"} {...studioMessageForm.register("instruction")} />
            <Button size="icon-lg" type="submit" aria-label={translate("actions.sendInstruction", {}, "appstudio")} title={translate("actions.sendInstruction", {}, "appstudio")} disabled={sendStudioMessage.isPending || studioAgent?.status === "SUSPENDED"}>{sendStudioMessage.isPending ? <LoaderCircle className="animate-spin" /> : <Send />}</Button>
            {studioMessageForm.formState.errors.instruction ? <span className={styles.quickCreateError}>{studioMessageForm.formState.errors.instruction.message}</span> : null}
          </form> : null}
      />
      <details className={styles.projectDetails} open>
        <summary>{translate("conversation.projectDetails", {}, "appstudio")}</summary>
        <div className={styles.projectDetailsContent}>
          <div className={styles.inlineActions}>
            {permissions.canOperatePreview && sourceState ? <Button variant="outline" type="button" onClick={() => setPreviewOpen(true)}><CirclePlay />{translate("actions.previewCheck", {}, "appstudio")}</Button> : null}
            {permissions.canManageSnapshots && sourceState ? <Button variant="outline" type="button" disabled={snapshot.isPending} onClick={() => snapshot.mutate()}>{snapshot.isPending ? <LoaderCircle className="animate-spin" /> : <PackageCheck />}{translate("actions.createSnapshot", {}, "appstudio")}</Button> : null}
            {permissions.canManageSnapshots ? <Button variant="outline" type="button" disabled={latestSnapshot?.status !== "READY"} onClick={() => setVersionOpen(true)}><Plus />{translate("actions.createVersion", {}, "appstudio")}</Button> : null}
            {permissions.canManageBuilds ? <Button variant="outline" type="button" disabled={!versions.length} onClick={() => setBuildOpen(true)}><Plus />{translate("actions.createBuild", {}, "appstudio")}</Button> : null}
            {permissions.canManageRuntimeConfigs ? <Button variant="outline" type="button" disabled={!versions.length} onClick={() => setRuntimeConfigOpen(true)}><Plus />{translate("actions.configureRuntime", {}, "appstudio")}</Button> : null}
            {permissions.canManageReleases ? <Button type="button" disabled={!builds.some((build) => build.status === "SUCCEEDED") || !versions.length} onClick={() => setReleaseOpen(true)}><Plus />{translate("actions.createRelease", {}, "appstudio")}</Button> : null}
            {permissions.canManageBuilds ? <Button variant="outline" type="button" onClick={() => openLifecycleList("builds")}><Hammer />{translate("actions.viewBuilds", {}, "appstudio")}</Button> : null}
            {permissions.canManageReleases ? <Button variant="outline" type="button" onClick={() => openLifecycleList("releases")}><Rocket />{translate("actions.viewReleases", {}, "appstudio")}</Button> : null}
            {permissions.canManageReleases ? <Button variant="outline" type="button" onClick={() => openLifecycleList("runtimes")}><Server />{translate("actions.viewRuntimes", {}, "appstudio")}</Button> : null}
          </div>
          <div className={styles.detailColumns}>
            <Card><CardHeader><CardTitle>{translate("sections.source", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.revision", {}, "appstudio")} value={sourceState?.current_revision ?? "-"} /><Detail label={translate("fields.status", {}, "appstudio")} value={sourceState ? <StatusBadge value={sourceState.status} /> : "-"} /><Detail label={translate("fields.snapshot", {}, "appstudio")} value={latestSnapshot ? <StatusBadge value={latestSnapshot.status} /> : "-"} /><Detail label={translate("fields.updatedAt", {}, "appstudio")} value={formatDateTime(sourceState?.updated_at ?? application.updated_at)} /></CardContent></Card>
            <Card><CardHeader><CardTitle>{translate("fields.preview", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.status", {}, "appstudio")} value={<StatusBadge value={preview?.status ?? "STOPPED"} />} /><Detail label={translate("fields.revision", {}, "appstudio")} value={preview?.source_revision ?? "-"} /><Detail label={translate("fields.endpoint", {}, "appstudio")} value={<RuntimeEndpoint displayRef={preview?.endpoint_summary?.display_ref} />} /></CardContent></Card>
          </div>
          <div className={styles.metaFooter}><span>{translate("fields.createdAt", {}, "appstudio")}: {formatDateTime(application.created_at)}</span><span>{translate("fields.updatedAt", {}, "appstudio")}: {formatDateTime(application.updated_at)}</span><span>Versions: {formatNumber(versionQuery.data?.total)}</span></div>
          {permissions.canManageStudioApplications ? <div className={styles.dangerActions}><Button variant="danger" type="button" onClick={() => setConfirm({ kind: "archive-application", application })}><Archive />{translate("actions.archive", {}, "appstudio")}</Button></div> : null}
        </div>
      </details>
      <AppEditDialog application={application} open={editOpen} onOpenChange={setEditOpen} onSaved={() => { setEditOpen(false); void applicationQuery.refetch(); }} />
      {sourceState ? <PreviewCheckDialog applicationId={application.id} sourceState={sourceState} open={previewOpen} onOpenChange={setPreviewOpen} onSaved={() => { setPreviewOpen(false); void previewQuery.refetch(); }} /> : null}
      {latestSnapshot ? <VersionCreateDialog applicationId={application.id} snapshot={latestSnapshot} open={versionOpen} onOpenChange={setVersionOpen} onCreated={() => { setVersionOpen(false); void versionQuery.refetch(); }} /> : null}
      <BuildCreateDialog applicationId={application.id} versions={versions} open={buildOpen} onOpenChange={setBuildOpen} onCreated={() => { setBuildOpen(false); void buildQuery.refetch(); }} />
      <RuntimeConfigDialog versions={versions} open={runtimeConfigOpen} onOpenChange={setRuntimeConfigOpen} />
      <ReleaseCreateDialog applicationId={application.id} builds={builds} versions={versions} open={releaseOpen} onOpenChange={setReleaseOpen} onCreated={() => { setReleaseOpen(false); void releaseQuery.refetch(); void runtimeQuery.refetch(); }} />
      {permissions.canManageBuilds ? <LifecycleListDialog title={translate("sections.builds", {}, "appstudio")} open={lifecycleList === "builds"} onOpenChange={(open) => setLifecycleList(open ? "builds" : null)}><DataTable aria-label={translate("sections.builds", {}, "appstudio")} rows={builds} columns={studioBuildColumns(permissions, setConfirm)} getRowId={(build) => build.id} loading={buildQuery.isLoading} errorState={buildQuery.error ? <ListErrorState message={getLocalizedErrorMessage(buildQuery.error)} onRetry={() => void buildQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></LifecycleListDialog> : null}
      {permissions.canManageReleases ? <LifecycleListDialog title={translate("sections.releases", {}, "appstudio")} open={lifecycleList === "releases"} onOpenChange={(open) => setLifecycleList(open ? "releases" : null)}><DataTable aria-label={translate("sections.releases", {}, "appstudio")} rows={releases} columns={studioReleaseColumns()} getRowId={(release) => release.id} loading={releaseQuery.isLoading} errorState={releaseQuery.error ? <ListErrorState message={getLocalizedErrorMessage(releaseQuery.error)} onRetry={() => void releaseQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></LifecycleListDialog> : null}
      {permissions.canManageReleases ? <LifecycleListDialog title={translate("sections.runtimes", {}, "appstudio")} open={lifecycleList === "runtimes"} onOpenChange={(open) => setLifecycleList(open ? "runtimes" : null)}><DataTable aria-label={translate("sections.runtimes", {}, "appstudio")} rows={runtimes} columns={studioRuntimeColumns()} getRowId={(runtime) => runtime.id} loading={runtimeQuery.isLoading} errorState={runtimeQuery.error ? <ListErrorState message={getLocalizedErrorMessage(runtimeQuery.error)} onRetry={() => void runtimeQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={900} /></LifecycleListDialog> : null}
      {confirm ? <ConfirmDialog title={confirmTitle(confirm)} description={confirmDescription(confirm)} tone={confirm.kind === "archive-application" ? "danger" : "default"} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
    </section>
  );
}

function LifecycleListDialog({ title, open, onOpenChange, children }: { title: string; open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode }) {
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent variant="panel" className={`sm:max-w-[calc(100vw-32px)] xl:max-w-[1180px] ${styles.appstudioDialog} ${styles.lifecycleListDialog}`} aria-describedby={undefined}><DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader><div className={styles.lifecycleListDialogBody}>{children}</div></DialogContent></Dialog>;
}

function AppStudioInitializationState({ application, initialization, loading, error, canManage, canViewDAG, retrying, onRefresh, onRetry }: {
  application: StudioApplication;
  initialization?: StudioApplicationInitialization;
  loading: boolean;
  error: unknown;
  canManage: boolean;
  canViewDAG: boolean;
  retrying: boolean;
  onRefresh: () => void;
  onRetry: () => void;
}) {
  const creating = application.status === "CREATING";
  const missingDefaultServer = initialization?.stages.some((stage) => stage.latest_error?.code === "ERR_GITLAB_APPSTUDIO_DEFAULT_SERVER_UNAVAILABLE") ?? false;
  return <section className={`${styles.root} ${styles.appstudio} ${styles.appstudioCanvas}`}>
    <AppStudioLocalToolbar context={application.name} />
    <div className={styles.initializationState}>
      <span className={creating ? styles.initializationIcon : `${styles.initializationIcon} ${styles.initializationIconError}`}>{creating ? <LoaderCircle className="animate-spin" /> : <Braces />}</span>
      <StatusBadge value={application.status} />
      <h1>{application.name}</h1>
      <p>{translate(creating ? "initialization.creating" : "initialization.error", {}, "appstudio")}</p>
      {loading ? <div className={styles.initializationLoading}><LoaderCircle className="animate-spin" />{translate("initialization.loading", {}, "appstudio")}</div> : null}
      {error ? <ListErrorState message={getLocalizedErrorMessage(error)} onRetry={onRefresh} /> : null}
      {initialization ? <InitializationProgress initialization={initialization} /> : null}
      <div className={styles.initializationActions}>
        <Button asChild variant="outline"><Link to="/studio/appstudio/projects">{translate("sections.all", {}, "appstudio")}</Link></Button>
        {missingDefaultServer ? <Button asChild variant="outline"><Link to="/platform/code-repositories"><Server />{translate("initialization.configureGitLab", {}, "appstudio")}</Link></Button> : null}
        {canViewDAG && initialization ? <Button asChild variant="outline"><Link to={`/task-center/dags/${encodeURIComponent(initialization.dag_task_group_id)}`}><ExternalLink />{translate("initialization.viewDAG", {}, "appstudio")}</Link></Button> : null}
        {!creating && canManage ? <Button type="button" disabled={retrying} onClick={onRetry}>{retrying ? <LoaderCircle className="animate-spin" /> : <RefreshCw />}{translate("initialization.retry", {}, "appstudio")}</Button> : null}
        <Button type="button" variant={creating ? "outline" : "default"} onClick={onRefresh}><RefreshCw />{translate("actions.refreshApplication", {}, "appstudio")}</Button>
      </div>
    </div>
  </section>;
}

function InitializationProgress({ initialization }: { initialization: StudioApplicationInitialization }) {
  const progress = Math.max(0, Math.min(1, initialization.progress));
  return <Card className={styles.initializationProgress}>
    <CardHeader className={styles.initializationProgressHeader}>
      <CardTitle>{translate("initialization.title", {}, "appstudio")}</CardTitle>
      <strong>{translate("initialization.progress", { value: Math.round(progress * 100) }, "appstudio")}</strong>
    </CardHeader>
    <CardContent className={styles.initializationProgressBody}>
      <div className={styles.initializationProgressTrack} aria-label={translate("initialization.progress", { value: Math.round(progress * 100) }, "appstudio")} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)}><span style={{ width: `${progress * 100}%` }} /></div>
      <ol className={styles.initializationStages}>{initialization.stages.map((stage) => <InitializationStageRow key={stage.stage} stage={stage} />)}</ol>
      <small>{translate("initialization.updatedAt", { value: formatDateTime(initialization.updated_at) }, "appstudio")}</small>
    </CardContent>
  </Card>;
}

function InitializationStageRow({ stage }: { stage: StudioApplicationInitializationStage }) {
  const localizedError = stage.latest_error?.messages[i18n.resolvedLanguage === "en-US" ? "en-US" : "zh-CN"] ?? stage.latest_error?.message;
  return <li className={styles.initializationStage}>
    <div><strong>{translate(`initialization.stages.${stage.stage}`, {}, "appstudio")}</strong><StatusBadge value={stage.status} /></div>
    <span>{translate("initialization.attempts", { count: stage.attempt_count }, "appstudio")}</span>
    {localizedError ? <p role="alert">{localizedError}</p> : null}
    {stage.failed_at ? <small>{translate("initialization.failedAt", { value: formatDateTime(stage.failed_at) }, "appstudio")}</small> : null}
  </li>;
}


function AppEditDialog({ application, open, onOpenChange, onSaved }: { application: StudioApplication; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof appEditSchema>>({ resolver: zodResolver(appEditSchema), values: { name: application.name, description: application.description ?? "" } });
  async function submit(values: z.infer<typeof appEditSchema>) {
    try {
      unwrapAppStudio(await update_studio_application({ studio_application_id: application.id }, { name: values.name, description: values.description }));
      toast.success(translate("toast.updated", {}, "appstudio"));
      onSaved();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.edit", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.name", {}, "appstudio")} required error={form.formState.errors.name?.message}><Input {...form.register("name")} /></FormField><FormField label={translate("fields.description", {}, "appstudio")}><Textarea {...form.register("description")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{translate("actions.save")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function AppCreateDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; onCreated: (application: StudioApplication) => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof appCreateSchema>>({ resolver: zodResolver(appCreateSchema), defaultValues: { name: "", description: "", initial_requirement: "", coding_model_id: "" } });
  const codingModelQuery = useQuery({
    queryKey: queryKeys.appStudio.codingModels,
    enabled: open,
    queryFn: () => listModelOptions({ usage: "agent.coding", sort_field: "display_name", sort_order: "asc" }),
  });
  const codingModels = codingModelQuery.data?.items ?? [];

  async function submit(values: z.infer<typeof appCreateSchema>) {
    try {
      const created = unwrapAppStudio(await create_studio_application({
        name: values.name,
        description: values.description || undefined,
        initial_requirement: values.initial_requirement,
        coding_model_selection: { source_type: "USER_PROVIDER_MODEL", source_ref: values.coding_model_id },
        idempotency_key: createIdempotencyKey(),
      }));
      form.reset();
      onOpenChange(false);
      toast.success(translate("toast.created", {}, "appstudio"));
      onCreated(created.application);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.createProject", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.name", {}, "appstudio")} required error={form.formState.errors.name?.message}><Input {...form.register("name")} /></FormField><FormField label={translate("fields.codingModel", {}, "appstudio")} required error={form.formState.errors.coding_model_id?.message}><Controller control={form.control} name="coding_model_id" render={({ field }) => <CodingModelSelect models={codingModels} value={field.value} onValueChange={field.onChange} disabled={codingModelQuery.isLoading} />} /></FormField><FormField label={translate("fields.description", {}, "appstudio")}><Textarea {...form.register("description")} /></FormField><FormField label={translate("fields.initialRequirement", {}, "appstudio")} required error={form.formState.errors.initial_requirement?.message}><Textarea rows={6} {...form.register("initial_requirement")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || codingModelQuery.isLoading || !codingModels.length}>{form.formState.isSubmitting ? <LoaderCircle className="animate-spin" /> : <Plus />}{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function CodingModelSelect({ models, value, onValueChange, disabled, canvasTone = false }: { models: ProviderModel[]; value: string; onValueChange: (value: string) => void; disabled?: boolean; canvasTone?: boolean }) {
  useEffect(() => {
    if (!models.length || value && models.some((model) => model.id === value)) return;
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(codingModelPreferenceKey);
    } catch {
      // Storage can be unavailable in privacy-restricted browser contexts.
    }
    const preferred = stored && models.some((model) => model.id === stored) ? stored : models[0].id;
    onValueChange(preferred);
  }, [models, onValueChange, value]);

  function selectModel(modelId: string) {
    try {
      window.localStorage.setItem(codingModelPreferenceKey, modelId);
    } catch {
      // The form still works when browser storage is unavailable.
    }
    onValueChange(modelId);
  }

  return <Select value={value} onValueChange={selectModel} disabled={disabled}><SelectTrigger className={canvasTone ? styles.codingModelTrigger : undefined} variant={canvasTone ? "toolbar" : "default"} aria-label={translate("fields.codingModel", {}, "appstudio")}><SelectValue placeholder={translate("actions.selectCodingModel", {}, "appstudio")} /></SelectTrigger><SelectContent>{models.map((model) => <SelectItem className={canvasTone ? styles.codingModelOption : undefined} key={model.id} value={model.id}>{codingModelLabel(model)}</SelectItem>)}</SelectContent></Select>;
}

function PreviewCheckDialog({ applicationId, sourceState, open, onOpenChange, onSaved }: { applicationId: string; sourceState: StudioSourceState; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  async function submit() {
    setSubmitting(true);
    try {
      unwrapAppStudio(await refresh_studio_preview(
        { studio_application_id: applicationId },
        { source_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
      ));
      toast.success(translate("toast.previewRequested", {}, "appstudio"));
      onSaved();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    } finally {
      setSubmitting(false);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.previewCheck", {}, "appstudio")}</DialogTitle></DialogHeader><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="button" disabled={submitting} onClick={() => void submit()}>{submitting ? <LoaderCircle className="animate-spin" /> : <CirclePlay />}{translate("actions.submit")}</Button></DialogFooter></DialogContent></Dialog>;
}

function VersionCreateDialog({ applicationId, snapshot, open, onOpenChange, onCreated }: { applicationId: string; snapshot: StudioSourceSnapshot; open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof versionCreateSchema>>({ resolver: zodResolver(versionCreateSchema), defaultValues: { version: "" } });
  async function submit(values: z.infer<typeof versionCreateSchema>) {
    try {
      unwrapAppStudio(await create_studio_application_version(
        { studio_application_id: applicationId },
        { source_snapshot_id: snapshot.id, version: values.version, idempotency_key: createIdempotencyKey() },
      ));
      form.reset();
      toast.success(translate("toast.versionCreated", {}, "appstudio"));
      onCreated();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.createVersion", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.snapshot", {}, "appstudio")}><Input value={`${snapshot.source_revision} · ${snapshot.content_digest || snapshot.id}`} disabled /></FormField><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.version?.message}><Input {...form.register("version")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || snapshot.status !== "READY"}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function BuildCreateDialog({ applicationId, versions, open, onOpenChange, onCreated }: { applicationId: string; versions: StudioApplicationVersion[]; open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof buildCreateSchema>>({ resolver: zodResolver(buildCreateSchema), defaultValues: { studio_application_version_id: "" } });
  async function submit(values: z.infer<typeof buildCreateSchema>) {
    const version = versions.find((item) => item.id === values.studio_application_version_id);
    if (!version) return;
    try {
      unwrapAppStudio(await create_studio_build(
        { studio_application_id: applicationId },
        { source_snapshot_id: version.source_snapshot_id, studio_application_version_id: version.id, idempotency_key: createIdempotencyKey() },
      ));
      form.reset();
      toast.success(translate("toast.buildCreated", {}, "appstudio"));
      onCreated();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.createBuild", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.studio_application_version_id?.message}><Controller control={form.control} name="studio_application_version_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectVersion", {}, "appstudio")} /></SelectTrigger><SelectContent>{versions.map((version) => <SelectItem key={version.id} value={version.id}>{version.version}</SelectItem>)}</SelectContent></Select>} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function RuntimeConfigDialog({ versions, open, onOpenChange }: { versions: StudioApplicationVersion[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof runtimeConfigSchema>>({ resolver: zodResolver(runtimeConfigSchema), defaultValues: { studio_application_version_id: "", environment: "preview", public_config: "{}", secret_references: "", integration_references: "" } });
  const versionId = form.watch("studio_application_version_id");
  const environment = form.watch("environment");
  const configQuery = useQuery({
    queryKey: queryKeys.appStudio.runtimeConfig(versionId, environment),
    enabled: open && Boolean(versionId),
    retry: false,
    queryFn: async () => unwrapAppStudio(await get_runtime_config({ studio_application_version_id: versionId, environment })),
  });
  useEffect(() => {
    const config = configQuery.data;
    if (!config) return;
    form.setValue("public_config", JSON.stringify(config.public_config ?? {}, null, 2));
    form.setValue("secret_references", config.secret_references.join("\n"));
    form.setValue("integration_references", config.integration_references.join("\n"));
  }, [configQuery.data, form]);
  async function submit(values: z.infer<typeof runtimeConfigSchema>) {
    try {
      const body = {
        public_config: JSON.parse(values.public_config || "{}") as Record<string, unknown>,
        secret_references: splitReferences(values.secret_references),
        integration_references: splitReferences(values.integration_references),
        resource_version: configQuery.data?.resource_version,
      };
      unwrapAppStudio(await replace_runtime_config({ studio_application_version_id: values.studio_application_version_id, environment: values.environment }, body));
      await queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.runtimeConfig(values.studio_application_version_id, values.environment) });
      toast.success(translate("toast.runtimeConfigured", {}, "appstudio"));
      onOpenChange(false);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  const loadBlocked = Boolean(configQuery.error && !(configQuery.error instanceof ApiError && configQuery.error.status === 404));
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.configureRuntime", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.studio_application_version_id?.message}><Controller control={form.control} name="studio_application_version_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectVersion", {}, "appstudio")} /></SelectTrigger><SelectContent>{versions.map((version) => <SelectItem key={version.id} value={version.id}>{version.version}</SelectItem>)}</SelectContent></Select>} /></FormField><FormField label={translate("fields.environment", {}, "appstudio")}><Controller control={form.control} name="environment" render={({ field }) => <EnvironmentSelect value={field.value} onValueChange={field.onChange} />}/></FormField><div className={styles.fullWidth}><FormField label={translate("fields.publicConfig", {}, "appstudio")} error={form.formState.errors.public_config?.message}><Textarea rows={6} {...form.register("public_config")} /></FormField></div><FormField label={translate("fields.secretReferences", {}, "appstudio")}><Textarea rows={4} {...form.register("secret_references")} /></FormField><FormField label={translate("fields.integrationReferences", {}, "appstudio")}><Textarea rows={4} {...form.register("integration_references")} /></FormField>{loadBlocked ? <div className={styles.fullWidth}><ListErrorState message={getLocalizedErrorMessage(configQuery.error)} onRetry={() => void configQuery.refetch()} /></div> : null}<DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || configQuery.isLoading || loadBlocked}>{translate("actions.save")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function ReleaseCreateDialog({ applicationId, builds, versions, open, onOpenChange, onCreated }: { applicationId: string; builds: StudioBuild[]; versions: StudioApplicationVersion[]; open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const toast = useToast();
  const successfulBuilds = builds.filter((build) => build.status === "SUCCEEDED");
  const form = useForm<z.infer<typeof releaseCreateSchema>>({ resolver: zodResolver(releaseCreateSchema), defaultValues: { studio_build_id: "", studio_application_version_id: "", environment: "production" } });
  const buildId = form.watch("studio_build_id");
  const versionId = form.watch("studio_application_version_id");
  const environment = form.watch("environment");
  const selectedBuild = successfulBuilds.find((build) => build.id === buildId);
  const compatibleVersions = selectedBuild ? versions.filter((version) => version.source_snapshot_id === selectedBuild.source_snapshot_id) : [];
  useEffect(() => {
    if (versionId && !compatibleVersions.some((version) => version.id === versionId)) form.setValue("studio_application_version_id", "");
  }, [compatibleVersions, form, versionId]);
  const configQuery = useQuery({
    queryKey: queryKeys.appStudio.runtimeConfig(versionId, environment),
    enabled: open && Boolean(versionId),
    retry: false,
    queryFn: async () => unwrapAppStudio(await get_runtime_config({ studio_application_version_id: versionId, environment })),
  });
  async function submit(values: z.infer<typeof releaseCreateSchema>) {
    const config = configQuery.data;
    if (!config) return;
    try {
      unwrapAppStudio(await create_studio_release({ studio_application_id: applicationId }, { ...values, runtime_config_id: config.id, idempotency_key: createIdempotencyKey() }));
      form.reset();
      toast.success(translate("toast.releaseCreated", {}, "appstudio"));
      onCreated();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent className={styles.appstudioDialog}><DialogHeader><DialogTitle>{translate("actions.createRelease", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.build", {}, "appstudio")} required error={form.formState.errors.studio_build_id?.message}><Controller control={form.control} name="studio_build_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectBuild", {}, "appstudio")} /></SelectTrigger><SelectContent>{successfulBuilds.map((build) => <SelectItem key={build.id} value={build.id}>{build.name}</SelectItem>)}</SelectContent></Select>} /></FormField><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.studio_application_version_id?.message}><Controller control={form.control} name="studio_application_version_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange} disabled={!selectedBuild}><SelectTrigger><SelectValue placeholder={translate("actions.selectVersion", {}, "appstudio")} /></SelectTrigger><SelectContent>{compatibleVersions.map((version) => <SelectItem key={version.id} value={version.id}>{version.version}</SelectItem>)}</SelectContent></Select>} /></FormField><FormField label={translate("fields.environment", {}, "appstudio")}><Controller control={form.control} name="environment" render={({ field }) => <EnvironmentSelect value={field.value} onValueChange={field.onChange} />}/></FormField>{versionId && !configQuery.isLoading && !configQuery.data ? <div className={styles.fullWidth}><p>{translate("states.runtimeConfigRequired", {}, "appstudio")}</p></div> : null}<DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || configQuery.isLoading || !configQuery.data}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function EnvironmentSelect({ value, onValueChange }: { value: "preview" | "production"; onValueChange: (value: "preview" | "production") => void }) {
  return <Select value={value} onValueChange={(next) => onValueChange(next as "preview" | "production")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="preview">Preview</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent></Select>;
}


function splitReferences(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
}

function FormField({ label, required, error, children }: { label: ReactNode; required?: boolean; error?: ReactNode; children: ReactNode }) {
  return <div className={styles.field}><Label>{label}{required ? <span className={styles.required} aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className={styles.fieldError}>{error}</span> : null}</div>;
}

function Detail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return <div className={styles.detailRow}><span>{label}</span><strong>{value}</strong></div>;
}


function studioBuildColumns(permissions: StudioDomainPermissions, onConfirm: (target: ConfirmTarget) => void): DataTableColumn<StudioBuild>[] {
  return [
    { id: "name", header: translate("fields.build", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (build) => <strong>{build.name}</strong> },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (build) => <StatusBadge value={build.status} /> },
    { id: "snapshot", header: "Source Snapshot", width: "minmax(170px, 1fr)", render: (build) => build.source_snapshot_id },
    { id: "task", header: "Task Center", width: "minmax(170px, 1fr)", render: (build) => build.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="table" variant="link"><Link to={`/task-center/atomic/${encodeURIComponent(build.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "180px", render: (build) => formatDateTime(build.created_at) },
    { id: "action", header: translate("list.actions"), width: "130px", align: "end", render: (build) => ["PENDING", "RUNNING"].includes(build.status) ? <Button size="table" variant="danger" type="button" onClick={() => onConfirm({ kind: "cancel-build", build })}>{translate("actions.cancelBuild", {}, "appstudio")}</Button> : "-" },
  ];
}

function studioApplicationColumns(): DataTableColumn<StudioApplication>[] {
  return [
    {
      id: "project",
      header: translate("fields.project", {}, "appstudio"),
      width: "minmax(280px, 1.6fr)",
      render: (application) => <span className={styles.projectIdentity}><span className={styles.projectMonogram}>{projectMonogram(application.name)}</span><span><strong>{application.name}</strong><small>{application.description || "-"}</small></span></span>,
    },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "120px", render: (application) => <StatusBadge value={application.status} /> },
    { id: "version", header: translate("fields.version", {}, "appstudio"), width: "minmax(150px, .8fr)", render: (application) => application.current_version_id || "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "170px", render: (application) => formatDateTime(application.created_at) },
    { id: "updated", header: translate("fields.updatedAt", {}, "appstudio"), width: "170px", render: (application) => formatDateTime(application.updated_at) },
  ];
}

function projectMonogram(name: string) {
  const compact = name.trim().replace(/\s+/g, "");
  return compact.slice(0, 2).toUpperCase() || "AP";
}

function studioReleaseColumns(): DataTableColumn<StudioRelease>[] {
  return [
    { id: "name", header: translate("fields.release", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (release) => <span className={styles.identityCell}><strong>{release.id}</strong><small>{release.studio_application_version_id}</small></span> },
    { id: "environment", header: translate("fields.environment", {}, "appstudio"), width: "130px", render: (release) => release.environment },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (release) => <StatusBadge value={release.status} /> },
    { id: "artifact", header: translate("fields.artifact", {}, "appstudio"), width: "minmax(180px, 1fr)", render: (release) => release.artifact_digest },
    { id: "endpoint", header: translate("fields.runtimeInstance", {}, "appstudio"), width: "minmax(180px, 1fr)", render: (release) => release.runtime_instance_id || "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "180px", render: (release) => formatDateTime(release.created_at) },
  ];
}

function studioRuntimeColumns(): DataTableColumn<StudioRuntimeInstance>[] {
  return [
    { id: "name", header: translate("fields.runtimeInstance", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (runtime) => <span className={styles.identityCell}><strong>{runtime.id}</strong><small>{runtime.studio_release_id}</small></span> },
    { id: "environment", header: translate("fields.environment", {}, "appstudio"), width: "130px", render: (runtime) => runtime.environment },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (runtime) => <StatusBadge value={runtime.status} /> },
    { id: "health", header: translate("fields.health", {}, "appstudio"), width: "140px", render: (runtime) => <StatusBadge value={runtime.health_status} /> },
    { id: "current", header: translate("fields.current", {}, "appstudio"), width: "100px", render: (runtime) => runtime.is_current ? translate("states.yes", {}, "appstudio") : translate("states.no", {}, "appstudio") },
    { id: "endpoint", header: translate("fields.endpoint", {}, "appstudio"), width: "minmax(220px, 1.4fr)", render: (runtime) => <RuntimeEndpoint displayRef={runtime.endpoint_summary?.display_ref} /> },
  ];
}

function RuntimeEndpoint({ displayRef }: { displayRef?: string | null }) {
  if (!displayRef) return "-";
  if (!/^https?:\/\//i.test(displayRef)) return displayRef;
  return <Button asChild size="table" variant="link"><a href={displayRef} target="_blank" rel="noreferrer"><ExternalLink />{translate("actions.openEndpoint", {}, "appstudio")}</a></Button>;
}

function confirmTitle(target: ConfirmTarget) {
  if (target.kind === "cancel-studio-invocation") return translate("actions.cancelInvocation", {}, "appstudio");
  if (target.kind === "restore-studio-invocation") return translate("actions.restoreStage", {}, "appstudio");
  if (target.kind === "replace-studio-agent") return translate("actions.replaceAgent", {}, "appstudio");
  if (target.kind === "archive-application") return translate("actions.archive", {}, "appstudio");
  return translate("actions.cancelBuild", {}, "appstudio");
}

function confirmDescription(target: ConfirmTarget) {
  if (target.kind === "cancel-studio-invocation") return translate("confirm.cancelInvocation", {}, "appstudio");
  if (target.kind === "restore-studio-invocation") return translate("confirm.restoreRevision", { revision: target.invocation.resulting_source_revision ?? "-" }, "appstudio");
  if (target.kind === "replace-studio-agent") return translate("confirm.replaceAgent", {}, "appstudio");
  if (target.kind === "archive-application") return translate("confirm.archive", {}, "appstudio");
  return translate("confirm.cancelBuild", {}, "appstudio");
}

function compareStudioMessages(left: StudioAgentMessage, right: StudioAgentMessage) {
  const timeDifference = Date.parse(left.created_at) - Date.parse(right.created_at);
  return timeDifference || left.id.localeCompare(right.id);
}

function isStudioInvocationActive(invocation: StudioAgentInvocation) {
  return ["QUEUED", "STARTING", "RUNNING", "WAITING_FOR_TOOL", "WAITING_FOR_USER", "CANCELING"].includes(invocation.status);
}

function isStudioTerminalEvent(event: StudioAgentInvocationEventEnvelope) {
  return ["invocation.completed", "invocation.failed", "invocation.canceled"].includes(event.event);
}

function updateInvocationFromEvent(
  current: StudioAgentInvocationListResponse | undefined,
  event: StudioAgentInvocationEventEnvelope,
) {
  if (!current) return current;
  return {
    ...current,
    items: current.items.map((invocation) => {
      if (invocation.id !== event.invocation_id) return invocation;
      const updated = { ...invocation, updated_at: event.occurred_at };
      if (event.event === "invocation.started") return { ...updated, status: event.payload.status };
      if (event.event === "invocation.completed") return { ...updated, status: event.payload.status, completed_at: event.occurred_at };
      if (event.event === "invocation.failed") return {
        ...updated,
        status: event.payload.status,
        failure_code: event.payload.failure_code,
        failure_message: event.payload.failure_message,
        completed_at: event.occurred_at,
      };
      if (event.event === "invocation.canceled") return { ...updated, status: event.payload.status, completed_at: event.occurred_at };
      return updated;
    }),
  };
}

function mergeStudioMessage(
  current: StudioAgentMessageListResponse | undefined,
  message: StudioAgentMessage,
  appendContent = false,
): StudioAgentMessageListResponse {
  if (!current) return { total: 1, items: [message] };
  const existingIndex = current.items.findIndex((item) => item.id === message.id);
  if (existingIndex < 0) return { ...current, total: current.total + 1, items: [...current.items, message] };
  const existing = current.items[existingIndex];
  const merged = {
    ...existing,
    ...message,
    content: appendContent ? `${existing.content}${message.content}` : message.content,
  };
  return { ...current, items: current.items.map((item, index) => index === existingIndex ? merged : item) };
}

function upsertStudioInvocation(
  current: StudioAgentInvocationListResponse | undefined,
  invocation: StudioAgentInvocation,
): StudioAgentInvocationListResponse {
  if (!current) return { total: 1, items: [invocation] };
  const exists = current.items.some((item) => item.id === invocation.id);
  return {
    ...current,
    total: exists ? current.total : current.total + 1,
    items: exists
      ? current.items.map((item) => item.id === invocation.id ? invocation : item)
      : [...current.items, invocation],
  };
}


function createIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function deriveApplicationName(requirement: string) {
  const normalized = requirement.replace(/\s+/g, " ").trim();
  return normalized.split(/[。！？.!?]/, 1)[0] || normalized;
}

function codingModelLabel(model: ProviderModel) {
  return `${model.display_name || model.model} · ${model.provider_name}`;
}

function unwrapAppStudio<T>(value: T | AppStudioErrorResponse): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
