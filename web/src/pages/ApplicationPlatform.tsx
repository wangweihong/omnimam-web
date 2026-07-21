import { type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  Boxes,
  Check,
  ChevronLeft,
  FileCode2,
  FileJson2,
  Link2,
  Pause,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  Search,
  ServerCog,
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
  get_application,
  get_application_run,
  get_application_template,
  list_application_engine_types,
  list_application_template_versions,
  list_application_templates,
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
  type ProviderCapabilityAvailability,
  type ProviderOperation,
  type RuntimeValue
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import { Card } from "../components/ui/card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "../components/ui/dialog";
import { FormGrid, FormGridItem, FormSection, MoreSettings } from "../components/ui/form-layout";
import { EngineInstanceSelectorDialog } from "../components/ui/engine-instance-selector-dialog";
import { EngineInstanceTable } from "../components/ui/engine-instance-table";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { queryKeys } from "../shared/query-keys";
import { ApplicationRunArtifactTable } from "../components/ui/application-run-artifact-table";

export type ApplicationPlatformViewMode = "applications" | "templates";

type JsonObject = Record<string, unknown>;

interface ListState {
  pageNum: number;
  pageSize: number;
  keyword: string;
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
const healthStatuses: EngineHealthStatus[] = ["unknown", "online", "offline", "degraded"];
const availabilityOptions: ProviderCapabilityAvailability[] = ["available", "disabled", "unavailable"];
const capabilitySourceTypes: CapabilitySourceType[] = ["provider_capability", "comfyui_workflow"];
const defaultJson = "{\n  \n}";
const defaultTemplateContract = "{\n  \"fields\": []\n}";
const defaultInputSchema = "{\n  \"type\": \"object\",\n  \"properties\": {}\n}";
const defaultOutputSchema = "{\n  \"type\": \"object\",\n  \"properties\": {}\n}";
const defaultParameterPolicies = "{\n  \n}";
const semanticVersionSchema = z.string().regex(/^[0-9]+\.[0-9]+\.[0-9]+(?:-[0-9A-Za-z.-]+)?(?:\+[0-9A-Za-z.-]+)?$/, "请输入合法语义版本，例如 1.0.0");
const jsonObjectTextSchema = z.string().superRefine((value, ctx) => {
  try {
    const parsed = JSON.parse(value || "{}");
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      ctx.addIssue({ code: z.ZodIssueCode.custom, message: "必须是 JSON object" });
    }
  } catch {
    ctx.addIssue({ code: z.ZodIssueCode.custom, message: "不是合法 JSON" });
  }
});
const requiredTextSchema = z.string().trim().min(1, "必填");
const positiveNumberSchema = z.number().min(1, "必须大于 0");
const applicationFormSchema = z.object({
  name: requiredTextSchema,
  capability_definition_id: z.string().optional(),
  visibility: z.enum(["private", "global"]),
  run_enabled: z.boolean(),
  canvas_enabled: z.boolean(),
  copy_enabled: z.boolean(),
  preset_enabled: z.boolean()
});
const applicationVersionFormSchema = z.object({
  semantic_version: semanticVersionSchema,
  application_template_version_id: requiredTextSchema,
  input_schema: jsonObjectTextSchema,
  output_schema: jsonObjectTextSchema,
  parameter_policies: jsonObjectTextSchema
});
const templateFormSchema = z.object({
  name: requiredTextSchema.optional(),
  capability_definition_id: z.string().optional(),
  capability_source_type: z.enum(["provider_capability", "comfyui_workflow"]),
  provider_capability_id: z.string().optional(),
  provider_operation_id: z.string().optional(),
  workflow_contract_revision: z.string().optional(),
  comfyui_api_workflow: jsonObjectTextSchema.optional(),
  template_contract: jsonObjectTextSchema
});
const engineFormSchema = z.object({
  name: requiredTextSchema,
  application_engine_type_id: z.string().optional(),
  base_url: z.string().url("请输入合法 URL"),
  auth_type: z.enum(["none", "api_key", "bearer_token", "ak_sk"]),
  api_key: z.string().optional(),
  bearer_token: z.string().optional(),
  access_key: z.string().optional(),
  secret_key: z.string().optional(),
  max_concurrency: positiveNumberSchema,
  request_timeout_seconds: positiveNumberSchema,
  task_timeout_seconds: positiveNumberSchema
}).superRefine((value, ctx) => {
  if (value.auth_type === "api_key" && !value.api_key?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["api_key"], message: "请输入 API Key" });
  if (value.auth_type === "bearer_token" && !value.bearer_token?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["bearer_token"], message: "请输入 Bearer Token" });
  if (value.auth_type === "ak_sk" && !value.access_key?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["access_key"], message: "请输入 Access Key" });
  if (value.auth_type === "ak_sk" && !value.secret_key?.trim()) ctx.addIssue({ code: z.ZodIssueCode.custom, path: ["secret_key"], message: "请输入 Secret Key" });
});
const bindingFormSchema = z.object({
  name: requiredTextSchema,
  provider_capability_id: z.string().optional(),
  restrictions: jsonObjectTextSchema
});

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
  const headerActions = (
    <div className="page-actions">
      <Button variant="outline" type="button" onClick={() => navigate("/applications/apps")}><ChevronLeft />返回应用</Button>
      <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新应用运行" disabled={runQuery.isFetching} onClick={() => void runQuery.refetch()}><RefreshCw className={runQuery.isFetching ? "animate-spin" : ""} /></Button></TooltipTrigger><TooltipContent>刷新应用运行</TooltipContent></Tooltip>
    </div>
  );

  return (
    <section className="application-platform-page">
      <PageHeader title="应用平台 / 应用运行 / 详情" actions={headerActions} />
      <ApiErrorView error={runQuery.error} title="无法加载应用运行" />
      {runQuery.isLoading ? <div className="task-detail-loading">正在加载应用运行...</div> : null}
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
            <Detail label="来源修订" value={run.source_revision} />
            <Detail label="创建时间" value={formatDateTime(run.created_at)} />
            <Detail label="更新时间" value={formatDateTime(run.updated_at)} />
          </Card>
          <div className="task-detail-main">
            <Card className="task-detail-section">
              <h3>任务投影</h3>
              <div className="task-detail-grid">
                <Detail label="创建状态" value={<StatusBadge value={run.task_creation_status} />} />
                <Detail label="AtomicTask" value={run.atomic_task_id ? <Button variant="link" size="xs" type="button" onClick={() => navigate(`/task-center/atomic/${encodeURIComponent(run.atomic_task_id || "")}`)}>{run.atomic_task ? `${run.atomic_task.name} · ${run.atomic_task.status}` : run.atomic_task_id}</Button> : "-"} />
                <Detail label="任务状态" value={run.task_status_projection || "-"} />
                <Detail label="任务版本" value={run.task_resource_version} />
                <Detail label="运行版本" value={run.resource_version} />
              </div>
              {run.task_creation_failure || run.failure_summary ? <NoticeList title="运行失败" items={[run.task_creation_failure, run.failure_summary].filter((item): item is string => Boolean(item))} tone="danger" /> : null}
            </Card>
            <Card className="task-detail-section">
              <h3>Artifact</h3>
              <ApplicationRunArtifactTable refs={artifactRefs} />
            </Card>
            <Card className="task-detail-section">
              <h3>执行快照</h3>
              <JsonBlock title="输入快照" value={run.input_snapshot} />
              <JsonBlock title="执行快照" value={run.execution_snapshot} />
              <JsonBlock title="输出映射快照" value={run.output_mapping_snapshot} />
              {run.output_values ? <JsonBlock title="输出值" value={run.output_values} /> : null}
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
  const [state, setState] = useState<ListState>({ pageNum: 0, pageSize: defaultPageSize, keyword: "" });
  const [applications, setApplications] = useState<Application[]>([]);
  const [total, setTotal] = useState(0);
  const [visibility, setVisibility] = useState<"" | "private" | "global">("");
  const [runEnabled, setRunEnabled] = useState("");
  const [selected, setSelected] = useState<Application | null>(null);
  const [versions, setVersions] = useState<LocalApplicationVersion[]>([]);
  const [runs, setRuns] = useState<LocalApplicationRun[]>([]);
  const [dialog, setDialog] = useState<"create" | "edit" | "version" | "run" | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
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
        keyword: state.keyword || undefined,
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
    setDetailLoading(true);
    try {
      const [versionResp] = await Promise.all([
        list_application_versions({ application_id: application.id, page_num: 0, page_size: 50, sort_field: "created_at", sort_order: "desc" })
      ]);
      setVersions((versionResp.items || []).map(asApplicationVersion));
    } catch (err) {
      toast.error("加载应用详情失败", err);
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [state.pageNum, state.pageSize, visibility, runEnabled]);

  function refreshFirstPage() {
    if (state.pageNum === 0) void load(0);
    else setState((current) => ({ ...current, pageNum: 0 }));
  }

  function onKeyword(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      refreshFirstPage();
    }
  }

  async function submitCreate(body: ApplicationCreateRequest) {
    setBusy(true);
    setDialogError(null);
    try {
      const app = unwrap(await create_application(body));
      toast.success("已创建应用", app.name);
      setDialog(null);
      await load(0);
      await loadDetail(app);
    } catch (err) {
      setDialogError(err);
      toast.error("创建应用失败", err);
    } finally {
      setBusy(false);
    }
  }

  async function submitEdit(body: ApplicationUpdateRequest) {
    if (!selected) return;
    setBusy(true);
    setDialogError(null);
    try {
      const app = unwrap(await update_application({ application_id: selected.id }, body));
      toast.success("已保存应用", app.name);
      setDialog(null);
      await load(state.pageNum);
      await loadDetail(app);
    } catch (err) {
      setDialogError(err);
      toast.error("保存应用失败", err);
    } finally {
      setBusy(false);
    }
  }

  async function submitVersion(body: LocalApplicationVersionCreateBody) {
    if (!selected) return;
    setBusy(true);
    setDialogError(null);
    try {
      const created = asApplicationVersion(unwrap(await create_application_version({ application_id: selected.id }, body)));
      const published = asApplicationVersion(unwrap(await publish_application_version({ application_version_id: created.id })));
      toast.success("已发布应用版本", published.semantic_version);
      setDialog(null);
      await loadDetail(selected);
    } catch (err) {
      setDialogError(err);
      toast.error("创建应用版本失败", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="application-platform-page">
      <PageHeader title="应用平台 / 应用" />
      <ApiErrorView error={error} title="无法加载应用" />
      <ListShell className="application-platform-shell">
        <ListToolbar leading={<strong>应用列表</strong>}>
          <ListSearchField value={state.keyword} onChange={(event) => setState((current) => ({ ...current, keyword: event.target.value }))} onKeyDown={onKeyword} placeholder="输入关键字筛选..." aria-label="搜索应用" />
          <ListSelectFilter label="可见性" value={visibility || "__all"} onValueChange={(value) => { setVisibility(value === "__all" ? "" : value as "private" | "global"); setState((current) => ({ ...current, pageNum: 0 })); }} options={[["__all", "全部"], ["private", "private"], ["global", "global"]]} />
          <ListSelectFilter label="运行" value={runEnabled || "__all"} onValueChange={(value) => { setRunEnabled(value === "__all" ? "" : value); setState((current) => ({ ...current, pageNum: 0 })); }} options={[["__all", "全部"], ["true", "允许"], ["false", "禁用"]]} />
          <Tooltip>
            <TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新应用列表" onClick={() => void load(currentPage)} disabled={loading}><RefreshCw /></Button></TooltipTrigger>
            <TooltipContent>刷新应用列表</TooltipContent>
          </Tooltip>
          <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog("create"); }}><Plus size={16} /> 新建应用</button>
        </ListToolbar>
        <ListTableViewport><ApplicationTable applications={applications} onOpen={loadDetail} onRun={(app) => { setSelected(app); void loadDetail(app); setDialogError(null); setDialog("run"); }} /></ListTableViewport>
        <TableFooter total={total} itemCount={applications.length} pageNum={currentPage} pageSize={state.pageSize} pageTotal={pageTotal} loading={loading} onPage={(pageNum) => setState((current) => ({ ...current, pageNum }))} onPageSize={(pageSize) => setState((current) => ({ ...current, pageNum: 0, pageSize }))} />
      </ListShell>

      {selected ? (
        <ApplicationDetail
          application={selected}
          versions={versions}
          runs={runs}
          loading={detailLoading}
          onRefresh={() => void loadDetail(selected)}
          onEdit={() => { setDialogError(null); setDialog("edit"); }}
          onNewVersion={() => { setDialogError(null); setDialog("version"); }}
          onRun={() => { setDialogError(null); setDialog("run"); }}
        />
      ) : null}

      {dialog === "create" ? <ApplicationDialog busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={(body) => void submitCreate(body as ApplicationCreateRequest)} /> : null}
      {dialog === "edit" && selected ? <ApplicationDialog application={selected} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={(body) => void submitEdit(body as ApplicationUpdateRequest)} /> : null}
      {dialog === "version" && selected ? <ApplicationVersionDialog busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitVersion} /> : null}
      {dialog === "run" && selected ? <RunDialog application={selected} versions={versions} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onCreated={(run) => { setRuns((current) => [run, ...current.filter((item) => item.id !== run.id)].slice(0, 20)); navigate(`/applications/runs/${encodeURIComponent(run.id)}`); }} /> : null}
    </section>
  );
}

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
      toast.success("已创建模板草稿", template.name);
      setDialog(null);
      await load(0);
      navigate(`/applications/templates/${encodeURIComponent(template.id)}`);
    } catch (err) {
      setDialogError(err);
      toast.error("创建模板失败", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="application-platform-page">
      <PageHeader title="应用平台 / 模板" />
      <ApiErrorView error={error} title="无法加载模板" />
      <ListShell className="application-platform-shell">
        <ListToolbar leading={<strong>模板列表</strong>}>
          <ListSearchField value={state.keyword} onChange={(event) => setState((current) => ({ ...current, keyword: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); refreshFirstPage(); } }} placeholder="输入关键字筛选..." aria-label="搜索应用模板" />
          <Tooltip>
            <TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新模板列表" onClick={() => void load(currentPage)} disabled={loading}><RefreshCw /></Button></TooltipTrigger>
            <TooltipContent>刷新模板列表</TooltipContent>
          </Tooltip>
          <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog("create"); }}><Plus size={16} /> 新建模板</button>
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
  canManageBindings,
}: {
  canManageEngines: boolean;
  canManageBindings: boolean;
}) {
  const toast = useToast();
  const [state, setState] = useState<ListState>({ pageNum: 0, pageSize: defaultPageSize, keyword: "" });
  const [engineTypes, setEngineTypes] = useState<ApplicationEngineType[]>([]);
  const [engines, setEngines] = useState<EngineInstanceSummary[]>([]);
  const [bindings, setBindings] = useState<EngineCapabilityBinding[]>([]);
  const [selected, setSelected] = useState<EngineInstanceSummary | null>(null);
  const [engineTypeFilter, setEngineTypeFilter] = useState("");
  const [healthFilter, setHealthFilter] = useState<EngineHealthStatus | "">("");
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"engine" | "binding" | null>(null);
  const [editingEngine, setEditingEngine] = useState<EngineInstance | null>(null);
  const [editingBinding, setEditingBinding] = useState<EngineCapabilityBinding | null>(null);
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

  async function loadBindings(engine: EngineInstanceSummary) {
    setSelected(engine);
    setDetailLoading(true);
    try {
      const resp = await list_engine_capability_bindings({ page_num: 0, page_size: 100, engine_instance_id: engine.id });
      setBindings(resp.items || []);
    } catch (err) {
      toast.error("加载能力绑定失败", err);
    } finally {
      setDetailLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [state.pageNum, state.pageSize, engineTypeFilter, healthFilter]);

  async function submitEngine(body: EngineInstanceCreateRequest | EngineInstanceUpdateRequest) {
    setBusy(true);
    setDialogError(null);
    try {
      const engine = editingEngine
        ? unwrap(await update_engine_instance({ engine_instance_id: editingEngine.id }, body as EngineInstanceUpdateRequest))
        : unwrap(await create_engine_instance(body as EngineInstanceCreateRequest));
      toast.success(editingEngine ? "已更新引擎实例" : "已创建引擎实例", engine.name);
      setDialog(null);
      setEditingEngine(null);
      await load(state.pageNum);
      if (canManageBindings) {
        await loadBindings({
          ...engine,
          unhealthy_reason: engine.unhealthy_reason ?? "",
          object_info_available: false,
          object_info_refreshed_at: null,
          object_info_stale: engine.application_engine_type_id === "comfyui",
        });
      }
    } catch (err) {
      setDialogError(err);
      toast.error(editingEngine ? "更新引擎失败" : "创建引擎失败", err);
    } finally {
      setBusy(false);
    }
  }

  async function submitBinding(body: EngineCapabilityBindingCreateRequest | EngineCapabilityBindingUpdateRequest) {
    setBusy(true);
    setDialogError(null);
    try {
      if (editingBinding) {
        unwrap(await update_engine_capability_binding({ binding_id: editingBinding.id }, body as EngineCapabilityBindingUpdateRequest));
        toast.success("已更新能力绑定", editingBinding.name);
      } else {
        const binding = unwrap(await create_engine_capability_binding(body as EngineCapabilityBindingCreateRequest));
        toast.success("已创建能力绑定", binding.name);
      }
      setDialog(null);
      setEditingBinding(null);
      if (selected) await loadBindings(selected);
    } catch (err) {
      setDialogError(err);
      toast.error(editingBinding ? "更新绑定失败" : "创建绑定失败", err);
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
      if (selected) await loadBindings(selected);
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
      toast.success(engine.enabled ? "已暂停引擎" : "已启用引擎", updated.name);
      setSelected((current) => current?.id === updated.id ? { ...current, enabled: updated.enabled } : current);
      await load(state.pageNum);
    } catch (err) {
      toast.error(engine.enabled ? "暂停引擎失败" : "启用引擎失败", err);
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
      toast.error("加载引擎详情失败", err);
    }
  }

  async function checkEngineHealth(engine: EngineInstanceSummary) {
    try {
      const result = unwrap(await check_engine_instance_health({ engine_instance_id: engine.id }));
      toast.success("健康检查完成", `${result.health_status}${result.failure_summary ? ` / ${result.failure_summary}` : ""}`);
      await load(state.pageNum);
      await loadBindings(engine);
    } catch (err) {
      toast.error("健康检查失败", err);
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
      toast.success("object_info 刷新完成", result.refreshed_at ? formatDateTime(result.refreshed_at) : engine.name);
      await load(state.pageNum);
      if (objectInfoEngine?.id === engine.id) await viewObjectInfo(engine);
    } catch (err) {
      toast.error("刷新 object_info 失败", err);
    } finally {
      setRefreshingObjectInfoID(null);
    }
  }

  function confirmDeleteEngine(engine: EngineInstanceSummary) {
    setConfirm({
      title: "删除引擎",
      description: `删除未被历史运行引用的引擎实例：${engine.name}`,
      label: "删除",
      onConfirm: async () => {
        await delete_engine_instance({ engine_instance_id: engine.id });
        toast.success("已删除引擎", engine.name);
        if (selected?.id === engine.id) setSelected(null);
      }
    });
  }

  return (
    <section className="application-platform-page">
      <PageHeader title="应用平台 / 引擎" />
      <ApiErrorView error={error} title="无法加载引擎实例" />
      <ListShell className="application-platform-shell">
        <ListToolbar leading={<strong>引擎列表</strong>}>
          <ListSearchField value={state.keyword} onChange={(event) => setState((current) => ({ ...current, keyword: event.target.value }))} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); state.pageNum === 0 ? void load(0) : setState((current) => ({ ...current, pageNum: 0 })); } }} placeholder="输入关键字筛选..." aria-label="搜索引擎" />
          <ListSelectFilter label="类型" value={engineTypeFilter || "__all"} onValueChange={(value) => { setEngineTypeFilter(value === "__all" ? "" : value); setState((current) => ({ ...current, pageNum: 0 })); }} options={[["__all", "全部类型"], ...engineTypes.map((type) => [type.id, type.name] as [string, string])]} />
          <ListSelectFilter label="健康" value={healthFilter || "__all"} onValueChange={(value) => { setHealthFilter(value === "__all" ? "" : value as EngineHealthStatus); setState((current) => ({ ...current, pageNum: 0 })); }} options={[["__all", "全部状态"], ...healthStatuses.map((status) => [status, status] as [string, string])]} />
          <Tooltip>
            <TooltipTrigger asChild><Button variant="outline" size="icon" type="button" aria-label="刷新引擎列表" disabled={loading} onClick={() => void load(currentPage)}><RefreshCw /></Button></TooltipTrigger>
            <TooltipContent>刷新引擎列表</TooltipContent>
          </Tooltip>
          {canManageEngines ? <Button type="button" onClick={() => { setEditingEngine(null); setDialogError(null); setDialog("engine"); }}><Plus size={16} />新建引擎</Button> : null}
        </ListToolbar>
        <ListTableViewport>
        <EngineInstanceTable
          engines={engines}
          onRowClick={canManageBindings ? loadBindings : undefined}
          renderActions={(engine) => <>
            {engine.application_engine_type_id === "comfyui" ? <>
              <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`查看引擎 ${engine.name} 的 object_info`} disabled={!engine.object_info_available} onClick={() => void viewObjectInfo(engine)}><FileJson2 size={15} /></Button></TooltipTrigger><TooltipContent>{engine.object_info_available ? "查看 object_info" : "尚无 object_info"}</TooltipContent></Tooltip>
              {canManageEngines ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`刷新引擎 ${engine.name} 的 object_info`} disabled={refreshingObjectInfoID === engine.id || !engine.enabled || engine.health_status !== "online"} onClick={() => void refreshObjectInfo(engine)}><RefreshCw className={refreshingObjectInfoID === engine.id ? "spin" : ""} size={15} /></Button></TooltipTrigger><TooltipContent>{!engine.enabled ? "实例已停用" : engine.health_status !== "online" ? "实例当前不在线" : "刷新 object_info"}</TooltipContent></Tooltip> : null}
            </> : null}
            {canManageEngines ? <>
              <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" type="button" aria-label={`${engine.enabled ? "暂停" : "启用"}引擎 ${engine.name}`} disabled={togglingEngineId === engine.id} onClick={() => void toggleEngine(engine)}>{engine.enabled ? <Pause size={15} /> : <Play size={15} />}</Button></TooltipTrigger><TooltipContent>{engine.enabled ? "暂停引擎" : "启用引擎"}</TooltipContent></Tooltip>
              <button className="icon-button" type="button" title="编辑引擎" aria-label="编辑引擎" onClick={() => void editEngine(engine)}><ServerCog size={15} /></button>
              <button className="icon-button" type="button" title="健康检查" aria-label="健康检查" onClick={() => void checkEngineHealth(engine)}><Activity size={15} /></button>
              <button className="icon-button danger" type="button" title="删除引擎" aria-label="删除引擎" onClick={() => confirmDeleteEngine(engine)}><Trash2 size={15} /></button>
            </> : null}
          </>}
        />
        </ListTableViewport>
        <TableFooter total={total} itemCount={engines.length} pageNum={currentPage} pageSize={state.pageSize} pageTotal={pageTotal} loading={loading} onPage={(pageNum) => setState((current) => ({ ...current, pageNum }))} onPageSize={(pageSize) => setState((current) => ({ ...current, pageNum: 0, pageSize }))} />
      </ListShell>

      {selected && canManageBindings ? (
        <EngineBindingPanel
          engine={selected}
          bindings={bindings}
          loading={detailLoading}
          onRefresh={() => void loadBindings(selected)}
          onCreate={() => { setEditingBinding(null); setDialogError(null); setDialog("binding"); }}
          onEdit={(binding) => { setEditingBinding(binding); setDialogError(null); setDialog("binding"); }}
          onDelete={(binding) => setConfirm({
            title: "删除能力绑定",
            description: `删除绑定：${binding.name}`,
            label: "删除",
            onConfirm: async () => {
              await delete_engine_capability_binding({ binding_id: binding.id });
              toast.success("已删除绑定", binding.name);
            }
          })}
        />
      ) : null}

      {dialog === "engine" ? <EngineDialog engine={editingEngine} engineTypes={engineTypes} busy={busy} error={dialogError} onCancel={() => { setDialog(null); setEditingEngine(null); }} onSubmit={submitEngine} /> : null}
      {dialog === "binding" && selected ? <BindingDialog engine={selected} binding={editingBinding} busy={busy} error={dialogError} onCancel={() => { setDialog(null); setEditingBinding(null); }} onSubmit={submitBinding} /> : null}
      {confirm ? <ConfirmDialog title={confirm.title} description={confirm.description} confirmLabel={confirm.label} tone="danger" busy={busy} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
      {objectInfoEngine ? <ObjectInfoDialog engine={objectInfoEngine} value={objectInfo} loading={objectInfoLoading} error={objectInfoError} onClose={() => setObjectInfoEngine(null)} /> : null}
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
      <DialogContent className="object-info-dialog">
        <DialogHeader><DialogTitle>object_info / {engine.name}</DialogTitle></DialogHeader>
        {value ? <div className="object-info-meta">
          <span>ComfyUI {value.comfyui_version || "-"}</span>
          <span>{value.refreshed_at ? formatDateTime(value.refreshed_at) : "-"}</span>
          <StatusBadge value={value.stale ? "stale" : "available"} />
          <span>{Object.keys(value.object_info).length} 个节点类型</span>
        </div> : null}
        {loading ? <div className="empty-state">正在加载 object_info...</div> : null}
        <ApiErrorView error={error} title="无法读取 object_info" />
        {value ? <pre className="object-info-raw">{raw}</pre> : null}
        <DialogFooter><Button type="button" variant="outline" onClick={onClose}>关闭</Button></DialogFooter>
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
      toast.success("已发布模板版本", `v${published.version}`);
      await load();
    } catch (err) {
      toast.error("发布模板版本失败", err);
    }
  }

  async function submitVersion(body: LocalTemplateVersionCreateBody) {
    if (!template) return;
    setBusy(true);
    setDialogError(null);
    try {
      const version = asTemplateVersion(unwrap(await create_application_template_version({ application_template_id: template.id }, body)));
      toast.success("已创建模板版本", `v${version.version}`);
      setDialog(null);
      await load();
    } catch (err) {
      setDialogError(err);
      toast.error("创建模板版本失败", err);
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
      toast.success("已创建并发布应用", `${app.name} ${published.semantic_version}`);
      setDialog(null);
      navigate("/applications/apps");
    } catch (err) {
      setDialogError(err);
      toast.error("从模板创建应用失败", err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="application-platform-page">
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button className="task-detail-back" type="button" onClick={() => navigate("/applications/templates")}><ChevronLeft size={17} /> 返回模板列表</button>
          <span>/</span><span>应用平台 / 模板</span><span>/</span><strong>{template?.name || templateId}</strong>
        </div>
        <button className="button" type="button" onClick={() => void load()} disabled={loading}><RefreshCw size={16} /> 刷新</button>
      </div>
      <ApiErrorView error={error} title="无法加载模板详情" />
      {loading && !template ? <div className="panel task-detail-empty">正在加载模板详情...</div> : null}
      {template ? (
        <div className="task-detail-layout" aria-busy={loading}>
          <aside className="panel task-detail-control">
            <section>
              <h2>通用信息</h2>
              <div className="task-control-list">
                <Detail label="名称" value={template.name} />
                <Detail label="模板 ID" value={template.id} />
                <Detail label="能力定义" value={template.capability_definition_id} />
                <Detail label="来源" value={template.capability_source_type} />
                <Detail label="当前版本" value={template.current_version_id || "-"} />
                <Detail label="创建时间" value={formatDateTime(template.created_at)} />
                <Detail label="更新时间" value={formatDateTime(template.updated_at)} />
              </div>
            </section>
          </aside>
          <main className="task-detail-main">
            <section className="task-detail-section">
              <div className="task-detail-section-title">
                <h2>模板版本</h2>
                <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog("version"); }}><Plus size={16} /> 新建版本</button>
              </div>
              <TemplateVersionTable
                versions={versions}
                onPublish={publishVersion}
                onCreateApp={(version) => { setSelectedVersion(version); setDialogError(null); setDialog("application"); }}
              />
            </section>
          </main>
        </div>
      ) : !loading ? <div className="panel task-detail-empty">暂无模板详情</div> : null}
      {dialog === "version" && template ? <TemplateVersionDialog template={template} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitVersion} /> : null}
      {dialog === "application" && selectedVersion ? <TemplateApplicationDialog version={selectedVersion} busy={busy} error={dialogError} onCancel={() => setDialog(null)} onSubmit={submitApplication} /> : null}
    </section>
  );
}

