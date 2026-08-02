import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import {
  Boxes,
  ChevronLeft,
  Copy,
  Eye,
  FileCode2,
  Link2,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  ServerCog,
  SlidersHorizontal,
  Trash2,
  Upload,
  Wand2,
  X
} from "lucide-react";
import {
  check_engine_instance_health,
  create_application,
  create_application_run,
  create_application_template,
  create_application_template_version,
  create_application_version,
  create_engine_capability_binding,
  create_engine_instance,
  delete_engine_capability_binding,
  delete_engine_instance,
  get_engine_instance,
  get_engine_instance_object_info,
  get_provider_capability,
  get_application,
  get_application_run,
  get_application_template,
  list_application_engine_types,
  list_application_template_versions,
  list_application_templates,
  list_application_runs,
  list_application_versions,
  list_applications,
  list_engine_capability_bindings,
  list_engine_instances,
  list_provider_capabilities,
  publish_application_template_version,
  publish_application_version,
  refresh_engine_instance_object_info,
  resolve_application_runtime_form,
  update_application,
  update_engine_capability_binding,
  update_engine_instance,
  type Application,
  type ApplicationRun,
  type ApplicationCreateRequest,
  type ApplicationEngineType,
  type ApplicationTemplate,
  type ApplicationTemplateCreateRequest,
  type ApplicationUpdateRequest,
  type CapabilitySourceType,
  type ComfyUIEngineObjectInfo,
  type EngineCapabilityBinding,
  type EngineCapabilityBindingCreateRequest,
  type EngineCapabilityBindingUpdateRequest,
  type EngineHealthStatus,
  type EngineInstance,
  type EngineInstanceCreateRequest,
  type EngineInstanceSummary,
  type EngineInstanceUpdateRequest,
  type ErrorResponse,
  type ProviderCapability,
  type ProviderOperation,
  type RuntimeValue
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { createUUID } from "../shared/uuid";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { EmptyState } from "../components/ui/empty-state";
import { LoadingState } from "../components/ui/loading-state";
import { FormGrid, FormGridItem, FormSection, MoreSettings } from "../components/ui/form-layout";
import { EngineInstanceSelectorDialog } from "../components/ui/engine-instance-selector-dialog";
import { EngineInstanceTable } from "../components/ui/engine-instance-table";
import { getCapabilityDefinitionLabel, ProviderCapabilityDetailPanel } from "../components/ui/provider-capability-detail-panel";
import { ProviderCapabilityParameterDialog } from "../components/ui/provider-capability-parameter-dialog";
import { ProviderCapabilitySelectorDialog } from "../components/ui/provider-capability-selector-dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { IconButton } from "../components/ui/icon-button";
import {
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListFilterBar,
  ListPage,
  ListPagination as ListSystemPagination,
  ListSearch,
  ListSelectFilter as ListSystemSelectFilter,
  ListToolbar as ListSystemToolbar,
  type DataTableColumn,
  type RowAction,
  type SortState,
} from "../components/ui/list-system";
import { Panel } from "../components/ui/panel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryKeys } from "../shared/query-keys";
import { ApplicationRunArtifactTable } from "../components/ui/application-run-artifact-table";
import { ApplicationVersionContractSummary } from "../components/ui/application-version-contract-summary";
import {
  canMutateEngineCapabilityBinding,
  isManuallySelectableProviderCapability,
} from "../shared/provider-capability-policy";
import { buildApplicationVersionContract } from "../shared/application-template-contract";
import { cn } from "@/lib/utils";
import styles from "./Applications.module.css";

import { formatDateTime, getLocalizedErrorMessage, getStatusLabel, translate as i18nText } from "@/i18n";

export type ApplicationPlatformViewMode = "applications" | "templates";

type JsonObject = Record<string, unknown>;

interface ListState {
  pageNum: number;
  pageSize: number;
  keyword: string;
}

interface ApplicationListState {
  pageNum: number;
  pageSize: 20 | 50 | 100;
}

interface ConfirmState {
  title: string;
  description: string;
  label: string;
  onConfirm: () => Promise<void>;
}

interface LocalTemplateVersion {
  id: string;
  application_template_id: string;
  version: number;
  status: "draft" | "published" | "retired";
  capability_source_type: CapabilitySourceType;
  source_revision: string;
  provider_capability_id?: string | null;
  provider_capability_revision?: string | null;
  provider_operation_id?: string | null;
  workflow_contract_revision?: string | null;
  template_contract: JsonObject;
  comfyui_api_workflow?: JsonObject | null;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

interface LocalRuntimeFormField {
  name: string;
  type: string;
  required: boolean;
  value: RuntimeValue;
  options: RuntimeValue[];
  connectable: boolean;
  dynamic: boolean;
  depends_on?: string[];
  on_invalid?: "reset" | "fallback" | "clamp" | "reject";
  unavailable_reason?: string | null;
  ui?: JsonObject;
}

interface LocalRuntimeFormSchema {
  application_version_id: string;
  capability_source_type: CapabilitySourceType;
  source_revision: string;
  provider_capability_id?: string | null;
  provider_capability_revision?: string | null;
  workflow_contract_revision?: string | null;
  compatible_engine_instance_ids: string[];
  fields: LocalRuntimeFormField[];
  changes: { field: string; reason: string; strategy: string; previous_value?: RuntimeValue; current_value?: RuntimeValue }[];
  violations: { field: string; code: string; message: string; current_value?: RuntimeValue }[];
  resolved_at: string;
}

type LocalApplicationRun = ApplicationRun;

const defaultPageSize = 20;
const pageSizeOptions = [10, 20, 50, 100];
const applicationPageSizeOptions = [20, 50, 100] as const;
const applicationSortFields = new Set(["name", "capability", "visibility", "run_enabled", "canvas_enabled", "current_version"]);
const healthStatuses: EngineHealthStatus[] = ["unknown", "online", "offline", "degraded"];
const capabilitySourceTypes: CapabilitySourceType[] = ["provider_capability", "comfyui_workflow"];
const defaultJson = "{\n  \n}";
const defaultTemplateContract = "{\n  \"fields\": []\n}";
const defaultInputSchema = "{\n  \"type\": \"object\",\n  \"properties\": {}\n}";
const defaultOutputSchema = "{\n  \"type\": \"object\",\n  \"properties\": {}\n}";
const defaultParameterPolicies = "{\n  \n}";

function formatEngineObjectInfoStatus(engine: EngineInstanceSummary) {
  if (engine.application_engine_type_id !== "comfyui") return "-";
  if (!engine.object_info_available) return <StatusBadge value="missing" />;
  return <StatusBadge value={engine.object_info_stale ? "stale" : "available"} />;
}

function semanticVersionSchema() { return z.string().regex(/^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/, i18nText("validation.semanticVersion", {}, "application-platform")); }
function jsonObjectTextSchema() { return z.string().superRefine((value, ctx) => {
  try {
    const parsed = JSON.parse(value || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: i18nText("auto.4e8e0cc23f54", {}, "application-platform") });
    }
  } catch {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: i18nText("auto.03acf2d1e113", {}, "application-platform") });
  }
}); }
function requiredTextSchema() { return z.string().trim().min(1, i18nText("validation.required", {}, "application-platform")); }
function positiveNumberSchema() { return z.number().min(1, i18nText("validation.positive", {}, "application-platform")); }
function applicationFormSchema() { return z.object({
  name: requiredTextSchema(),
  capability_definition_id: z.string().optional(),
  visibility: z.enum(["private", "global"]),
  run_enabled: z.boolean(),
  canvas_enabled: z.boolean(),
  copy_enabled: z.boolean(),
  preset_enabled: z.boolean()
}); }
function applicationVersionFormSchema() { return z.object({
  semantic_version: semanticVersionSchema(),
  application_template_version_id: requiredTextSchema(),
  input_schema: jsonObjectTextSchema(),
  output_schema: jsonObjectTextSchema(),
  parameter_policies: jsonObjectTextSchema()
}); }
function templateFormSchema() { return z.object({
  name: requiredTextSchema().optional(),
  capability_definition_id: z.string().optional(),
  capability_source_type: z.enum(["provider_capability", "comfyui_workflow"]),
  provider_capability_id: z.string().optional(),
  provider_operation_id: z.string().optional(),
  workflow_contract_revision: z.string().optional(),
  comfyui_api_workflow: jsonObjectTextSchema().optional(),
  template_contract: jsonObjectTextSchema()
}); }
function templateCreateFormSchema() { return z.object({
  name: requiredTextSchema(),
  description: z.string(),
  capability_definition_id: requiredTextSchema(),
  provider_capability_id: requiredTextSchema(),
  provider_operation_id: requiredTextSchema()
}); }
type TemplateCreateValues = z.infer<ReturnType<typeof templateCreateFormSchema>>;
function engineFormSchema(requireCapability = false) { return z.object({
  name: requiredTextSchema(),
  application_engine_type_id: requiredTextSchema(),
  provider_capability_id: requireCapability ? requiredTextSchema() : z.string().optional(),
  base_url: z.string().url(i18nText("validation.url", {}, "application-platform")),
  auth_type: z.enum(["none", "api_key", "bearer_token", "ak_sk"]),
  api_key: z.string().optional(),
  bearer_token: z.string().optional(),
  access_key: z.string().optional(),
  secret_key: z.string().optional(),
  max_concurrency: positiveNumberSchema(),
  request_timeout_seconds: positiveNumberSchema(),
  task_timeout_seconds: positiveNumberSchema()
}).superRefine((value, ctx) => {
  if (value.auth_type === "api_key" && !value.api_key?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["api_key"], message: i18nText("auto.d858524c8eb1", {}, "application-platform") });
  if (value.auth_type === "bearer_token" && !value.bearer_token?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["bearer_token"], message: i18nText("auto.ddb89ef285b3", {}, "application-platform") });
  if (value.auth_type === "ak_sk" && !value.access_key?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["access_key"], message: i18nText("auto.4add9435bb44", {}, "application-platform") });
  if (value.auth_type === "ak_sk" && !value.secret_key?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["secret_key"], message: i18nText("auto.2d835627c831", {}, "application-platform") });
}); }
function bindingFormSchema() { return z.object({
  name: requiredTextSchema(),
  provider_capability_id: z.string().optional(),
  restrictions: jsonObjectTextSchema()
}); }

export function ApplicationPlatform({ viewMode }: { viewMode: ApplicationPlatformViewMode }) {
  return viewMode === "applications" ? <ApplicationsPage /> : <TemplatesPage />;
}

