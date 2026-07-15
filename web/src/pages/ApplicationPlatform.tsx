import { type ChangeEvent, type ClipboardEvent, type FormEvent, type KeyboardEvent, type ReactNode, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Activity,
  ChevronLeft,
  ChevronRight,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  ServerCog,
  Trash2,
  Upload,
  X,
  Wand2
} from "lucide-react";
import {
  check_app_engine_health,
  convert_app_template_to_application,
  create_app_engine,
  create_app_template,
  create_application_from_provider_operation,
  create_application_run,
  create_application_test_run,
  delete_app_engine,
  delete_app_template,
  get_app_template,
  get_app_template_capability_graph,
  list_app_engines,
  list_app_template_references,
  list_app_templates,
  list_applications,
  list_application_runs,
  list_available_app_engines,
  list_provider_adapters,
  list_provider_operations,
  save_input_mappings,
  save_output_mappings,
  update_app_engine,
  update_application,
  type AppEngine,
  type AppEngineCreateRequest,
  type AppEngineUpdateRequest,
  type AppTemplate,
  type Application,
  type ApplicationSourceType,
  type ApplicationFromOperationRequest,
  type ApplicationFromTemplateRequest,
  type ApplicationRun,
  type AuthType,
  type AvailableEngine,
  type CapabilityGraph,
  type EngineHealthStatus,
  type EngineStatus,
  type InputMappingInput,
  type OutputMappingInput,
  type ProviderAdapter,
  type ProviderOperation,
  type TemplateSourceKind
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";

export type ApplicationPlatformViewMode = "applications" | "templates";

const pageSizeOptions = [10, 20, 50, 100];
const defaultPageSize = 20;
const sourceKinds: TemplateSourceKind[] = ["comfyui_workflow", "provider_workflow"];
const sourceTypes = ["template", "provider_operation"] as const;
const healthStatuses: EngineHealthStatus[] = ["unknown", "healthy", "unhealthy"];
const authTypes: AuthType[] = ["bearer_token", "api_key", "ak_sk", "none"];
const engineStatuses: EngineStatus[] = ["active", "disabled"];
const defaultWorkflowText = "{}";
const emptyInputMappings = "[\n  {\n    \"input_key\": \"prompt\",\n    \"input_label\": \"提示词\",\n    \"source_port_key\": \"prompt\",\n    \"source_path\": \"prompt\",\n    \"data_type\": \"text\",\n    \"sort_order\": 0\n  }\n]";
const emptyOutputMappings = "[\n  {\n    \"output_key\": \"result\",\n    \"output_label\": \"结果\",\n    \"source_port_key\": \"result\",\n    \"source_path\": \"result\",\n    \"data_type\": \"image\",\n    \"cardinality\": \"multiple\",\n    \"primary\": true,\n    \"materialization\": \"asset\",\n    \"sort_order\": 0\n  }\n]";

interface ListState {
  pageNum: number;
  pageSize: number;
  keyword: string;
}

interface DialogState {
  kind: "template" | "operation-app" | "template-app" | "edit-app" | "input-mappings" | "output-mappings" | "engine" | "run" | null;
}

interface ConfirmState {
  title: string;
  description: string;
  label: string;
  onConfirm: () => Promise<void>;
}

export function ApplicationPlatform({ viewMode }: { viewMode: ApplicationPlatformViewMode }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [listState, setListState] = useState<ListState>({ pageNum: 0, pageSize: defaultPageSize, keyword: "" });
  const [applications, setApplications] = useState<Application[]>([]);
  const [templates, setTemplates] = useState<AppTemplate[]>([]);
  const [total, setTotal] = useState(0);
  const [adapters, setAdapters] = useState<ProviderAdapter[]>([]);
  const [operations, setOperations] = useState<ProviderOperation[]>([]);
  const [sourceFilter, setSourceFilter] = useState("");
  const [capabilityFilter, setCapabilityFilter] = useState("");
  const [templateSourceFilter, setTemplateSourceFilter] = useState<TemplateSourceKind | "">("");
  const [selectedApplication, setSelectedApplication] = useState<Application | null>(null);
  const [selectedTemplate, setSelectedTemplate] = useState<AppTemplate | null>(null);
  const [availableEngines, setAvailableEngines] = useState<AvailableEngine[]>([]);
  const [applicationRuns, setApplicationRuns] = useState<ApplicationRun[]>([]);
  const [dialog, setDialog] = useState<DialogState>({ kind: null });
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);

  const pageItems = viewMode === "applications" ? applications : templates;
  const pageTotal = Math.max(1, Math.ceil(total / listState.pageSize));
  const currentPage = Math.min(listState.pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * listState.pageSize + 1;
  const pageEnd = Math.min(total, currentPage * listState.pageSize + pageItems.length);

  async function load(nextPageNum = listState.pageNum) {
    setLoading(true);
    setError(null);
    try {
      const adapterResp = await list_provider_adapters({
        page_num: 0,
        page_size: 100,
        enabled: true
      });
      const nextAdapters = adapterResp.items || [];
      setAdapters(nextAdapters);
      const operationResults = await Promise.all(nextAdapters.map((adapter) => list_provider_operations({ adapter_key: adapter.adapter_key })));
      setOperations(operationResults.flatMap((result) => result.items || []));

      if (viewMode === "applications") {
        const resp = await list_applications({
          page_num: nextPageNum,
          page_size: listState.pageSize,
          keyword: listState.keyword || undefined,
          source_type: sourceFilter ? sourceFilter as ApplicationSourceType : undefined,
          capability_type: capabilityFilter || undefined
        });
        setApplications(resp.items || []);
        setTotal(resp.page?.total ?? resp.items?.length ?? 0);
      } else {
        const resp = await list_app_templates({
          page_num: nextPageNum,
          page_size: listState.pageSize,
          keyword: listState.keyword || undefined,
          source_kind: templateSourceFilter || undefined
        });
        setTemplates(resp.items || []);
        setTotal(resp.page?.total ?? resp.items?.length ?? 0);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadApplicationDetail(application: Application) {
    setSelectedApplication(application);
    setAvailableEngines([]);
    setApplicationRuns([]);
    try {
      const [engineResp, runResp] = await Promise.all([
        list_available_app_engines({ application_id: application.id }),
        list_application_runs({ page_num: 0, page_size: 20, application_id: application.id })
      ]);
      setAvailableEngines(engineResp.items || []);
      setApplicationRuns(runResp.items || []);
    } catch (err) {
      toast.error("加载应用详情失败", err);
    }
  }

  useEffect(() => {
    setListState((current) => ({ ...current, pageNum: 0 }));
    setSelectedApplication(null);
  }, [viewMode]);

  useEffect(() => {
    void load();
  }, [viewMode, listState.pageNum, listState.pageSize, sourceFilter, capabilityFilter, templateSourceFilter]);

  function refreshFirstPage() {
    if (listState.pageNum === 0) void load(0);
    else setListState((current) => ({ ...current, pageNum: 0 }));
  }

  function handleKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      refreshFirstPage();
    }
  }

  function changePage(nextPageNum: number) {
    setListState((current) => ({ ...current, pageNum: Math.max(0, Math.min(pageTotal - 1, nextPageNum)) }));
  }

  function changePageSize(event: ChangeEvent<HTMLSelectElement>) {
    setListState((current) => ({ ...current, pageNum: 0, pageSize: Number(event.target.value) }));
  }

  async function runConfirm() {
    if (!confirm) return;
    setBusy(true);
    try {
      await confirm.onConfirm();
      setConfirm(null);
      await load(listState.pageNum);
    } catch (err) {
      toast.error(confirm.title, err);
    } finally {
      setBusy(false);
    }
  }

  const title = viewMode === "applications" ? "应用平台 / 应用" : "应用平台 / 模板";
  const description = viewMode === "applications" ? "管理应用输入输出、运行引擎、测试运行和正式运行。" : "管理工作流模板、能力图和模板到应用的转换。";
  const headerActions = useMemo(() => (
    <>
      <button className="button" type="button" onClick={() => void load(listState.pageNum)} disabled={loading}>
        <RefreshCw size={16} /> 刷新
      </button>
      {viewMode === "templates" ? (
        <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog({ kind: "template" }); }}>
          <Plus size={16} /> 新建模板
        </button>
      ) : (
        <button className="button primary" type="button" onClick={() => { setDialogError(null); setDialog({ kind: "operation-app" }); }}>
          <Plus size={16} /> 从操作创建
        </button>
      )}
    </>
  ), [listState.pageNum, loading, viewMode]);

  return (
    <section className="application-platform-page">
      <PageHeader
        title={title}
        description={description}
        actions={headerActions}
      />
      <ApiErrorView error={error} title="无法加载应用平台" />

      <div className="task-table-shell application-platform-shell">
        <div className="task-table-toolbar">
          <div className="table-toolbar-title">
            <strong>{viewMode === "applications" ? "应用列表" : "模板列表"}</strong>
          </div>
          <div className="task-table-toolbar-right">
            <label className="task-search-field">
              <Search size={16} />
              <input
                value={listState.keyword}
                onChange={(event) => setListState((current) => ({ ...current, keyword: event.target.value }))}
                onKeyDown={handleKeywordKeyDown}
                placeholder="输入关键字筛选..."
              />
            </label>
            {viewMode === "applications" ? (
              <>
                <label className="task-filter-field">
                  <span>来源</span>
                  <select value={sourceFilter} onChange={(event) => { setSourceFilter(event.target.value); setListState((current) => ({ ...current, pageNum: 0 })); }}>
                    <option value="">全部来源</option>
                    {sourceTypes.map((item) => <option key={item} value={item}>{item}</option>)}
                  </select>
                </label>
                <label className="task-filter-field">
                  <span>能力</span>
                  <input value={capabilityFilter} onChange={(event) => setCapabilityFilter(event.target.value)} onKeyDown={handleKeywordKeyDown} placeholder="capability_type" />
                </label>
              </>
            ) : (
              <label className="task-filter-field">
                <span>来源</span>
                <select value={templateSourceFilter} onChange={(event) => { setTemplateSourceFilter(event.target.value as TemplateSourceKind | ""); setListState((current) => ({ ...current, pageNum: 0 })); }}>
                  <option value="">全部来源</option>
                  {sourceKinds.map((item) => <option key={item} value={item}>{item}</option>)}
                </select>
              </label>
            )}
          </div>
        </div>

        {viewMode === "applications" ? (
          <ApplicationTable
            applications={applications}
            pageNum={currentPage}
            pageSize={listState.pageSize}
            onOpen={loadApplicationDetail}
            onRun={(application) => {
              setSelectedApplication(application);
              setDialogError(null);
              setDialog({ kind: "run" });
              void loadApplicationDetail(application);
            }}
          />
        ) : (
          <TemplateTable
            templates={templates}
            pageNum={currentPage}
            pageSize={listState.pageSize}
            onOpen={(template) => navigate(`/applications/templates/${encodeURIComponent(template.id)}`)}
            onConvert={(template) => {
              setSelectedTemplate(template);
              setDialogError(null);
              setDialog({ kind: "template-app" });
            }}
            onDelete={(template) => setConfirm({
              title: "删除模板",
              description: `删除无引用模板：${template.name}`,
              label: "删除",
              onConfirm: async () => {
                await delete_app_template({ template_id: template.id });
                toast.success("已删除模板", template.name);
              }
            })}
          />
        )}

        <TableFooter
          pageStart={pageStart}
          pageEnd={pageEnd}
          total={total}
          pageSize={listState.pageSize}
          pageTotal={pageTotal}
          currentPage={currentPage}
          loading={loading}
          onPage={changePage}
          onPageSize={changePageSize}
        />
      </div>

      {selectedApplication ? (
        <ApplicationDetailPanel
          application={selectedApplication}
          engines={availableEngines}
          runs={applicationRuns}
          onRefresh={() => void loadApplicationDetail(selectedApplication)}
          onEditApplication={() => { setDialogError(null); setDialog({ kind: "edit-app" }); }}
          onEditInputs={() => { setDialogError(null); setDialog({ kind: "input-mappings" }); }}
          onEditOutputs={() => { setDialogError(null); setDialog({ kind: "output-mappings" }); }}
          onRun={() => { setDialogError(null); setDialog({ kind: "run" }); }}
        />
      ) : null}

      {dialog.kind === "template" ? (
        <TemplateDialog
          adapters={adapters}
          operations={operations.filter((operation) => operation.source_mode === "workflow")}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (body) => {
            setBusy(true);
            setDialogError(null);
            try {
              const resp = await create_app_template(body);
              const template = getAppTemplateFromResponse(resp);
              toast.success("已创建模板", template?.name || body.name);
              setDialog({ kind: null });
              try {
                await load(0);
              } catch (refreshErr) {
                toast.error("刷新模板列表失败", refreshErr);
              }
            } catch (err) {
              setDialogError(err);
              toast.error("创建模板失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {dialog.kind === "operation-app" ? (
        <OperationApplicationDialog
          adapters={adapters}
          operations={operations.filter((operation) => operation.source_mode === "direct")}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (body) => {
            setBusy(true);
            setDialogError(null);
            try {
              const resp = await create_application_from_provider_operation(body);
              toast.success("已创建应用", resp.data.name);
              setDialog({ kind: null });
              await load(0);
              await loadApplicationDetail(resp.data);
            } catch (err) {
              setDialogError(err);
              toast.error("创建应用失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {dialog.kind === "template-app" && selectedTemplate ? (
        <TemplateApplicationDialog
          template={selectedTemplate}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (body) => {
            setBusy(true);
            setDialogError(null);
            try {
              const resp = await convert_app_template_to_application({ template_id: selectedTemplate.id }, body);
              toast.success("已从模板创建应用", resp.data.name);
              setDialog({ kind: null });
              await load(0);
            } catch (err) {
              setDialogError(err);
              toast.error("转换应用失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {dialog.kind === "run" && selectedApplication ? (
        <RunDialog
          application={selectedApplication}
          engines={availableEngines}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (runMode, body) => {
            setBusy(true);
            setDialogError(null);
            try {
              const resp = runMode === "test"
                ? await create_application_test_run({ application_id: selectedApplication.id }, body)
                : await create_application_run({ application_id: selectedApplication.id }, body);
              toast.success(runMode === "test" ? "已创建测试运行" : "已创建正式运行", resp.data.id);
              setDialog({ kind: null });
              await loadApplicationDetail(selectedApplication);
            } catch (err) {
              setDialogError(err);
              toast.error("创建运行失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {dialog.kind === "edit-app" && selectedApplication ? (
        <ApplicationEditDialog
          application={selectedApplication}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (body) => {
            setBusy(true);
            setDialogError(null);
            try {
              const updated = await update_application({ application_id: selectedApplication.id }, body);
              toast.success("已保存应用", updated.data.name);
              setDialog({ kind: null });
              await loadApplicationDetail(updated.data);
              await load(listState.pageNum);
            } catch (err) {
              setDialogError(err);
              toast.error("保存应用失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {dialog.kind === "input-mappings" && selectedApplication ? (
        <MappingDialog
          title="编辑输入映射"
          initialValue={selectedApplication.input_mappings.map(stripInputMapping)}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (items) => {
            setBusy(true);
            setDialogError(null);
            try {
              await save_input_mappings({ application_id: selectedApplication.id }, { items: items as InputMappingInput[] });
              toast.success("已保存输入映射", selectedApplication.name);
              setDialog({ kind: null });
              await loadApplicationDetail(selectedApplication);
            } catch (err) {
              setDialogError(err);
              toast.error("保存输入映射失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {dialog.kind === "output-mappings" && selectedApplication ? (
        <MappingDialog
          title="编辑输出映射"
          initialValue={selectedApplication.output_mappings.map(stripOutputMapping)}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog({ kind: null })}
          onSubmit={async (items) => {
            setBusy(true);
            setDialogError(null);
            try {
              await save_output_mappings({ application_id: selectedApplication.id }, { items: items as OutputMappingInput[] });
              toast.success("已保存输出映射", selectedApplication.name);
              setDialog({ kind: null });
              await loadApplicationDetail(selectedApplication);
            } catch (err) {
              setDialogError(err);
              toast.error("保存输出映射失败", err);
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog
          title={confirm.title}
          description={confirm.description}
          confirmLabel={confirm.label}
          tone="danger"
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={runConfirm}
        />
      ) : null}
    </section>
  );
}

export function ApplicationEngines() {
  const toast = useToast();
  const [engines, setEngines] = useState<AppEngine[]>([]);
  const [adapters, setAdapters] = useState<ProviderAdapter[]>([]);
  const [keyword, setKeyword] = useState("");
  const [adapterKey, setAdapterKey] = useState("");
  const [healthStatus, setHealthStatus] = useState<EngineHealthStatus | "">("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [editing, setEditing] = useState<AppEngine | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmState | null>(null);
  const [busy, setBusy] = useState(false);

  const pageTotal = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * pageSize + 1;
  const pageEnd = Math.min(total, currentPage * pageSize + engines.length);

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const [adapterResp, engineResp] = await Promise.all([
        list_provider_adapters({ page_num: 0, page_size: 100, enabled: true }),
        list_app_engines({ page_num: nextPageNum, page_size: pageSize, keyword: keyword || undefined, adapter_key: adapterKey || undefined, health_status: healthStatus || undefined })
      ]);
      setAdapters(adapterResp.items || []);
      setEngines(engineResp.items || []);
      setTotal(engineResp.page?.total ?? engineResp.items?.length ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [pageNum, pageSize, adapterKey, healthStatus]);

  async function submitEngine(body: AppEngineCreateRequest | AppEngineUpdateRequest) {
    setBusy(true);
    setDialogError(null);
    try {
      const resp = editing
        ? await update_app_engine({ app_engine_id: editing.id }, body as AppEngineUpdateRequest)
        : await create_app_engine(body as AppEngineCreateRequest);
      toast.success(editing ? "已更新引擎" : "已创建引擎", resp.data.name);
      setDialogOpen(false);
      setEditing(null);
      await load(pageNum);
    } catch (err) {
      setDialogError(err);
      toast.error(editing ? "更新引擎失败" : "创建引擎失败", err);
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
      await load(pageNum);
    } catch (err) {
      toast.error(confirm.title, err);
    } finally {
      setBusy(false);
    }
  }

  const headerActions = useMemo(() => (
    <>
      <button className="button" type="button" onClick={() => void load(pageNum)} disabled={loading}>
        <RefreshCw size={16} /> 刷新
      </button>
      <button className="button primary" type="button" onClick={() => { setEditing(null); setDialogError(null); setDialogOpen(true); }}>
        <Plus size={16} /> 新建引擎
      </button>
    </>
  ), [loading, pageNum]);

  return (
    <section className="application-platform-page">
      <PageHeader
        title="应用平台 / 引擎"
        description="管理 AppEngine endpoint、认证、能力、健康状态和并发。"
        actions={headerActions}
      />
      <ApiErrorView error={error} title="无法加载应用引擎" />

      <div className="task-table-shell application-platform-shell">
        <div className="task-table-toolbar">
          <div className="table-toolbar-title"><strong>引擎列表</strong></div>
          <div className="task-table-toolbar-right">
            <label className="task-search-field">
              <Search size={16} />
              <input value={keyword} onChange={(event) => setKeyword(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); pageNum === 0 ? void load(0) : setPageNum(0); } }} placeholder="输入关键字筛选..." />
            </label>
            <label className="task-filter-field">
              <span>适配器</span>
              <select value={adapterKey} onChange={(event) => { setAdapterKey(event.target.value); setPageNum(0); }}>
                <option value="">全部适配器</option>
                {adapters.map((adapter) => <option key={adapter.adapter_key} value={adapter.adapter_key}>{adapter.name}</option>)}
              </select>
            </label>
            <label className="task-filter-field">
              <span>健康</span>
              <select value={healthStatus} onChange={(event) => { setHealthStatus(event.target.value as EngineHealthStatus | ""); setPageNum(0); }}>
                <option value="">全部状态</option>
                {healthStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
              </select>
            </label>
          </div>
        </div>
        <EngineTable
          engines={engines}
          pageNum={currentPage}
          pageSize={pageSize}
          onEdit={(engine) => { setEditing(engine); setDialogError(null); setDialogOpen(true); }}
          onHealth={async (engine) => {
            try {
              const resp = await check_app_engine_health({ app_engine_id: engine.id });
              toast.success("健康检查完成", `${resp.data.health_status}${resp.data.latency_ms ? ` / ${resp.data.latency_ms}ms` : ""}`);
              await load(pageNum);
            } catch (err) {
              toast.error("健康检查失败", err);
            }
          }}
          onDelete={(engine) => setConfirm({
            title: "删除引擎",
            description: `删除无运行引用引擎：${engine.name}。若后端判断存在引用，将返回禁止删除错误。`,
            label: "删除",
            onConfirm: async () => {
              await delete_app_engine({ app_engine_id: engine.id });
              toast.success("已删除引擎", engine.name);
            }
          })}
        />
        <TableFooter
          pageStart={pageStart}
          pageEnd={pageEnd}
          total={total}
          pageSize={pageSize}
          pageTotal={pageTotal}
          currentPage={currentPage}
          loading={loading}
          onPage={(nextPage) => setPageNum(Math.max(0, Math.min(pageTotal - 1, nextPage)))}
          onPageSize={(event) => { setPageNum(0); setPageSize(Number(event.target.value)); }}
        />
      </div>

      {dialogOpen ? (
        <EngineDialog
          engine={editing}
          adapters={adapters}
          busy={busy}
          error={dialogError}
          onCancel={() => { setDialogOpen(false); setEditing(null); }}
          onSubmit={submitEngine}
        />
      ) : null}

      {confirm ? (
        <ConfirmDialog title={confirm.title} description={confirm.description} confirmLabel={confirm.label} tone="danger" busy={busy} onCancel={() => setConfirm(null)} onConfirm={runConfirm} />
      ) : null}
    </section>
  );
}

export function ApplicationTemplateDetail() {
  const { templateId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [template, setTemplate] = useState<AppTemplate | null>(null);
  const [graph, setGraph] = useState<CapabilityGraph | null>(null);
  const [references, setReferences] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    if (!templateId) return;
    setLoading(true);
    setError(null);
    try {
      const [templateResp, graphResp, referenceResp] = await Promise.all([
        get_app_template({ template_id: templateId }),
        get_app_template_capability_graph({ template_id: templateId }),
        list_app_template_references({ template_id: templateId })
      ]);
      setTemplate(templateResp.data);
      setGraph(graphResp.data);
      setReferences(referenceResp.items || []);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [templateId]);

  return (
    <section className="application-platform-page">
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button className="task-detail-back" type="button" onClick={() => navigate("/applications/templates")}>
            <ChevronLeft size={17} /> 返回模板列表
          </button>
          <span>/</span>
          <span>应用平台 / 模板</span>
          <span>/</span>
          <strong>{template?.name || templateId}</strong>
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
                <Detail label="描述" value={template.description || "-"} />
                <Detail label="来源" value={template.source_kind} />
                <Detail label="Owner" value={template.owner_user_id} />
                <Detail label="适配器" value={template.adapter_key} />
                <Detail label="操作" value={`${template.operation_key}@${template.operation_version}`} />
                <Detail label="引用应用" value={template.reference_application_count} />
                <Detail label="创建时间" value={formatDateTime(template.created_at)} />
                <Detail label="更新时间" value={formatDateTime(template.updated_at)} />
              </div>
            </section>
          </aside>
          <main className="task-detail-main">
            <section className="task-detail-section">
              <div className="task-detail-section-title"><h2>模板档案</h2></div>
              <InfoStrip items={[
                ["节点依赖", template.required_node_types.length],
                ["模型引用", template.required_model_refs.length],
                ["未解析节点", template.capability_graph.unresolved_node_count]
              ]} />
              <DependencyList title="Required Node Types" items={template.required_node_types} />
              <DependencyList title="Required Model Refs" items={template.required_model_refs} />
              {getWorkflowConfig(template.raw_config) ? <JsonBlock title="Workflow JSON" value={getWorkflowConfig(template.raw_config)} /> : null}
              <JsonBlock title="Raw Config JSON" value={template.raw_config} />
            </section>
            <section className="task-detail-section">
              <div className="task-detail-section-title"><h2>能力图</h2></div>
              <div className="capability-node-grid">
                {(graph?.nodes || []).map((node) => (
                  <div className="capability-node" key={node.node_key}>
                    <strong>{node.name}</strong>
                    <span>{node.node_type}</span>
                    <StatusBadge value={node.resolution_status} />
                    <small>输入 {node.input_ports.length} / 输出 {node.output_ports.length}</small>
                  </div>
                ))}
              </div>
              {graph ? <JsonBlock title="能力图 JSON" value={graph} /> : null}
            </section>
            <section className="task-detail-section">
              <div className="task-detail-section-title"><h2>引用应用</h2></div>
              <div className="table application-reference-table">
                <div className="table-head application-reference-row"><span>序号</span><span>应用</span><span>能力</span><span>测试状态</span><span>运行引用</span></div>
                {references.length === 0 ? <div className="table-row task-empty-row">暂无引用应用</div> : references.map((app, index) => (
                  <div className="table-row application-reference-row" key={app.id}>
                    <span className="table-sequence-cell">{index + 1}</span>
                    <span><strong>{app.name}</strong><small>{app.id}</small></span>
                    <span>{app.capability_type}</span>
                    <span><StatusBadge value={app.latest_test_status} /></span>
                    <span>{app.reference_run_count}</span>
                  </div>
                ))}
              </div>
            </section>
          </main>
        </div>
      ) : !loading ? <div className="panel task-detail-empty">暂无模板详情</div> : null}
    </section>
  );
}

function ApplicationTable({ applications, pageNum, pageSize, onOpen, onRun }: { applications: Application[]; pageNum: number; pageSize: number; onOpen: (application: Application) => void; onRun: (application: Application) => void }) {
  return (
    <div className="table application-platform-table" aria-label="应用列表">
      <div className="table-head application-platform-app-row">
        <span>序号</span><span>应用</span><span>来源</span><span>能力</span><span>操作</span><span>测试状态</span><span>运行引用</span><span>动作</span>
      </div>
      {applications.length === 0 ? <div className="table-row task-empty-row">暂无应用</div> : applications.map((application, index) => (
        <div className="table-row application-platform-app-row clickable" key={application.id} onClick={() => onOpen(application)} role="button" tabIndex={0}>
          <span className="table-sequence-cell">{pageNum * pageSize + index + 1}</span>
          <span><strong>{application.name}</strong><small>{application.id}</small></span>
          <span>{application.source_type}</span>
          <span>{application.capability_type}</span>
          <span title={application.operation_key}>{application.operation_key}@{application.operation_version}</span>
          <span><StatusBadge value={application.latest_test_status} /></span>
          <span>{application.reference_run_count}</span>
          <span className="task-actions" onClick={(event) => event.stopPropagation()}>
            <button className="icon-button" type="button" title="创建运行" aria-label="创建运行" onClick={() => onRun(application)}><Play size={15} /></button>
          </span>
        </div>
      ))}
    </div>
  );
}

function TemplateTable({ templates, pageNum, pageSize, onOpen, onConvert, onDelete }: { templates: AppTemplate[]; pageNum: number; pageSize: number; onOpen: (template: AppTemplate) => void; onConvert: (template: AppTemplate) => void; onDelete: (template: AppTemplate) => void }) {
  return (
    <div className="table application-platform-table" aria-label="模板列表">
      <div className="table-head application-platform-template-row">
        <span>序号</span><span>模板</span><span>来源</span><span>适配器</span><span>操作</span><span>未解析</span><span>引用</span><span>动作</span>
      </div>
      {templates.length === 0 ? <div className="table-row task-empty-row">暂无模板</div> : templates.map((template, index) => (
        <div className="table-row application-platform-template-row clickable" key={template.id} onClick={() => onOpen(template)} role="button" tabIndex={0}>
          <span className="table-sequence-cell">{pageNum * pageSize + index + 1}</span>
          <span><strong>{template.name}</strong><small>{template.id}</small></span>
          <span>{template.source_kind}</span>
          <span>{template.adapter_key}</span>
          <span>{template.operation_key}@{template.operation_version}</span>
          <span>{template.capability_graph.unresolved_node_count}</span>
          <span>{template.reference_application_count}</span>
          <span className="task-actions" onClick={(event) => event.stopPropagation()}>
            <button className="icon-button" type="button" title="转换为应用" aria-label="转换为应用" onClick={() => onConvert(template)}><Wand2 size={15} /></button>
            <button className="icon-button danger" type="button" title="删除模板" aria-label="删除模板" onClick={() => onDelete(template)}><Trash2 size={15} /></button>
          </span>
        </div>
      ))}
    </div>
  );
}

function EngineTable({ engines, pageNum, pageSize, onEdit, onHealth, onDelete }: { engines: AppEngine[]; pageNum: number; pageSize: number; onEdit: (engine: AppEngine) => void; onHealth: (engine: AppEngine) => void; onDelete: (engine: AppEngine) => void }) {
  return (
    <div className="table application-platform-table" aria-label="引擎列表">
      <div className="table-head app-engine-row">
        <span>序号</span><span>引擎</span><span>适配器</span><span>状态</span><span>健康</span><span>并发</span><span>优先级</span><span>版本</span><span>动作</span>
      </div>
      {engines.length === 0 ? <div className="table-row task-empty-row">暂无引擎</div> : engines.map((engine, index) => (
        <div className="table-row app-engine-row" key={engine.id}>
          <span className="table-sequence-cell">{pageNum * pageSize + index + 1}</span>
          <span><strong>{engine.name}</strong><small>{engine.endpoint}</small></span>
          <span>{engine.adapter_key}</span>
          <span><StatusBadge value={engine.status} /></span>
          <span><StatusBadge value={engine.health_status} /></span>
          <span>{engine.current_inflight}/{engine.max_concurrency}</span>
          <span>{engine.priority}</span>
          <span>{engine.runtime_version || "-"}</span>
          <span className="task-actions">
            <button className="icon-button" type="button" title="编辑引擎" aria-label="编辑引擎" onClick={() => onEdit(engine)}><ServerCog size={15} /></button>
            <button className="icon-button" type="button" title="健康检查" aria-label="健康检查" onClick={() => onHealth(engine)}><Activity size={15} /></button>
            <button className="icon-button danger" type="button" title="删除引擎" aria-label="删除引擎" onClick={() => onDelete(engine)}><Trash2 size={15} /></button>
          </span>
        </div>
      ))}
    </div>
  );
}

function ApplicationDetailPanel({ application, engines, runs, onRefresh, onEditApplication, onEditInputs, onEditOutputs, onRun }: {
  application: Application;
  engines: AvailableEngine[];
  runs: ApplicationRun[];
  onRefresh: () => void;
  onEditApplication: () => void;
  onEditInputs: () => void;
  onEditOutputs: () => void;
  onRun: () => void;
}) {
  return (
    <section className="task-detail-section application-detail-panel">
      <div className="task-detail-section-title">
        <h2>应用详情：{application.name}</h2>
        <div className="page-actions">
          <button className="button" type="button" onClick={onRefresh}><RefreshCw size={16} /> 刷新详情</button>
          <button className="button" type="button" onClick={onEditInputs}>编辑输入</button>
          <button className="button" type="button" onClick={onEditOutputs}>编辑输出</button>
          <button className="button" type="button" onClick={onRun}><Play size={16} /> 创建运行</button>
          <button className="button primary" type="button" onClick={onEditApplication}>编辑应用</button>
        </div>
      </div>
      <div className="application-detail-grid">
        <div className="application-readonly-card">
          <InfoStrip items={[
            ["来源", application.source_type],
            ["适配器", application.adapter_key],
            ["操作", `${application.operation_key}@${application.operation_version}`],
            ["测试状态", application.latest_test_status],
            ["运行引用", application.reference_run_count]
          ]} />
          <JsonBlock title="固化参数" value={application.fixed_parameters} />
        </div>
        <div className="application-run-side">
          <div className="available-engine-list">
            <h3>可用引擎</h3>
            {engines.length === 0 ? <div className="task-empty-row">无可用引擎，查询成功但当前没有匹配项</div> : engines.map((engine) => (
              <div className="available-engine-item" key={engine.id}>
                <strong>{engine.name}</strong>
                <span>{engine.current_inflight}/{engine.max_concurrency}</span>
                <StatusBadge value={engine.health_status} />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="application-mapping-grid">
        <MappingSummary title="输入映射" items={application.input_mappings} labelKey="input_label" pathKey="source_path" />
        <MappingSummary title="输出映射" items={application.output_mappings} labelKey="output_label" pathKey="source_path" />
      </div>
      <ApplicationRunList runs={runs} />
    </section>
  );
}

function ApplicationRunList({ runs }: { runs: ApplicationRun[] }) {
  return (
    <div className="table application-run-table">
      <div className="table-head application-run-row"><span>序号</span><span>运行</span><span>模式</span><span>TaskRun</span><span>状态投影</span><span>引擎</span><span>输出</span></div>
      {runs.length === 0 ? <div className="table-row task-empty-row">暂无应用运行</div> : runs.map((run, index) => (
        <div className="table-row application-run-row" key={run.id}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span><strong>{run.id}</strong><small>rv {run.task_resource_version}</small></span>
          <span>{run.run_mode}</span>
          <span>{run.task_run_id}</span>
          <span><StatusBadge value={run.task_status_projection} /></span>
          <span>{run.resolved_engine_id || run.requested_engine_id || "auto"}</span>
          <span>{run.output_values.length ? run.output_values.map((output) => output.asset_id || output.storage_uri || output.external_url || output.output_key).join(", ") : run.failure_summary || "-"}</span>
        </div>
      ))}
    </div>
  );
}

function MappingSummary({ title, items, labelKey, pathKey }: { title: string; items: unknown[]; labelKey: string; pathKey: string }) {
  return (
    <div className="mapping-summary-panel">
      <div className="task-detail-section-title"><h3>{title}</h3></div>
      {items.length === 0 ? <div className="task-empty-row">暂无{title}</div> : (
        <div className="mapping-summary-list">
          {items.map((rawItem, index) => {
            const item = rawItem as Record<string, unknown>;
            return (
              <div className="mapping-summary-item" key={`${String(item[labelKey] || item[pathKey] || index)}-${index}`}>
                <span className="table-sequence-cell">{index + 1}</span>
                <strong>{String(item[labelKey] || "-")}</strong>
                <span>{String(item.data_type || "-")}</span>
                <small>{String(item[pathKey] || "-")}</small>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function ApplicationEditDialog({ application, busy, error, onCancel, onSubmit }: { application: Application; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: { name?: string; description?: string; fixed_parameters?: Record<string, unknown> }) => void }) {
  const [name, setName] = useState(application.name);
  const [description, setDescription] = useState(application.description || "");
  const [fixedParametersText, setFixedParametersText] = useState(JSON.stringify(application.fixed_parameters || {}, null, 2));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      fixed_parameters: parseJsonObject(fixedParametersText, "固化参数")
    });
  }

  return (
    <ModalFrame title="编辑应用" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <InfoStrip items={[["应用", application.id], ["来源", application.source_type], ["操作", `${application.operation_key}@${application.operation_version}`]]} />
        <FormField label="名称" required><input value={name} onChange={(event) => setName(event.target.value)} required /></FormField>
        <FormField label="描述"><textarea value={description} onChange={(event) => setDescription(event.target.value)} /></FormField>
        <FormField label="固化参数 JSON" hint="仅保存应用级固化参数，不覆盖已开放输入路径。"><textarea className="app-json-textarea compact" value={fixedParametersText} onChange={(event) => setFixedParametersText(event.target.value)} /></FormField>
        <DialogActions busy={busy} submitLabel="保存应用" onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function MappingDialog({ title, initialValue, busy, error, onCancel, onSubmit }: { title: string; initialValue: unknown[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (items: unknown[]) => void }) {
  const [text, setText] = useState(JSON.stringify(initialValue, null, 2));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(parseJsonArray<unknown>(text, title));
  }

  return (
    <ModalFrame title={title} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormField label={`${title} JSON`} required><textarea className="app-json-textarea" value={text} onChange={(event) => setText(event.target.value)} required /></FormField>
        <DialogActions busy={busy} submitLabel="保存" onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function TemplateDialog({ adapters, operations, busy, error, onCancel, onSubmit }: { adapters: ProviderAdapter[]; operations: ProviderOperation[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: Parameters<typeof create_app_template>[0]) => void }) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [sourceKind, setSourceKind] = useState<TemplateSourceKind>("comfyui_workflow");
  const [adapterKey, setAdapterKey] = useState("");
  const [operationId, setOperationId] = useState("");
  const [workflowText, setWorkflowText] = useState(defaultWorkflowText);
  const [localError, setLocalError] = useState<unknown>(null);
  const allowedOperations = operations.filter((operation) => sourceKind === "comfyui_workflow" ? isComfyAdapter(operation.adapter_key, adapters) : !isComfyAdapter(operation.adapter_key, adapters));
  const availableAdapters = adapters.filter((adapter) => allowedOperations.some((operation) => operation.adapter_key === adapter.adapter_key));
  const operationOptions = allowedOperations.filter((operation) => operation.adapter_key === adapterKey);
  const selectedOperation = allowedOperations.find((operation) => operationIdentity(operation) === operationId);

  useEffect(() => {
    if (selectedOperation && selectedOperation.adapter_key === adapterKey) return;
    const nextOperation = allowedOperations[0];
    setAdapterKey(nextOperation?.adapter_key || "");
    setOperationId(nextOperation ? operationIdentity(nextOperation) : "");
  }, [sourceKind, operations]);

  useEffect(() => {
    const nextOperation = allowedOperations.find((operation) => operation.adapter_key === adapterKey);
    setOperationId(nextOperation ? operationIdentity(nextOperation) : "");
  }, [adapterKey]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedOperation) return;
    setLocalError(null);
    try {
      const parsedConfig = parseJsonObject(workflowText, "原始配置");
      const rawConfig = sourceKind === "comfyui_workflow" ? { workflow: unwrapWorkflowConfig(parsedConfig) } : parsedConfig;
      onSubmit({ name: name.trim(), description: description.trim() || undefined, source_kind: sourceKind, adapter_key: selectedOperation.adapter_key, operation_key: selectedOperation.operation_key, operation_version: selectedOperation.operation_version, raw_config: rawConfig });
    } catch (err) {
      setLocalError(err);
    }
  }

  async function handleWorkflowFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setLocalError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as unknown;
      setWorkflowText(JSON.stringify(formatRawConfigForInput(parsed, sourceKind), null, 2));
    } catch (err) {
      setLocalError(err instanceof Error ? new Error("上传的 JSON 文件无法解析") : err);
    }
  }

  function handleWorkflowPaste(event: ClipboardEvent<HTMLTextAreaElement>) {
    if (sourceKind !== "comfyui_workflow") return;
    const text = event.clipboardData.getData("text");
    if (!text.trim()) return;
    try {
      const parsed = JSON.parse(text) as unknown;
      const workflowConfig = formatRawConfigForInput(parsed, sourceKind);
      if (workflowConfig === parsed) return;
      event.preventDefault();
      setLocalError(null);
      setWorkflowText(JSON.stringify(workflowConfig, null, 2));
    } catch {
      // Let normal paste continue; submit validation will show a precise JSON error.
    }
  }

  function resetRawConfig() {
    setLocalError(null);
    setWorkflowText(defaultWorkflowText);
  }

  const uploadLabel = sourceKind === "comfyui_workflow" ? "上传原始配置 JSON" : "上传 JSON";

  return (
    <ModalFrame title="新建工作流模板" error={localError || error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <FormField label="名称" required><input value={name} onChange={(event) => setName(event.target.value)} required /></FormField>
        <FormField label="来源类型" required><select value={sourceKind} onChange={(event) => setSourceKind(event.target.value as TemplateSourceKind)}>{sourceKinds.map((item) => <option key={item} value={item}>{item}</option>)}</select></FormField>
        <FormField label="适配器" required>
          <select value={adapterKey} onChange={(event) => setAdapterKey(event.target.value)} required disabled={availableAdapters.length === 0}>
            {availableAdapters.map((adapter) => <option key={adapter.adapter_key} value={adapter.adapter_key}>{adapter.name} / {adapter.adapter_key}</option>)}
          </select>
        </FormField>
        <FormField label="操作" required>
          <select value={operationId} onChange={(event) => setOperationId(event.target.value)} required disabled={operationOptions.length === 0}>
            {operationOptions.map((operation) => <option key={operationIdentity(operation)} value={operationIdentity(operation)}>{operation.name} / {operation.operation_key}@{operation.operation_version}</option>)}
          </select>
        </FormField>
        {allowedOperations.length === 0 ? <div className="task-empty-row">当前来源类型没有可用 workflow operation</div> : null}
        <FormField
          label="原始配置 JSON"
          required
          actions={
            <div className="app-json-actions">
              <input ref={fileInputRef} type="file" accept="application/json,.json" hidden onChange={(event) => void handleWorkflowFile(event)} />
              <button className="icon-button app-json-icon-action" type="button" title={uploadLabel} aria-label={uploadLabel} data-tooltip={uploadLabel} onClick={() => fileInputRef.current?.click()} disabled={busy}>
                <Upload size={16} />
              </button>
              <button className="icon-button app-json-icon-action" type="button" title="重置 JSON" aria-label="重置 JSON" data-tooltip="重置 JSON" onClick={resetRawConfig} disabled={busy}>
                <RotateCcw size={16} />
              </button>
            </div>
          }
        >
          <textarea className="app-json-textarea" value={workflowText} onChange={(event) => setWorkflowText(event.target.value)} onPaste={handleWorkflowPaste} required />
        </FormField>
        <FormField label="描述"><textarea value={description} onChange={(event) => setDescription(event.target.value)} /></FormField>
        <DialogActions busy={busy} disabled={!selectedOperation} submitLabel="创建模板" onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function OperationApplicationDialog({ adapters, operations, busy, error, onCancel, onSubmit }: { adapters: ProviderAdapter[]; operations: ProviderOperation[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: ApplicationFromOperationRequest) => void }) {
  const initialOperation = operations[0];
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [adapterKey, setAdapterKey] = useState(initialOperation?.adapter_key || "");
  const [operationId, setOperationId] = useState(initialOperation ? `${initialOperation.adapter_key}::${initialOperation.operation_key}::${initialOperation.operation_version}` : "");
  const [inputMappingsText, setInputMappingsText] = useState(emptyInputMappings);
  const [outputMappingsText, setOutputMappingsText] = useState(emptyOutputMappings);
  const [fixedParametersText, setFixedParametersText] = useState("{}");
  const availableAdapters = adapters.filter((adapter) => operations.some((operation) => operation.adapter_key === adapter.adapter_key));
  const operationOptions = operations.filter((operation) => operation.adapter_key === adapterKey);
  const operation = operations.find((item) => operationIdentity(item) === operationId);

  useEffect(() => {
    if (operation && operation.adapter_key === adapterKey) return;
    const nextOperation = operationOptions[0];
    setOperationId(nextOperation ? operationIdentity(nextOperation) : "");
  }, [adapterKey, operations]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!operation) return;
    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      adapter_key: operation.adapter_key,
      operation_key: operation.operation_key,
      operation_version: operation.operation_version,
      input_mappings: { items: parseJsonArray<InputMappingInput>(inputMappingsText, "输入映射") },
      output_mappings: { items: parseJsonArray<OutputMappingInput>(outputMappingsText, "输出映射") },
      fixed_parameters: parseJsonObject(fixedParametersText, "固化参数")
    });
  }

  return (
    <ModalFrame title="从 direct 操作创建应用" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <RequiredLabel>名称</RequiredLabel><input value={name} onChange={(event) => setName(event.target.value)} required />
        <label>描述</label><textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        <RequiredLabel>适配器</RequiredLabel>
        <select value={adapterKey} onChange={(event) => setAdapterKey(event.target.value)} required disabled={availableAdapters.length === 0}>
          {availableAdapters.map((adapter) => <option key={adapter.adapter_key} value={adapter.adapter_key}>{adapter.name} / {adapter.adapter_key}</option>)}
        </select>
        <RequiredLabel>ProviderOperation</RequiredLabel>
        <select value={operationId} onChange={(event) => setOperationId(event.target.value)} required>
          {operationOptions.map((item) => <option key={`${item.adapter_key}:${item.operation_key}:${item.operation_version}`} value={`${item.adapter_key}::${item.operation_key}::${item.operation_version}`}>{item.name} / {item.operation_key}@{item.operation_version}</option>)}
        </select>
        {operations.length === 0 ? <div className="task-empty-row">暂无 direct ProviderOperation</div> : null}
        <RequiredLabel>输入映射 JSON</RequiredLabel><textarea className="app-json-textarea compact" value={inputMappingsText} onChange={(event) => setInputMappingsText(event.target.value)} required />
        <RequiredLabel>输出映射 JSON</RequiredLabel><textarea className="app-json-textarea compact" value={outputMappingsText} onChange={(event) => setOutputMappingsText(event.target.value)} required />
        <label>固化参数 JSON</label><textarea className="app-json-textarea compact" value={fixedParametersText} onChange={(event) => setFixedParametersText(event.target.value)} />
        <DialogActions busy={busy} disabled={!operation} submitLabel="创建应用" onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function TemplateApplicationDialog({ template, busy, error, onCancel, onSubmit }: { template: AppTemplate; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: ApplicationFromTemplateRequest) => void }) {
  const [name, setName] = useState(`${template.name} 应用`);
  const [description, setDescription] = useState(template.description || "");
  const [inputMappingsText, setInputMappingsText] = useState(emptyInputMappings);
  const [outputMappingsText, setOutputMappingsText] = useState(emptyOutputMappings);
  const [fixedParametersText, setFixedParametersText] = useState("{}");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit({
      name: name.trim(),
      description: description.trim() || undefined,
      input_mappings: { items: parseJsonArray<InputMappingInput>(inputMappingsText, "输入映射") },
      output_mappings: { items: parseJsonArray<OutputMappingInput>(outputMappingsText, "输出映射") },
      fixed_parameters: parseJsonObject(fixedParametersText, "固化参数")
    });
  }

  return (
    <ModalFrame title="从模板创建应用" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <InfoStrip items={[["模板", template.name], ["适配器", template.adapter_key], ["操作", `${template.operation_key}@${template.operation_version}`]]} />
        <RequiredLabel>名称</RequiredLabel><input value={name} onChange={(event) => setName(event.target.value)} required />
        <label>描述</label><textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        <RequiredLabel>输入映射 JSON</RequiredLabel><textarea className="app-json-textarea compact" value={inputMappingsText} onChange={(event) => setInputMappingsText(event.target.value)} required />
        <RequiredLabel>输出映射 JSON</RequiredLabel><textarea className="app-json-textarea compact" value={outputMappingsText} onChange={(event) => setOutputMappingsText(event.target.value)} required />
        <label>固化参数 JSON</label><textarea className="app-json-textarea compact" value={fixedParametersText} onChange={(event) => setFixedParametersText(event.target.value)} />
        <DialogActions busy={busy} submitLabel="创建应用" onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function RunDialog({ application, engines, busy, error, onCancel, onSubmit }: { application: Application; engines: AvailableEngine[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (mode: "test" | "normal", body: { app_engine_id?: string; input: Record<string, unknown> }) => void }) {
  const [mode, setMode] = useState<"test" | "normal">("test");
  const [engineId, setEngineId] = useState("");
  const [inputText, setInputText] = useState("{}");

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit(mode, { app_engine_id: engineId || undefined, input: parseJsonObject(inputText, "运行输入") });
  }

  return (
    <ModalFrame title="创建应用运行" error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <InfoStrip items={[["应用", application.name], ["操作", `${application.operation_key}@${application.operation_version}`], ["可用引擎", engines.length]]} />
        <RequiredLabel>运行模式</RequiredLabel>
        <select value={mode} onChange={(event) => setMode(event.target.value as "test" | "normal")}><option value="test">test</option><option value="normal">normal</option></select>
        <label>引擎</label>
        <select value={engineId} onChange={(event) => setEngineId(event.target.value)}>
          <option value="">自动选择</option>
          {engines.map((engine) => <option key={engine.id} value={engine.id}>{engine.name} / {engine.current_inflight}/{engine.max_concurrency}</option>)}
        </select>
        {engines.length === 0 ? <div className="task-empty-row">无可用引擎；仍可提交自动模式，由后端返回 engine_unavailable。</div> : null}
        <RequiredLabel>运行输入 JSON</RequiredLabel><textarea className="app-json-textarea compact" value={inputText} onChange={(event) => setInputText(event.target.value)} required />
        <DialogActions busy={busy} submitLabel="创建运行" onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function EngineDialog({ engine, adapters, busy, error, onCancel, onSubmit }: { engine: AppEngine | null; adapters: ProviderAdapter[]; busy: boolean; error: unknown; onCancel: () => void; onSubmit: (body: AppEngineCreateRequest | AppEngineUpdateRequest) => void }) {
  const [name, setName] = useState(engine?.name || "");
  const [description, setDescription] = useState(engine?.description || "");
  const [adapterKey, setAdapterKey] = useState(engine?.adapter_key || adapters[0]?.adapter_key || "");
  const [endpoint, setEndpoint] = useState(engine?.endpoint || "");
  const [authType, setAuthType] = useState<AuthType>(engine?.auth_type || "none");
  const [authConfigText, setAuthConfigText] = useState(JSON.stringify(engine?.auth_config || {}, null, 2));
  const [status, setStatus] = useState<EngineStatus>(engine?.status || "active");
  const [supportedOperationsText, setSupportedOperationsText] = useState(JSON.stringify(engine?.supported_operations || [{ operation_key: "", min_version: "v1", max_version: "v1" }], null, 2));
  const [nodeTypesText, setNodeTypesText] = useState(JSON.stringify(engine?.node_types || [], null, 2));
  const [modelRefsText, setModelRefsText] = useState(JSON.stringify(engine?.model_refs || [], null, 2));
  const [priority, setPriority] = useState(engine?.priority ?? 100);
  const [maxConcurrency, setMaxConcurrency] = useState(engine?.max_concurrency ?? 1);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const body = {
      name: name.trim(),
      description: description.trim() || undefined,
      adapter_key: adapterKey,
      endpoint: endpoint.trim(),
      auth_type: authType,
      auth_config: parseJsonObject(authConfigText || "{}", "认证配置"),
      status,
      supported_operations: parseJsonArray<{ operation_key: string; min_version: string; max_version: string }>(supportedOperationsText, "支持操作"),
      node_types: parseJsonArray<string>(nodeTypesText, "节点类型"),
      model_refs: parseJsonArray<string>(modelRefsText, "模型引用"),
      priority,
      max_concurrency: maxConcurrency
    };
    onSubmit(engine ? body : { ...body, adapter_key: adapterKey, endpoint: endpoint.trim(), auth_type: authType, supported_operations: body.supported_operations, max_concurrency: maxConcurrency });
  }

  return (
    <ModalFrame title={engine ? "编辑应用引擎" : "新建应用引擎"} error={error} busy={busy} onCancel={onCancel}>
      <form className="settings-form" onSubmit={submit}>
        <RequiredLabel>名称</RequiredLabel><input value={name} onChange={(event) => setName(event.target.value)} required />
        <label>描述</label><textarea value={description} onChange={(event) => setDescription(event.target.value)} />
        <RequiredLabel>适配器</RequiredLabel><input value={adapterKey} onChange={(event) => setAdapterKey(event.target.value)} list="engine-adapter-options" required disabled={Boolean(engine)} />
        <datalist id="engine-adapter-options">{adapters.map((adapter) => <option key={adapter.adapter_key} value={adapter.adapter_key}>{adapter.name}</option>)}</datalist>
        <RequiredLabel>Endpoint</RequiredLabel><input value={endpoint} onChange={(event) => setEndpoint(event.target.value)} required />
        <RequiredLabel>认证方式</RequiredLabel><select value={authType} onChange={(event) => setAuthType(event.target.value as AuthType)}>{authTypes.map((item) => <option key={item} value={item}>{item}</option>)}</select>
        <label>认证配置 JSON</label><textarea className="app-json-textarea compact" value={authConfigText} onChange={(event) => setAuthConfigText(event.target.value)} />
        {engine ? <><RequiredLabel>状态</RequiredLabel><select value={status} onChange={(event) => setStatus(event.target.value as EngineStatus)}>{engineStatuses.map((item) => <option key={item} value={item}>{item}</option>)}</select></> : null}
        <RequiredLabel>支持操作 JSON</RequiredLabel><textarea className="app-json-textarea compact" value={supportedOperationsText} onChange={(event) => setSupportedOperationsText(event.target.value)} required />
        <label>节点类型 JSON</label><textarea className="app-json-textarea compact" value={nodeTypesText} onChange={(event) => setNodeTypesText(event.target.value)} />
        <label>模型引用 JSON</label><textarea className="app-json-textarea compact" value={modelRefsText} onChange={(event) => setModelRefsText(event.target.value)} />
        <RequiredLabel>优先级</RequiredLabel><input type="number" value={priority} onChange={(event) => setPriority(Number(event.target.value))} required />
        <RequiredLabel>最大并发</RequiredLabel><input type="number" min={1} value={maxConcurrency} onChange={(event) => setMaxConcurrency(Number(event.target.value))} required />
        <DialogActions busy={busy} submitLabel={engine ? "保存引擎" : "创建引擎"} onCancel={onCancel} />
      </form>
    </ModalFrame>
  );
}

function TableFooter({ pageStart, pageEnd, total, pageSize, pageTotal, currentPage, loading, onPage, onPageSize }: { pageStart: number; pageEnd: number; total: number; pageSize: number; pageTotal: number; currentPage: number; loading: boolean; onPage: (page: number) => void; onPageSize: (event: ChangeEvent<HTMLSelectElement>) => void }) {
  return (
    <div className="task-table-footer">
      <span>显示 <strong>{pageStart}-{pageEnd}</strong></span>
      <span>共 <strong>{total}</strong> 条</span>
      <label>每页<select value={pageSize} onChange={onPageSize} disabled={loading}>{pageSizeOptions.map((option) => <option key={option} value={option}>{option} 条</option>)}</select></label>
      <span><strong>{total === 0 ? 0 : currentPage + 1}</strong> / <strong>{total === 0 ? 0 : pageTotal}</strong> 页</span>
      <div className="task-pagination-actions">
        <button className="icon-button task-page-arrow" type="button" title="上一页" onClick={() => onPage(currentPage - 1)} disabled={loading || currentPage === 0 || total === 0}><ChevronLeft size={17} /></button>
        <button className="icon-button task-page-arrow" type="button" title="下一页" onClick={() => onPage(currentPage + 1)} disabled={loading || currentPage >= pageTotal - 1 || total === 0}><ChevronRight size={17} /></button>
      </div>
    </div>
  );
}

function ModalFrame({ title, error, busy, onCancel, children }: { title: string; error: unknown; busy: boolean; onCancel: () => void; children: ReactNode }) {
  return (
    <div className="dialog-backdrop" role="presentation">
      <div className="dialog-card app-dialog-card" role="dialog" aria-modal="true" aria-busy={busy}>
        <div className="dialog-header">
          <h2>{title}</h2>
          <button className="dialog-close" type="button" title="关闭" aria-label="关闭" onClick={onCancel} disabled={busy}>
            <X size={18} />
          </button>
        </div>
        <ApiErrorView error={error} title={title} />
        {children}
      </div>
    </div>
  );
}

function DialogActions({ busy, disabled, submitLabel, onCancel }: { busy: boolean; disabled?: boolean; submitLabel: string; onCancel: () => void }) {
  return (
    <div className="dialog-actions">
      <button className="button" type="button" onClick={onCancel} disabled={busy}>取消</button>
      <button className="button primary" type="submit" disabled={busy || disabled}>{busy ? "处理中..." : submitLabel}</button>
    </div>
  );
}

function FormField({ label, required, hint, actions, children }: { label: string; required?: boolean; hint?: string; actions?: ReactNode; children: ReactNode }) {
  return (
    <label className="settings-form-field">
      <span className="form-field-label-row">
        <span className="field-label">{label}{required ? <span className="required-mark" aria-hidden="true">*</span> : null}</span>
        {actions}
      </span>
      {children}
      {hint ? <span className="field-hint">{hint}</span> : null}
    </label>
  );
}

function RequiredLabel({ children }: { children: ReactNode }) {
  return <label className="field-label">{children}<span className="required-mark" aria-hidden="true">*</span></label>;
}

function Detail({ label, value }: { label: string; value: string | number }) {
  return <div><span>{label}</span><strong>{value}</strong></div>;
}

function InfoStrip({ items }: { items: Array<[string, string | number]> }) {
  return <div className="app-info-strip">{items.map(([label, value]) => <span key={label}>{label}: <strong>{value}</strong></span>)}</div>;
}

function DependencyList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="dependency-list">
      <h3>{title}</h3>
      {items.length === 0 ? <span className="muted-text">暂无</span> : (
        <div>
          {items.map((item) => <span className="dependency-chip" key={item}>{item}</span>)}
        </div>
      )}
    </div>
  );
}

function JsonBlock({ title, value }: { title: string; value?: unknown }) {
  if (!value) return null;
  return <details className="task-json-block"><summary>{title}</summary><pre>{JSON.stringify(value, null, 2)}</pre></details>;
}

function stripInputMapping(mapping: Application["input_mappings"][number]): InputMappingInput {
  return {
    input_key: mapping.input_key,
    input_label: mapping.input_label,
    source_port_key: mapping.source_port_key,
    source_path: mapping.source_path,
    data_type: mapping.data_type,
    default_value: mapping.default_value,
    sort_order: mapping.sort_order
  };
}

function stripOutputMapping(mapping: Application["output_mappings"][number]): OutputMappingInput {
  return {
    output_key: mapping.output_key,
    output_label: mapping.output_label,
    source_port_key: mapping.source_port_key,
    source_path: mapping.source_path,
    data_type: mapping.data_type,
    cardinality: mapping.cardinality,
    primary: mapping.primary,
    materialization: mapping.materialization,
    sort_order: mapping.sort_order
  };
}

function operationIdentity(operation: ProviderOperation) {
  return `${operation.adapter_key}::${operation.operation_key}::${operation.operation_version}`;
}

function isComfyAdapter(adapterKey: string, adapters: ProviderAdapter[]) {
  const adapter = adapters.find((item) => item.adapter_key === adapterKey);
  return adapterKey.toLowerCase().includes("comfyui") || adapter?.platform_type.toLowerCase() === "comfyui";
}

function getWorkflowConfig(rawConfig: Record<string, unknown>) {
  return rawConfig.workflow;
}

function getAppTemplateFromResponse(response: unknown): AppTemplate | undefined {
  if (!response || typeof response !== "object" || Array.isArray(response)) return undefined;
  const body = response as { data?: unknown; name?: unknown };
  if (isAppTemplate(body.data)) return body.data;
  if (isAppTemplate(response)) return response;
  return undefined;
}

function isAppTemplate(value: unknown): value is AppTemplate {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const template = value as Partial<AppTemplate>;
  return typeof template.id === "string" && typeof template.name === "string" && typeof template.raw_config === "object";
}

function formatRawConfigForInput(value: unknown, sourceKind: TemplateSourceKind): Record<string, unknown> {
  const config = ensureJsonObject(value, "原始配置");
  return sourceKind === "comfyui_workflow" ? unwrapWorkflowConfig(config) : config;
}

function unwrapWorkflowConfig(config: Record<string, unknown>): Record<string, unknown> {
  if ("workflow" in config) {
    return ensureJsonObject(config.workflow, "workflow");
  }
  return config;
}

function formatDateTime(value?: string) {
  if (!value) return "-";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function parseJsonObject(value: string, label: string): Record<string, unknown> {
  const parsed = JSON.parse(value || "{}") as unknown;
  return ensureJsonObject(parsed, label);
}

function parseJsonArray<T>(value: string, label: string): T[] {
  const parsed = JSON.parse(value || "[]") as unknown;
  if (!Array.isArray(parsed)) throw new Error(`${label} 必须是 JSON 数组`);
  return parsed as T[];
}

function ensureJsonObject(value: unknown, label: string): Record<string, unknown> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error(`${label} 必须是 JSON 对象`);
  return value as Record<string, unknown>;
}