function ApplicationTable({ applications, onOpen, onRun }: { applications: Application[]; onOpen: (application: Application) => void; onRun: (application: Application) => void }) {
  return (
    <div className="table application-platform-table" aria-label="应用列表">
      <div className="table-head application-platform-app-row"><span>序号</span><span>应用</span><span>能力定义</span><span>可见性</span><span>运行</span><span>画布</span><span>当前版本</span><span>动作</span></div>
      {applications.length === 0 ? <div className="table-row task-empty-row">暂无应用</div> : applications.map((application, index) => (
        <div className="table-row application-platform-app-row clickable" key={application.id} onClick={() => onOpen(application)} role="button" tabIndex={0}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span><strong>{application.name}</strong><small>{application.id}</small></span>
          <span>{application.capability_definition_id}</span>
          <span><StatusBadge value={application.visibility} /></span>
          <span><StatusBadge value={application.run_enabled ? "enabled" : "disabled"} /></span>
          <span><StatusBadge value={application.canvas_enabled ? "enabled" : "disabled"} /></span>
          <span>{application.current_version_id || "-"}</span>
          <span className="task-actions" onClick={(event) => event.stopPropagation()}>
            <button className="icon-button" type="button" title="创建运行" aria-label="创建运行" disabled={!application.run_enabled || !application.current_version_id} onClick={() => onRun(application)}><Play size={15} /></button>
          </span>
        </div>
      ))}
    </div>
  );
}