export function ApplicationRunDetail() {
  const { runId = "" } = useParams();
  const navigate = useNavigate();
  const runQuery = useQuery({
    queryKey: queryKeys.applicationRuns.detail(runId),
    queryFn: async () => unwrap(await get_application_run({ application_run_id: runId })),
    enabled: Boolean(runId)
  });
  const artifactRefs = runQuery.data?.artifacts ?? [];
  const run = runQuery.data;
  const headerActions = useMemo(() => (
    <div className="page-actions">
      <Button variant="outline" type="button" onClick={() => navigate("/applications/apps")}><ChevronLeft />{i18nText("auto.2992dda6cfd2", {}, "application-platform")}</Button>
      <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.9ecbce97ac73", {}, "application-platform")} disabled={runQuery.isFetching} onClick={() => void runQuery.refetch()}><RefreshCw className={runQuery.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.9ecbce97ac73", {}, "application-platform")}</TooltipContent></Tooltip>
    </div>
  ), [navigate, runQuery.isFetching]);

  return (
    <section className="application-platform-page">
      <PageHeader title={i18nText("auto.0afc9455b3fd", {}, "application-platform")} actions={headerActions} />
      <ApiErrorView error={runQuery.error} title={i18nText("auto.dcd084b1bea6", {}, "application-platform")} />
      {runQuery.isLoading ? <div className="task-detail-loading">{i18nText("auto.230bc44b5e70", {}, "application-platform")}</div> : null}
      {run ? (
        <div className="task-detail-layout application-run-detail-layout">
          <Card className="task-detail-control">
            <h3>{run.id}</h3>
            <StatusBadge value={run.task_status_projection || run.task_creation_status} />
            <Detail label="Application" value={<Button variant="link" size="xs" type="button" onClick={() => navigate("/applications/apps")}>{run.application?.name || run.application_id}</Button>} />
            <Detail label="ApplicationVersion" value={run.application_version ? `v${run.application_version.semantic_version} · ${run.application_version.status}` : run.application_version_id} />
            <Detail label="TemplateVersion" value={run.application_template_version ? `v${run.application_template_version.version} · ${run.application_template_version.status}` : run.application_template_version_id} />
            <Detail label="Engine" value={<Button variant="link" size="xs" type="button" onClick={() => navigate("/applications/engines")}>{run.engine_instance ? `${run.engine_instance.name} · ${run.engine_instance.health_status}` : run.engine_instance_id}</Button>} />
            {run.provider_capability_id ? <Detail label="ProviderCapability" value={<Button variant="link" size="xs" type="button" onClick={() => navigate(`/applications/provider-capabilities/${encodeURIComponent(run.provider_capability_id || "")}`)}>{run.provider_capability ? `${run.provider_capability.name} · ${run.provider_capability.operation_name || run.provider_capability.operation_id || run.provider_capability.revision}` : run.provider_capability_id}</Button>} /> : null}
            <Detail label={i18nText("auto.aac98cb12b51", {}, "application-platform")} value={run.source_revision} />
            <Detail label={i18nText("auto.044c61d5106c", {}, "application-platform")} value={formatDateTime(run.created_at)} />
            <Detail label={i18nText("auto.6014e6470ec8", {}, "application-platform")} value={formatDateTime(run.updated_at)} />
          </Card>
          <div className="task-detail-main">
            <Card className="task-detail-section">
              <h3>{i18nText("auto.15bc6d47d6d8", {}, "application-platform")}</h3>
              <div className="task-detail-grid">
                <Detail label={i18nText("auto.cb7ec3573cd5", {}, "application-platform")} value={<StatusBadge value={run.task_creation_status} />} />
                <Detail label="AtomicTask" value={run.atomic_task_id ? <Button variant="link" size="xs" type="button" onClick={() => navigate(`/task-center/atomic/${encodeURIComponent(run.atomic_task_id || "")}`)}>{run.atomic_task ? `${run.atomic_task.name || run.atomic_task.id} · ${run.atomic_task.status}` : run.atomic_task_id}</Button> : "-"} />
                <Detail label={i18nText("auto.3e244fea0a88", {}, "application-platform")} value={run.task_status_projection || "-"} />
                <Detail label={i18nText("auto.5448d8e831c3", {}, "application-platform")} value={run.task_resource_version} />
                <Detail label={i18nText("auto.b20a3f294228", {}, "application-platform")} value={run.resource_version} />
              </div>
              {run.task_creation_failure || run.failure_summary ? <NoticeList title={i18nText("auto.7a7c33423d32", {}, "application-platform")} items={[run.task_creation_failure, run.failure_summary].filter((item): item is string => Boolean(item))} tone="danger" /> : null}
            </Card>
            <Card className="task-detail-section">
              <h3>{i18nText("terminology.artifact", {}, "application-platform")}</h3>
              <ApplicationRunArtifactTable refs={artifactRefs} />
            </Card>
            <Card className="task-detail-section">
              <h3>{i18nText("auto.83473487e751", {}, "application-platform")}</h3>
              <JsonBlock title={i18nText("auto.e4592232b695", {}, "application-platform")} value={run.input_snapshot} />
              <JsonBlock title={i18nText("auto.83473487e751", {}, "application-platform")} value={run.execution_snapshot} />
              <JsonBlock title={i18nText("auto.612bfc02a02a", {}, "application-platform")} value={run.output_mapping_snapshot} />
              {run.output_values ? <JsonBlock title={i18nText("auto.e483605d49bc", {}, "application-platform")} value={run.output_values} /> : null}
            </Card>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function ApplicationsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [state, setState] = useState<ApplicationListState>(() => ({
    pageNum: normalizePageNumber(searchParams.get("page_num")),
    pageSize: normalizeApplicationPageSize(Number(searchParams.get("page_size"))),
  }));
  const [keyword, setKeyword] = useState(() => searchParams.get("keyword") || "");
  const [appliedKeyword, setAppliedKeyword] = useState(() => searchParams.get("keyword") || "");
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [visibility, setVisibility] = useState<"" | "private" | "global">(() => parseVisibility(searchParams.get("visibility")));
  const [runEnabled, setRunEnabled] = useState(() => parseBooleanFilter(searchParams.get("run_enabled")));
  const [sort, setSort] = useState<SortState | undefined>(() => parseApplicationSort(searchParams));
  const [selected, setSelected] = useState<Application | null>(null);
  const [versions, setVersions] = useState<LocalApplicationVersion[]>([]);
  const [runs, setRuns] = useState<LocalApplicationRun[]>([]);
  const [dialog, setDialog] = useState<"create" | "run" | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);

  const pageTotal = Math.max(1, Math.ceil(total / state.pageSize));
  const currentPage = Math.min(state.pageNum, pageTotal - 1);

  async function load(nextPageNum = state.pageNum) {
    setLoading(true);
    setError(null);
    try {
      const resp = await list_applications({
        page_num: nextPageNum,
        page_size: state.pageSize,
        keyword: appliedKeyword || undefined,
        visibility: visibility || undefined,
        run_enabled: runEnabled ? runEnabled === "true" : undefined
      });
      setApplications(resp.items || []);
      setTotal(resp.total ?? resp.items?.length ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadDetail(application: Application) {
    setSelected(application);
    try {
      const [versionResp] = await Promise.all([
        list_application_versions({ application_id: application.id, page_num: 0, page_size: 50, sort_field: "created_at", sort_order: "desc" })
      ]);
      setVersions((versionResp.items || []).map(asApplicationVersion));
    } catch (err) {
      toast.error(i18nText("auto.d024ef23aead", {}, "application-platform"), err);
    }
  }

  useEffect(() => {
    void load();
  }, [appliedKeyword, state.pageNum, state.pageSize, visibility, runEnabled]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (appliedKeyword) next.set("keyword", appliedKeyword);
    if (visibility) next.set("visibility", visibility);
    if (runEnabled) next.set("run_enabled", runEnabled);
    if (state.pageNum) next.set("page_num", String(state.pageNum));
    if (state.pageSize !== 20) next.set("page_size", String(state.pageSize));
    if (sort) {
      next.set("sort", sort.field);
      next.set("direction", sort.direction);
    }
    setSearchParams(next, { replace: true });
  }, [appliedKeyword, runEnabled, setSearchParams, sort, state.pageNum, state.pageSize, visibility]);

  useEffect(() => {
    if (searchParams.get("create") !== "1") return;
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    setSearchParams(next, { replace: true });
    setDialogError(null);
    setDialog("create");
  }, [searchParams, setSearchParams]);

  function openRunDialog(application: Application) {
    setSelected(application);
    void loadDetail(application);
    setDialogError(null);
    setDialog("run");
  }

  async function submitCreate(body: ApplicationCreateRequest) {
    setBusy(true);
    setDialogError(null);
    try {
      const app = unwrap(await create_application(body));
      toast.success(i18nText("auto.b3f3ed262e9c", {}, "application-platform"), app.name);
      setDialog(null);
      await load(0);
      navigate(`/applications/apps/${encodeURIComponent(app.id)}`);
    } catch (err) {
      setDialogError(err);
      toast.error(i18nText("auto.473faf5cdb61", {}, "application-platform"), err);
    } finally {
      setBusy(false);
    }
  }

  const applicationItems = useMemo(() => sortApplications(applications, sort), [applications, sort]);
  const applicationColumns: DataTableColumn<Application>[] = [
    {
      id: "name",
      header: i18nText("auto.8ee24dd8d818", {}, "application-platform"),
      sortable: true,
      width: "minmax(260px, 2fr)",
      render: (application) => <strong>{application.name}</strong>,
    },
    {
      id: "capability",
      header: i18nText("auto.20619a44e7f7", {}, "application-platform"),
      sortable: true,
      width: "minmax(168px, 1.2fr)",
      render: (application) => <span className={styles.codeValue}>{application.capability_definition_id}</span>,
    },
    {
      id: "visibility",
      header: i18nText("auto.f2db1ff21a81", {}, "application-platform"),
      sortable: true,
      width: "minmax(132px, .9fr)",
      render: (application) => <StatusBadge value={application.visibility} />,
    },
    {
      id: "run_enabled",
      header: i18nText("auto.da963a461445", {}, "application-platform"),
      sortable: true,
      width: "minmax(132px, .9fr)",
      render: (application) => <StatusBadge value={application.run_enabled ? "enabled" : "disabled"} />,
    },
    {
      id: "canvas_enabled",
      header: i18nText("auto.6a86bd8b9925", {}, "application-platform"),
      sortable: true,
      width: "minmax(132px, .9fr)",
      render: (application) => <StatusBadge value={application.canvas_enabled ? "enabled" : "disabled"} />,
    },
    {
      id: "current_version",
      header: i18nText("auto.cb04b29ad55f", {}, "application-platform"),
      sortable: true,
      width: "minmax(180px, 1.2fr)",
      render: (application) => <span className={styles.codeValue}>{application.current_version_id || "-"}</span>,
    },
  ];

  function applicationRowActions(application: Application): RowAction<Application>[] {
    return [{
      id: "run",
      label: i18nText("auto.0292263d334a", {}, "application-platform"),
      disabled: !application.run_enabled || !application.current_version_id,
      onSelect: openRunDialog,
    }];
  }

  return (
    <section className={styles.root}>
      <PageHeader title={i18nText("auto.a5a101ee9cdc", {}, "application-platform")} />
      <ListPage
        aria-label={i18nText("auto.daa40dc3a3e3", {}, "application-platform")}
        toolbar={(
          <ListSystemToolbar
            search={(
              <ListSearch
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onSearch={() => {
                  if (state.pageNum === 0 && keyword === appliedKeyword) void load(0);
                  else {
                    setAppliedKeyword(keyword);
                    setState((current) => ({ ...current, pageNum: 0 }));
                  }
                }}
                placeholder={i18nText("auto.0a2e4e9c831a", {}, "application-platform")}
                aria-label={i18nText("auto.fd3728ed8928", {}, "application-platform")}
              />
            )}
            filters={(
              <ListFilterBar>
                <ListSystemSelectFilter
                  label={i18nText("auto.f2db1ff21a81", {}, "application-platform")}
                  value={visibility || "__all"}
                  onValueChange={(value) => { setVisibility(value === "__all" ? "" : value as "private" | "global"); setState((current) => ({ ...current, pageNum: 0 })); }}
                  options={[["__all", i18nText("auto.e38923aaa49a", {}, "application-platform")], ["private", getStatusLabel("private")], ["global", getStatusLabel("global")]]}
                />
                <ListSystemSelectFilter
                  label={i18nText("auto.da963a461445", {}, "application-platform")}
                  value={runEnabled || "__all"}
                  onValueChange={(value) => { setRunEnabled(value === "__all" ? "" : value); setState((current) => ({ ...current, pageNum: 0 })); }}
                  options={[["__all", i18nText("auto.e38923aaa49a", {}, "application-platform")], ["true", i18nText("auto.72af56f4ef95", {}, "application-platform")], ["false", i18nText("auto.066e953155ea", {}, "application-platform")]]}
                />
              </ListFilterBar>
            )}
            utilityActions={(
              <IconButton
                size="table"
                label={i18nText("auto.40c9cf364457", {}, "application-platform")}
                disabled={loading}
                onClick={() => void load(currentPage)}
              >
                <RefreshCw className={loading ? "animate-spin" : ""} />
              </IconButton>
            )}
            primaryActions={(
              <Button size="table" type="button" onClick={() => { setDialogError(null); setDialog("create"); }}>
                <Plus />{i18nText("auto.54430ef5ae4f", {}, "application-platform")}
              </Button>
            )}
          />
        )}
        pagination={(
          <ListSystemPagination
            pagination={{ page: currentPage, pageSize: state.pageSize, total }}
            itemCount={applicationItems.length}
            loading={loading}
            pageSizeOptions={applicationPageSizeOptions}
            onPageChange={(pageNum) => setState((current) => ({ ...current, pageNum }))}
            onPageSizeChange={(pageSize) => setState((current) => ({ ...current, pageNum: 0, pageSize }))}
          />
        )}
      >
        <DataTable
          aria-label={i18nText("auto.daa40dc3a3e3", {}, "application-platform")}
          rows={applicationItems}
          columns={applicationColumns}
          getRowId={(application) => application.id}
          getRowLabel={(application) => application.name}
          sort={sort}
          onSortChange={setSort}
          rowActions={applicationRowActions}
          onRowClick={(application) => navigate(`/applications/apps/${encodeURIComponent(application.id)}`)}
          loading={loading && applications.length === 0}
          busy={loading}
          emptyState={<ListEmptyState title={i18nText("auto.fe732503cfe7", {}, "application-platform")} />}
          errorState={error && applications.length === 0 ? <ListErrorState title={i18nText("auto.bc039eddcc50", {}, "application-platform")} message={getLocalizedErrorMessage(error)} onRetry={() => void load(currentPage)} /> : undefined}
          minWidth={1208}
        />
      </ListPage>
      {dialog === "create" ? <ApplicationDialog busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={(body) => void submitCreate(body as ApplicationCreateRequest)} /> : null}
      {dialog === "run" && selected ? <RunDialog application={selected} versions={versions} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onCreated={(run) => { setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)].slice(0, 20)); navigate(`/applications/runs/${encodeURIComponent(run.id)}`); }} /> : null}
    </section>
  );
}

export function ApplicationDetail() {
  const { applicationId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [application, setApplication] = useState<Application | null>(null);
  const [versions, setVersions] = useState<LocalApplicationVersion[]>([]);
  const [runs, setRuns] = useState<LocalApplicationRun[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"edit" | "version" | "run" | null>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);

  async function load() {
    if (!applicationId) return;
    setLoading(true);
    setError(null);
    try {
      const [applicationResp, versionResp, runResp] = await Promise.all([
        get_application({ application_id: applicationId }),
        list_application_versions({ application_id: applicationId, page_num: 0, page_size: 50, sort_field: "created_at", sort_order: "desc" }),
        list_application_runs({ application_id: applicationId, page_num: 0, page_size: 20, sort_field: "created_at", sort_order: "desc" }),
      ]);
      setApplication(unwrap(applicationResp));
      setVersions((versionResp.items || []).map(asApplicationVersion));
      setRuns(unwrap(runResp).items || []);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [applicationId]);

  async function submitEdit(body: ApplicationUpdateRequest) {
    if (!application) return;
    setBusy(true);
    setDialogError(null);
    try {
      const updated = unwrap(await update_application({ application_id: application.id }, body));
      setApplication(updated);
      setDialog(null);
      toast.success(i18nText("auto.19cbf7643370", {}, "application-platform"), updated.name);
    } catch (submitError) {
      setDialogError(submitError);
      toast.error(i18nText("auto.a7f5530e496e", {}, "application-platform"), submitError);
    } finally {
      setBusy(false);
    }
  }

  async function submitVersion(body: LocalApplicationVersionCreateBody) {
    if (!application) return;
    setBusy(true);
    setDialogError(null);
    try {
      const created = asApplicationVersion(unwrap(await create_application_version({ application_id: application.id }, body)));
      const published = asApplicationVersion(unwrap(await publish_application_version({ application_version_id: created.id })));
      setDialog(null);
      toast.success(i18nText("auto.f0199ef749a8", {}, "application-platform"), published.semantic_version);
      await load();
    } catch (submitError) {
      setDialogError(submitError);
      toast.error(i18nText("auto.9e3b25e23cb6", {}, "application-platform"), submitError);
    } finally {
      setBusy(false);
    }
  }

  const actions = useMemo(() => <Button variant="outline" type="button" onClick={() => navigate("/applications/apps")}><ChevronLeft />{i18nText("auto.2992dda6cfd2", {}, "application-platform")}</Button>, [navigate]);

  return (
    <section className={styles.root}>
      <PageHeader title={i18nText("auto.2380d41867d1", {}, "application-platform") + (application?.name || "")} actions={actions} />
      <ApiErrorView error={error} title={i18nText("auto.d024ef23aead", {}, "application-platform")} />
      {loading ? <div className="task-detail-loading">{i18nText("auto.230bc44b5e70", {}, "application-platform")}</div> : null}
      {application ? <ApplicationDetailPanel application={application} versions={versions} runs={runs} loading={loading} onRefresh={() => void load()} onEdit={() => { setDialogError(null); setDialog("edit"); }} onNewVersion={() => { setDialogError(null); setDialog("version"); }} onRun={() => { setDialogError(null); setDialog("run"); }} /> : null}
      {dialog === "edit" && application ? <ApplicationDialog application={application} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={(body) => void submitEdit(body as ApplicationUpdateRequest)} /> : null}
      {dialog === "version" && application ? <ApplicationVersionDialog busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitVersion} /> : null}
      {dialog === "run" && application ? <RunDialog application={application} versions={versions} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onCreated={(run) => { setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)].slice(0, 20)); navigate(`/applications/runs/${encodeURIComponent(run.id)}`); }} /> : null}
    </section>
  );
}