function TemplateTable({ templates, onOpen }: { templates: ApplicationTemplate[]; onOpen: (template: ApplicationTemplate) => void }) {
  return (
    <div className="table application-platform-table" aria-label="模板列表">
      <div className="table-head application-platform-template-row"><span>序号</span><span>模板</span><span>能力定义</span><span>来源</span><span>当前版本</span><span>更新时间</span><span>动作</span></div>
      {templates.length === 0 ? <div className="table-row task-empty-row">暂无模板</div> : templates.map((template, index) => (
        <div className="table-row application-platform-template-row clickable" key={template.id} onClick={() => onOpen(template)} role="button" tabIndex={0}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span><strong>{template.name}</strong><small>{template.id}</small></span>
          <span>{template.capability_definition_id}</span>
          <span><StatusBadge value={template.capability_source_type} /></span>
          <span>{template.current_version_id || "-"}</span>
          <span>{formatDateTime(template.updated_at)}</span>
          <span className="task-actions"><button className="icon-button" type="button" title="查看模板" aria-label="查看模板"><FileCode2 size={15} /></button></span>
        </div>
      ))}
    </div>
  );
}

function ApplicationDetail({ application, versions, runs, loading, onRefresh, onEdit, onNewVersion, onRun }: {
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
    <section className="task-detail-section application-detail-panel" aria-busy={loading}>
      <div className="task-detail-section-title">
        <h2>应用详情：{application.name}</h2>
        <div className="page-actions">
          <button className="button" type="button" onClick={onRefresh}><RefreshCw size={16} /> 刷新详情</button>
          <button className="button" type="button" onClick={onNewVersion}><Plus size={16} /> 新建版本</button>
          <button className="button" type="button" disabled={!application.current_version_id || !application.run_enabled} onClick={onRun}><Play size={16} /> 创建运行</button>
          <button className="button primary" type="button" onClick={onEdit}><Boxes size={16} /> 编辑应用</button>
        </div>
      </div>
      <div className="application-detail-grid">
        <div className="application-readonly-card">
          <InfoStrip items={[
            ["能力定义", application.capability_definition_id],
            ["可见性", application.visibility],
            ["当前版本", application.current_version_id || "-"],
            ["运行", application.run_enabled ? "enabled" : "disabled"],
            ["画布", application.canvas_enabled ? "enabled" : "disabled"]
          ]} />
        </div>
      </div>
      <ApplicationVersionTable versions={versions} />
      <ApplicationRunList runs={runs} />
    </section>
  );
}

function EngineBindingPanel({ engine, bindings, loading, onRefresh, onCreate, onEdit, onDelete }: {
  engine: EngineInstanceSummary;
  bindings: EngineCapabilityBinding[];
  loading: boolean;
  onRefresh: () => void;
  onCreate: () => void;
  onEdit: (binding: EngineCapabilityBinding) => void;
  onDelete: (binding: EngineCapabilityBinding) => void;
}) {
  return (
    <section className="task-detail-section application-detail-panel" aria-busy={loading}>
      <div className="task-detail-section-title">
        <h2>引擎能力绑定：{engine.name}</h2>
        <div className="page-actions">
          <button className="button" type="button" onClick={onRefresh}><RefreshCw size={16} /> 刷新绑定</button>
          <button className="button primary" type="button" onClick={onCreate}><Link2 size={16} /> 新建绑定</button>
        </div>
      </div>
      <div className="table application-platform-table">
        <div className="table-head engine-binding-row"><span>序号</span><span>绑定</span><span>能力</span><span>修订</span><span>启用</span><span>有效状态</span><span>更新时间</span><span>动作</span></div>
        {bindings.length === 0 ? <div className="table-row task-empty-row">暂无能力绑定</div> : bindings.map((binding, index) => (
          <div className="table-row engine-binding-row" key={binding.id}>
            <span className="table-sequence-cell">{index + 1}</span>
            <span><strong>{binding.name}</strong><small>{binding.id}</small></span>
            <span>{binding.provider_capability_id}</span>
            <span>{binding.provider_capability_revision}</span>
            <span><StatusBadge value={binding.enabled ? "enabled" : "disabled"} /></span>
            <span><StatusBadge value={binding.effective_status} /></span>
            <span>{formatDateTime(binding.updated_at)}</span>
            <span className="task-actions">
              <button className="icon-button" type="button" title="编辑绑定" aria-label="编辑绑定" onClick={() => onEdit(binding)}><ServerCog size={15} /></button>
              <button className="icon-button danger" type="button" title="删除绑定" aria-label="删除绑定" onClick={() => onDelete(binding)}><Trash2 size={15} /></button>
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

function ApplicationVersionTable({ versions }: { versions: LocalApplicationVersion[] }) {
  return (
    <div className="table application-run-table">
      <div className="table-head application-run-row"><span>序号</span><span>版本</span><span>状态</span><span>模板版本</span><span>发布于</span><span>更新时间</span></div>
      {versions.length === 0 ? <div className="table-row task-empty-row">暂无应用版本</div> : versions.map((version, index) => (
        <div className="table-row application-run-row" key={version.id}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span><strong>{version.semantic_version}</strong><small>{version.id}</small></span>
          <span><StatusBadge value={version.status} /></span>
          <span>{version.application_template_version_id}</span>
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
    <div className="table application-run-table">
      <div className="table-head application-run-row"><span>序号</span><span>运行</span><span>AtomicTask</span><span>创建状态</span><span>任务投影</span><span>来源修订</span><span>制品</span></div>
      {runs.length === 0 ? <div className="table-row task-empty-row">暂无应用运行</div> : runs.map((run, index) => (
        <div className="table-row application-run-row" key={run.id} role="button" tabIndex={0} onClick={() => navigate(`/applications/runs/${encodeURIComponent(run.id)}`)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); navigate(`/applications/runs/${encodeURIComponent(run.id)}`); } }}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span><strong>{run.id}</strong><small>{formatDateTime(run.created_at)}</small></span>
          <span>{run.atomic_task_id || "-"}</span>
          <span><StatusBadge value={run.task_creation_status} /></span>
          <span>{run.task_status_projection || "-"}</span>
          <span>{run.source_revision}</span>
          <span>{run.artifacts.length ? run.artifacts.map((artifact) => `${artifact.output_key}:${artifact.artifact_processing_status}/${artifact.artifact_registration_status}`).join(", ") : run.failure_summary || "-"}</span>
        </div>
      ))}
    </div>
  );
}

function TemplateVersionTable({ versions, onPublish, onCreateApp }: { versions: LocalTemplateVersion[]; onPublish: (version: LocalTemplateVersion) => void; onCreateApp: (version: LocalTemplateVersion) => void }) {
  return (
    <div className="table application-platform-table">
      <div className="table-head application-platform-template-row"><span>序号</span><span>版本</span><span>状态</span><span>来源</span><span>能力/工作流</span><span>发布于</span><span>动作</span></div>
      {versions.length === 0 ? <div className="table-row task-empty-row">暂无模板版本</div> : versions.map((version, index) => (
        <div className="table-row application-platform-template-row" key={version.id}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span><strong>v{version.version}</strong><small>{version.id}</small></span>
          <span><StatusBadge value={version.status} /></span>
          <span>{version.capability_source_type}</span>
          <span>{version.provider_capability_id || version.workflow_contract_revision || "-"}</span>
          <span>{formatDateTime(version.published_at || "")}</span>
          <span className="task-actions">
            <button className="icon-button" type="button" title="发布模板版本" aria-label="发布模板版本" disabled={version.status === "published"} onClick={() => onPublish(version)}><Rocket size={15} /></button>
            <button className="icon-button" type="button" title="创建应用" aria-label="创建应用" disabled={version.status !== "published"} onClick={() => onCreateApp(version)}><Wand2 size={15} /></button>
          </span>
        </div>
      ))}
    </div>
  );
}

function ApplicationDialog({ application, busy, error, onCancel, onSubmit }: { application?: Application; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: ApplicationCreateRequest | ApplicationUpdateRequest) => void }) {
  const validate = useFormGuard(applicationFormSchema);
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
    <ModalFrame title={application ? "编辑应用" : "新建应用"} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title="基本信息">
          <FormGrid>
            <RequiredText label="名称" value={name} onChange={setName} />
            {!application ? <RequiredText label="能力定义 ID" value={capabilityDefinitionID} onChange={setCapabilityDefinitionID} /> : null}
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
            <FormGridItem fullWidth><TextareaField label="描述" value={description} onChange={setDescription} rows={3} /></FormGridItem>
            <FormSelectField label="可见性" value={visibility} onChange={(value) => setVisibility(value as "private" | "global")} options={[["private", "private"], ["global", "global"]]} />
            <CheckboxField label="允许运行" checked={runEnabled} onChange={setRunEnabled} />
            <CheckboxField label="允许画布引用" checked={canvasEnabled} onChange={setCanvasEnabled} />
            <CheckboxField label="允许复制" checked={copyEnabled} onChange={setCopyEnabled} />
            <CheckboxField label="允许预设创建" checked={presetEnabled} onChange={setPresetEnabled} />
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={application ? "保存" : "创建"} />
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
  const validate = useFormGuard(applicationVersionFormSchema);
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
      input_schema: parseJsonObject(inputSchema, "输入 Schema"),
      output_schema: parseJsonObject(outputSchema, "输出 Schema"),
      parameter_policies: parseJsonObject(policies, "参数策略")
    });
  }

  return (
    <ModalFrame title="新建并发布应用版本" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title="版本信息">
          <FormGrid>
            <RequiredText label="语义版本" value={semanticVersion} onChange={setSemanticVersion} />
            <RequiredText label="模板版本 ID" value={templateVersionID} onChange={setTemplateVersionID} />
          </FormGrid>
        </FormSection>
        <FormSection title="版本契约">
          <FormGrid>
            <FormGridItem fullWidth><JsonField label="输入 Schema" value={inputSchema} onChange={setInputSchema} required /></FormGridItem>
            <FormGridItem fullWidth><JsonField label="输出 Schema" value={outputSchema} onChange={setOutputSchema} required /></FormGridItem>
            <FormGridItem fullWidth><JsonField label="参数策略" value={policies} onChange={setPolicies} required /></FormGridItem>
          </FormGrid>
        </FormSection>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel="创建并发布" />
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
      const run = unwrap(await create_application_run({ application_id: application.id }, { application_version_id: versionID, engine_instance_id: engineID || undefined, inputs: values, idempotency_key: crypto.randomUUID() }));
      toast.success("已创建应用运行", run.id);
      onCreated(run);
      onCancel();
    } catch (err) {
      setLocalError(err);
      toast.error("创建运行失败", err);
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
    <ModalFrame title="创建应用运行" error={error || localError} busy={busy || submitting} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title="运行配置">
          <FormGrid>
            <FormGridItem fullWidth><FormSelectField label="应用版本" value={versionID} onChange={(value) => { setEngineID(""); setSelectedEngine(null); setVersionID(value); }} required options={versions.map((version) => [version.id, `${version.semantic_version} / ${version.status}`] as [string, string])} /></FormGridItem>
          </FormGrid>
        </FormSection>
        {loading ? <div className="task-empty-row">正在解析运行表单...</div> : null}
        {formSchema ? (
          <>
            <InfoStrip items={[["来源", formSchema.capability_source_type], ["Revision", formSchema.source_revision], ["兼容引擎", formSchema.compatible_engine_instance_ids.length]]} />
            {formSchema.changes.length ? <NoticeList title="系统修正" items={formSchema.changes.map((change) => `${change.field}: ${change.strategy} / ${change.reason}`)} /> : null}
            {formSchema.violations.length ? <NoticeList title="未解决违规" tone="danger" items={formSchema.violations.map((violation) => `${violation.field}: ${violation.message}`)} /> : null}
            {requiredRuntimeFields.length ? (
              <FormSection title="必填参数">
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
              <FormFieldRow label="指定引擎实例">
                <Button className="workflow-engine-selector-trigger" type="button" variant="outline" disabled={loading || !formSchema} onClick={() => setShowEngineSelector(true)}>
                  {selectedEngine ? <><span>{selectedEngine.name}</span><StatusBadge value={selectedEngine.health_status} /></> : <span className="workflow-engine-selector-placeholder">由系统自动选择</span>}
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
        <DialogActions busy={busy || submitting} onCancel={onCancel} submitLabel="创建运行" disabled={!formSchema || formSchema.violations.length > 0 || !versionID} />
      </form>
      {showEngineSelector ? <EngineInstanceSelectorDialog
        title="选择应用运行引擎"
        selectedIDs={engineID ? [engineID] : []}
        selectableIDs={formSchema?.compatible_engine_instance_ids || []}
        allowClear
        getDisabledReason={(engine) => !engine.enabled ? "实例已停用" : undefined}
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
  const validate = useFormGuard(templateFormSchema);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [capabilityDefinitionID, setCapabilityDefinitionID] = useState("");
  const [providerCapability, setProviderCapability] = useState<ProviderCapability | null>(null);
  const [providerOperationID, setProviderOperationID] = useState("");
  const [templateContractText, setTemplateContractText] = useState(defaultTemplateContract);

  const operations = providerCapability?.operations || [];

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validate({
        name,
        capability_definition_id: capabilityDefinitionID,
        capability_source_type: "provider_capability",
        provider_capability_id: providerCapability?.id,
        provider_operation_id: providerOperationID,
        template_contract: templateContractText
      });
    } catch {
      return;
    }
    const common = {
      name: name.trim(),
      description: description.trim() || undefined,
      capability_definition_id: capabilityDefinitionID.trim(),
      capability_source_type: "provider_capability" as const,
      provider_capability_id: providerCapability?.id || "",
      provider_operation_id: providerOperationID,
      template_contract: parseJsonObject(templateContractText, "模板契约")
    };
    onSubmit(common);
  }

  return (
    <ModalFrame title="新建模板" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title="基本信息">
          <FormGrid>
            <RequiredText label="名称" value={name} onChange={setName} />
            <RequiredText label="能力定义 ID" value={capabilityDefinitionID} onChange={setCapabilityDefinitionID} />
          </FormGrid>
        </FormSection>
        <FormSection title="能力来源">
          <FormGrid>
            <FormGridItem fullWidth><InfoStrip items={[["来源", "provider_capability"]]} /></FormGridItem>
            <FormGridItem fullWidth><ProviderCapabilityPicker selected={providerCapability} onSelect={(capability) => { setProviderCapability(capability); const operation = capability.operations[0]; setProviderOperationID(operation?.id || ""); setCapabilityDefinitionID(operation?.capability_definition_id || ""); }} /></FormGridItem>
            <FormGridItem fullWidth><FormSelectField label="Provider Operation" value={providerOperationID || "__empty"} onChange={(value) => { setProviderOperationID(value === "__empty" ? "" : value); const operation = operations.find((item) => item.id === value); if (operation) setCapabilityDefinitionID(operation.capability_definition_id); }} required options={[["__empty", "请选择 Operation"], ...operations.map((operation) => [operation.id, `${operation.id} / ${operation.capability_definition_id}`] as [string, string])]} /></FormGridItem>
            <FormGridItem fullWidth><JsonField label="Template Contract" value={templateContractText} onChange={setTemplateContractText} required /></FormGridItem>
          </FormGrid>
        </FormSection>
        <MoreSettings configuredCount={countConfigured(Boolean(description.trim()))}>
          <FormGrid>
            <FormGridItem fullWidth><TextareaField label="描述" value={description} onChange={setDescription} rows={2} /></FormGridItem>
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel="创建模板" />
      </form>
    </ModalFrame>
  );
}

type LocalTemplateVersionCreateBody = {
  capability_source_type: CapabilitySourceType;
  provider_capability_id?: string;
  provider_operation_id?: string;
  comfyui_api_workflow?: JsonObject;
  template_contract: JsonObject;
};

function TemplateVersionDialog({ template, busy, error, onCancel, onSubmit }: { template: ApplicationTemplate; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: LocalTemplateVersionCreateBody) => void }) {
  const validate = useFormGuard(templateFormSchema);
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
      template_contract: parseJsonObject(templateContractText, "模板契约")
    };
    if (sourceType === "provider_capability") {
      onSubmit({ ...common, provider_capability_id: providerCapability?.id || "", provider_operation_id: providerOperationID });
    } else {
      onSubmit({ ...common, comfyui_api_workflow: parseJsonObject(workflowText, "ComfyUI API Workflow") });
    }
  }

  return (
    <ModalFrame title="新建模板版本" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title="版本能力来源">
          <FormGrid>
            <FormGridItem fullWidth><FormSelectField label="来源" value={sourceType} onChange={(value) => setSourceType(value as CapabilitySourceType)} required options={capabilitySourceTypes.map((item) => [item, item] as [string, string])} /></FormGridItem>
            {sourceType === "provider_capability" ? (
              <>
                <FormGridItem fullWidth><ProviderCapabilityPicker selected={providerCapability} onSelect={(capability) => { setProviderCapability(capability); setProviderOperationID(capability.operations[0]?.id || ""); }} /></FormGridItem>
                <FormGridItem fullWidth><FormSelectField label="Provider Operation" value={providerOperationID || "__empty"} onChange={(value) => setProviderOperationID(value === "__empty" ? "" : value)} required options={[["__empty", "请选择 Operation"], ...(providerCapability?.operations || []).map((operation) => [operation.id, operation.id] as [string, string])]} /></FormGridItem>
              </>
            ) : (
              <FormGridItem fullWidth><JsonField label="ComfyUI API Workflow" value={workflowText} onChange={setWorkflowText} required /></FormGridItem>
            )}
            <FormGridItem fullWidth><JsonField label="Template Contract" value={templateContractText} onChange={setTemplateContractText} required /></FormGridItem>
          </FormGrid>
        </FormSection>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel="创建版本" />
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

function TemplateApplicationDialog({ version, busy, error, onCancel, onSubmit }: { version: LocalTemplateVersion; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: TemplateApplicationCreateBody) => void }) {
  const validateApp = useFormGuard(applicationFormSchema);
  const validateVersion = useFormGuard(applicationVersionFormSchema);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [visibility, setVisibility] = useState<"private" | "global">("private");
  const [runEnabled, setRunEnabled] = useState(true);
  const [canvasEnabled, setCanvasEnabled] = useState(true);
  const [copyEnabled, setCopyEnabled] = useState(false);
  const [presetEnabled, setPresetEnabled] = useState(false);
  const [semanticVersion, setSemanticVersion] = useState("1.0.0");
  const [inputSchema, setInputSchema] = useState(defaultInputSchema);
  const [outputSchema, setOutputSchema] = useState(defaultOutputSchema);
  const [policies, setPolicies] = useState(defaultParameterPolicies);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    try {
      validateApp({ name, visibility, run_enabled: runEnabled, canvas_enabled: canvasEnabled, copy_enabled: copyEnabled, preset_enabled: presetEnabled });
      validateVersion({ semantic_version: semanticVersion, application_template_version_id: version.id, input_schema: inputSchema, output_schema: outputSchema, parameter_policies: policies });
    } catch {
      return;
    }
    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      visibility,
      run_enabled: runEnabled,
      canvas_enabled: canvasEnabled,
      copy_enabled: copyEnabled,
      preset_enabled: presetEnabled,
      semantic_version: semanticVersion.trim(),
      input_schema: parseJsonObject(inputSchema, "输入 Schema"),
      output_schema: parseJsonObject(outputSchema, "输出 Schema"),
      parameter_policies: parseJsonObject(policies, "参数策略")
    });
  }

  return (
    <ModalFrame title="从模板创建应用" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <InfoStrip items={[["模板版本", version.id], ["来源", version.capability_source_type], ["Revision", version.source_revision]]} />
        <FormSection title="应用与版本">
          <FormGrid>
            <RequiredText label="应用名称" value={name} onChange={setName} />
            <RequiredText label="语义版本" value={semanticVersion} onChange={setSemanticVersion} />
          </FormGrid>
        </FormSection>
        <FormSection title="版本契约">
          <FormGrid>
            <FormGridItem fullWidth><JsonField label="输入 Schema" value={inputSchema} onChange={setInputSchema} required /></FormGridItem>
            <FormGridItem fullWidth><JsonField label="输出 Schema" value={outputSchema} onChange={setOutputSchema} required /></FormGridItem>
            <FormGridItem fullWidth><JsonField label="参数策略" value={policies} onChange={setPolicies} required /></FormGridItem>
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
            <FormGridItem fullWidth><TextareaField label="描述" value={description} onChange={setDescription} rows={2} /></FormGridItem>
            <FormSelectField label="可见性" value={visibility} onChange={(value) => setVisibility(value as "private" | "global")} options={[["private", "private"], ["global", "global"]]} />
            <CheckboxField label="允许运行" checked={runEnabled} onChange={setRunEnabled} />
            <CheckboxField label="允许画布引用" checked={canvasEnabled} onChange={setCanvasEnabled} />
            <CheckboxField label="允许复制" checked={copyEnabled} onChange={setCopyEnabled} />
            <CheckboxField label="允许预设创建" checked={presetEnabled} onChange={setPresetEnabled} />
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel="创建并发布应用" />
      </form>
    </ModalFrame>
  );
}