// LEGACY: Template list remains on the compatibility ListShell until its own List System migration.
function TemplatesPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const [state, setState] = useState<ListState>({ pageNum: 0, pageSize: defaultPageSize, keyword: "" });
  const [templates, setTemplates] = useState<ApplicationTemplate[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"create" | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const pageTotal = Math.max(1, Math.ceil(total / state.pageSize));
  const currentPage = Math.min(state.pageNum, pageTotal - 1);

  async function load(nextPageNum = state.pageNum) {
    setLoading(true);
    setError(null);
    try {
      const resp = await list_application_templates({ page_num: nextPageNum, page_size: state.pageSize, keyword: state.keyword || undefined });
      setTemplates(resp.items || []);
      setTotal(resp.total ?? resp.items?.length ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [state.pageNum, state.pageSize]);

  function refreshFirstPage() {
    if (state.pageNum === 0) void load(0);
    else setState((current) => ({ ...current, pageNum: 0 }));
  }

  async function submitTemplate(body: LocalTemplateCreateBody) {
    setBusy(true);
    setDialogError(null);
    try {
      const template = unwrap(await create_application_template(body));
      toast.success(i18nText("auto.5c43d3f9f270", {}, "application-platform"), template.name);
      setDialog(null);
      await load(0);
      navigate(`/applications/templates/${encodeURIComponent(template.id)}`);
    } catch (err) {
      setDialogError(err);
      toast.error(i18nText("auto.b5b981ba8041", {}, "application-platform"), err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="application-platform-page">
      <PageHeader title={i18nText("auto.b84421c58d73", {}, "application-platform")} />
      <ApiErrorView error={error} title={i18nText("auto.50c6f7d57398", {}, "application-platform")} />
      <ListShell className="application-platform-shell">
        <ListToolbar leading={<strong>{i18nText("auto.cc2947cac264", {}, "application-platform")}</strong>}>
          <ListSearchField value={state.keyword} onChange={(event) => setState((current) => ({ ...current, keyword: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); refreshFirstPage(); } }} placeholder={i18nText("auto.0a2e4e9c831a", {}, "application-platform")} aria-label={i18nText("auto.5373b1d70bd2", {}, "application-platform")} />
          <Tooltip>
            <TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.2e2ead8e61c4", {}, "application-platform")} onClick={() => void load(currentPage)} disabled={loading}><RefreshCw /></Button></TooltipTrigger>
            <TooltipContent>{i18nText("auto.2e2ead8e61c4", {}, "application-platform")}</TooltipContent>
          </Tooltip>
          <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog("create"); }}><Plus size={16} />{i18nText("auto.2c5383dd3b57", {}, "application-platform")}</button>
        </ListToolbar>
        <ListTableViewport><TemplateTable templates={templates} onOpen={(template) => navigate(`/applications/templates/${encodeURIComponent(template.id)}`)} /></ListTableViewport>
        <TableFooter total={total} itemCount={templates.length} pageNum={currentPage} pageSize={state.pageSize} pageTotal={pageTotal} loading={loading} onPage={(pageNum) => setState((current) => ({ ...current, pageNum }))} onPageSize={(pageSize) => setState((current) => ({ ...current, pageNum: 0, pageSize }))} />
      </ListShell>
      {dialog === "create" ? <TemplateDialog busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitTemplate} /> : null}
    </section>
  );
}

export function ApplicationEngines({
  canManageEngines,
}: {
  canManageEngines: boolean;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [state, setState] = useState<ListState>({ pageNum: 0, pageSize: defaultPageSize, keyword: "" });
  const [engineTypes, setEngineTypes] = useState<ApplicationEngineType[]>([]);
  const [engines, setEngines] = useState<EngineInstanceSummary[]>([]);
  const [engineTypeFilter, setEngineTypeFilter] = useState("");
  const [healthFilter, setHealthFilter] = useState<EngineHealthStatus | "">("");
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"engine" | null>(null);
  const [editingEngine, setEditingEngine] = useState<EngineInstance | null>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [busy, setBusy] = useState(false);
  const [togglingEngineId, setTogglingEngineId] = useState<string | null>(null);
  const [refreshingObjectInfoID, setRefreshingObjectInfoID] = useState<string | null>(null);
  const [objectInfoEngine, setObjectInfoEngine] = useState<EngineInstanceSummary | null>(null);
  const [objectInfo, setObjectInfo] = useState<ComfyUIEngineObjectInfo | null>(null);
  const [objectInfoLoading, setObjectInfoLoading] = useState(false);
  const [objectInfoError, setObjectInfoError] = useState<unknown>(null);
  const pageTotal = Math.max(1, Math.ceil(total / state.pageSize));
  const currentPage = Math.min(state.pageNum, pageTotal - 1);

  async function load(nextPageNum = state.pageNum) {
    setLoading(true);
    setError(null);
    try {
      const [typeResp, engineResp] = await Promise.all([
        list_application_engine_types({ page_num: 0, page_size: 100 }),
        list_engine_instances({
          page_num: nextPageNum,
          page_size: state.pageSize,
          keyword: state.keyword || undefined,
          application_engine_type_id: engineTypeFilter || undefined,
          health_status: healthFilter || undefined
        })
      ]);
      setEngineTypes(typeResp.items || []);
      setEngines(engineResp.items || []);
      setTotal(engineResp.total ?? engineResp.items?.length ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [state.pageNum, state.pageSize, engineTypeFilter, healthFilter]);

  async function submitEngine(body: EngineInstanceCreateRequest | EngineInstanceUpdateRequest, capability?: ProviderCapability | null) {
    setBusy(true);
    setDialogError(null);
    if (editingEngine) {
      try {
        const engine = unwrap(await update_engine_instance({ engine_instance_id: editingEngine.id }, body as EngineInstanceUpdateRequest));
        toast.success(i18nText("auto.8d547f334827", {}, "application-platform"), engine.name);
        setDialog(null);
        setEditingEngine(null);
        await load(state.pageNum);
      } catch (err) {
        setDialogError(err);
        toast.error(i18nText("auto.ed944b1a9d22", {}, "application-platform"), err);
      } finally {
        setBusy(false);
      }
      return;
    }

    if (!capability) {
      const error = new Error(i18nText("providerCapability.engineCapabilityRequired", {}, "application-platform"));
      setDialogError(error);
      setBusy(false);
      return;
    }

    let createdEngine: EngineInstance | null = null;
    try {
      createdEngine = unwrap(await create_engine_instance(body as EngineInstanceCreateRequest));
      if (isManuallySelectableProviderCapability(capability)) {
        unwrap(await create_engine_capability_binding({
          name: `${createdEngine.name} · ${capability.name}`,
          engine_instance_id: createdEngine.id,
          provider_capability_id: capability.id,
          enabled: true,
          restrictions: {},
        }));
      }
      toast.success(i18nText("providerCapability.engineCreatedAndBound", {}, "application-platform"), createdEngine.name);
      setDialog(null);
      setEditingEngine(null);
      await load(state.pageNum);
      navigate(`/applications/engines/${encodeURIComponent(createdEngine.id)}`);
    } catch (err) {
      let displayedError = err;
      if (createdEngine && isManuallySelectableProviderCapability(capability)) {
        try {
          unwrap(await delete_engine_instance({ engine_instance_id: createdEngine.id }));
        } catch (rollbackError) {
          displayedError = new Error(i18nText("providerCapability.bindingFailedRollbackFailed", {
            bindingError: errorText(err),
            rollbackError: errorText(rollbackError),
          }, "application-platform"));
        }
      }
      setDialogError(displayedError);
      toast.error(i18nText("providerCapability.engineCreateAndBindFailed", {}, "application-platform"), displayedError);
    } finally {
      setBusy(false);
    }
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      await confirm.onConfirm();
      setConfirm(null);
      await load(state.pageNum);
    } catch (err) {
      toast.error(confirm.title, err);
    } finally {
      setBusy(false);
    }
  }

  async function toggleEngine(engine: EngineInstanceSummary) {
    setTogglingEngineId(engine.id);
    try {
      const detail = unwrap(await get_engine_instance({ engine_instance_id: engine.id }));
      const updated = unwrap(await update_engine_instance(
        { engine_instance_id: engine.id },
        { enabled: !engine.enabled, resource_version: detail.resource_version }
      ));
      toast.success(engine.enabled ? i18nText("auto.ae47714ba098", {}, "application-platform") : i18nText("auto.701f0d274613", {}, "application-platform"), updated.name);
      await load(state.pageNum);
    } catch (err) {
      toast.error(engine.enabled ? i18nText("auto.d0d0b7105f73", {}, "application-platform") : i18nText("auto.1684d17d29b8", {}, "application-platform"), err);
    } finally {
      setTogglingEngineId(null);
    }
  }

  async function editEngine(engine: EngineInstanceSummary) {
    setDialogError(null);
    try {
      setEditingEngine(unwrap(await get_engine_instance({ engine_instance_id: engine.id })));
      setDialog("engine");
    } catch (err) {
      toast.error(i18nText("auto.64e003bf9263", {}, "application-platform"), err);
    }
  }

  async function checkEngineHealth(engine: EngineInstanceSummary) {
    try {
      const result = unwrap(await check_engine_instance_health({ engine_instance_id: engine.id }));
      toast.success(i18nText("auto.f76ee4c9fb7b", {}, "application-platform"), `${result.health_status}${result.failure_summary ? ` / ${result.failure_summary}` : ""}`);
      await load(state.pageNum);
    } catch (err) {
      toast.error(i18nText("auto.4c5c18e5960d", {}, "application-platform"), err);
    }
  }

  async function viewObjectInfo(engine: EngineInstanceSummary) {
    setObjectInfoEngine(engine);
    setObjectInfo(null);
    setObjectInfoError(null);
    setObjectInfoLoading(true);
    try {
      setObjectInfo(unwrap(await get_engine_instance_object_info({ engine_instance_id: engine.id })));
    } catch (err) {
      setObjectInfoError(err);
    } finally {
      setObjectInfoLoading(false);
    }
  }

  async function refreshObjectInfo(engine: EngineInstanceSummary) {
    setRefreshingObjectInfoID(engine.id);
    try {
      const result = unwrap(await refresh_engine_instance_object_info({ engine_instance_id: engine.id }));
      toast.success(i18nText("auto.714e0129e795", {}, "application-platform"), result.refreshed_at ? formatDateTime(result.refreshed_at) : engine.name);
      await load(state.pageNum);
      if (objectInfoEngine?.id === engine.id) await viewObjectInfo(engine);
    } catch (err) {
      toast.error(i18nText("auto.f41543729181", {}, "application-platform"), err);
    } finally {
      setRefreshingObjectInfoID(null);
    }
  }

  function confirmDeleteEngine(engine: EngineInstanceSummary) {
    setConfirm({
      title: i18nText("auto.8664a289fbd2", {}, "application-platform"),
      description: i18nText("auto.af62e807150b", {
        value0: engine.name
      }, "application-platform"),
      label: i18nText("auto.90cc2c53d39d", {}, "application-platform"),
      onConfirm: async () => {
        await delete_engine_instance({ engine_instance_id: engine.id });
        toast.success(i18nText("auto.7a26b731c0e7", {}, "application-platform"), engine.name);
      }
    });
  }

  async function copyEngineID(engine: EngineInstanceSummary) {
    try {
      await navigator.clipboard.writeText(engine.id);
      toast.success(i18nText("engine.copiedId", {}, "common"), engine.id);
    } catch (err) {
      toast.error(i18nText("engine.copyIdFailed", {}, "common"), err);
    }
  }

  const engineTypeLabels = useMemo(
    () => new Map(engineTypes.map((type) => [type.id, type.name])),
    [engineTypes],
  );
  const engineColumns: DataTableColumn<EngineInstanceSummary>[] = [
    {
      id: "name",
      header: i18nText("engine.name", {}, "common"),
      width: "minmax(240px, 1.8fr)",
      render: (engine) => (
        <span className="block min-w-0">
          <span className="flex min-w-0 items-center gap-1">
            <strong className="truncate">{engine.name}</strong>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="size-6 shrink-0 text-muted-foreground"
                  variant="ghost"
                  size="icon-sm"
                  type="button"
                  aria-label={i18nText("engine.copyId", { name: engine.name }, "common")}
                  onClick={(event) => {
                    event.stopPropagation();
                    void copyEngineID(engine);
                  }}
                >
                  <Copy size={13} />
                </Button>
              </TooltipTrigger>
              <TooltipContent><span className="font-mono">{engine.id}</span></TooltipContent>
            </Tooltip>
          </span>
          {engine.description ? <small className="block truncate text-muted-foreground">{engine.description}</small> : null}
        </span>
      ),
    },
    {
      id: "endpoint",
      header: i18nText("engine.endpoint", {}, "common"),
      width: "minmax(240px, 1.6fr)",
      render: (engine) => <span className={styles.codeValue} title={engine.base_url}>{engine.base_url}</span>,
    },
    {
      id: "type",
      header: i18nText("engine.type", {}, "common"),
      width: "minmax(150px, 1fr)",
      render: (engine) => <span title={engine.application_engine_type_id}>{engineTypeLabels.get(engine.application_engine_type_id) || engine.application_engine_type_id}</span>,
    },
    {
      id: "enabled",
      header: i18nText("engine.enabled", {}, "common"),
      width: "minmax(110px, .8fr)",
      render: (engine) => <StatusBadge value={engine.enabled ? "enabled" : "disabled"} />,
    },
    {
      id: "health",
      header: i18nText("engine.health", {}, "common"),
      width: "minmax(120px, .9fr)",
      render: (engine) => <StatusBadge value={engine.health_status} />,
    },
    {
      id: "catalog",
      header: i18nText("engine.catalog", {}, "common"),
      width: "minmax(140px, 1fr)",
      render: (engine) => formatEngineObjectInfoStatus(engine),
    },
    {
      id: "region",
      header: i18nText("engine.region", {}, "common"),
      width: "minmax(120px, .8fr)",
      render: (engine) => engine.region || "-",
    },
  ];

  function engineRowActions(engine: EngineInstanceSummary): RowAction<EngineInstanceSummary>[] {
    const actions: RowAction<EngineInstanceSummary>[] = [];
    if (engine.application_engine_type_id === "comfyui") {
      actions.push({
        id: "view-object-info",
        label: i18nText("auto.ada4295dd300", {}, "application-platform"),
        disabled: !engine.object_info_available,
        onSelect: () => void viewObjectInfo(engine),
      });
      if (canManageEngines) {
        actions.push({
          id: "refresh-object-info",
          label: i18nText("auto.f08aec134721", {}, "application-platform"),
          disabled: refreshingObjectInfoID === engine.id || !engine.enabled || engine.health_status !== "online",
          onSelect: () => void refreshObjectInfo(engine),
        });
      }
    }
    if (!canManageEngines) return actions;
    actions.push({
      id: "toggle",
      label: engine.enabled ? i18nText("actions.pause", {}, "application-platform") : i18nText("actions.enable", {}, "application-platform"),
      disabled: togglingEngineId === engine.id,
      onSelect: () => void toggleEngine(engine),
    });
    actions.push({
      id: "edit",
      label: i18nText("auto.97ac5755c3e0", {}, "application-platform"),
      onSelect: () => void editEngine(engine),
    });
    actions.push({
      id: "health-check",
      label: i18nText("auto.9e1266c7f6b1", {}, "application-platform"),
      onSelect: () => void checkEngineHealth(engine),
    });
    actions.push({
      id: "delete",
      label: i18nText("auto.8664a289fbd2", {}, "application-platform"),
      variant: "danger",
      onSelect: () => confirmDeleteEngine(engine),
    });
    return actions;
  }

  return (
    <section className="application-platform-page">
      <PageHeader title={i18nText("auto.f53d7da4a0d4", {}, "application-platform")} />
      <ListPage
        aria-label={i18nText("auto.df33253e3eeb", {}, "application-platform")}
        toolbar={(
          <ListSystemToolbar
            search={(
              <ListSearch
                value={state.keyword}
                onChange={(event) => setState((current) => ({ ...current, keyword: event.target.value }))}
                onSearch={() => {
                  if (state.pageNum === 0) void load(0);
                  else setState((current) => ({ ...current, pageNum: 0 }));
                }}
                placeholder={i18nText("auto.0a2e4e9c831a", {}, "application-platform")}
                aria-label={i18nText("auto.2e1a3a5cec02", {}, "application-platform")}
              />
            )}
            filters={(
              <ListFilterBar>
                <ListSystemSelectFilter
                  label={i18nText("auto.81cfd1d7322b", {}, "application-platform")}
                  value={engineTypeFilter || "__all"}
                  onValueChange={(value) => { setEngineTypeFilter(value === "__all" ? "" : value); setState((current) => ({ ...current, pageNum: 0 })); }}
                  options={[["__all", i18nText("auto.59df81775fae", {}, "application-platform")], ...engineTypes.map((type) => [type.id, type.name] as const)]}
                />
                <ListSystemSelectFilter
                  label={i18nText("auto.b0df22db69e5", {}, "application-platform")}
                  value={healthFilter || "__all"}
                  onValueChange={(value) => { setHealthFilter(value === "__all" ? "" : value as EngineHealthStatus); setState((current) => ({ ...current, pageNum: 0 })); }}
                  options={[["__all", i18nText("auto.f76641e8a0b6", {}, "application-platform")], ...healthStatuses.map((status) => [status, getStatusLabel(status)] as const)]}
                />
              </ListFilterBar>
            )}
            utilityActions={(
              <IconButton
                size="table"
                label={i18nText("auto.ffe48f706663", {}, "application-platform")}
                disabled={loading}
                onClick={() => void load(currentPage)}
              >
                <RefreshCw className={loading ? "animate-spin" : ""} />
              </IconButton>
            )}
            primaryActions={canManageEngines ? (
              <Button size="table" type="button" onClick={() => { setEditingEngine(null); setDialogError(null); setDialog("engine"); }}>
                <Plus />{i18nText("auto.bac2ba7d163b", {}, "application-platform")}
              </Button>
            ) : undefined}
          />
        )}
        pagination={(
          <ListSystemPagination
            pagination={{ page: currentPage, pageSize: state.pageSize as 20 | 50 | 100, total }}
            itemCount={engines.length}
            loading={loading}
            pageSizeOptions={applicationPageSizeOptions}
            onPageChange={(pageNum) => setState((current) => ({ ...current, pageNum }))}
            onPageSizeChange={(pageSize) => setState((current) => ({ ...current, pageNum: 0, pageSize }))}
          />
        )}
      >
        <DataTable
          aria-label={i18nText("auto.df33253e3eeb", {}, "application-platform")}
          rows={engines}
          columns={engineColumns}
          getRowId={(engine) => engine.id}
          getRowLabel={(engine) => engine.name}
          rowActions={engineRowActions}
          rowActionVisibleCount={1}
          onRowClick={(engine) => navigate(`/applications/engines/${encodeURIComponent(engine.id)}`, { state: { engine } })}
          loading={loading}
          busy={loading}
          emptyState={<ListEmptyState title={i18nText("engine.empty", {}, "common")} />}
          errorState={error ? <ListErrorState title={i18nText("auto.9b671d99ec6b", {}, "application-platform")} message={getLocalizedErrorMessage(error)} onRetry={() => void load(currentPage)} /> : undefined}
          minWidth={1280}
        />
      </ListPage>
      {dialog === "engine" ? <EngineDialog engine={editingEngine} engineTypes={engineTypes} busy={busy} error={dialogError} onCancel={() => { setDialog(null); setEditingEngine(null); }} onSubmit={submitEngine} /> : null}
      {confirm ? <ConfirmDialog title={confirm.title} description={confirm.description} confirmLabel={confirm.label} tone="danger" busy={busy} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
      {objectInfoEngine ? <ObjectInfoDialog engine={objectInfoEngine} value={objectInfo} loading={objectInfoLoading} error={objectInfoError} onClose={() => setObjectInfoEngine(null)} /> : null}
    </section>
  );
}

export function ApplicationEngineDetail({
  canManageBindings,
  canReadCapabilities,
}: {
  canManageBindings: boolean;
  canReadCapabilities: boolean;
}) {
  const { engineId = "" } = useParams();
  const navigate = useNavigate();
  const engineQuery = useQuery({
    queryKey: ["application-engine", engineId],
    queryFn: async () => unwrap(await get_engine_instance({ engine_instance_id: engineId })),
    enabled: Boolean(engineId),
  });
  const bindingsQuery = useQuery({
    queryKey: ["application-engine-bindings", engineId],
    queryFn: async () => (await list_engine_capability_bindings({ page_num: 0, page_size: 100, engine_instance_id: engineId })).items || [],
    enabled: Boolean(engineId) && canManageBindings,
  });
  const engine = engineQuery.data;
  const bindings = bindingsQuery.data || [];
  const defaultBinding = useMemo(() => bindings.find((binding) => binding.enabled && binding.effective_status === "available") || bindings.find((binding) => binding.enabled) || bindings[0] || null, [bindings]);
  const [selectedBindingID, setSelectedBindingID] = useState("");
  const selectedBinding = bindings.find((binding) => binding.id === selectedBindingID) || defaultBinding;
  const capabilityQuery = useQuery({
    queryKey: ["engine-provider-capability", selectedBinding?.provider_capability_id],
    queryFn: async () => unwrap(await get_provider_capability({ provider_capability_id: selectedBinding!.provider_capability_id })),
    enabled: Boolean(selectedBinding) && canReadCapabilities,
  });

  const actions = useMemo(() => (
    <div className="page-actions">
      <Button variant="outline" type="button" onClick={() => navigate("/applications/engines")}><ChevronLeft />{i18nText("engineDetail.back", {}, "application-platform")}</Button>
      <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label={i18nText("engineDetail.refreshBindings", {}, "application-platform")} disabled={engineQuery.isFetching || bindingsQuery.isFetching || capabilityQuery.isFetching} onClick={() => { void engineQuery.refetch(); void bindingsQuery.refetch(); void capabilityQuery.refetch(); }}><RefreshCw className={engineQuery.isFetching || bindingsQuery.isFetching || capabilityQuery.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>{i18nText("engineDetail.refreshBindings", {}, "application-platform")}</TooltipContent></Tooltip>
    </div>
  ), [bindingsQuery.isFetching, capabilityQuery.isFetching, engineQuery.isFetching, navigate]);

  return (
    <section className="application-platform-page">
      <PageHeader title={i18nText("engineDetail.title", {}, "application-platform")} actions={actions} />
      <ApiErrorView error={engineQuery.error} title={i18nText("engineDetail.loadFailed", {}, "application-platform")} />
      {engineQuery.isLoading ? <div className="task-detail-loading">{i18nText("auto.230bc44b5e70", {}, "application-platform")}</div> : null}
      {engine ? <div className="provider-capability-detail-layout engine-detail-layout" aria-busy={engineQuery.isFetching || bindingsQuery.isFetching || capabilityQuery.isFetching}>
        <aside className={cn("provider-capability-detail-sidebar", styles.engineDetailSidebar)}>
          <h2>{engine.name}</h2>
          {engine.description ? <p>{engine.description}</p> : null}
          <dl>
            <EngineDetailField label="ID" value={engine.id} />
            <EngineDetailField label={i18nText("auto.073d368bea8d", {}, "application-platform")} value={engine.application_engine_type_id} />
            <EngineDetailField label="Base URL" value={engine.base_url} />
            <EngineDetailField label={i18nText("auto.d986cd160e87", {}, "application-platform")} value={engine.auth_type} />
            <EngineDetailField label={i18nText("auto.b0a8daba70af", {}, "application-platform")} value={<StatusBadge value={engine.enabled ? "enabled" : "disabled"} />} />
            <EngineDetailField label={i18nText("auto.b0df22db69e5", {}, "application-platform")} value={<StatusBadge value={engine.health_status} />} />
            <EngineDetailField label={i18nText("auto.64a54473170a", {}, "application-platform")} value={engine.region || "-"} />
            <EngineDetailField label={i18nText("engineDetail.maxConcurrency", {}, "application-platform")} value={engine.max_concurrency ?? "-"} />
            <EngineDetailField label={i18nText("engineDetail.requestTimeout", {}, "application-platform")} value={engine.request_timeout_seconds ? `${engine.request_timeout_seconds}s` : "-"} />
            <EngineDetailField label={i18nText("engineDetail.taskTimeout", {}, "application-platform")} value={engine.task_timeout_seconds ? `${engine.task_timeout_seconds}s` : "-"} />
            <EngineDetailField label={i18nText("engineDetail.lastHealthCheck", {}, "application-platform")} value={formatDateTime(engine.last_health_check_at || "")} />
            <EngineDetailField label={i18nText("engineDetail.createdAt", {}, "application-platform")} value={formatDateTime(engine.created_at)} />
            <EngineDetailField label={i18nText("engineDetail.updatedAt", {}, "application-platform")} value={formatDateTime(engine.updated_at)} />
          </dl>
          {engine.unhealthy_reason ? <div className="provider-capability-unavailable"><strong>{engine.health_status}</strong><p>{engine.unhealthy_reason}</p></div> : null}
        </aside>
        <main className={cn("provider-capability-detail-main", styles.engineCapabilityDetailMain)}>
          <ApiErrorView error={bindingsQuery.error} title={i18nText("auto.05c9b721deb1", {}, "application-platform")} />
          <ApiErrorView error={capabilityQuery.error} title={i18nText("engineDetail.capabilityLoadFailed", {}, "application-platform")} />
          {!canManageBindings ? <Panel className="task-detail-empty">{i18nText("engineDetail.bindingsUnavailable", {}, "application-platform")}</Panel> : null}
          {canManageBindings && bindingsQuery.isLoading ? <Panel className="task-detail-empty">{i18nText("auto.230bc44b5e70", {}, "application-platform")}</Panel> : null}
          {canManageBindings && !bindingsQuery.isLoading && bindings.length === 0 ? <Panel className="task-detail-empty">{i18nText("engineDetail.noBindings", {}, "application-platform")}</Panel> : null}
          {bindings.length > 1 ? <div className={styles.engineCapabilitySwitcher}><Label>{i18nText("engineDetail.bindings", {}, "application-platform")}</Label><Select value={selectedBinding?.id || ""} onValueChange={setSelectedBindingID}><SelectTrigger aria-label={i18nText("engineDetail.bindings", {}, "application-platform")}><SelectValue /></SelectTrigger><SelectContent>{bindings.map((binding) => <SelectItem key={binding.id} value={binding.id}>{binding.name}</SelectItem>)}</SelectContent></Select></div> : null}
          {capabilityQuery.isLoading ? <Panel className="task-detail-empty">{i18nText("auto.d8212cd1bb4a", {}, "application-platform")}</Panel> : null}
          {capabilityQuery.data ? <ProviderCapabilityDetailPanel capability={capabilityQuery.data} /> : null}
        </main>
      </div> : null}
    </section>
  );
}

function ObjectInfoDialog({
  engine,
  value,
  loading,
  error,
  onClose,
}: {
  engine: EngineInstanceSummary;
  value: ComfyUIEngineObjectInfo | null;
  loading: boolean;
  error: unknown;
  onClose: () => void;
}) {
  const raw = useMemo(() => value ? JSON.stringify(value.object_info, null, 2) : "", [value]);
  return (
    <Dialog open onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className={styles.objectInfoDialog}>
        <DialogHeader><DialogTitle>object_info / {engine.name}</DialogTitle></DialogHeader>
        {value ? <div className={styles.objectInfoMeta}>
          <span>ComfyUI {value.comfyui_version || "-"}</span>
          <span>{value.refreshed_at ? formatDateTime(value.refreshed_at) : "-"}</span>
          <StatusBadge value={value.stale ? "stale" : "available"} />
          <span>{Object.keys(value.object_info).length}{i18nText("auto.6c781b9d3315", {}, "application-platform")}</span>
        </div> : null}
        {loading ? <LoadingState>{i18nText("auto.6b52c38255e1", {}, "application-platform")}</LoadingState> : null}
        <ApiErrorView error={error} title={i18nText("auto.c67c35f4c0fb", {}, "application-platform")} />
        {value ? <pre className={styles.objectInfoRaw}>{raw}</pre> : null}
        <DialogFooter><Button type="button" variant="outline" onClick={onClose}>{i18nText("auto.316a0182da9a", {}, "application-platform")}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ApplicationTemplateDetail() {
  const { templateId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [template, setTemplate] = useState<ApplicationTemplate | null>(null);
  const [versions, setVersions] = useState<LocalTemplateVersion[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"version" | "application" | null>(null);
  const [selectedVersion, setSelectedVersion] = useState<LocalTemplateVersion | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>(null);

  async function load() {
    if (!templateId) return;
    setLoading(true);
    setError(null);
    try {
      const [templateResp, versionResp] = await Promise.all([
        get_application_template({ application_template_id: templateId }),
        list_application_template_versions({ application_template_id: templateId, page_num: 0, page_size: 50, sort_field: "created_at", sort_order: "desc" })
      ]);
      setTemplate(unwrap(templateResp));
      setVersions((versionResp.items || []).map(asTemplateVersion));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [templateId]);

  async function publishVersion(version: LocalTemplateVersion) {
    try {
      const published = asTemplateVersion(unwrap(await publish_application_template_version({ application_template_version_id: version.id })));
      toast.success(i18nText("auto.fb1ac3d5bb78", {}, "application-platform"), `v${published.version}`);
      await load();
    } catch (err) {
      toast.error(i18nText("auto.560c20a6f25e", {}, "application-platform"), err);
    }
  }

  async function submitVersion(body: LocalTemplateVersionCreateBody) {
    if (!template) return;
    setBusy(true);
    setDialogError(null);
    try {
      const version = asTemplateVersion(unwrap(await create_application_template_version({ application_template_id: template.id }, body)));
      toast.success(i18nText("auto.debb938faf15", {}, "application-platform"), `v${version.version}`);
      setDialog(null);
      await load();
    } catch (err) {
      setDialogError(err);
      toast.error(i18nText("auto.72b3ee19ce6b", {}, "application-platform"), err);
    } finally {
      setBusy(false);
    }
  }

  async function submitApplication(body: TemplateApplicationCreateBody) {
    if (!template || !selectedVersion) return;
    setBusy(true);
    setDialogError(null);
    try {
      const app = unwrap(await create_application({
        name: body.name,
        description: body.description || undefined,
        capability_definition_id: template.capability_definition_id,
        visibility: body.visibility,
        run_enabled: body.run_enabled,
        canvas_enabled: body.canvas_enabled,
        copy_enabled: body.copy_enabled,
        preset_enabled: body.preset_enabled
      }));
      const version = asApplicationVersion(unwrap(await create_application_version({ application_id: app.id }, {
        semantic_version: body.semantic_version,
        application_template_version_id: selectedVersion.id,
        input_schema: body.input_schema,
        output_schema: body.output_schema,
        parameter_policies: body.parameter_policies
      })));
      const published = asApplicationVersion(unwrap(await publish_application_version({ application_version_id: version.id })));
      toast.success(i18nText("auto.e2ebe1aa4a14", {}, "application-platform"), `${app.name} ${published.semantic_version}`);
      setDialog(null);
      navigate("/applications/apps");
    } catch (err) {
      setDialogError(err);
      toast.error(i18nText("auto.2e266501e7c8", {}, "application-platform"), err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="application-platform-page">
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button className="task-detail-back" type="button" onClick={() => navigate("/applications/templates")}><ChevronLeft size={17} />{i18nText("auto.e859514a446e", {}, "application-platform")}</button>
          <span>/</span><span>{i18nText("auto.b84421c58d73", {}, "application-platform")}</span><span>/</span><strong>{template?.name || templateId}</strong>
        </div>
        <button className="button" type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={16} />{i18nText("auto.38cef4e8e218", {}, "application-platform")}</button>
      </div>
      <ApiErrorView error={error} title={i18nText("auto.da06b396d3af", {}, "application-platform")} />
      {loading && !template ? <Panel className="task-detail-empty">{i18nText("auto.f31a21b23224", {}, "application-platform")}</Panel> : null}
      {template ? (
        <div className="task-detail-layout" aria-busy={loading}>
          <Panel as="aside" className="task-detail-control">
            <section>
              <h2>{i18nText("auto.f812288aeb67", {}, "application-platform")}</h2>
              <div className="task-control-list">
                <Detail label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} value={template.name} />
                <Detail label={i18nText("auto.bab6803047cb", {}, "application-platform")} value={template.id} />
                <Detail label={i18nText("auto.20619a44e7f7", {}, "application-platform")} value={template.capability_definition_id} />
                <Detail label={i18nText("auto.0849562a58c2", {}, "application-platform")} value={template.capability_source_type} />
                <Detail label={i18nText("auto.cb04b29ad55f", {}, "application-platform")} value={template.current_version_id || "-"} />
                <Detail label={i18nText("auto.044c61d5106c", {}, "application-platform")} value={formatDateTime(template.created_at)} />
                <Detail label={i18nText("auto.6014e6470ec8", {}, "application-platform")} value={formatDateTime(template.updated_at)} />
              </div>
            </section>
          </Panel>
          <main className="task-detail-main">
            <section className="task-detail-section">
              <div className="task-detail-section-title">
                <h2>{i18nText("auto.7ae9c1afc100", {}, "application-platform")}</h2>
                <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog("version"); }}><Plus size={16} />{i18nText("auto.9f85ffcebe3b", {}, "application-platform")}</button>
              </div>
              <TemplateVersionTable
                versions={versions}
                onPublish={publishVersion}
                onCreateApp={(version) => { setSelectedVersion(version); setDialogError(null); setDialog("application"); }}
              />
            </section>
          </main>
        </div>
      ) : !loading ? <Panel className="task-detail-empty">{i18nText("auto.81ae26cd63ae", {}, "application-platform")}</Panel> : null}
      {dialog === "version" && template ? <TemplateVersionDialog template={template} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitVersion} /> : null}
      {dialog === "application" && selectedVersion && template ? <TemplateApplicationDialog template={template} version={selectedVersion} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitApplication} /> : null}
    </section>
  );
}

function TemplateTable({ templates, onOpen }: { templates: ApplicationTemplate[]; onOpen: (template: ApplicationTemplate) => void }) {
  return (
    <div className={cn(styles.dataTable, styles.platformTable)} aria-label={i18nText("auto.cc2947cac264", {}, "application-platform")}>
      <div className={cn(styles.headerRow, styles.domainRow, styles.templateRow)}><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.11885009a3bf", {}, "application-platform")}</span><span>{i18nText("auto.20619a44e7f7", {}, "application-platform")}</span><span>{i18nText("auto.0849562a58c2", {}, "application-platform")}</span><span>{i18nText("auto.cb04b29ad55f", {}, "application-platform")}</span><span>{i18nText("auto.6014e6470ec8", {}, "application-platform")}</span><span>{i18nText("auto.e8b7bc8c1430", {}, "application-platform")}</span></div>
      {templates.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.10c6063a00b9", {}, "application-platform")}</EmptyState> : templates.map((template, index) => (
        <div className={cn(styles.dataRow, styles.domainRow, styles.templateRow, styles.interactiveRow)} key={template.id} onClick={() => onOpen(template)} role="button" tabIndex={0}>
          <span className={styles.sequenceCell}>{index + 1}</span>
          <span><strong>{template.name}</strong><small>{template.id}</small></span>
          <span>{template.capability_definition_id}</span>
          <span><StatusBadge value={template.capability_source_type} /></span>
          <span>{template.current_version_id || "-"}</span>
          <span>{formatDateTime(template.updated_at)}</span>
          <span className={styles.actionCell}><button className="icon-button" type="button" title={i18nText("auto.7d90d85a69dc", {}, "application-platform")} aria-label={i18nText("auto.7d90d85a69dc", {}, "application-platform")}><FileCode2 size={15} /></button></span>
        </div>
      ))}
    </div>
  );
}

function ApplicationDetailPanel({ application, versions, runs, loading, onRefresh, onEdit, onNewVersion, onRun }: {
  application: Application;
  versions: LocalApplicationVersion[];
  runs: LocalApplicationRun[];
  loading: boolean;
  onRefresh: () => void;
  onEdit: () => void;
  onNewVersion: () => void;
  onRun: () => void;
}) {
  return (
    <section className={styles.detailPanel} aria-busy={loading}>
      <div className={styles.detailTitle}>
        <h2>{i18nText("auto.2380d41867d1", {}, "application-platform")}{application.name}</h2>
        <div className={styles.detailActions}>
          <Button className={styles.toolbarButton} variant="outline" type="button" onClick={onRefresh}><RefreshCw size={16} />{i18nText("auto.d96bf4766fa4", {}, "application-platform")}</Button>
          <Button className={styles.toolbarButton} variant="outline" type="button" onClick={onNewVersion}><Plus size={16} />{i18nText("auto.9f85ffcebe3b", {}, "application-platform")}</Button>
          <Button className={styles.toolbarButton} variant="outline" type="button" disabled={!application.current_version_id || !application.run_enabled} onClick={onRun}><Play size={16} />{i18nText("auto.0292263d334a", {}, "application-platform")}</Button>
          <Button className={styles.toolbarButton} type="button" onClick={onEdit}><Boxes size={16} />{i18nText("auto.c048850be2ae", {}, "application-platform")}</Button>
        </div>
      </div>
      <div className={styles.detailGrid}>
        <div className={styles.readonlyCard}>
          <InfoStrip className={styles.infoStrip} items={[
            [i18nText("auto.20619a44e7f7", {}, "application-platform"), application.capability_definition_id],
            [i18nText("auto.f2db1ff21a81", {}, "application-platform"), application.visibility],
            [i18nText("auto.cb04b29ad55f", {}, "application-platform"), application.current_version_id || "-"],
            [i18nText("auto.da963a461445", {}, "application-platform"), application.run_enabled ? "enabled" : "disabled"],
            [i18nText("auto.6a86bd8b9925", {}, "application-platform"), application.canvas_enabled ? "enabled" : "disabled"]
          ]} />
        </div>
      </div>
      <ApplicationVersionTable versions={versions} />
      <ApplicationRunList runs={runs} />
    </section>
  );
}

function EngineBindingPanel({ engine, bindings, loading, onSelect, onRefresh, onCreate, onEdit, onDelete }: {
  engine: EngineInstanceSummary;
  bindings: EngineCapabilityBinding[];
  loading: boolean;
  onSelect?: (binding: EngineCapabilityBinding) => void;
  onRefresh: () => void;
  onCreate: () => void;
  onEdit?: (binding: EngineCapabilityBinding) => void;
  onDelete?: (binding: EngineCapabilityBinding) => void;
}) {
  return (
    <section className={cn("task-detail-section", styles.applicationDetailPanel)} aria-busy={loading}>
      <div className="task-detail-section-title">
        <h2>{i18nText("auto.766075b559af", {}, "application-platform")}{engine.name}</h2>
        <div className="page-actions">
          <button className="button" type="button" onClick={onRefresh}><RefreshCw size={16} />{i18nText("auto.d3fc5f72dfd7", {}, "application-platform")}</button>
          {engine.application_engine_type_id !== "comfyui" ? <button className="button primary" type="button" onClick={onCreate}><Link2 size={16} />{i18nText("auto.97f2a898bca8", {}, "application-platform")}</button> : null}
        </div>
      </div>
      <div className={cn(styles.dataTable, styles.platformTable)}>
        <div className={cn(styles.headerRow, styles.domainRow, styles.bindingRow)}><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.c480d5d836dc", {}, "application-platform")}</span><span>{i18nText("auto.245cb3737921", {}, "application-platform")}</span><span>{i18nText("auto.36828815c2b5", {}, "application-platform")}</span><span>{i18nText("auto.b0a8daba70af", {}, "application-platform")}</span><span>{i18nText("auto.87825ace411f", {}, "application-platform")}</span><span>{i18nText("auto.6014e6470ec8", {}, "application-platform")}</span><span>{i18nText("auto.e8b7bc8c1430", {}, "application-platform")}</span></div>
        {bindings.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.84b85d75c1e9", {}, "application-platform")}</EmptyState> : bindings.map((binding, index) => (
          <div className={cn(styles.dataRow, styles.domainRow, styles.bindingRow)} key={binding.id} role={onSelect ? "button" : undefined} tabIndex={onSelect ? 0 : undefined} onClick={() => onSelect?.(binding)} onKeyDown={(event) => { if (onSelect && (event.key === "Enter" || event.key === " ")) { event.preventDefault(); onSelect(binding); } }}>
            <span className={styles.sequenceCell}>{index + 1}</span>
            <span><strong>{binding.name}</strong><small>{binding.id}</small></span>
            <span>{binding.provider_capability_id}</span>
            <span>{binding.provider_capability_revision}</span>
            <span><StatusBadge value={binding.enabled ? "enabled" : "disabled"} /></span>
            <span><StatusBadge value={binding.effective_status} /></span>
            <span>{formatDateTime(binding.updated_at)}</span>
            <span className={styles.actionCell}>
              {canMutateEngineCapabilityBinding(binding) && onEdit && onDelete ? <>
                <button className="icon-button" type="button" title={i18nText("auto.122abafa6d06", {}, "application-platform")} aria-label={i18nText("auto.122abafa6d06", {}, "application-platform")} onClick={(event) => { event.stopPropagation(); onEdit(binding); }}><ServerCog size={15} /></button>
                <button className="icon-button danger" type="button" title={i18nText("auto.fa286dc258c4", {}, "application-platform")} aria-label={i18nText("auto.fa286dc258c4", {}, "application-platform")} onClick={(event) => { event.stopPropagation(); onDelete(binding); }}><Trash2 size={15} /></button>
              </> : <StatusBadge value="system_managed" />}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ApplicationVersionTable({ versions }: { versions: LocalApplicationVersion[] }) {
  return (
    <div className={styles.dataTable}>
      <div className={cn(styles.headerRow, styles.recordRow)}><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.168d3959a694", {}, "application-platform")}</span><span>{i18nText("auto.39cbe62d4fe5", {}, "application-platform")}</span><span>{i18nText("auto.7ae9c1afc100", {}, "application-platform")}</span><span>{i18nText("auto.a45464ce76a2", {}, "application-platform")}</span><span>{i18nText("auto.6014e6470ec8", {}, "application-platform")}</span></div>
      {versions.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.002ebefd51ee", {}, "application-platform")}</EmptyState> : versions.map((version, index) => (
        <div className={cn(styles.dataRow, styles.recordRow)} key={version.id}>
          <span className={styles.sequenceCell}>{index + 1}</span>
          <span className={cn(styles.identity, styles.codeValue)}><strong>{version.semantic_version}</strong><small>{version.id}</small></span>
          <span><StatusBadge value={version.status} /></span>
          <span className={styles.codeValue}>{version.application_template_version_id}</span>
          <span>{formatDateTime(version.published_at || "")}</span>
          <span>{formatDateTime(version.updated_at)}</span>
        </div>
      ))}
    </div>
  );
}

function ApplicationRunList({ runs }: { runs: LocalApplicationRun[] }) {
  const navigate = useNavigate();
  return (
    <div className={styles.dataTable}>
      <div className={cn(styles.headerRow, styles.recordRow)}><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.da963a461445", {}, "application-platform")}</span><span>AtomicTask</span><span>{i18nText("auto.cb7ec3573cd5", {}, "application-platform")}</span><span>{i18nText("auto.15bc6d47d6d8", {}, "application-platform")}</span><span>{i18nText("auto.aac98cb12b51", {}, "application-platform")}</span><span>{i18nText("auto.23e790e91c40", {}, "application-platform")}</span></div>
      {runs.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.6edec5a382e1", {}, "application-platform")}</EmptyState> : runs.map((run, index) => {
        const artifacts = run.artifacts ?? [];
        return (
        <div className={cn(styles.dataRow, styles.recordRow, styles.interactiveRow)} key={run.id} role="button" tabIndex={0} onClick={() => navigate(`/applications/runs/${encodeURIComponent(run.id)}`)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/applications/runs/${encodeURIComponent(run.id)}`); } }}>
          <span className={styles.sequenceCell}>{index + 1}</span>
          <span className={cn(styles.identity, styles.codeValue)}><strong>{run.id}</strong><small>{formatDateTime(run.created_at)}</small></span>
          <span className={styles.codeValue}>{run.atomic_task_id || "-"}</span>
          <span><StatusBadge value={run.task_creation_status} /></span>
          <span><StatusBadge value={run.atomic_task?.status || run.task_status_projection || "-"} /></span>
          <span className={styles.codeValue}>{run.source_revision}</span>
          <span>{artifacts.length ? artifacts.map((artifact) => `${artifact.output_key}:${artifact.artifact_processing_status}/${artifact.artifact_registration_status}`).join(", ") : run.failure_summary || "-"}</span>
        </div>
        );
      })}
    </div>
  );
}

function TemplateVersionTable({ versions, onPublish, onCreateApp }: { versions: LocalTemplateVersion[]; onPublish: (version: LocalTemplateVersion) => void; onCreateApp: (version: LocalTemplateVersion) => void }) {
  return (
    <div className={cn(styles.dataTable, styles.platformTable)}>
      <div className={cn(styles.headerRow, styles.domainRow, styles.templateRow)}><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.168d3959a694", {}, "application-platform")}</span><span>{i18nText("auto.39cbe62d4fe5", {}, "application-platform")}</span><span>{i18nText("auto.0849562a58c2", {}, "application-platform")}</span><span>{i18nText("auto.9ef37aed5fef", {}, "application-platform")}</span><span>{i18nText("auto.a45464ce76a2", {}, "application-platform")}</span><span>{i18nText("auto.e8b7bc8c1430", {}, "application-platform")}</span></div>
      {versions.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.7e7218d7bd78", {}, "application-platform")}</EmptyState> : versions.map((version, index) => (
        <div className={cn(styles.dataRow, styles.domainRow, styles.templateRow)} key={version.id}>
          <span className={styles.sequenceCell}>{index + 1}</span>
          <span><strong>v{version.version}</strong><small>{version.id}</small></span>
          <span><StatusBadge value={version.status} /></span>
          <span>{version.capability_source_type}</span>
          <span>{version.provider_capability_id || version.workflow_contract_revision || "-"}</span>
          <span>{formatDateTime(version.published_at || "")}</span>
          <span className={styles.actionCell}>
            <button className="icon-button" type="button" title={i18nText("auto.3b0d18f1e1e4", {}, "application-platform")} aria-label={i18nText("auto.3b0d18f1e1e4", {}, "application-platform")} disabled={version.status === "published"} onClick={() => onPublish(version)}><Rocket size={15} /></button>
            <button className="icon-button" type="button" title={i18nText("auto.952478873bc9", {}, "application-platform")} aria-label={i18nText("auto.952478873bc9", {}, "application-platform")} disabled={version.status !== "published"} onClick={() => onCreateApp(version)}><Wand2 size={15} /></button>
          </span>
        </div>
      ))}
    </div>
  );
}

function ApplicationDialog({ application, busy, error, onCancel, onSubmit }: { application?: Application; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: ApplicationCreateRequest | ApplicationUpdateRequest) => void }) {
  const validate = useFormGuard(applicationFormSchema());
  const [name, setName] = useState(application?.name || "");
  const [description, setDescription] = useState(application?.description || "");
  const [capabilityDefinitionID, setCapabilityDefinitionID] = useState(application?.capability_definition_id || "");
  const [visibility, setVisibility] = useState<"private" | "global">(application?.visibility || "private");
  const [runEnabled, setRunEnabled] = useState(application?.run_enabled ?? true);
  const [canvasEnabled, setCanvasEnabled] = useState(application?.canvas_enabled ?? true);
  const [copyEnabled, setCopyEnabled] = useState(application?.copy_enabled ?? false);
  const [presetEnabled, setPresetEnabled] = useState(application?.preset_enabled ?? false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validate({ name, capability_definition_id: capabilityDefinitionID, visibility, run_enabled: runEnabled, canvas_enabled: canvasEnabled, copy_enabled: copyEnabled, preset_enabled: presetEnabled });
    } catch {
      return;
    }
    if (application) {
      onSubmit({ name: name.trim(), description: description.trim() || undefined, visibility, run_enabled: runEnabled, canvas_enabled: canvasEnabled, copy_enabled: copyEnabled, preset_enabled: presetEnabled, resource_version: application.resource_version });
    } else {
      onSubmit({ name: name.trim(), description: description.trim() || undefined, capability_definition_id: capabilityDefinitionID.trim(), visibility, run_enabled: runEnabled, canvas_enabled: canvasEnabled, copy_enabled: copyEnabled, preset_enabled: presetEnabled });
    }
  }

  return (
    <ModalFrame title={application ? i18nText("auto.c048850be2ae", {}, "application-platform") : i18nText("auto.54430ef5ae4f", {}, "application-platform")} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title={i18nText("auto.506ae9c58813", {}, "application-platform")}>
          <FormGrid>
            <RequiredText label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} value={name} onChange={setName} />
            {!application ? <RequiredText label={i18nText("auto.5b8b97299918", {}, "application-platform")} value={capabilityDefinitionID} onChange={setCapabilityDefinitionID} /> : null}
          </FormGrid>
        </FormSection>
        <MoreSettings configuredCount={countConfigured(
          Boolean(description.trim()),
          visibility !== "private",
          !runEnabled,
          !canvasEnabled,
          copyEnabled,
          presetEnabled
        )}>
          <FormGrid>
            <FormGridItem fullWidth><TextareaField label={i18nText("auto.6a2221395e50", {}, "application-platform")} value={description} onChange={setDescription} rows={3} /></FormGridItem>
            <FormSelectField label={i18nText("auto.f2db1ff21a81", {}, "application-platform")} value={visibility} onChange={(value) => setVisibility(value as "private" | "global")} options={[["private", getStatusLabel("private")], ["global", getStatusLabel("global")]]} />
            <CheckboxField label={i18nText("auto.f0568320601f", {}, "application-platform")} checked={runEnabled} onChange={setRunEnabled} />
            <CheckboxField label={i18nText("auto.345ef8049df7", {}, "application-platform")} checked={canvasEnabled} onChange={setCanvasEnabled} />
            <CheckboxField label={i18nText("auto.e62fc249631a", {}, "application-platform")} checked={copyEnabled} onChange={setCopyEnabled} />
            <CheckboxField label={i18nText("auto.bf218da98594", {}, "application-platform")} checked={presetEnabled} onChange={setPresetEnabled} />
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={application ? i18nText("auto.37dce1be2d04", {}, "application-platform") : i18nText("auto.e828fa8b124d", {}, "application-platform")} />
      </form>
    </ModalFrame>
  );
}

interface LocalApplicationVersion {
  id: string;
  application_id: string;
  semantic_version: string;
  application_template_version_id: string;
  status: "draft" | "published" | "retired";
  input_schema: JsonObject;
  output_schema: JsonObject;
  parameter_policies: JsonObject;
  published_at?: string | null;
  created_at: string;
  updated_at: string;
  resource_version: number;
}

type LocalApplicationVersionCreateBody = {
  semantic_version: string;
  application_template_version_id: string;
  input_schema: JsonObject;
  output_schema: JsonObject;
  parameter_policies: JsonObject;
};

function ApplicationVersionDialog({ busy, error, onCancel, onSubmit }: { busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: LocalApplicationVersionCreateBody) => void }) {
  const validate = useFormGuard(applicationVersionFormSchema());
  const [semanticVersion, setSemanticVersion] = useState("1.0.0");
  const [templateVersionID, setTemplateVersionID] = useState("");
  const [inputSchema, setInputSchema] = useState(defaultInputSchema);
  const [outputSchema, setOutputSchema] = useState(defaultOutputSchema);
  const [policies, setPolicies] = useState(defaultParameterPolicies);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validate({ semantic_version: semanticVersion, application_template_version_id: templateVersionID, input_schema: inputSchema, output_schema: outputSchema, parameter_policies: policies });
    } catch {
      return;
    }
    onSubmit({
      semantic_version: semanticVersion.trim(),
      application_template_version_id: templateVersionID.trim(),
      input_schema: parseJsonObject(inputSchema, i18nText("auto.75c36848b52b", {}, "application-platform")),
      output_schema: parseJsonObject(outputSchema, i18nText("auto.5dd0179462d3", {}, "application-platform")),
      parameter_policies: parseJsonObject(policies, i18nText("auto.0016acf2a9d4", {}, "application-platform"))
    });
  }

  return (
    <ModalFrame title={i18nText("auto.85baa040e6b2", {}, "application-platform")} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title={i18nText("auto.e8ca438a8bae", {}, "application-platform")}>
          <FormGrid>
            <RequiredText label={i18nText("auto.eb850872199a", {}, "application-platform")} value={semanticVersion} onChange={setSemanticVersion} />
            <RequiredText label={i18nText("auto.906a2e8c22a5", {}, "application-platform")} value={templateVersionID} onChange={setTemplateVersionID} />
          </FormGrid>
        </FormSection>
        <FormSection title={i18nText("auto.e9cb0684b2fc", {}, "application-platform")}>
          <FormGrid>
            <FormGridItem fullWidth><JsonField label={i18nText("auto.75c36848b52b", {}, "application-platform")} value={inputSchema} onChange={setInputSchema} required /></FormGridItem>
            <FormGridItem fullWidth><JsonField label={i18nText("auto.5dd0179462d3", {}, "application-platform")} value={outputSchema} onChange={setOutputSchema} required /></FormGridItem>
            <FormGridItem fullWidth><JsonField label={i18nText("auto.0016acf2a9d4", {}, "application-platform")} value={policies} onChange={setPolicies} required /></FormGridItem>
          </FormGrid>
        </FormSection>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={i18nText("auto.e80b137c2087", {}, "application-platform")} />
      </form>
    </ModalFrame>
  );
}

function RunDialog({ application, versions, busy, error, onCancel, onCreated }: { application: Application; versions: LocalApplicationVersion[]; busy: boolean; error: unknown; onCancel: () => void; onCreated: (run: LocalApplicationRun) => void }) {
  const toast = useToast();
  const defaultVersionID = application.current_version_id || versions.find((version) => version.status === "published")?.id || versions[0]?.id || "";
  const [versionID, setVersionID] = useState(defaultVersionID);
  const [engineID, setEngineID] = useState("");
  const [selectedEngine, setSelectedEngine] = useState<EngineInstanceSummary | null>(null);
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const [formSchema, setFormSchema] = useState<LocalRuntimeFormSchema | null>(null);
  const [values, setValues] = useState<JsonObject>({});
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [localError, setLocalError] = useState<unknown>(null);
  const runtimeFieldOrder = useRef<string[]>([]);
  const runtimeFieldPlacement = useRef(new Map<string, "required" | "optional">());
  const runtimeFieldDefaults = useRef(new Map<string, RuntimeValue>());
  const runtimeVersionID = useRef(versionID);

  async function resolve(nextValues = values) {
    if (!versionID) return;
    setLoading(true);
    setLocalError(null);
    try {
      const schema = asRuntimeForm(unwrap(await resolve_application_runtime_form({ application_id: application.id }, { application_version_id: versionID, engine_instance_id: engineID || undefined, current_values: nextValues })));
      if (runtimeVersionID.current !== versionID) {
        runtimeVersionID.current = versionID;
        runtimeFieldOrder.current = [];
        runtimeFieldPlacement.current.clear();
        runtimeFieldDefaults.current.clear();
      }
      if (runtimeFieldOrder.current.length === 0) {
        runtimeFieldOrder.current = [...schema.fields]
          .sort((left, right) => Number(right.required) - Number(left.required))
          .map((field) => field.name);
      }
      schema.fields.forEach((field) => {
        if (!runtimeFieldPlacement.current.has(field.name)) {
          runtimeFieldPlacement.current.set(field.name, field.required ? "required" : "optional");
          runtimeFieldDefaults.current.set(field.name, field.value);
        }
        if (!runtimeFieldOrder.current.includes(field.name)) runtimeFieldOrder.current.push(field.name);
      });
      schema.fields.sort((left, right) => runtimeFieldOrder.current.indexOf(left.name) - runtimeFieldOrder.current.indexOf(right.name));
      setFormSchema(schema);
      const resolvedValues = { ...nextValues };
      schema.fields.forEach((field) => {
        if (resolvedValues[field.name] === undefined) resolvedValues[field.name] = field.value ?? "";
      });
      setValues(resolvedValues);
    } catch (err) {
      setLocalError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void resolve({});
  }, [versionID, engineID]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setLocalError(null);
    try {
      const run = unwrap(await create_application_run({ application_id: application.id }, { application_version_id: versionID, engine_instance_id: engineID || undefined, inputs: values, idempotency_key: createUUID() }));
      toast.success(i18nText("auto.3bdcbde5931c", {}, "application-platform"), run.id);
      onCreated(run);
      onCancel();
    } catch (err) {
      setLocalError(err);
      toast.error(i18nText("auto.f4486bb9f5ad", {}, "application-platform"), err);
    } finally {
      setSubmitting(false);
    }
  }

  const requiredRuntimeFields = formSchema?.fields.filter((field) => runtimeFieldPlacement.current.get(field.name) === "required") || [];
  const optionalRuntimeFields = formSchema?.fields.filter((field) => runtimeFieldPlacement.current.get(field.name) !== "required") || [];
  const optionalRuntimeConfiguredCount = countConfigured(
    Boolean(engineID),
    ...optionalRuntimeFields.map((field) => !runtimeValuesEqual(values[field.name], runtimeFieldDefaults.current.get(field.name)))
  );

  return (
    <ModalFrame title={i18nText("auto.31746e0236d1", {}, "application-platform")} error={error || localError} busy={busy || submitting} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title={i18nText("auto.3c736a520cd4", {}, "application-platform")}>
          <FormGrid>
            <FormGridItem fullWidth><FormSelectField label={i18nText("auto.31846a975015", {}, "application-platform")} value={versionID} onChange={(value) => { setEngineID(""); setSelectedEngine(null); setVersionID(value); }} required options={versions.map((version) => [version.id, `${version.semantic_version} / ${getStatusLabel(version.status)}`] as [string, string])} /></FormGridItem>
          </FormGrid>
        </FormSection>
        {loading ? <LoadingState variant="row">{i18nText("auto.1131b32b5536", {}, "application-platform")}</LoadingState> : null}
        {formSchema ? (
          <>
            <InfoStrip className={styles.infoStrip} items={[[i18nText("auto.0849562a58c2", {}, "application-platform"), formSchema.capability_source_type], ["Revision", formSchema.source_revision], [i18nText("auto.f8ac48fdf176", {}, "application-platform"), formSchema.compatible_engine_instance_ids.length]]} />
            {formSchema.changes.length ? <NoticeList title={i18nText("auto.d1b0c36f0c79", {}, "application-platform")} items={formSchema.changes.map((change) => `${change.field}: ${change.strategy} / ${change.reason}`)} /> : null}
            {formSchema.violations.length ? <NoticeList title={i18nText("auto.33dbc676e2d1", {}, "application-platform")} tone="danger" items={formSchema.violations.map((violation) => `${violation.field}: ${violation.message}`)} /> : null}
            {requiredRuntimeFields.length ? (
              <FormSection title={i18nText("auto.89d639efc18f", {}, "application-platform")}>
                <FormGrid>
                  {requiredRuntimeFields.map((field) => (
                    <FormGridItem key={field.name} fullWidth={isLongRuntimeField(field)}>
                      <RuntimeField field={field} value={values[field.name]} onChange={(value) => { const next = { ...values, [field.name]: value }; setValues(next); if (field.dynamic) void resolve(next); }} />
                    </FormGridItem>
                  ))}
                </FormGrid>
              </FormSection>
            ) : null}
          </>
        ) : null}
        <MoreSettings configuredCount={optionalRuntimeConfiguredCount} forceOpen={optionalRuntimeFields.some((field) => field.required)}>
          <FormGrid>
            <FormGridItem fullWidth>
              <FormFieldRow label={i18nText("auto.63fef0e52f46", {}, "application-platform")}>
                <Button className={cn(styles.engineSelector, "justify-between")} type="button" variant="outline" disabled={loading || !formSchema} onClick={() => setShowEngineSelector(true)}>
                  {selectedEngine ? <><span>{selectedEngine.name}</span><StatusBadge value={selectedEngine.health_status} /></> : <span className={styles.engineSelectorPlaceholder}>{i18nText("auto.ae098c3e8828", {}, "application-platform")}</span>}
                </Button>
              </FormFieldRow>
            </FormGridItem>
            {optionalRuntimeFields.map((field) => (
              <FormGridItem key={field.name} fullWidth={isLongRuntimeField(field)}>
                <RuntimeField field={field} value={values[field.name]} onChange={(value) => { const next = { ...values, [field.name]: value }; setValues(next); if (field.dynamic) void resolve(next); }} />
              </FormGridItem>
            ))}
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy || submitting} onCancel={onCancel} submitLabel={i18nText("auto.0292263d334a", {}, "application-platform")} disabled={!formSchema || formSchema.violations.length > 0 || !versionID} />
      </form>
      {showEngineSelector ? <EngineInstanceSelectorDialog
        title={i18nText("auto.8bba5b6ce916", {}, "application-platform")}
        selectedIDs={engineID ? [engineID] : []}
        selectableIDs={formSchema?.compatible_engine_instance_ids || []}
        allowClear
        getDisabledReason={(engine) => !engine.enabled ? i18nText("auto.44a117ec221e", {}, "application-platform") : undefined}
        onCancel={() => setShowEngineSelector(false)}
        onClear={() => {
          setEngineID("");
          setSelectedEngine(null);
          setShowEngineSelector(false);
        }}
        onConfirm={(_, selectedEngines) => {
          const engine = selectedEngines[0];
          if (!engine) return;
          setEngineID(engine.id);
          setSelectedEngine(engine);
          setShowEngineSelector(false);
        }}
      /> : null}
    </ModalFrame>
  );
}

type LocalTemplateCreateBody = ApplicationTemplateCreateRequest;

function TemplateDialog({ busy, error, onCancel, onSubmit }: { busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: LocalTemplateCreateBody) => void }) {
  const form = useForm<TemplateCreateValues>({
    resolver: zodResolver(templateCreateFormSchema()),
    defaultValues: {
      name: "",
      description: "",
      capability_definition_id: "",
      provider_capability_id: "",
      provider_operation_id: "",
    },
  });
  const [providerCapabilities, setProviderCapabilities] = useState<ProviderCapability[]>([]);
  const [capabilitiesLoading, setCapabilitiesLoading] = useState(true);
  const [capabilitiesError, setCapabilitiesError] = useState<unknown>(null);
  const [selectedFields, setSelectedFields] = useState<string[] | null>(null);
  const [parameterDialogOpen, setParameterDialogOpen] = useState(false);
  const capabilityDefinitionID = form.watch("capability_definition_id");
  const providerCapabilityID = form.watch("provider_capability_id");
  const providerOperationID = form.watch("provider_operation_id");

  useEffect(() => {
    let active = true;
    setCapabilitiesLoading(true);
    setCapabilitiesError(null);
    list_provider_capabilities({ page_num: 0, page_size: 200, availability: "available", sort_field: "name", sort_order: "asc" })
      .then((response) => {
        if (!active) return;
        setProviderCapabilities((response.items || []).filter(isManuallySelectableProviderCapability));
      })
      .catch((nextError) => {
        if (active) setCapabilitiesError(nextError);
      })
      .finally(() => {
        if (active) setCapabilitiesLoading(false);
      });
    return () => { active = false; };
  }, []);

  const capabilityOptions = useMemo(() => {
    const ids = new Set(providerCapabilities.flatMap((capability) => capability.operations.map((operation) => operation.capability_definition_id)));
    return [...ids].sort().map((id) => [id, `${getCapabilityDefinitionLabel(id)} / ${id}`] as [string, string]);
  }, [providerCapabilities]);
  const matchingProviders = useMemo(
    () => providerCapabilities.filter((capability) => capability.operations.some((operation) => operation.capability_definition_id === capabilityDefinitionID)),
    [providerCapabilities, capabilityDefinitionID],
  );
  const selectedProvider = matchingProviders.find((capability) => capability.id === providerCapabilityID) || null;
  const matchingOperations = selectedProvider?.operations.filter((operation) => operation.capability_definition_id === capabilityDefinitionID) || [];

  function chooseCapability(value: string) {
    const nextValue = value === "__empty" ? "" : value;
    form.setValue("capability_definition_id", nextValue, { shouldValidate: true });
    form.setValue("provider_capability_id", "");
    form.setValue("provider_operation_id", "");
    form.clearErrors(["provider_capability_id", "provider_operation_id"]);
    setSelectedFields(null);
  }

  function chooseProvider(value: string) {
    const nextValue = value === "__empty" ? "" : value;
    const capability = matchingProviders.find((item) => item.id === nextValue);
    const operation = capability?.operations.find((item) => item.capability_definition_id === capabilityDefinitionID);
    form.setValue("provider_capability_id", nextValue, { shouldValidate: true });
    form.setValue("provider_operation_id", operation?.id || "", { shouldValidate: true });
    setSelectedFields(null);
  }

  function submit(values: TemplateCreateValues) {
    if (!selectedFields) return;
    onSubmit(buildTemplateCreateRequest(values, selectedFields));
  }

  return (
    <>
      <ModalFrame title={i18nText("auto.2c5383dd3b57", {}, "application-platform")} error={error || capabilitiesError} busy={busy} onCancel={onCancel}>
        <form className="settings-form" onSubmit={form.handleSubmit(submit)}>
          <FormSection title={i18nText("auto.506ae9c58813", {}, "application-platform")}>
            <FormGrid>
              <FormFieldRow label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} required error={form.formState.errors.name?.message}>
                <Input variant="panel" {...form.register("name")} aria-label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} />
              </FormFieldRow>
              <Controller
                control={form.control}
                name="capability_definition_id"
                render={({ field, fieldState }) => (
                  <FormFieldRow label={i18nText("templateBuilder.capability", {}, "application-platform")} required error={fieldState.error?.message}>
                    <Select value={field.value || "__empty"} onValueChange={chooseCapability} disabled={capabilitiesLoading}>
                      <SelectTrigger className="w-full" aria-label={i18nText("templateBuilder.capability", {}, "application-platform")}><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__empty">{capabilitiesLoading ? i18nText("templateBuilder.loadingCapabilities", {}, "application-platform") : i18nText("auto.cf6032342502", {}, "application-platform")}</SelectItem>
                        {capabilityOptions.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
                      </SelectContent>
                    </Select>
                  </FormFieldRow>
                )}
              />
            </FormGrid>
          </FormSection>

          <FormSection title={i18nText("auto.12ce6362dcf3", {}, "application-platform")}>
            <FormGrid>
              <FormGridItem fullWidth>
                <Controller
                  control={form.control}
                  name="provider_capability_id"
                  render={({ field, fieldState }) => (
                    <FormFieldRow label={i18nText("templateBuilder.providerCapability", {}, "application-platform")} required error={fieldState.error?.message} description={capabilityDefinitionID ? i18nText("templateBuilder.providerCapabilityDescription", {}, "application-platform") : undefined}>
                      <Select value={field.value || "__empty"} onValueChange={chooseProvider} disabled={!capabilityDefinitionID || capabilitiesLoading}>
                        <SelectTrigger className="w-full" aria-label={i18nText("templateBuilder.providerCapability", {}, "application-platform")}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__empty">{i18nText("auto.cf6032342502", {}, "application-platform")}</SelectItem>
                          {matchingProviders.map((capability) => <SelectItem key={capability.id} value={capability.id}>{capability.name} / {providerSourceName(capability)}</SelectItem>)}
                        </SelectContent>
                      </Select>
                    </FormFieldRow>
                  )}
                />
              </FormGridItem>

              {matchingOperations.length > 1 ? (
                <FormGridItem fullWidth>
                  <Controller
                    control={form.control}
                    name="provider_operation_id"
                    render={({ field, fieldState }) => (
                      <FormFieldRow label="Provider Operation" required error={fieldState.error?.message}>
                        <Select value={field.value || "__empty"} onValueChange={(value) => { form.setValue("provider_operation_id", value === "__empty" ? "" : value, { shouldValidate: true }); setSelectedFields(null); }}>
                          <SelectTrigger className="w-full" aria-label="Provider Operation"><SelectValue /></SelectTrigger>
                          <SelectContent><SelectItem value="__empty">{i18nText("auto.cf6032342502", {}, "application-platform")}</SelectItem>{matchingOperations.map((operation) => <SelectItem key={operation.id} value={operation.id}>{operation.id}</SelectItem>)}</SelectContent>
                        </Select>
                      </FormFieldRow>
                    )}
                  />
                </FormGridItem>
              ) : null}

              {selectedProvider && providerOperationID ? (
                <FormGridItem fullWidth>
                  <div className={styles.templateParameterConfiguration}>
                    <div>
                      <strong>{i18nText("templateBuilder.parameterConfiguration", {}, "application-platform")}</strong>
                      <small>{selectedFields ? i18nText("templateBuilder.parametersConfigured", { count: selectedFields.length }, "application-platform") : i18nText("templateBuilder.parametersNotConfigured", {}, "application-platform")}</small>
                    </div>
                    <Button variant="outline" type="button" onClick={() => setParameterDialogOpen(true)}><SlidersHorizontal size={16} />{selectedFields ? i18nText("templateBuilder.reconfigureParameters", {}, "application-platform") : i18nText("templateBuilder.configureParameters", {}, "application-platform")}</Button>
                  </div>
                </FormGridItem>
              ) : null}
            </FormGrid>
          </FormSection>

          <MoreSettings configuredCount={countConfigured(Boolean(form.watch("description").trim()))}>
            <FormGrid>
              <FormGridItem fullWidth>
                <FormFieldRow label={i18nText("auto.6a2221395e50", {}, "application-platform")} error={form.formState.errors.description?.message}>
                  <Textarea className="min-h-[72px]" rows={2} {...form.register("description")} aria-label={i18nText("auto.6a2221395e50", {}, "application-platform")} />
                </FormFieldRow>
              </FormGridItem>
            </FormGrid>
          </MoreSettings>
          <DialogActions busy={busy} onCancel={onCancel} submitLabel={i18nText("auto.49586bb3833e", {}, "application-platform")} disabled={!selectedFields} />
        </form>
      </ModalFrame>

      {parameterDialogOpen && selectedProvider && providerOperationID ? (
        <ProviderCapabilityParameterDialog
          capability={selectedProvider}
          operationID={providerOperationID}
          initialFields={selectedFields || undefined}
          onCancel={() => setParameterDialogOpen(false)}
          onConfirm={(fields) => {
            setSelectedFields(fields);
            setParameterDialogOpen(false);
          }}
        />
      ) : null}
    </>
  );
}

function buildTemplateCreateRequest(values: TemplateCreateValues, selectedFields: string[]): ApplicationTemplateCreateRequest {
  return {
    name: values.name.trim(),
    description: values.description.trim() || undefined,
    capability_definition_id: values.capability_definition_id,
    capability_source_type: "provider_capability",
    provider_capability_id: values.provider_capability_id,
    provider_operation_id: values.provider_operation_id,
    template_contract: { fields: selectedFields },
  };
}

type LocalTemplateVersionCreateBody = {
  capability_source_type: CapabilitySourceType;
  provider_capability_id?: string;
  provider_operation_id?: string;
  comfyui_api_workflow?: JsonObject;
  template_contract: JsonObject;
};

function TemplateVersionDialog({ template, busy, error, onCancel, onSubmit }: { template: ApplicationTemplate; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: LocalTemplateVersionCreateBody) => void }) {
  const validate = useFormGuard(templateFormSchema());
  const [sourceType, setSourceType] = useState<CapabilitySourceType>(template.capability_source_type);
  const [providerCapability, setProviderCapability] = useState<ProviderCapability | null>(null);
  const [providerOperationID, setProviderOperationID] = useState("");
  const [workflowText, setWorkflowText] = useState(defaultJson);
  const [templateContractText, setTemplateContractText] = useState(defaultTemplateContract);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validate({
        capability_source_type: sourceType,
        provider_capability_id: providerCapability?.id,
        provider_operation_id: providerOperationID,
        comfyui_api_workflow: workflowText,
        template_contract: templateContractText
      });
    } catch {
      return;
    }
    const common = {
      capability_source_type: sourceType,
      template_contract: parseJsonObject(templateContractText, i18nText("auto.22edee68bbee", {}, "application-platform"))
    };
    if (sourceType === "provider_capability") {
      onSubmit({ ...common, provider_capability_id: providerCapability?.id || "", provider_operation_id: providerOperationID });
    } else {
      onSubmit({ ...common, comfyui_api_workflow: parseJsonObject(workflowText, "ComfyUI API Workflow") });
    }
  }

  return (
    <ModalFrame title={i18nText("auto.aa9e8b07798e", {}, "application-platform")} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title={i18nText("auto.43786dddfb4c", {}, "application-platform")}>
          <FormGrid>
            <FormGridItem fullWidth><FormSelectField label={i18nText("auto.0849562a58c2", {}, "application-platform")} value={sourceType} onChange={(value) => setSourceType(value as CapabilitySourceType)} required options={capabilitySourceTypes.map((item) => [item, getStatusLabel(item)] as [string, string])} /></FormGridItem>
            {sourceType === "provider_capability" ? (
              <>
                <FormGridItem fullWidth><ProviderCapabilityPicker selected={providerCapability} onSelect={(capability) => { setProviderCapability(capability); setProviderOperationID(capability.operations[0]?.id || ""); }} /></FormGridItem>
                <FormGridItem fullWidth><FormSelectField label="Provider Operation" value={providerOperationID || "__empty"} onChange={(value) => setProviderOperationID(value === "__empty" ? "" : value)} required options={[["__empty", i18nText("auto.4383181007bd", {}, "application-platform")], ...(providerCapability?.operations || []).map((operation) => [operation.id, operation.id] as [string, string])]} /></FormGridItem>
              </>
            ) : (
              <FormGridItem fullWidth><JsonField label="ComfyUI API Workflow" value={workflowText} onChange={setWorkflowText} required /></FormGridItem>
            )}
            <FormGridItem fullWidth><JsonField label="Template Contract" value={templateContractText} onChange={setTemplateContractText} required /></FormGridItem>
          </FormGrid>
        </FormSection>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={i18nText("auto.04e98c88ec59", {}, "application-platform")} />
      </form>
    </ModalFrame>
  );
}

type TemplateApplicationCreateBody = {
  name: string;
  description?: string;
  visibility: "private" | "global";
  run_enabled: boolean;
  canvas_enabled: boolean;
  copy_enabled: boolean;
  preset_enabled: boolean;
  semantic_version: string;
  input_schema: JsonObject;
  output_schema: JsonObject;
  parameter_policies: JsonObject;
};

function TemplateApplicationDialog({ template, version, busy, error, onCancel, onSubmit }: { template: ApplicationTemplate; version: LocalTemplateVersion; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: TemplateApplicationCreateBody) => void }) {
  const contract = useMemo(() => buildApplicationVersionContract(version.template_contract), [version.template_contract]);
  const schema = useMemo(() => z.object({
    name: requiredTextSchema(),
    description: z.string(),
    visibility: z.enum(["private", "global"]),
    run_enabled: z.boolean(),
    canvas_enabled: z.boolean(),
    copy_enabled: z.boolean(),
    preset_enabled: z.boolean(),
    semantic_version: semanticVersionSchema(),
  }), []);
  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: template.name,
      description: template.description || "",
      visibility: "private",
      run_enabled: true,
      canvas_enabled: true,
      copy_enabled: false,
      preset_enabled: false,
      semantic_version: "1.0.0",
    },
  });
  const values = form.watch();

  function submit(values: z.infer<typeof schema>) {
    onSubmit({
      name: values.name.trim(),
      description: values.description.trim() || undefined,
      visibility: values.visibility,
      run_enabled: values.run_enabled,
      canvas_enabled: values.canvas_enabled,
      copy_enabled: values.copy_enabled,
      preset_enabled: values.preset_enabled,
      semantic_version: values.semantic_version.trim(),
      input_schema: contract.input_schema,
      output_schema: contract.output_schema,
      parameter_policies: contract.parameter_policies,
    });
  }

  return (
    <ModalFrame title={i18nText("auto.ede1d32d4346", {}, "application-platform")} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={form.handleSubmit(submit)}>
        <InfoStrip items={[[i18nText("auto.7ae9c1afc100", {}, "application-platform"), version.id], [i18nText("auto.0849562a58c2", {}, "application-platform"), version.capability_source_type], ["Revision", version.source_revision]]} />
        <FormSection title={i18nText("auto.304d032ea703", {}, "application-platform")}>
          <FormGrid>
            <FormFieldRow label={i18nText("auto.bfc6b21b7299", {}, "application-platform")} required error={form.formState.errors.name?.message}>
              <Input variant="panel" {...form.register("name")} aria-label={i18nText("auto.bfc6b21b7299", {}, "application-platform")} aria-required="true" />
            </FormFieldRow>
            <FormFieldRow label={i18nText("auto.eb850872199a", {}, "application-platform")} required error={form.formState.errors.semantic_version?.message}>
              <Input variant="panel" {...form.register("semantic_version")} aria-label={i18nText("auto.eb850872199a", {}, "application-platform")} aria-required="true" />
            </FormFieldRow>
          </FormGrid>
        </FormSection>
        <FormSection title={i18nText("auto.e9cb0684b2fc", {}, "application-platform")}>
          <ApplicationVersionContractSummary inputs={contract.inputs} outputs={contract.outputs} />
        </FormSection>
        <MoreSettings configuredCount={countConfigured(
          Boolean(values.description.trim()),
          values.visibility !== "private",
          !values.run_enabled,
          !values.canvas_enabled,
          values.copy_enabled,
          values.preset_enabled
        )}>
          <FormGrid>
            <FormGridItem fullWidth><FormFieldRow label={i18nText("auto.6a2221395e50", {}, "application-platform")}><Textarea {...form.register("description")} className="min-h-[72px]" rows={2} aria-label={i18nText("auto.6a2221395e50", {}, "application-platform")} /></FormFieldRow></FormGridItem>
            <Controller control={form.control} name="visibility" render={({ field }) => <FormSelectField label={i18nText("auto.f2db1ff21a81", {}, "application-platform")} value={field.value} onChange={field.onChange} options={[["private", getStatusLabel("private")], ["global", getStatusLabel("global")]]} />} />
            <Controller control={form.control} name="run_enabled" render={({ field }) => <CheckboxField label={i18nText("auto.f0568320601f", {}, "application-platform")} checked={field.value} onChange={field.onChange} />} />
            <Controller control={form.control} name="canvas_enabled" render={({ field }) => <CheckboxField label={i18nText("auto.345ef8049df7", {}, "application-platform")} checked={field.value} onChange={field.onChange} />} />
            <Controller control={form.control} name="copy_enabled" render={({ field }) => <CheckboxField label={i18nText("auto.e62fc249631a", {}, "application-platform")} checked={field.value} onChange={field.onChange} />} />
            <Controller control={form.control} name="preset_enabled" render={({ field }) => <CheckboxField label={i18nText("auto.bf218da98594", {}, "application-platform")} checked={field.value} onChange={field.onChange} />} />
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={i18nText("auto.25c9cb0a56d6", {}, "application-platform")} />
      </form>
    </ModalFrame>
  );
}

function EngineDialog({ engine, engineTypes, busy, error, onCancel, onSubmit }: { engine: EngineInstance | null; engineTypes: ApplicationEngineType[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: EngineInstanceCreateRequest | EngineInstanceUpdateRequest, capability?: ProviderCapability | null) => void }) {
  const validate = useFormGuard(engineFormSchema(!engine));
  const defaultEngineTypeID = engine?.application_engine_type_id || engineTypes[0]?.id || "";
  const defaultAuthType = engine?.auth_type || engineTypes.find((item) => item.id === defaultEngineTypeID)?.authentication_types?.[0] || "none";
  const [name, setName] = useState(engine?.name || "");
  const [description, setDescription] = useState(engine?.description || "");
  const [engineTypeID, setEngineTypeID] = useState(defaultEngineTypeID);
  const [capability, setCapability] = useState<ProviderCapability | null>(null);
  const [capabilitySelectorOpen, setCapabilitySelectorOpen] = useState(false);
  const [capabilityPreviewOpen, setCapabilityPreviewOpen] = useState(false);
  const [baseURL, setBaseURL] = useState(engine?.base_url || "");
  const [authType, setAuthType] = useState<"none" | "api_key" | "bearer_token" | "ak_sk">(defaultAuthType as "none" | "api_key" | "bearer_token" | "ak_sk");
  const [apiKey, setApiKey] = useState(authValue(engine?.auth_config, "api_key"));
  const [bearerToken, setBearerToken] = useState(authValue(engine?.auth_config, "bearer_token"));
  const [accessKey, setAccessKey] = useState(authValue(engine?.auth_config, "access_key"));
  const [secretKey, setSecretKey] = useState(authValue(engine?.auth_config, "secret_key"));
  const [enabled, setEnabled] = useState(engine?.enabled ?? true);
  const [region, setRegion] = useState(engine?.region || "");
  const [maxConcurrency, setMaxConcurrency] = useState(engine?.max_concurrency || 1);
  const [requestTimeout, setRequestTimeout] = useState(engine?.request_timeout_seconds || 60);
  const [taskTimeout, setTaskTimeout] = useState(engine?.task_timeout_seconds || 3600);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validate({ name, application_engine_type_id: engineTypeID, provider_capability_id: capability?.id, base_url: baseURL, auth_type: authType, api_key: apiKey, bearer_token: bearerToken, access_key: accessKey, secret_key: secretKey, max_concurrency: maxConcurrency, request_timeout_seconds: requestTimeout, task_timeout_seconds: taskTimeout });
    } catch {
      return;
    }
    const auth_config = authType === "api_key" ? { api_key: apiKey.trim() }
      : authType === "bearer_token" ? { bearer_token: bearerToken.trim() }
        : authType === "ak_sk" ? { access_key: accessKey.trim(), secret_key: secretKey.trim() }
          : undefined;
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      base_url: baseURL.trim(),
      auth_type: authType,
      ...(auth_config ? { auth_config } : {}),
      enabled,
      region: region.trim() || undefined,
      max_concurrency: maxConcurrency,
      request_timeout_seconds: requestTimeout,
      task_timeout_seconds: taskTimeout
    };
    if (engine) onSubmit({ ...body, resource_version: engine.resource_version });
    else onSubmit({ ...body, application_engine_type_id: engineTypeID }, capability);
  }

  return (
    <>
      <ModalFrame title={engine ? i18nText("auto.cc0d5103b673", {}, "application-platform") : i18nText("auto.79f1c3a76eb3", {}, "application-platform")} error={error} busy={busy} onCancel={onCancel}>
        <form className="settings-form" onSubmit={submit}>
          <FormSection title={i18nText("auto.506ae9c58813", {}, "application-platform")}>
            <FormGrid>
              <RequiredText label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} value={name} onChange={setName} />
              {!engine ? <FormSelectField label={i18nText("auto.073d368bea8d", {}, "application-platform")} value={engineTypeID || "__empty"} onChange={(value) => {
                const nextEngineTypeID = value === "__empty" ? "" : value;
                setEngineTypeID(nextEngineTypeID);
                setCapability(null);
                setAuthType((engineTypes.find((item) => item.id === nextEngineTypeID)?.authentication_types?.[0] || "none") as typeof authType);
              }} required options={[["__empty", i18nText("auto.4e341b0bf58e", {}, "application-platform")], ...engineTypes.map((type) => [type.id, `${type.name} / ${type.id}`] as [string, string])]} /> : <InfoStrip items={[[i18nText("auto.073d368bea8d", {}, "application-platform"), engine.application_engine_type_id]]} />}
              {!engine ? (
                <FormGridItem fullWidth>
                  <FormFieldRow label={i18nText("providerCapability.engineCapability", {}, "application-platform")} required>
                    <div className="input-with-action">
                      <Input variant="panel" className="flex-1" value={capability ? `${capability.name} / ${capability.revision}` : ""} readOnly placeholder={i18nText("providerCapability.selectEngineCapability", {}, "application-platform")} aria-label={i18nText("providerCapability.engineCapability", {}, "application-platform")} aria-required="true" />
                      <Button variant="outline" type="button" disabled={!engineTypeID} onClick={() => setCapabilitySelectorOpen(true)}>
                        <Search size={16} />{i18nText("auto.ebddbae8fde1", {}, "application-platform")}
                      </Button>
                      {capability ? (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button variant="outline" size="icon" type="button" aria-label={i18nText("providerCapability.previewSelected", {}, "application-platform")} onClick={() => setCapabilityPreviewOpen(true)}><Eye /></Button>
                          </TooltipTrigger>
                          <TooltipContent>{i18nText("providerCapability.previewSelected", {}, "application-platform")}</TooltipContent>
                        </Tooltip>
                      ) : null}
                    </div>
                  </FormFieldRow>
                </FormGridItem>
              ) : null}
            </FormGrid>
          </FormSection>
          <FormSection title={i18nText("auto.d8c8cb103d4a", {}, "application-platform")}>
            <FormGrid>
              <FormGridItem fullWidth><RequiredText label="Base URL" value={baseURL} onChange={setBaseURL} /></FormGridItem>
              <FormSelectField label={i18nText("auto.d986cd160e87", {}, "application-platform")} value={authType} onChange={(value) => setAuthType(value as typeof authType)} required options={(engineTypes.find((item) => item.id === engineTypeID)?.authentication_types || ["none"]).map((item) => [item, item] as [string, string])} />
              <NumberField label={i18nText("auto.eee19f3f9876", {}, "application-platform")} value={maxConcurrency} onChange={setMaxConcurrency} min={1} required />
              {authType === "api_key" ? <FormGridItem fullWidth><RequiredText label="API Key" value={apiKey} onChange={setApiKey} inputType="password" /></FormGridItem> : null}
              {authType === "bearer_token" ? <FormGridItem fullWidth><RequiredText label="Bearer Token" value={bearerToken} onChange={setBearerToken} inputType="password" /></FormGridItem> : null}
              {authType === "ak_sk" ? <><RequiredText label="Access Key" value={accessKey} onChange={setAccessKey} inputType="password" /><RequiredText label="Secret Key" value={secretKey} onChange={setSecretKey} inputType="password" /></> : null}
              <FormGridItem fullWidth><CheckboxField label={i18nText("auto.b0a8daba70af", {}, "application-platform")} checked={enabled} onChange={setEnabled} required /></FormGridItem>
            </FormGrid>
          </FormSection>
          <MoreSettings configuredCount={countConfigured(
            Boolean(description.trim()),
            Boolean(region.trim()),
            requestTimeout !== 60,
            taskTimeout !== 3600
          )}>
            <FormGrid>
              <FormGridItem fullWidth><TextareaField label={i18nText("auto.6a2221395e50", {}, "application-platform")} value={description} onChange={setDescription} rows={2} /></FormGridItem>
              <TextField label={i18nText("auto.64a54473170a", {}, "application-platform")} value={region} onChange={setRegion} />
              <NumberField label={i18nText("auto.fdf0c6160154", {}, "application-platform")} value={requestTimeout} onChange={setRequestTimeout} min={1} />
              <NumberField label={i18nText("auto.abc0a232b9bc", {}, "application-platform")} value={taskTimeout} onChange={setTaskTimeout} min={1} />
            </FormGrid>
          </MoreSettings>
          <DialogActions busy={busy} onCancel={onCancel} submitLabel={engine ? i18nText("auto.37dce1be2d04", {}, "application-platform") : i18nText("providerCapability.createAndBind", {}, "application-platform")} />
        </form>
      </ModalFrame>
      {capabilitySelectorOpen ? (
        <ProviderCapabilitySelectorDialog
          engineTypeID={engineTypeID}
          selectedID={capability?.id}
          includeSystemManaged
          onCancel={() => setCapabilitySelectorOpen(false)}
          onConfirm={(selectedCapability) => {
            setCapability(selectedCapability);
            setCapabilitySelectorOpen(false);
          }}
        />
      ) : null}
      {capabilityPreviewOpen && capability ? (
        <Dialog open onOpenChange={(open) => !open && setCapabilityPreviewOpen(false)}>
          <DialogContent className={styles.previewDialog} aria-describedby={undefined}>
            <DialogHeader><DialogTitle>{i18nText("providerCapability.previewTitle", { name: capability.name }, "application-platform")}</DialogTitle></DialogHeader>
            <ProviderCapabilityDetailPanel capability={capability} />
            <DialogFooter><Button variant="outline" type="button" onClick={() => setCapabilityPreviewOpen(false)}>{i18nText("auto.316a0182da9a", {}, "application-platform")}</Button></DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}

function BindingDialog({ engine, binding, busy, error, onCancel, onSubmit }: { engine: EngineInstanceSummary; binding: EngineCapabilityBinding | null; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: EngineCapabilityBindingCreateRequest | EngineCapabilityBindingUpdateRequest) => void }) {
  const validate = useFormGuard(bindingFormSchema());
  const [name, setName] = useState(binding?.name || "");
  const [description, setDescription] = useState(binding?.description || "");
  const [enabled, setEnabled] = useState(binding?.enabled ?? true);
  const [capability, setCapability] = useState<ProviderCapability | null>(null);
  const [restrictions, setRestrictions] = useState(JSON.stringify(binding?.restrictions || {}, null, 2));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validate({ name, provider_capability_id: capability?.id || binding?.provider_capability_id, restrictions });
    } catch {
      return;
    }
    const base = {
      name: name.trim(),
      description: description.trim() || undefined,
      enabled,
      restrictions: parseJsonObject(restrictions, i18nText("auto.5590d2815778", {}, "application-platform"))
    };
    if (binding) onSubmit({ ...base, resource_version: binding.resource_version });
    else onSubmit({ ...base, engine_instance_id: engine.id, provider_capability_id: capability?.id || "" });
  }

  return (
    <ModalFrame title={binding ? i18nText("auto.56076db9ffc3", {}, "application-platform") : i18nText("auto.374f3c3c909d", {}, "application-platform")} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <InfoStrip items={[[i18nText("auto.c8513994dc17", {}, "application-platform"), engine.name], [i18nText("auto.073d368bea8d", {}, "application-platform"), engine.application_engine_type_id]]} />
        <FormSection title={i18nText("auto.8846d60c8462", {}, "application-platform")}>
          <FormGrid>
            <RequiredText label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} value={name} onChange={setName} />
            <CheckboxField label={i18nText("auto.b0a8daba70af", {}, "application-platform")} checked={enabled} onChange={setEnabled} required />
            <FormGridItem fullWidth>{!binding ? <ProviderCapabilityPicker engineTypeID={engine.application_engine_type_id} selected={capability} onSelect={setCapability} /> : <InfoStrip items={[["ProviderCapability", binding.provider_capability_id], ["Revision", binding.provider_capability_revision]]} />}</FormGridItem>
            <FormGridItem fullWidth><JsonField label="Restrictions" value={restrictions} onChange={setRestrictions} required rows={4} /></FormGridItem>
          </FormGrid>
        </FormSection>
        <MoreSettings configuredCount={countConfigured(Boolean(description.trim()))}>
          <FormGrid>
            <FormGridItem fullWidth><TextareaField label={i18nText("auto.6a2221395e50", {}, "application-platform")} value={description} onChange={setDescription} rows={2} /></FormGridItem>
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={binding ? i18nText("auto.37dce1be2d04", {}, "application-platform") : i18nText("auto.e83965f32568", {}, "application-platform")} disabled={!binding && !capability} />
      </form>
    </ModalFrame>
  );
}

function ProviderCapabilityPicker({ engineTypeID, selected, onSelect }: { engineTypeID?: string; selected: ProviderCapability | null; onSelect: (capability: ProviderCapability) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="grid gap-3">
      <FormFieldRow label="ProviderCapability" required>
        <div className="input-with-action">
          <Input variant="panel" className="flex-1" value={selected ? `${selected.name} / ${selected.revision}` : ""} readOnly placeholder={i18nText("auto.d6ff41a13eca", {}, "application-platform")} />
          <Button variant="outline" type="button" onClick={() => setOpen(true)}><Search size={16} />{i18nText("auto.ebddbae8fde1", {}, "application-platform")}</Button>
        </div>
      </FormFieldRow>
      {selected ? <ProviderCapabilitySummary capability={selected} compact /> : null}
      {open && engineTypeID ? <ProviderCapabilitySelectorDialog engineTypeID={engineTypeID} selectedID={selected?.id} onCancel={() => setOpen(false)} onConfirm={(capability) => { onSelect(capability); setOpen(false); }} /> : null}
    </div>
  );
}

function ProviderCapabilitySummary({ capability, compact = false }: { capability: ProviderCapability; compact?: boolean }) {
  const operationText = capability.operations.map(formatOperation).join(", ");
  return (
    <div className={styles.readonlyCard}>
      <InfoStrip items={[
        [i18nText("auto.245cb3737921", {}, "application-platform"), capability.name],
        ["ID", capability.id],
        ["Revision", capability.revision],
        [i18nText("providerCapability.kind", {}, "application-platform"), <StatusBadge value={capability.kind} />],
        [i18nText("providerCapability.origin", {}, "application-platform"), <StatusBadge value={capability.origin} />],
        [i18nText("providerCapability.bindingPolicy", {}, "application-platform"), <StatusBadge value={capability.binding_policy} />],
        [i18nText("auto.39cbe62d4fe5", {}, "application-platform"), capability.availability],
        [i18nText("auto.2f633c646a6f", {}, "application-platform"), String(capability.models.length)],
        ["Operation", String(capability.operations.length)],
        ["Variant", String(capability.variants.length)]
      ]} />
      {!compact ? <JsonBlock title={i18nText("auto.1611c56fbbfb", {}, "application-platform")} value={{ models: capability.models, operations: capability.operations, variants: capability.variants }} /> : <small>{operationText || capability.unavailable_summary || capability.description || "-"}</small>}
    </div>
  );
}

function providerSourceName(capability: ProviderCapability) {
  const name = capability.provider.name;
  return typeof name === "string" && name ? name : capability.application_engine_type_id;
}

function RuntimeField({ field, value, onChange }: { field: LocalRuntimeFormField; value: unknown; onChange: (value: RuntimeValue) => void }) {
  const label = field.ui?.label ? String(field.ui.label) : field.name;
  if (field.options.length > 0) {
    return (<FormSelectField label={label} value={String(value ?? "__empty")} onChange={(next) => onChange(next === "__empty" ? "" : next)} required={field.required} disabled={Boolean(field.unavailable_reason)} description={field.unavailable_reason || undefined} options={[["__empty", i18nText("auto.cf6032342502", {}, "application-platform")], ...field.options.map((option, index) => [String(option), String(option || index)] as [string, string])]} />);
  }
  if (field.type === "boolean") {
    return <CheckboxField label={label} checked={Boolean(value)} onChange={(next) => onChange(next)} required={field.required} />;
  }
  if (field.type === "number" || field.type === "integer") {
    return <NumberField label={label} value={Number(value ?? 0)} onChange={(next) => onChange(next)} required={field.required} />;
  }
  if (field.type === "object" || field.type === "array") {
    return <JsonField label={label} value={JSON.stringify(value ?? (field.type === "array" ? [] : {}), null, 2)} onChange={(next) => onChange(JSON.parse(next) as RuntimeValue)} required={field.required} />;
  }
  return (
    <TextField label={label} value={String(value ?? "")} onChange={(next) => onChange(next)} required={field.required} disabled={Boolean(field.unavailable_reason)} description={field.unavailable_reason || undefined} />
  );
}

function TableFooter({ total, itemCount, pageNum, pageSize, pageTotal, loading, onPage, onPageSize }: { total: number; itemCount: number; pageNum: number; pageSize: number; pageTotal: number; loading: boolean; onPage: (pageNum: number) => void; onPageSize: (pageSize: number) => void }) {
  return <ListPagination total={total} itemCount={itemCount} pageIndex={pageNum} pageSize={pageSize} pageCount={pageTotal} loading={loading} pageSizeOptions={pageSizeOptions} onPageChange={onPage} onPageSizeChange={onPageSize} />;
}

function normalizePageNumber(value: string | null) {
  const page = Number(value);
  return Number.isInteger(page) && page >= 0 ? page : 0;
}

function normalizeApplicationPageSize(value: number): ApplicationListState["pageSize"] {
  return applicationPageSizeOptions.includes(value as ApplicationListState["pageSize"]) ? value as ApplicationListState["pageSize"] : 20;
}

function parseVisibility(value: string | null): "" | "private" | "global" {
  return value === "private" || value === "global" ? value : "";
}

function parseBooleanFilter(value: string | null) {
  return value === "true" || value === "false" ? value : "";
}

function parseApplicationSort(params: URLSearchParams): SortState | undefined {
  const field = params.get("sort");
  const direction = params.get("direction");
  return field && applicationSortFields.has(field) && (direction === "asc" || direction === "desc") ? { field, direction } : undefined;
}

function sortApplications(applications: readonly Application[], sort?: SortState) {
  if (!sort) return applications;
  const direction = sort.direction === "asc" ? 1 : -1;
  return [...applications].sort((left, right) => {
    const leftValue = applicationSortValue(left, sort.field);
    const rightValue = applicationSortValue(right, sort.field);
    if (typeof leftValue === "boolean" && typeof rightValue === "boolean") return (Number(leftValue) - Number(rightValue)) * direction;
    return String(leftValue).localeCompare(String(rightValue)) * direction;
  });
}

function applicationSortValue(application: Application, field: string): string | boolean {
  if (field === "name") return application.name;
  if (field === "capability") return application.capability_definition_id;
  if (field === "visibility") return application.visibility;
  if (field === "run_enabled") return application.run_enabled;
  if (field === "canvas_enabled") return application.canvas_enabled;
  return application.current_version_id || "";
}

function ModalFrame({ title, error, busy, onCancel, children }: { title: string; error: unknown; busy: boolean; onCancel: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent variant="panel" aria-busy={busy} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ApiErrorView error={error} title={i18nText("auto.be5e5c80ddad", {}, "application-platform")} />
        {children}
      </DialogContent>
    </Dialog>
  );
}

function DialogActions({ busy, onCancel, submitLabel, disabled = false }: { busy: boolean; onCancel: () => void; submitLabel: string; disabled?: boolean }) {
  return (
    <DialogFooter>
      <Button variant="outline" type="button" disabled={busy} onClick={onCancel}>{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
      <Button type="submit" disabled={busy || disabled}>{submitLabel}</Button>
    </DialogFooter>
  );
}

function RequiredText({ label, value, onChange, inputType = "text" }: { label: string; value: string; onChange: (value: string) => void; inputType?: "text" | "password" }) {
  return <TextField label={label} value={value} onChange={onChange} required inputType={inputType} />;
}

function RequiredMark({ label, required = true }: { label: string; required?: boolean }) {
  return <span>{label}{required ? <span className={styles.requiredMark} aria-hidden="true"> *</span> : null}</span>;
}

function CheckboxField({ label, checked, onChange, required = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; required?: boolean }) {
  return <SwitchField label={label} checked={checked} onChange={onChange} required={required} />;
}

function NumberField({ label, value, onChange, min, required = false }: { label: string; value: number; onChange: (value: number) => void; min?: number; required?: boolean }) {
  return (
    <FormFieldRow label={label} required={required}>
      <Input variant="panel" type="number" min={min} value={value} onChange={(event) => onChange(Number(event.target.value))} aria-label={label} aria-required={required} />
    </FormFieldRow>
  );
}

function JsonField({ label, value, onChange, required = false, rows = 8 }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; rows?: number }) {
  const validation = jsonObjectTextSchema().safeParse(value);
  return (
    <FormFieldRow label={label} required={required} error={validation.success ? undefined : validation.error.issues[0]?.message}>
      <Textarea variant="code" className={rows <= 4 ? "min-h-[96px]" : "min-h-[180px]"} value={value} onChange={(event) => onChange(event.target.value)} rows={rows} spellCheck={false} aria-label={label} aria-required={required} aria-invalid={!validation.success} />
    </FormFieldRow>
  );
}

function TextField({ label, value, onChange, placeholder, required = false, disabled = false, description, inputType = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean; disabled?: boolean; description?: string; inputType?: "text" | "password" }) {
  return (
    <FormFieldRow label={label} required={required} description={description}>
      <Input variant="panel" type={inputType} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} disabled={disabled} aria-label={label} aria-required={required} />
    </FormFieldRow>
  );
}

function TextareaField({ label, value, onChange, rows = 3, required = false, description }: { label: string; value: string; onChange: (value: string) => void; rows?: number; required?: boolean; description?: string }) {
  return (
    <FormFieldRow label={label} required={required} description={description}>
      <Textarea className="min-h-[72px]" value={value} onChange={(event) => onChange(event.target.value)} rows={rows} aria-label={label} aria-required={required} />
    </FormFieldRow>
  );
}

function SwitchField({ label, checked, onChange, description, required = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; description?: string; required?: boolean }) {
  const id = `switch-${label.replace(/\\s+/g, "-")}`;
  return (
    <div className="flex min-h-10 items-center justify-between gap-4 rounded-lg border px-3 py-2">
      <div className="grid gap-1">
        <Label htmlFor={id}><RequiredMark label={label} required={required} /></Label>
        {description ? <FormDescription>{description}</FormDescription> : null}
      </div>
      <Switch id={id} checked={checked} onCheckedChange={onChange} aria-required={required} />
    </div>
  );
}

function FormSelectField({ label, value, onChange, options, required = false, disabled = false, description }: { label: string; value: string; onChange: (value: string) => void; options: [string, string][]; required?: boolean; disabled?: boolean; description?: string }) {
  return (
    <FormFieldRow label={label} required={required} description={description}>
      <Select value={value} onValueChange={onChange} disabled={disabled}>
        <SelectTrigger className="w-full" aria-label={label} aria-required={required}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {options.map(([optionValue, optionLabel]) => <SelectItem key={optionValue} value={optionValue}>{optionLabel}</SelectItem>)}
        </SelectContent>
      </Select>
    </FormFieldRow>
  );
}

function FormFieldRow({ label, required = false, description, error, children }: { label: string; required?: boolean; description?: string; error?: string; children: ReactNode }) {
  return (
    <div className="grid gap-2">
      <Label><RequiredMark label={label} required={required} /></Label>
      {description ? <FormDescription>{description}</FormDescription> : null}
      {children}
      {error ? <FormError>{error}</FormError> : null}
    </div>
  );
}

function FormDescription({ children }: { children: ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}

function FormError({ children }: { children: ReactNode }) {
  return <p className="text-sm text-destructive">{children}</p>;
}

function InfoStrip({ items, className }: { items: [string, ReactNode][]; className?: string }) {
  return (
    <div className={className || "task-info-strip"}>
      {items.map(([label, value]) => <span key={label}><strong>{label}</strong><small>{value}</small></span>)}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function EngineDetailField({ label, value }: { label: string; value: ReactNode }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function NoticeList({ title, items, tone = "default" }: { title: string; items: string[]; tone?: "default" | "danger" }) {
  return (
    <div className={`error-box ${tone === "danger" ? "danger" : ""}`}>
      <div>
        <strong>{title}</strong>
        {items.map((item) => <p key={item}>{item}</p>)}
      </div>
    </div>
  );
}

function JsonBlock({ title, value }: { title: string; value: unknown }) {
  return (
    <details className="json-block">
      <summary>{title}</summary>
      <pre>{JSON.stringify(value, null, 2)}</pre>
    </details>
  );
}

function parseJsonObject(value: string, label: string): JsonObject {
  try {
    const parsed = JSON.parse(value || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(i18nText("auto.8bc003210461", {
      value0: label
    }, "application-platform"));
    return parsed as JsonObject;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error(i18nText("auto.24af495ec9bd", {
      value0: label
    }, "application-platform"));
  }
}

function countConfigured(...values: boolean[]) {
  return values.filter(Boolean).length;
}

function runtimeValuesEqual(left: unknown, right: unknown) {
  if (left === right) return true;
  try {
    return JSON.stringify(left) === JSON.stringify(right);
  } catch {
    return false;
  }
}

function isLongRuntimeField(field: LocalRuntimeFormField) {
  if (field.type === "object" || field.type === "array") return true;
  const ui = asRecord(field.ui);
  const control = asString(ui.control || ui.widget).toLowerCase();
  return ["textarea", "json", "prompt"].includes(control);
}

function useFormGuard<TSchema extends z.ZodTypeAny>(schema: TSchema) {
  const form = useForm<Record<string, unknown>>({ resolver: zodResolver(schema as never) });
  return (value: z.input<TSchema>) => {
    const result = schema.safeParse(value);
    form.clearErrors();
    if (!result.success) {
      result.error.issues.forEach((issue) => {
        form.setError(issue.path.join(".") as never, { message: issue.message });
      });
      throw new Error(result.error.issues[0]?.message || i18nText("auto.d0b4166e1eb1", {}, "application-platform"));
    }
    return result.data as z.output<TSchema>;
  };
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (isErrorResponse(value)) {
    throw new Error(getLocalizedErrorMessage(value));
  }
  return value as T;
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  const record = asRecord(value);
  return typeof record.code === "string" && typeof record.value === "number" && typeof record.message === "string";
}

export { buildTemplateCreateRequest };

function asRecord(value: unknown): JsonObject {
  return value && typeof value === "object" ? value as JsonObject : {};
}

function asString(value: unknown, fallback = "") {
  return typeof value === "string" ? value : fallback;
}

function asNumber(value: unknown, fallback = 0) {
  return typeof value === "number" ? value : fallback;
}

function asBoolean(value: unknown, fallback = false) {
  return typeof value === "boolean" ? value : fallback;
}

function asTemplateVersion(value: unknown): LocalTemplateVersion {
  const record = asRecord(value);
  return {
    id: asString(record.id),
    application_template_id: asString(record.application_template_id),
    version: asNumber(record.version),
    status: asString(record.status, "draft") as LocalTemplateVersion["status"],
    capability_source_type: asString(record.capability_source_type, "provider_capability") as CapabilitySourceType,
    source_revision: asString(record.source_revision),
    provider_capability_id: asString(record.provider_capability_id) || null,
    provider_capability_revision: asString(record.provider_capability_revision) || null,
    provider_operation_id: asString(record.provider_operation_id) || null,
    workflow_contract_revision: asString(record.workflow_contract_revision) || null,
    template_contract: asRecord(record.template_contract),
    comfyui_api_workflow: record.comfyui_api_workflow ? asRecord(record.comfyui_api_workflow) : null,
    published_at: asString(record.published_at) || null,
    created_at: asString(record.created_at),
    updated_at: asString(record.updated_at),
    resource_version: asNumber(record.resource_version)
  };
}

function asApplicationVersion(value: unknown): LocalApplicationVersion {
  const record = asRecord(value);
  return {
    id: asString(record.id),
    application_id: asString(record.application_id),
    semantic_version: asString(record.semantic_version),
    application_template_version_id: asString(record.application_template_version_id),
    status: asString(record.status, "draft") as LocalApplicationVersion["status"],
    input_schema: asRecord(record.input_schema),
    output_schema: asRecord(record.output_schema),
    parameter_policies: asRecord(record.parameter_policies),
    published_at: asString(record.published_at) || null,
    created_at: asString(record.created_at),
    updated_at: asString(record.updated_at),
    resource_version: asNumber(record.resource_version)
  };
}

function asRuntimeForm(value: unknown): LocalRuntimeFormSchema {
  const record = asRecord(value);
  return {
    application_version_id: asString(record.application_version_id),
    capability_source_type: asString(record.capability_source_type, "provider_capability") as CapabilitySourceType,
    source_revision: asString(record.source_revision),
    provider_capability_id: asString(record.provider_capability_id) || null,
    provider_capability_revision: asString(record.provider_capability_revision) || null,
    workflow_contract_revision: asString(record.workflow_contract_revision) || null,
    compatible_engine_instance_ids: Array.isArray(record.compatible_engine_instance_ids) ? record.compatible_engine_instance_ids.map(String) : [],
    fields: Array.isArray(record.fields) ? record.fields.map(asRuntimeField) : [],
    changes: Array.isArray(record.changes) ? record.changes.map((item) => {
      const change = asRecord(item);
      return { field: asString(change.field), reason: asString(change.reason), strategy: asString(change.strategy), previous_value: change.previous_value as RuntimeValue, current_value: change.current_value as RuntimeValue };
    }) : [],
    violations: Array.isArray(record.violations) ? record.violations.map((item) => {
      const violation = asRecord(item);
      return { field: asString(violation.field), code: asString(violation.code), message: asString(violation.message), current_value: violation.current_value as RuntimeValue };
    }) : [],
    resolved_at: asString(record.resolved_at)
  };
}

function asRuntimeField(value: unknown): LocalRuntimeFormField {
  const record = asRecord(value);
  return {
    name: asString(record.name),
    type: asString(record.type, "string"),
    required: asBoolean(record.required),
    value: record.value as RuntimeValue,
    options: Array.isArray(record.options) ? record.options as RuntimeValue[] : [],
    connectable: asBoolean(record.connectable),
    dynamic: asBoolean(record.dynamic),
    depends_on: Array.isArray(record.depends_on) ? record.depends_on.map(String) : undefined,
    on_invalid: asString(record.on_invalid) as LocalRuntimeFormField["on_invalid"],
    unavailable_reason: asString(record.unavailable_reason) || null,
    ui: asRecord(record.ui)
  };
}

function formatOperation(operation: ProviderOperation) {
  return `${operation.id} (${operation.capability_definition_id})`;
}

function authValue(config: EngineInstance["auth_config"], key: "api_key" | "bearer_token" | "access_key" | "secret_key") {
  if (!config || typeof config !== "object" || !(key in config)) return "";
  const value = config[key as keyof typeof config];
  return typeof value === "string" ? value : "";
}

function engineSummary(engine: EngineInstance): EngineInstanceSummary {
  return {
    ...engine,
    unhealthy_reason: engine.unhealthy_reason ?? "",
    object_info_available: false,
    object_info_refreshed_at: null,
    object_info_stale: engine.application_engine_type_id === "comfyui",
  };
}

function errorText(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}