function EngineDialog({ engine, engineTypes, busy, error, onCancel, onSubmit }: { engine: EngineInstance | null; engineTypes: ApplicationEngineType[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: EngineInstanceCreateRequest | EngineInstanceUpdateRequest) => void }) {
  const validate = useFormGuard(engineFormSchema);
  const [name, setName] = useState(engine?.name || "");
  const [description, setDescription] = useState(engine?.description || "");
  const [engineTypeID, setEngineTypeID] = useState(engine?.application_engine_type_id || engineTypes[0]?.id || "");
  const [baseURL, setBaseURL] = useState(engine?.base_url || "");
  const [authType, setAuthType] = useState<"none" | "api_key" | "bearer_token" | "ak_sk">(engine?.auth_type || "none");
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
      validate({ name, application_engine_type_id: engineTypeID, base_url: baseURL, auth_type: authType, api_key: apiKey, bearer_token: bearerToken, access_key: accessKey, secret_key: secretKey, max_concurrency: maxConcurrency, request_timeout_seconds: requestTimeout, task_timeout_seconds: taskTimeout });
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
    else onSubmit({ ...body, application_engine_type_id: engineTypeID });
  }

  return (
    <ModalFrame title={engine ? "编辑引擎实例" : "新建引擎实例"} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormSection title="基本信息">
          <FormGrid>
            <RequiredText label="名称" value={name} onChange={setName} />
            {!engine ? <FormSelectField label="引擎类型" value={engineTypeID || "__empty"} onChange={(value) => setEngineTypeID(value === "__empty" ? "" : value)} required options={[["__empty", "请选择引擎类型"], ...engineTypes.map((type) => [type.id, `${type.name} / ${type.id}`] as [string, string])]} /> : <InfoStrip items={[["引擎类型", engine.application_engine_type_id]]} />}
          </FormGrid>
        </FormSection>
        <FormSection title="连接与运行">
          <FormGrid>
            <FormGridItem fullWidth><RequiredText label="Base URL" value={baseURL} onChange={setBaseURL} /></FormGridItem>
            <FormSelectField label="鉴权类型" value={authType} onChange={(value) => setAuthType(value as typeof authType)} required options={(engineTypes.find((item) => item.id === engineTypeID)?.authentication_types || ["none"]).map((item) => [item, item] as [string, string])} />
            <NumberField label="最大并发" value={maxConcurrency} onChange={setMaxConcurrency} min={1} required />
            {authType === "api_key" ? <FormGridItem fullWidth><RequiredText label="API Key" value={apiKey} onChange={setApiKey} inputType="password" /></FormGridItem> : null}
            {authType === "bearer_token" ? <FormGridItem fullWidth><RequiredText label="Bearer Token" value={bearerToken} onChange={setBearerToken} inputType="password" /></FormGridItem> : null}
            {authType === "ak_sk" ? <><RequiredText label="Access Key" value={accessKey} onChange={setAccessKey} inputType="password" /><RequiredText label="Secret Key" value={secretKey} onChange={setSecretKey} inputType="password" /></> : null}
            <FormGridItem fullWidth><CheckboxField label="启用" checked={enabled} onChange={setEnabled} required /></FormGridItem>
          </FormGrid>
        </FormSection>
        <MoreSettings configuredCount={countConfigured(
          Boolean(description.trim()),
          Boolean(region.trim()),
          requestTimeout !== 60,
          taskTimeout !== 3600
        )}>
          <FormGrid>
            <FormGridItem fullWidth><TextareaField label="描述" value={description} onChange={setDescription} rows={2} /></FormGridItem>
            <TextField label="区域" value={region} onChange={setRegion} />
            <NumberField label="请求超时秒数" value={requestTimeout} onChange={setRequestTimeout} min={1} />
            <NumberField label="任务超时秒数" value={taskTimeout} onChange={setTaskTimeout} min={1} />
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={engine ? "保存" : "创建"} />
      </form>
    </ModalFrame>
  );
}

function BindingDialog({ engine, binding, busy, error, onCancel, onSubmit }: { engine: EngineInstanceSummary; binding: EngineCapabilityBinding | null; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: EngineCapabilityBindingCreateRequest | EngineCapabilityBindingUpdateRequest) => void }) {
  const validate = useFormGuard(bindingFormSchema);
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
      restrictions: parseJsonObject(restrictions, "能力限制")
    };
    if (binding) onSubmit({ ...base, resource_version: binding.resource_version });
    else onSubmit({ ...base, engine_instance_id: engine.id, provider_capability_id: capability?.id || "" });
  }

  return (
    <ModalFrame title={binding ? "编辑能力绑定" : "新建能力绑定"} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <InfoStrip items={[["引擎实例", engine.name], ["引擎类型", engine.application_engine_type_id]]} />
        <FormSection title="绑定配置">
          <FormGrid>
            <RequiredText label="名称" value={name} onChange={setName} />
            <CheckboxField label="启用" checked={enabled} onChange={setEnabled} required />
            <FormGridItem fullWidth>{!binding ? <ProviderCapabilityPicker engineTypeID={engine.application_engine_type_id} selected={capability} onSelect={setCapability} /> : <InfoStrip items={[["ProviderCapability", binding.provider_capability_id], ["Revision", binding.provider_capability_revision]]} />}</FormGridItem>
            <FormGridItem fullWidth><JsonField label="Restrictions" value={restrictions} onChange={setRestrictions} required rows={4} /></FormGridItem>
          </FormGrid>
        </FormSection>
        <MoreSettings configuredCount={countConfigured(Boolean(description.trim()))}>
          <FormGrid>
            <FormGridItem fullWidth><TextareaField label="描述" value={description} onChange={setDescription} rows={2} /></FormGridItem>
          </FormGrid>
        </MoreSettings>
        <DialogActions busy={busy} onCancel={onCancel} submitLabel={binding ? "保存" : "创建绑定"} disabled={!binding && !capability} />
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
          <Input value={selected ? `${selected.name} / ${selected.revision}` : ""} readOnly placeholder="选择只读能力目录" />
          <button className="button" type="button" onClick={() => setOpen(true)}><Search size={16} /> 选择</button>
        </div>
      </FormFieldRow>
      {selected ? <ProviderCapabilitySummary capability={selected} compact /> : null}
      {open ? <ProviderCapabilityPickerDialog engineTypeID={engineTypeID} onCancel={() => setOpen(false)} onSelect={(capability) => { onSelect(capability); setOpen(false); }} /> : null}
    </div>
  );
}

function ProviderCapabilityPickerDialog({ engineTypeID, onCancel, onSelect }: { engineTypeID?: string; onCancel: () => void; onSelect: (capability: ProviderCapability) => void }) {
  const [keyword, setKeyword] = useState("");
  const [availability, setAvailability] = useState<ProviderCapabilityAvailability | "available" | "">("available");
  const [items, setItems] = useState<ProviderCapability[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const resp = await list_provider_capabilities({ page_num: 0, page_size: 50, keyword: keyword || undefined, application_engine_type_id: engineTypeID || undefined, availability: availability || undefined });
      setItems(resp.items || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [availability, engineTypeID]);

  return (
    <ModalFrame title="选择 ProviderCapability" error={error} busy={loading} onCancel={onCancel}>
      <ListShell>
        <ListToolbar>
          <ListSearchField value={keyword} onChange={(event) => setKeyword(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); void load(); } }} placeholder="输入关键字筛选..." aria-label="搜索 Provider Capability" />
          <ListSelectFilter label="可用性" value={availability || "__all"} onValueChange={(value) => setAvailability(value === "__all" ? "" : value as ProviderCapabilityAvailability)} options={[["__all", "全部"], ...availabilityOptions.map((item) => [item, item] as [string, string])]} />
        </ListToolbar>
        <ListTableViewport><div className="table application-platform-table">
        <div className="table-head provider-capability-row"><span>序号</span><span>能力</span><span>类型</span><span>状态</span><span>模型</span><span>Operation</span><span>Variant</span><span>动作</span></div>
        {items.length === 0 ? <div className="table-row task-empty-row">暂无能力</div> : items.map((capability, index) => (
          <div className="table-row provider-capability-row" key={capability.id}>
            <span className="table-sequence-cell">{index + 1}</span>
            <span><strong>{capability.name}</strong><small>{capability.id} / {capability.revision}</small></span>
            <span>{capability.application_engine_type_id}</span>
            <span><StatusBadge value={capability.availability} /></span>
            <span>{capability.models.length}</span>
            <span>{capability.operations.length}</span>
            <span>{capability.variants.length}</span>
            <span className="task-actions"><button className="icon-button" type="button" title={capability.availability === "available" ? "选择能力" : capability.unavailable_summary || "能力不可绑定"} aria-label="选择能力" disabled={capability.availability !== "available"} onClick={() => onSelect(capability)}><Check size={15} /></button></span>
          </div>
        ))}
        </div></ListTableViewport>
      </ListShell>
    </ModalFrame>
  );
}

function ProviderCapabilitySummary({ capability, compact = false }: { capability: ProviderCapability; compact?: boolean }) {
  const operationText = capability.operations.map(formatOperation).join(", ");
  return (
    <div className="application-readonly-card">
      <InfoStrip items={[
        ["能力", capability.name],
        ["ID", capability.id],
        ["Revision", capability.revision],
        ["状态", capability.availability],
        ["模型", String(capability.models.length)],
        ["Operation", String(capability.operations.length)],
        ["Variant", String(capability.variants.length)]
      ]} />
      {!compact ? <JsonBlock title="能力摘要" value={{ models: capability.models, operations: capability.operations, variants: capability.variants }} /> : <small>{operationText || capability.unavailable_summary || capability.description || "-"}</small>}
    </div>
  );
}

function RuntimeField({ field, value, onChange }: { field: LocalRuntimeFormField; value: unknown; onChange: (value: RuntimeValue) => void }) {
  const label = field.ui?.label ? String(field.ui.label) : field.name;
  if (field.options.length > 0) {
    return (
      <FormSelectField label={label} value={String(value ?? "__empty")} onChange={(next) => onChange(next === "__empty" ? "" : next)} required={field.required} disabled={Boolean(field.unavailable_reason)} description={field.unavailable_reason || undefined} options={[["__empty", "请选择"], ...field.options.map((option, index) => [String(option), String(option || index)] as [string, string])]} />
    );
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

function ModalFrame({ title, error, busy, onCancel, children }: { title: string; error: unknown; busy: boolean; onCancel: () => void; children: ReactNode }) {
  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onCancel(); }}>
      <DialogContent className="max-h-[85vh] max-w-[768px] overflow-y-auto sm:max-w-[768px]" aria-busy={busy} aria-describedby={undefined}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ApiErrorView error={error} title="操作失败" />
        {children}
      </DialogContent>
    </Dialog>
  );
}

function DialogActions({ busy, onCancel, submitLabel, disabled = false }: { busy: boolean; onCancel: () => void; submitLabel: string; disabled?: boolean }) {
  return (
    <DialogFooter>
      <Button variant="outline" type="button" disabled={busy} onClick={onCancel}>取消</Button>
      <Button type="submit" disabled={busy || disabled}>{submitLabel}</Button>
    </DialogFooter>
  );
}

function RequiredText({ label, value, onChange, inputType = "text" }: { label: string; value: string; onChange: (value: string) => void; inputType?: "text" | "password" }) {
  return <TextField label={label} value={value} onChange={onChange} required inputType={inputType} />;
}

function RequiredMark({ label, required = true }: { label: string; required?: boolean }) {
  return <span>{label}{required ? <span style={{ color: "#FF3838" }} aria-hidden="true"> *</span> : null}</span>;
}

function CheckboxField({ label, checked, onChange, required = false }: { label: string; checked: boolean; onChange: (checked: boolean) => void; required?: boolean }) {
  return <SwitchField label={label} checked={checked} onChange={onChange} required={required} />;
}

function NumberField({ label, value, onChange, min, required = false }: { label: string; value: number; onChange: (value: number) => void; min?: number; required?: boolean }) {
  return (
    <FormFieldRow label={label} required={required}>
      <Input type="number" min={min} value={value} onChange={(event) => onChange(Number(event.target.value))} aria-label={label} aria-required={required} />
    </FormFieldRow>
  );
}

function JsonField({ label, value, onChange, required = false, rows = 8 }: { label: string; value: string; onChange: (value: string) => void; required?: boolean; rows?: number }) {
  const validation = jsonObjectTextSchema.safeParse(value);
  return (
    <FormFieldRow label={label} required={required} error={validation.success ? undefined : validation.error.issues[0]?.message}>
      <Textarea className={rows <= 4 ? "!min-h-[96px]" : undefined} value={value} onChange={(event) => onChange(event.target.value)} rows={rows} spellCheck={false} aria-label={label} aria-required={required} aria-invalid={!validation.success} />
    </FormFieldRow>
  );
}

function TextField({ label, value, onChange, placeholder, required = false, disabled = false, description, inputType = "text" }: { label: string; value: string; onChange: (value: string) => void; placeholder?: string; required?: boolean; disabled?: boolean; description?: string; inputType?: "text" | "password" }) {
  return (
    <FormFieldRow label={label} required={required} description={description}>
      <Input type={inputType} value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} disabled={disabled} aria-label={label} aria-required={required} />
    </FormFieldRow>
  );
}

function TextareaField({ label, value, onChange, rows = 3, required = false, description }: { label: string; value: string; onChange: (value: string) => void; rows?: number; required?: boolean; description?: string }) {
  return (
    <FormFieldRow label={label} required={required} description={description}>
      <Textarea className="!min-h-[72px] font-sans" value={value} onChange={(event) => onChange(event.target.value)} rows={rows} aria-label={label} aria-required={required} />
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

function InfoStrip({ items }: { items: [string, ReactNode][] }) {
  return (
    <div className="task-info-strip">
      {items.map(([label, value]) => <span key={label}><strong>{label}</strong><small>{value}</small></span>)}
    </div>
  );
}

function Detail({ label, value }: { label: string; value: ReactNode }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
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
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error(`${label} 必须是 JSON object`);
    return parsed as JsonObject;
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error(`${label} 不是合法 JSON`);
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
      throw new Error(result.error.issues[0]?.message || "表单校验失败");
    }
    return result.data as z.output<TSchema>;
  };
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (isErrorResponse(value)) {
    throw new Error(value.messages?.["zh-CN"] || value.message || value.code);
  }
  return value as T;
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  const record = asRecord(value);
  return typeof record.code === "string" && typeof record.value === "number" && typeof record.message === "string";
}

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

function formatDateTime(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function authValue(config: EngineInstance["auth_config"], key: "api_key" | "bearer_token" | "access_key" | "secret_key") {
  if (!config || typeof config !== "object" || !(key in config)) return "";
  const value = config[key as keyof typeof config];
  return typeof value === "string" ? value : "";
}
