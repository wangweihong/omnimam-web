import { type DragEvent, type FormEvent, type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Background, Controls, Handle, ReactFlow, type Edge, type Node, type NodeProps, type NodeTypes, Position } from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { Activity, AlertCircle, ArrowLeft, Check, ChevronDown, ChevronLeft, ChevronRight, Download, Edit3, Eraser, Eye, EyeOff, Image, Plus, Power, RefreshCw, Search, SlidersHorizontal, Trash2, Upload, Video, Wand2, X } from "lucide-react";
import {
  check_app_engine_health,
  check_app_engine_health_by_config,
  create_app_template,
  create_application,
  create_app_engine,
  delete_app_engine,
  get_app_template,
  list_app_templates,
  list_applications,
  list_app_engines,
  update_app_engine,
  type AppEngine,
  type AppEngineAuthConfig,
  type AppEngineAuthType,
  type AppEngineHealthCheckResult,
  type AppEngineHealthStatus,
  type AppEngineStatus,
  type AppEngineType,
  type AppTemplate,
  type Application,
  type CapabilityType,
  type FieldMappingInput,
  type HealthCheckConfig,
  type OperationContract,
  type SaaSPlatformType,
  type TemplateKind
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../components/ToastViewport";
import "@xyflow/react/dist/style.css";

export type ApplicationPlatformViewMode = "applications" | "templates";

const pageSizeOptions = [10, 20, 50, 100];
const defaultPageSize = 20;
const invalidComfyUIAPIJSONMessage = "非法 ComfyUI API JSON";
const capabilityOptions: Array<{ value: CapabilityType; label: string; Icon: typeof Image }> = [
  { value: "image_generation", label: "图像生成", Icon: Image },
  { value: "image_editing", label: "图像编辑", Icon: Wand2 },
  { value: "video_generation", label: "视频生成", Icon: Video }
];

export function ApplicationPlatform({ viewMode }: { viewMode: ApplicationPlatformViewMode }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [templates, setTemplates] = useState<AppTemplate[]>([]);
  const [templateNameById, setTemplateNameById] = useState<Record<string, string>>({});
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [kind, setKind] = useState<TemplateKind | "">("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"template" | "application" | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [templateName, setTemplateName] = useState("");
  const [templateDescription, setTemplateDescription] = useState("");
  const [templateKind, setTemplateKind] = useState<TemplateKind>("comfyui");
  const [templateSaaSPlatformType, setTemplateSaaSPlatformType] = useState<SaaSPlatformType>("modelscope");
  const [templateCapabilityType, setTemplateCapabilityType] = useState<CapabilityType>("image_generation");
  const [templateOperationKey, setTemplateOperationKey] = useState("");
  const [templateOperationContractText, setTemplateOperationContractText] = useState("{}");
  const [templateConfigText, setTemplateConfigText] = useState("{}");
  const [applicationName, setApplicationName] = useState("");
  const [applicationDescription, setApplicationDescription] = useState("");
  const [applicationTemplateId, setApplicationTemplateId] = useState("");
  const [selectedApplicationTemplate, setSelectedApplicationTemplate] = useState<AppTemplate | null>(null);
  const [templatePickerOpen, setTemplatePickerOpen] = useState(false);
  const [applicationMappingsText, setApplicationMappingsText] = useState("[\n  {\n    \"field_key\": \"\",\n    \"field_label\": \"\",\n    \"field_type\": \"\",\n    \"source_path\": \"\",\n    \"sort_order\": 0\n  }\n]");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const pageTotal = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * pageSize + 1;
  const rowCount = viewMode === "applications" ? applications.length : templates.length;
  const pageEnd = Math.min(total, currentPage * pageSize + rowCount);
  const currentPageIds = useMemo(() => (viewMode === "applications" ? applications.map((application) => application.id) : templates.map((template) => template.id)), [applications, templates, viewMode]);
  const selectedCount = selectedIds.size;
  const allCurrentPageSelected = currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.has(id));
  const someCurrentPageSelected = currentPageIds.some((id) => selectedIds.has(id));

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      if (viewMode === "applications") {
        const resp = await list_applications({
          page_num: nextPageNum,
          page_size: pageSize,
          keyword: keyword || undefined,
          kind: kind || undefined
        });
        const items = resp.items || [];
        setApplications(items);
        setTotal(resp.total ?? 0);
        void loadTemplateNames(items);
      } else {
        const resp = await list_app_templates({
          page_num: nextPageNum,
          page_size: pageSize,
          keyword: keyword || undefined,
          kind: kind || undefined
        });
        setTemplates(resp.items || []);
        setTotal(resp.total ?? 0);
      }
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  async function loadTemplateNames(items: Application[]) {
    const templateIds = Array.from(new Set(items.map((item) => item.template_id).filter(Boolean)));
    const missingIds = templateIds.filter((templateId) => !templateNameById[templateId]);
    if (missingIds.length === 0) return;
    const results = await Promise.allSettled(missingIds.map((templateId) => get_app_template({ template_id: templateId })));
    setTemplateNameById((current) => {
      const next = { ...current };
      results.forEach((result, index) => {
        const templateId = missingIds[index];
        next[templateId] = result.status === "fulfilled" ? result.value.name : "模板不可用";
      });
      return next;
    });
  }

  useEffect(() => {
    void load();
  }, [viewMode, pageNum, pageSize, kind]);

  useEffect(() => {
    setPageNum(0);
    setSelectedIds(new Set());
  }, [viewMode]);

  useEffect(() => {
    setSelectedIds((current) => {
      const currentPageIdSet = new Set(currentPageIds);
      const next = new Set(Array.from(current).filter((id) => currentPageIdSet.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [currentPageIds]);

  function refreshFirstPage() {
    setSelectedIds(new Set());
    if (pageNum === 0) {
      void load(0);
    } else {
      setPageNum(0);
    }
  }

  function handleKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      refreshFirstPage();
    }
  }

  function changeKind(nextKind: TemplateKind | "") {
    setSelectedIds(new Set());
    setKind(nextKind);
    setPageNum(0);
  }

  function changePage(nextPageNum: number) {
    setSelectedIds(new Set());
    setPageNum(Math.max(0, Math.min(pageTotal - 1, nextPageNum)));
  }

  function changePageSize(nextPageSize: number) {
    setSelectedIds(new Set());
    setPageSize(nextPageSize);
    setPageNum(0);
  }

  function toggleSelection(id: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleCurrentPage(checked: boolean) {
    setSelectedIds(checked ? new Set(currentPageIds) : new Set());
  }

  function openCreateTemplateDialog() {
    setDialogError(null);
    setTemplateName("");
    setTemplateDescription("");
    setTemplateKind((kind || "comfyui") as TemplateKind);
    setTemplateSaaSPlatformType("modelscope");
    setTemplateCapabilityType("image_generation");
    setTemplateOperationKey("");
    setTemplateOperationContractText("{}");
    setTemplateConfigText("{}");
    setDialog("template");
  }

  function openCreateApplicationDialog() {
    setDialogError(null);
    setApplicationName("");
    setApplicationDescription("");
    setApplicationTemplateId("");
    setSelectedApplicationTemplate(null);
    setTemplatePickerOpen(false);
    setApplicationMappingsText("[\n  {\n    \"field_key\": \"\",\n    \"field_label\": \"\",\n    \"field_type\": \"\",\n    \"source_path\": \"\",\n    \"sort_order\": 0\n  }\n]");
    setDialog("application");
  }

  function closeDialog() {
    if (saving) return;
    setDialog(null);
    setDialogError(null);
  }

  async function handleCreateTemplate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setDialogError(null);
    try {
      if (!templateName.trim()) throw new Error("模板名称不能为空");
      const config = validateTemplateConfigText(templateConfigText, templateKind);
      const operationContract = templateKind === "saas_api" ? validateOptionalJsonObject(templateOperationContractText, "操作契约 JSON 必须是合法对象") as OperationContract : undefined;
      if (templateKind === "saas_api" && !templateOperationKey.trim()) throw new Error("操作标识不能为空");
      const template = await create_app_template({
        name: templateName.trim(),
        description: templateDescription.trim() || undefined,
        kind: templateKind,
        saas_platform_type: templateKind === "saas_api" ? templateSaaSPlatformType : undefined,
        capability_type: templateKind === "saas_api" ? templateCapabilityType : undefined,
        operation_key: templateKind === "saas_api" ? templateOperationKey.trim() : undefined,
        operation_contract: templateKind === "saas_api" ? operationContract : undefined,
        config
      });
      toast.success("已创建模板", template.name);
      setDialog(null);
      setPageNum(0);
      await load(0);
    } catch (err) {
      setDialogError(err);
      toast.error("创建模板失败", err);
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateApplication(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setDialogError(null);
    try {
      if (!applicationName.trim()) throw new Error("应用名称不能为空");
      if (!applicationTemplateId.trim()) throw new Error("请选择模板");
      const mappings = parseFieldMappings(applicationMappingsText);
      const application = await create_application({
        template_id: applicationTemplateId.trim(),
        name: applicationName.trim(),
        description: applicationDescription.trim() || undefined,
        field_mappings: { items: mappings }
      });
      toast.success("已创建应用", application.name);
      setDialog(null);
      setPageNum(0);
      await load(0);
    } catch (err) {
      setDialogError(err);
      toast.error("创建应用失败", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="application-platform-page">
      <PageHeader
        title={viewMode === "applications" ? "应用平台 / 应用" : "应用平台 / 模板"}
        description="管理基于 ComfyUI 工作流和 SaaS API 模板创建的正式应用配置。"
        actions={
          <>
            <button className="button" type="button" onClick={() => void load(pageNum)} disabled={loading}>
              <RefreshCw size={16} /> 刷新
            </button>
            <button className="button primary" type="button" onClick={viewMode === "applications" ? openCreateApplicationDialog : openCreateTemplateDialog}>
              <Plus size={16} /> {viewMode === "applications" ? "创建应用" : "创建模板"}
            </button>
          </>
        }
      />

      <ApiErrorView error={error} title="无法加载应用平台" />

      <div className="task-table-shell">
        <div className="task-table-toolbar">
          <BulkActions selectedCount={selectedCount} />
          <div className="task-table-toolbar-right">
            <label className="task-search-field">
              <Search size={16} />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onKeyDown={handleKeywordKeyDown}
                placeholder={viewMode === "applications" ? "输入应用名称..." : "输入模板名称..."}
              />
            </label>
            <label className="task-filter-field">
              <span>类型</span>
              <select value={kind} onChange={(event) => changeKind(event.target.value as TemplateKind | "")}>
                <option value="">全部类型</option>
                <option value="comfyui">ComfyUI</option>
                <option value="saas_api">SaaS API</option>
              </select>
            </label>
          </div>
        </div>

        {viewMode === "applications" ? (
          <ApplicationTable
            applications={applications}
            loading={loading}
            templateNameById={templateNameById}
            selectedIds={selectedIds}
            allSelected={allCurrentPageSelected}
            indeterminate={!allCurrentPageSelected && someCurrentPageSelected}
            onToggleAll={toggleCurrentPage}
            onToggleSelection={toggleSelection}
          />
        ) : (
          <TemplateTable
            templates={templates}
            loading={loading}
            selectedIds={selectedIds}
            allSelected={allCurrentPageSelected}
            indeterminate={!allCurrentPageSelected && someCurrentPageSelected}
            onToggleAll={toggleCurrentPage}
            onToggleSelection={toggleSelection}
            onOpen={(templateId) => navigate(`/applications/templates/${encodeURIComponent(templateId)}`)}
          />
        )}

        <div className="task-table-footer">
          <span>显示 <strong>{pageStart}-{pageEnd}</strong></span>
          <span>共 <strong>{total}</strong> 条</span>
          <label>
            每页
            <select value={pageSize} onChange={(event) => changePageSize(Number(event.target.value))} disabled={loading}>
              {pageSizeOptions.map((option) => <option key={option} value={option}>{option} 条</option>)}
            </select>
          </label>
          <span><strong>{total === 0 ? 0 : currentPage + 1}</strong> / <strong>{total === 0 ? 0 : pageTotal}</strong> 页</span>
          <div className="task-pagination-actions">
            <button className="icon-button task-page-arrow" type="button" title="上一页" onClick={() => changePage(currentPage - 1)} disabled={loading || currentPage === 0 || total === 0}>
              <ChevronLeft size={17} />
            </button>
            <button className="icon-button task-page-arrow" type="button" title="下一页" onClick={() => changePage(currentPage + 1)} disabled={loading || currentPage >= pageTotal - 1 || total === 0}>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {dialog === "template" ? (
        <TemplateCreateDialog
          busy={saving}
          error={dialogError}
          name={templateName}
          description={templateDescription}
          kind={templateKind}
          saasPlatformType={templateSaaSPlatformType}
          capabilityType={templateCapabilityType}
          operationKey={templateOperationKey}
          operationContractText={templateOperationContractText}
          configText={templateConfigText}
          onNameChange={setTemplateName}
          onDescriptionChange={setTemplateDescription}
          onKindChange={setTemplateKind}
          onSaaSPlatformTypeChange={setTemplateSaaSPlatformType}
          onCapabilityTypeChange={setTemplateCapabilityType}
          onOperationKeyChange={setTemplateOperationKey}
          onOperationContractTextChange={setTemplateOperationContractText}
          onConfigTextChange={setTemplateConfigText}
          onCancel={closeDialog}
          onSubmit={handleCreateTemplate}
        />
      ) : null}

      {dialog === "application" ? (
        <ApplicationCreateDialog
          busy={saving}
          error={dialogError}
          name={applicationName}
          description={applicationDescription}
          selectedTemplate={selectedApplicationTemplate}
          mappingsText={applicationMappingsText}
          onNameChange={setApplicationName}
          onDescriptionChange={setApplicationDescription}
          onOpenTemplatePicker={() => setTemplatePickerOpen(true)}
          onClearTemplate={() => {
            setApplicationTemplateId("");
            setSelectedApplicationTemplate(null);
          }}
          onMappingsTextChange={setApplicationMappingsText}
          onCancel={closeDialog}
          onSubmit={handleCreateApplication}
        />
      ) : null}

      {templatePickerOpen ? (
        <TemplatePickerDialog
          selectedTemplateId={applicationTemplateId}
          onCancel={() => setTemplatePickerOpen(false)}
          onSelect={(template) => {
            setApplicationTemplateId(template.id);
            setSelectedApplicationTemplate(template);
            setTemplateNameById((current) => ({ ...current, [template.id]: template.name }));
            setTemplatePickerOpen(false);
          }}
        />
      ) : null}
    </section>
  );
}

export function ApplicationEngines() {
  const toast = useToast();
  const [engines, setEngines] = useState<AppEngine[]>([]);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [engineType, setEngineType] = useState<AppEngineType | "">("");
  const [status, setStatus] = useState<AppEngineStatus | "">("");
  const [healthStatus, setHealthStatus] = useState<AppEngineHealthStatus | "">("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [testingConfig, setTestingConfig] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [editingEngine, setEditingEngine] = useState<AppEngine | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [disableTarget, setDisableTarget] = useState<AppEngine | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AppEngine | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());

  const pageTotal = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * pageSize + 1;
  const pageEnd = Math.min(total, currentPage * pageSize + engines.length);
  const currentPageIds = useMemo(() => engines.map((engine) => engine.id), [engines]);
  const selectedCount = selectedIds.size;
  const allCurrentPageSelected = currentPageIds.length > 0 && currentPageIds.every((id) => selectedIds.has(id));
  const someCurrentPageSelected = currentPageIds.some((id) => selectedIds.has(id));

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const resp = await list_app_engines({
        page_num: nextPageNum,
        page_size: pageSize,
        keyword: keyword || undefined,
        engine_type: engineType || undefined,
        status: status || undefined,
        health_status: healthStatus || undefined
      });
      setEngines(resp.items || []);
      setTotal(resp.total ?? 0);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [pageNum, pageSize, engineType, status, healthStatus]);

  useEffect(() => {
    setSelectedIds((current) => {
      const currentPageIdSet = new Set(currentPageIds);
      const next = new Set(Array.from(current).filter((id) => currentPageIdSet.has(id)));
      return next.size === current.size ? current : next;
    });
  }, [currentPageIds]);

  function handleKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      setSelectedIds(new Set());
      setPageNum(0);
      void load(0);
    }
  }

  function toggleSelection(id: string, checked: boolean) {
    setSelectedIds((current) => {
      const next = new Set(current);
      if (checked) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function toggleCurrentPage(checked: boolean) {
    setSelectedIds(checked ? new Set(currentPageIds) : new Set());
  }

  function openCreateDialog() {
    setEditingEngine(null);
    setDialogError(null);
    setDialogOpen(true);
  }

  function openEditDialog(engine: AppEngine) {
    setEditingEngine(engine);
    setDialogError(null);
    setDialogOpen(true);
  }

  async function handleSubmitEngine(input: AppEngineFormValue) {
    setSaving(true);
    setDialogError(null);
    try {
      if (editingEngine) {
        await update_app_engine({ app_engine_id: editingEngine.id }, input);
        toast.success("已更新应用引擎", input.name);
      } else {
        await create_app_engine(input);
        toast.success("已创建应用引擎", input.name);
      }
      setDialogOpen(false);
      await load(pageNum);
    } catch (err) {
      setDialogError(err);
      toast.error(editingEngine ? "更新应用引擎失败" : "创建应用引擎失败", err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDisableEngine() {
    if (!disableTarget) return;
    setSaving(true);
    try {
      await update_app_engine({ app_engine_id: disableTarget.id }, { status: "disabled" });
      toast.success("已停用应用引擎", disableTarget.name);
      setDisableTarget(null);
      await load(pageNum);
    } catch (err) {
      toast.error("停用应用引擎失败", err);
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteEngine() {
    if (!deleteTarget) return;
    setSaving(true);
    try {
      await delete_app_engine({ app_engine_id: deleteTarget.id });
      toast.success("已删除应用引擎", deleteTarget.name);
      setDeleteTarget(null);
      await load(pageNum);
    } catch (err) {
      toast.error("删除应用引擎失败", err);
    } finally {
      setSaving(false);
    }
  }

  async function handleHealthCheck(engine: AppEngine) {
    setCheckingId(engine.id);
    try {
      await check_app_engine_health({ app_engine_id: engine.id });
      toast.success("连接测试完成", engine.name);
      await load(pageNum);
    } catch (err) {
      toast.error("连接测试失败", err);
    } finally {
      setCheckingId(null);
    }
  }

  async function handleConfigHealthCheck(input: AppEngineFormValue) {
    setTestingConfig(true);
    try {
      const result = await check_app_engine_health_by_config({
        engine_type: input.engine_type,
        saas_platform_type: input.saas_platform_type,
        endpoint: input.endpoint,
        auth_type: input.auth_type,
        auth_config: input.auth_config,
        health_check_config: input.health_check_config
      });
      toast.success("连接测试完成", formatHealthStatus(result.health_status));
      return result;
    } catch (err) {
      toast.error("连接测试失败", err);
      throw err;
    } finally {
      setTestingConfig(false);
    }
  }

  return (
    <section className="application-platform-page">
      <PageHeader
        title="应用平台 / 引擎"
        description="维护应用运行所需的 ComfyUI 与 SaaS API 引擎信息和健康状态。"
        actions={
          <>
            <button className="button" type="button" onClick={() => void load(pageNum)} disabled={loading}>
              <RefreshCw size={16} /> 刷新
            </button>
            <button className="button primary" type="button" onClick={openCreateDialog}>
              <Plus size={16} /> 创建引擎
            </button>
          </>
        }
      />

      <ApiErrorView error={error} title="无法加载应用引擎" />

      <div className="task-table-shell">
        <div className="task-table-toolbar">
          <BulkActions selectedCount={selectedCount} />
          <div className="task-table-toolbar-right">
            <label className="task-search-field">
              <Search size={16} />
              <input value={keyword} onChange={(event) => setKeyword(event.target.value)} onKeyDown={handleKeywordKeyDown} placeholder="输入引擎名称..." />
            </label>
            <label className="task-filter-field">
              <span>类型</span>
              <select value={engineType} onChange={(event) => { setSelectedIds(new Set()); setEngineType(event.target.value as AppEngineType | ""); setPageNum(0); }}>
                <option value="">全部</option>
                <option value="comfyui">ComfyUI</option>
                <option value="saas_api">SaaS API</option>
              </select>
            </label>
            <label className="task-filter-field">
              <span>状态</span>
              <select value={status} onChange={(event) => { setSelectedIds(new Set()); setStatus(event.target.value as AppEngineStatus | ""); setPageNum(0); }}>
                <option value="">全部</option>
                <option value="active">启用</option>
                <option value="disabled">停用</option>
              </select>
            </label>
            <label className="task-filter-field">
              <span>健康</span>
              <select value={healthStatus} onChange={(event) => { setSelectedIds(new Set()); setHealthStatus(event.target.value as AppEngineHealthStatus | ""); setPageNum(0); }}>
                <option value="">全部</option>
                <option value="unknown">未知</option>
                <option value="healthy">健康</option>
                <option value="unhealthy">异常</option>
              </select>
            </label>
          </div>
        </div>

        <AppEngineTable
          engines={engines}
          loading={loading}
          checkingId={checkingId}
          selectedIds={selectedIds}
          allSelected={allCurrentPageSelected}
          indeterminate={!allCurrentPageSelected && someCurrentPageSelected}
          onToggleAll={toggleCurrentPage}
          onToggleSelection={toggleSelection}
          onEdit={openEditDialog}
          onDisable={setDisableTarget}
          onDelete={setDeleteTarget}
          onHealthCheck={(engine) => void handleHealthCheck(engine)}
        />

        <div className="task-table-footer">
          <span>显示 <strong>{pageStart}-{pageEnd}</strong></span>
          <span>共 <strong>{total}</strong> 条</span>
          <label>
            每页
            <select value={pageSize} onChange={(event) => { setSelectedIds(new Set()); setPageSize(Number(event.target.value)); setPageNum(0); }} disabled={loading}>
              {pageSizeOptions.map((option) => <option key={option} value={option}>{option} 条</option>)}
            </select>
          </label>
          <span><strong>{total === 0 ? 0 : currentPage + 1}</strong> / <strong>{total === 0 ? 0 : pageTotal}</strong> 页</span>
          <div className="task-pagination-actions">
            <button className="icon-button task-page-arrow" type="button" title="上一页" onClick={() => { setSelectedIds(new Set()); setPageNum(currentPage - 1); }} disabled={loading || currentPage === 0 || total === 0}>
              <ChevronLeft size={17} />
            </button>
            <button className="icon-button task-page-arrow" type="button" title="下一页" onClick={() => { setSelectedIds(new Set()); setPageNum(currentPage + 1); }} disabled={loading || currentPage >= pageTotal - 1 || total === 0}>
              <ChevronRight size={17} />
            </button>
          </div>
        </div>
      </div>

      {dialogOpen ? (
        <AppEngineDialog
          busy={saving}
          testing={testingConfig}
          error={dialogError}
          engine={editingEngine}
          onCancel={() => setDialogOpen(false)}
          onSubmit={handleSubmitEngine}
          onTestConnection={handleConfigHealthCheck}
        />
      ) : null}

      {disableTarget ? (
        <ConfirmDialog
          title="停用应用引擎"
          description={`确认停用“${disableTarget.name}”？停用后该引擎不可作为可用运行引擎。`}
          confirmLabel="停用"
          tone="danger"
          busy={saving}
          onCancel={() => setDisableTarget(null)}
          onConfirm={handleDisableEngine}
        />
      ) : null}

      {deleteTarget ? (
        <ConfirmDialog
          title="删除应用引擎"
          description={`确认删除“${deleteTarget.name}”？如果该引擎已有运行引用，系统会拒绝删除，请改为停用。`}
          confirmLabel="删除"
          tone="danger"
          busy={saving}
          onCancel={() => setDeleteTarget(null)}
          onConfirm={() => void handleDeleteEngine()}
        />
      ) : null}
    </section>
  );
}

export function ApplicationTemplateDetail() {
  const { templateId = "" } = useParams();
  const navigate = useNavigate();
  const [template, setTemplate] = useState<AppTemplate | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [selectedInputPaths, setSelectedInputPaths] = useState<Set<string>>(() => new Set());

  async function loadTemplate() {
    if (!templateId) return;
    setLoading(true);
    setError(null);
    try {
      setTemplate(await get_app_template({ template_id: templateId }));
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setSelectedInputPaths(new Set());
    void loadTemplate();
  }, [templateId]);

  const toggleInputPath = useCallback((path: string) => {
    setSelectedInputPaths((current) => {
      const next = new Set(current);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  }, []);

  const nodeTypes = useMemo<NodeTypes>(() => ({ comfyTemplate: ComfyTemplateNode }), []);

  const graph = useMemo(() => {
    if (!template || template.kind !== "comfyui") return null;
    return buildComfyUIGraph(template.config, selectedInputPaths, toggleInputPath);
  }, [template, selectedInputPaths, toggleInputPath]);

  return (
    <section className="application-platform-page">
      <PageHeader
        title="应用平台 / 模板 / 模板详情"
        description={template ? `${template.name} 的模板内容、解析变量和引用结构。` : "查看应用模板详情。"}
        actions={
          <>
            <button className="button" type="button" onClick={() => navigate("/applications/templates")}>
              <ArrowLeft size={16} /> 返回模板
            </button>
            <button className="button" type="button" onClick={() => void loadTemplate()} disabled={loading || !templateId}>
              <RefreshCw size={16} /> 刷新
            </button>
          </>
        }
      />

      <ApiErrorView error={error} title="无法加载模板详情" />

      {loading ? (
        <div className="task-table-shell application-detail-loading">正在加载模板详情...</div>
      ) : template ? (
        <div className="application-detail-layout">
          <aside className="application-detail-sidebar">
            <h3>{template.name}</h3>
            <dl>
              <div>
                <dt>模板 ID</dt>
                <dd>{template.id}</dd>
              </div>
              <div>
                <dt>类型</dt>
                <dd>{formatKind(template.kind)}</dd>
              </div>
              {template.kind === "saas_api" ? (
                <>
                  <div>
                    <dt>SaaS 平台</dt>
                    <dd>{template.saas_platform_type ? formatSaaSPlatformType(template.saas_platform_type) : "-"}</dd>
                  </div>
                  <div>
                    <dt>能力类型</dt>
                    <dd>{template.capability_type ? formatCapabilityType(template.capability_type) : "-"}</dd>
                  </div>
                  <div>
                    <dt>操作标识</dt>
                    <dd>{template.operation_key || "-"}</dd>
                  </div>
                </>
              ) : null}
              <div>
                <dt>归属</dt>
                <dd>{template.owner_user_id || "-"}</dd>
              </div>
              <div>
                <dt>解析变量</dt>
                <dd>{template.parsed_fields?.length ?? 0}</dd>
              </div>
              <div>
                <dt>引用应用</dt>
                <dd>{template.reference_application_count ?? 0}</dd>
              </div>
              <div>
                <dt>创建时间</dt>
                <dd>{formatTime(template.created_at)}</dd>
              </div>
              <div>
                <dt>更新时间</dt>
                <dd>{formatTime(template.updated_at)}</dd>
              </div>
            </dl>
          </aside>

          <div className="application-detail-main">
            {template.kind === "comfyui" ? (
              <section className="application-detail-section">
                <div className="application-detail-section-head">
                  <h3>节点依赖图</h3>
                  <span>{graph?.nodes.length ?? 0} 个节点 / {graph?.edges.length ?? 0} 条引用 / 已选 {selectedInputPaths.size} 个输入参数</span>
                </div>
                {graph?.error ? (
                  <div className="application-detail-empty">{graph.error}</div>
                ) : graph && graph.nodes.length > 0 ? (
                  <div className="comfy-graph-canvas">
                    <ReactFlow
                      nodes={graph.nodes}
                      edges={graph.edges}
                      nodeTypes={nodeTypes}
                      fitView
                      nodesDraggable={false}
                      nodesConnectable={false}
                      elementsSelectable={false}
                      panOnScroll
                      proOptions={{ hideAttribution: true }}
                    >
                      <Background />
                      <Controls showInteractive={false} />
                    </ReactFlow>
                  </div>
                ) : (
                  <div className="application-detail-empty">暂无可渲染节点</div>
                )}
              </section>
            ) : null}

            {template.kind === "saas_api" ? (
              <section className="application-detail-section">
                <div className="application-detail-section-head">
                  <h3>SaaS 操作契约</h3>
                  <span>{template.operation_key || "只读"}</span>
                </div>
                <pre className="application-json-preview">{JSON.stringify(template.operation_contract || {}, null, 2)}</pre>
              </section>
            ) : null}

            <section className="application-detail-section">
              <div className="application-detail-section-head">
                <h3>解析变量</h3>
                <span>{template.parsed_fields?.length ?? 0} 项</span>
              </div>
              <ParsedFieldsTable fields={template.parsed_fields || []} />
            </section>

            <section className="application-detail-section">
              <div className="application-detail-section-head">
                <h3>配置 JSON</h3>
                <span>只读</span>
              </div>
              <pre className="application-json-preview">{JSON.stringify(template.config || {}, null, 2)}</pre>
            </section>
          </div>
        </div>
      ) : null}
    </section>
  );
}

function TemplateCreateDialog({
  busy,
  error,
  name,
  description,
  kind,
  saasPlatformType,
  capabilityType,
  operationKey,
  operationContractText,
  configText,
  onNameChange,
  onDescriptionChange,
  onKindChange,
  onSaaSPlatformTypeChange,
  onCapabilityTypeChange,
  onOperationKeyChange,
  onOperationContractTextChange,
  onConfigTextChange,
  onCancel,
  onSubmit
}: {
  busy: boolean;
  error: unknown;
  name: string;
  description: string;
  kind: TemplateKind;
  saasPlatformType: SaaSPlatformType;
  capabilityType: CapabilityType;
  operationKey: string;
  operationContractText: string;
  configText: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onKindChange: (value: TemplateKind) => void;
  onSaaSPlatformTypeChange: (value: SaaSPlatformType) => void;
  onCapabilityTypeChange: (value: CapabilityType) => void;
  onOperationKeyChange: (value: string) => void;
  onOperationContractTextChange: (value: string) => void;
  onConfigTextChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  const [fileError, setFileError] = useState<unknown>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  async function uploadConfigFile(file: File | null) {
    if (!file) return;
    try {
      if (!file.name.toLowerCase().endsWith(".json") && file.type !== "application/json") {
        throw new Error("仅支持 .json 格式文件");
      }
      const text = await file.text();
      validateTemplateConfigText(text, kind);
      setFileError(null);
      onConfigTextChange(text);
      if (!name.trim()) {
        onNameChange(file.name.replace(/\.json$/i, ""));
      }
    } catch (err) {
      setFileError(err);
    }
  }

  function handleDrop(event: DragEvent<HTMLTextAreaElement>) {
    event.preventDefault();
    setDragging(false);
    void uploadConfigFile(event.dataTransfer.files?.[0] ?? null);
  }

  function handleKindChange(nextKind: TemplateKind) {
    onKindChange(nextKind);
    if (!configText.trim()) {
      setFileError(null);
      return;
    }
    try {
      validateTemplateConfigText(configText, nextKind);
      setFileError(null);
    } catch (err) {
      setFileError(err);
    }
  }

  function handleConfigTextChange(nextText: string) {
    onConfigTextChange(nextText);
    if (!nextText.trim()) {
      setFileError(null);
      return;
    }
    try {
      validateTemplateConfigText(nextText, kind);
      setFileError(null);
    } catch (err) {
      setFileError(err);
    }
  }

  function clearConfigText() {
    onConfigTextChange("");
    setFileError(null);
  }

  return (
    <div className="asset-modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <form className="settings-dialog wide" role="dialog" aria-modal="true" aria-busy={busy} onMouseDown={(event) => event.stopPropagation()} onSubmit={onSubmit}>
        <div className="dialog-head">
          <h3>创建模板</h3>
          <button className="icon-button button" type="button" disabled={busy} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        <ApiErrorView error={error} title="无法创建模板" />
        <ApiErrorView error={fileError} title="无法读取 JSON 文件" />
        <div className="settings-form two-column">
          <label>
            <span className="field-label">名称 <RequiredMark /></span>
            <input value={name} maxLength={100} required onChange={(event) => onNameChange(event.target.value)} />
          </label>
          <label>
            <span className="field-label">类型 <RequiredMark /></span>
            <select value={kind} onChange={(event) => handleKindChange(event.target.value as TemplateKind)}>
              <option value="comfyui">ComfyUI</option>
              <option value="saas_api">SaaS API</option>
            </select>
          </label>
          {kind === "saas_api" ? (
            <>
              <label>
                <span className="field-label">SaaS 平台类型 <RequiredMark /></span>
                <select value={saasPlatformType} onChange={(event) => onSaaSPlatformTypeChange(event.target.value as SaaSPlatformType)}>
                  <option value="modelscope">ModelScope</option>
                  <option value="custom_http">Custom HTTP</option>
                </select>
              </label>
              <label>
                <span className="field-label">能力类型 <RequiredMark /></span>
                <select value={capabilityType} onChange={(event) => onCapabilityTypeChange(event.target.value as CapabilityType)}>
                  <option value="image_generation">图像生成</option>
                  <option value="image_editing">图像编辑</option>
                  <option value="video_generation">视频生成</option>
                </select>
              </label>
              <label className="span-two">
                <span className="field-label">操作标识 <RequiredMark /></span>
                <input value={operationKey} required placeholder="modelscope.image_generation" onChange={(event) => onOperationKeyChange(event.target.value)} />
              </label>
            </>
          ) : null}
          <div className="settings-form-field span-two">
            <div className="app-json-field-head">
              <span className="field-label">JSON 配置内容 <RequiredMark /></span>
              <div className="app-json-actions">
                <button className="icon-button app-json-icon-action" type="button" title="上传 JSON" aria-label="上传 JSON" data-tooltip="上传 JSON" onClick={() => fileInputRef.current?.click()}>
                  <Upload size={16} />
                </button>
                <input ref={fileInputRef} hidden accept="application/json,.json" type="file" onChange={(event) => void uploadConfigFile(event.target.files?.[0] ?? null)} />
                <button className="icon-button app-json-icon-action" type="button" title="清空" aria-label="清空" data-tooltip="清空" onClick={clearConfigText}>
                  <Eraser size={16} />
                </button>
              </div>
            </div>
            <textarea
              className={`app-json-textarea ${dragging ? "dragging" : ""}`}
              value={configText}
              required
              onChange={(event) => handleConfigTextChange(event.target.value)}
              onDragEnter={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={() => setDragging(false)}
              onDrop={handleDrop}
            />
          </div>
          <label className="span-two">
            <span>描述</span>
            <input value={description} maxLength={500} onChange={(event) => onDescriptionChange(event.target.value)} />
          </label>
          {kind === "saas_api" ? (
            <label className="span-two">
              <span>操作契约 JSON</span>
              <textarea className="app-json-textarea compact" value={operationContractText} onChange={(event) => onOperationContractTextChange(event.target.value)} />
            </label>
          ) : null}
        </div>
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onCancel}>取消</button>
          <button className="button primary" type="submit" disabled={busy || Boolean(fileError)}>创建</button>
        </div>
      </form>
    </div>
  );
}

function ApplicationCreateDialog({
  busy,
  error,
  name,
  description,
  selectedTemplate,
  mappingsText,
  onNameChange,
  onDescriptionChange,
  onOpenTemplatePicker,
  onClearTemplate,
  onMappingsTextChange,
  onCancel,
  onSubmit
}: {
  busy: boolean;
  error: unknown;
  name: string;
  description: string;
  selectedTemplate: AppTemplate | null;
  mappingsText: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onOpenTemplatePicker: () => void;
  onClearTemplate: () => void;
  onMappingsTextChange: (value: string) => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="asset-modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <form className="settings-dialog wide" role="dialog" aria-modal="true" aria-busy={busy} onMouseDown={(event) => event.stopPropagation()} onSubmit={onSubmit}>
        <div className="dialog-head">
          <h3>创建应用</h3>
          <button className="icon-button button" type="button" disabled={busy} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        <ApiErrorView error={error} title="无法创建应用" />
        <div className="settings-form two-column">
          <label>
            <span className="field-label">名称 <RequiredMark /></span>
            <input value={name} maxLength={100} required onChange={(event) => onNameChange(event.target.value)} />
          </label>
          <label>
            <span className="field-label">模板 <RequiredMark /></span>
            <div className="resource-picker-control">
              <button className={`resource-picker-value ${selectedTemplate ? "" : "empty"}`} type="button" onClick={onOpenTemplatePicker}>
                {selectedTemplate ? (
                  <>
                    <strong>{selectedTemplate.name}</strong>
                    <small>{formatKind(selectedTemplate.kind)}</small>
                  </>
                ) : (
                  <span>选择模板</span>
                )}
              </button>
              {selectedTemplate ? (
                <button className="icon-button app-json-icon-action" type="button" title="清空模板" aria-label="清空模板" data-tooltip="清空模板" onClick={onClearTemplate}>
                  <X size={15} />
                </button>
              ) : null}
            </div>
          </label>
          <label className="span-two">
            <span className="field-label">字段映射 JSON <RequiredMark /></span>
            <textarea value={mappingsText} required onChange={(event) => onMappingsTextChange(event.target.value)} />
          </label>
          <label className="span-two">
            <span>描述</span>
            <input value={description} maxLength={500} onChange={(event) => onDescriptionChange(event.target.value)} />
          </label>
        </div>
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onCancel}>取消</button>
          <button className="button primary" type="submit" disabled={busy}>创建</button>
        </div>
      </form>
    </div>
  );
}

function TemplatePickerDialog({
  selectedTemplateId,
  onCancel,
  onSelect
}: {
  selectedTemplateId: string;
  onCancel: () => void;
  onSelect: (template: AppTemplate) => void;
}) {
  const toast = useToast();
  const [items, setItems] = useState<AppTemplate[]>([]);
  const [total, setTotal] = useState(0);
  const [keyword, setKeyword] = useState("");
  const [kind, setKind] = useState<TemplateKind | "">("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const pageTotal = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * pageSize + 1;
  const pageEnd = Math.min(total, currentPage * pageSize + items.length);

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const resp = await list_app_templates({
        page_num: nextPageNum,
        page_size: pageSize,
        keyword: keyword || undefined,
        kind: kind || undefined
      });
      setItems(resp.items || []);
      setTotal(resp.total ?? 0);
    } catch (err) {
      setError(err);
      toast.error("加载模板列表失败", err);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [pageNum, pageSize, kind]);

  function refreshFirstPage() {
    if (pageNum === 0) void load(0);
    else setPageNum(0);
  }

  function handleKeywordKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      refreshFirstPage();
    }
  }

  function changeKind(nextKind: TemplateKind | "") {
    setKind(nextKind);
    setPageNum(0);
  }

  function changePage(nextPageNum: number) {
    setPageNum(Math.max(0, Math.min(pageTotal - 1, nextPageNum)));
  }

  return (
    <div className="asset-modal-backdrop resource-picker-backdrop" role="presentation" onMouseDown={onCancel}>
      <div className="settings-dialog wide resource-picker-dialog" role="dialog" aria-modal="true" aria-busy={loading} onMouseDown={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <h3>选择模板</h3>
          <button className="icon-button button" type="button" disabled={loading} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        <ApiErrorView error={error} title="无法加载模板列表" />
        <div className="task-table-shell resource-picker-table-shell">
          <div className="task-table-toolbar">
            <div className="task-table-toolbar-right">
              <label className="task-search-field">
                <Search size={16} />
                <input value={keyword} onChange={(event) => setKeyword(event.target.value)} onKeyDown={handleKeywordKeyDown} placeholder="输入模板名称..." />
              </label>
              <label className="task-filter-field">
                <span>类型</span>
                <select value={kind} onChange={(event) => changeKind(event.target.value as TemplateKind | "")}>
                  <option value="">全部类型</option>
                  <option value="comfyui">ComfyUI</option>
                  <option value="saas_api">SaaS API</option>
                </select>
              </label>
            </div>
          </div>
          <div className="table application-platform-table resource-template-picker-table" aria-busy={loading}>
            <div className="table-head resource-template-picker-row">
              <span className="table-sequence-cell">序号</span><span>模板</span><span>类型</span><span>解析变量</span><span>引用应用</span><span>更新时间</span>
            </div>
            {items.length === 0 ? (
              <div className="table-row task-empty-row">暂无可选模板</div>
            ) : items.map((template, index) => (
              <button
                className={`table-row resource-template-picker-row resource-picker-option ${template.id === selectedTemplateId ? "selected" : ""}`}
                key={template.id}
                type="button"
                onClick={() => onSelect(template)}
              >
                <span className="table-sequence-cell">{index + 1}</span>
                <span>
                  <strong>{template.name}</strong>
                  {template.description ? <small>{template.description}</small> : null}
                </span>
                <span>
                  {formatKind(template.kind)}
                  {template.kind === "saas_api" ? <small>{[template.saas_platform_type ? formatSaaSPlatformType(template.saas_platform_type) : null, template.capability_type ? formatCapabilityType(template.capability_type) : null].filter(Boolean).join(" / ") || "-"}</small> : null}
                </span>
                <span>{template.parsed_fields?.length ?? 0}</span>
                <span>{template.reference_application_count ?? 0}</span>
                <span>{formatTime(template.updated_at)}</span>
              </button>
            ))}
          </div>
          <div className="task-table-footer">
            <span>显示 <strong>{pageStart}-{pageEnd}</strong></span>
            <span>共 <strong>{total}</strong> 条</span>
            <label>
              每页
              <select value={pageSize} onChange={(event) => { setPageSize(Number(event.target.value)); setPageNum(0); }} disabled={loading}>
                {pageSizeOptions.map((option) => <option key={option} value={option}>{option} 条</option>)}
              </select>
            </label>
            <span><strong>{total === 0 ? 0 : currentPage + 1}</strong> / <strong>{total === 0 ? 0 : pageTotal}</strong> 页</span>
            <div className="task-pagination-actions">
              <button className="icon-button task-page-arrow" type="button" title="上一页" onClick={() => changePage(currentPage - 1)} disabled={loading || currentPage === 0 || total === 0}>
                <ChevronLeft size={17} />
              </button>
              <button className="icon-button task-page-arrow" type="button" title="下一页" onClick={() => changePage(currentPage + 1)} disabled={loading || currentPage >= pageTotal - 1 || total === 0}>
                <ChevronRight size={17} />
              </button>
            </div>
          </div>
        </div>
        <div className="form-actions">
          <button className="button" type="button" onClick={onCancel}>取消</button>
        </div>
      </div>
    </div>
  );
}

function BulkActions({ selectedCount }: { selectedCount: number }) {
  return (
    <div className={`task-table-bulk-actions ${selectedCount > 0 ? "visible" : ""}`} aria-hidden={selectedCount === 0}>
      <span className="task-selected-count">已选 {selectedCount} 项</span>
      <button
        className="button"
        type="button"
        disabled
        title="当前暂无批量删除接口"
        aria-label="当前暂无批量删除接口"
      >
        <Trash2 size={15} /> 批量删除
      </button>
      <button
        className="button"
        type="button"
        disabled
        title="当前暂无批量导出接口"
        aria-label="当前暂无批量导出接口"
      >
        <Download size={15} /> 批量导出
      </button>
    </div>
  );
}

function SelectionCell({
  checked,
  disabled,
  indeterminate,
  label,
  onChange
}: {
  checked: boolean;
  disabled?: boolean;
  indeterminate?: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  const ref = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (ref.current) ref.current.indeterminate = Boolean(indeterminate);
  }, [indeterminate]);

  return (
    <span className="task-select-cell" onClick={(event) => event.stopPropagation()}>
      <input
        ref={ref}
        type="checkbox"
        aria-label={label}
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
    </span>
  );
}

function ApplicationTable({
  applications,
  loading,
  templateNameById,
  selectedIds,
  allSelected,
  indeterminate,
  onToggleAll,
  onToggleSelection
}: {
  applications: Application[];
  loading: boolean;
  templateNameById: Record<string, string>;
  selectedIds: Set<string>;
  allSelected: boolean;
  indeterminate: boolean;
  onToggleAll: (checked: boolean) => void;
  onToggleSelection: (id: string, checked: boolean) => void;
}) {
  return (
    <div className="table application-platform-table application-platform-app-table" aria-busy={loading}>
      <div className="table-head application-platform-app-row">
        <span className="table-sequence-cell">序号</span>
        <SelectionCell checked={allSelected} indeterminate={indeterminate} disabled={applications.length === 0} label="选择当前页应用" onChange={onToggleAll} />
        <span>应用</span><span>类型</span><span>归属</span><span>模板</span><span>字段映射</span><span>更新时间</span>
      </div>
      {applications.length === 0 ? (
        <div className="table-row task-empty-row">暂无应用配置</div>
      ) : applications.map((application, index) => (
        <div className="table-row application-platform-app-row" key={application.id}>
          <span className="table-sequence-cell">{index + 1}</span>
          <SelectionCell checked={selectedIds.has(application.id)} label={`选择应用 ${application.name}`} onChange={(checked) => onToggleSelection(application.id, checked)} />
          <span>
            <strong>{application.name}</strong>
            <small>{application.id}</small>
          </span>
          <span>{formatKind(application.kind)}</span>
          <span>{application.owner_user_id || "-"}</span>
          <span>{templateNameById[application.template_id] || "模板加载中"}</span>
          <span>{application.field_mappings?.length ?? 0}</span>
          <span>{formatTime(application.updated_at)}</span>
        </div>
      ))}
    </div>
  );
}

function AppEngineTable({
  engines,
  loading,
  checkingId,
  selectedIds,
  allSelected,
  indeterminate,
  onToggleAll,
  onToggleSelection,
  onEdit,
  onDisable,
  onDelete,
  onHealthCheck
}: {
  engines: AppEngine[];
  loading: boolean;
  checkingId: string | null;
  selectedIds: Set<string>;
  allSelected: boolean;
  indeterminate: boolean;
  onToggleAll: (checked: boolean) => void;
  onToggleSelection: (id: string, checked: boolean) => void;
  onEdit: (engine: AppEngine) => void;
  onDisable: (engine: AppEngine) => void;
  onDelete: (engine: AppEngine) => void;
  onHealthCheck: (engine: AppEngine) => void;
}) {
  return (
    <div className="table application-platform-table app-engine-table" aria-busy={loading}>
      <div className="table-head app-engine-row">
        <span className="table-sequence-cell">序号</span>
        <SelectionCell checked={allSelected} indeterminate={indeterminate} disabled={engines.length === 0} label="选择当前页引擎" onChange={onToggleAll} />
        <span>引擎</span><span>类型</span><span>归属</span><span>Endpoint</span><span>状态</span><span>健康</span><span>能力</span><span>引用</span><span>最近检查</span><span>操作</span>
      </div>
      {engines.length === 0 ? (
        <div className="table-row task-empty-row">暂无应用引擎</div>
      ) : engines.map((engine, index) => (
        <div className="table-row app-engine-row" key={engine.id}>
          <span className="table-sequence-cell">{index + 1}</span>
          <SelectionCell checked={selectedIds.has(engine.id)} label={`选择引擎 ${engine.name}`} onChange={(checked) => onToggleSelection(engine.id, checked)} />
          <span>
            <strong>{engine.name}</strong>
            <small>{engine.id}</small>
          </span>
          <span>
            {formatKind(engine.engine_type)}
            {engine.saas_platform_type ? <small>{formatSaaSPlatformType(engine.saas_platform_type)}</small> : null}
          </span>
          <span>{engine.owner_user_id || "-"}</span>
          <span title={engine.endpoint}>{engine.endpoint}</span>
          <span><StatusPill tone={engine.status === "active" ? "success" : "muted"}>{formatEngineStatus(engine.status)}</StatusPill></span>
          <span><StatusPill tone={engine.health_status === "healthy" ? "success" : engine.health_status === "unhealthy" ? "danger" : "muted"}>{formatHealthStatus(engine.health_status)}</StatusPill></span>
          <span>
            {engine.supported_capability_types?.length ? engine.supported_capability_types.map(formatCapabilityType).join(", ") : "-"}
            {engine.capability_tags?.length ? <small>{engine.capability_tags.join(", ")}</small> : null}
          </span>
          <span>{engine.reference_run_count ?? 0}</span>
          <span>
            {formatTime(engine.last_health_check_at)}
            {engine.unhealthy_reason ? <small title={engine.unhealthy_reason}>{engine.unhealthy_reason}</small> : null}
          </span>
          <span className="task-actions">
            <button className="icon-button app-json-icon-action" type="button" title="编辑" aria-label="编辑" data-tooltip="编辑" onClick={() => onEdit(engine)}>
              <Edit3 size={15} />
            </button>
            <button className="icon-button app-json-icon-action" type="button" title="连接测试" aria-label="连接测试" data-tooltip="连接测试" disabled={checkingId === engine.id || engine.status === "disabled"} onClick={() => onHealthCheck(engine)}>
              <Activity size={15} />
            </button>
            {engine.status === "active" ? (
              <button className="icon-button app-json-icon-action danger" type="button" title="停用" aria-label="停用" data-tooltip="停用" onClick={() => onDisable(engine)}>
                <Power size={15} />
              </button>
            ) : null}
            <button className="icon-button app-json-icon-action danger" type="button" title="删除" aria-label="删除" data-tooltip="删除" onClick={() => onDelete(engine)}>
              <Trash2 size={15} />
            </button>
          </span>
        </div>
      ))}
    </div>
  );
}

interface AppEngineFormValue {
  name: string;
  description?: string;
  engine_type: AppEngineType;
  saas_platform_type?: SaaSPlatformType;
  endpoint: string;
  auth_type: AppEngineAuthType;
  auth_config?: AppEngineAuthConfig;
  status?: AppEngineStatus;
  capability_tags?: string[];
  supported_capability_types?: CapabilityType[];
  health_check_config?: HealthCheckConfig;
}

type AppEngineFieldErrors = Partial<Record<"name" | "endpoint" | "saas_platform_type" | "token" | "api_key" | "access_key" | "secret_key" | "health_check_config", string>>;

function AppEngineDialog({
  busy,
  testing,
  error,
  engine,
  onCancel,
  onSubmit,
  onTestConnection
}: {
  busy: boolean;
  testing: boolean;
  error: unknown;
  engine: AppEngine | null;
  onCancel: () => void;
  onSubmit: (input: AppEngineFormValue) => void | Promise<void>;
  onTestConnection: (input: AppEngineFormValue) => Promise<AppEngineHealthCheckResult>;
}) {
  const [name, setName] = useState(engine?.name || "");
  const [description, setDescription] = useState(engine?.description || "");
  const [engineType, setEngineType] = useState<AppEngineType>(engine?.engine_type || "comfyui");
  const [saasPlatformType, setSaaSPlatformType] = useState<SaaSPlatformType>(engine?.saas_platform_type || "modelscope");
  const [endpoint, setEndpoint] = useState(engine?.endpoint || "");
  const [authType, setAuthType] = useState<AppEngineAuthType>(engine?.auth_type || "none");
  const [token, setToken] = useState(engine?.auth_config?.token || "");
  const [apiKey, setApiKey] = useState(engine?.auth_config?.api_key || "");
  const [accessKey, setAccessKey] = useState(engine?.auth_config?.access_key || "");
  const [secretKey, setSecretKey] = useState(engine?.auth_config?.secret_key || "");
  const [status, setStatus] = useState<AppEngineStatus>(engine?.status || "active");
  const [tags, setTags] = useState(engine?.capability_tags?.join(", ") || "");
  const [supportedCapabilities, setSupportedCapabilities] = useState<CapabilityType[]>(engine?.supported_capability_types || []);
  const [healthCheckConfigText, setHealthCheckConfigText] = useState(engine?.health_check_config ? JSON.stringify(engine.health_check_config, null, 2) : "");
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [testResult, setTestResult] = useState<AppEngineHealthCheckResult | null>(null);
  const [testError, setTestError] = useState<unknown>(null);
  const [credentialsVisible, setCredentialsVisible] = useState(false);
  const [localError, setLocalError] = useState<unknown>(null);
  const [fieldErrors, setFieldErrors] = useState<AppEngineFieldErrors>({});

  function clearFieldError(field: keyof AppEngineFieldErrors) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
    setLocalError(null);
  }

  function clearAuthFieldErrors() {
    setFieldErrors((current) => {
      const next = { ...current };
      delete next.token;
      delete next.api_key;
      delete next.access_key;
      delete next.secret_key;
      return next;
    });
    setLocalError(null);
  }

  function buildFormValue() {
    const auth_config = buildAuthConfig(authType, { token, apiKey, accessKey, secretKey });
    return {
      name: name.trim(),
      description: description.trim() || undefined,
      engine_type: engineType,
      saas_platform_type: engineType === "saas_api" ? saasPlatformType : undefined,
      endpoint: endpoint.trim(),
      auth_type: authType,
      auth_config,
      status: engine ? status : undefined,
      capability_tags: parseCapabilityTags(tags),
      supported_capability_types: engineType === "saas_api" ? supportedCapabilities : undefined,
      health_check_config: validateOptionalJsonObject(healthCheckConfigText, "健康检测配置 JSON 必须是合法对象") as HealthCheckConfig | undefined
    };
  }

  function validateCurrentForm() {
    const nextFieldErrors = validateAppEngineForm({ name, endpoint, engineType, saasPlatformType, authType, token, apiKey, accessKey, secretKey, healthCheckConfigText });
    setFieldErrors(nextFieldErrors);
    if (nextFieldErrors.health_check_config) setAdvancedOpen(true);
    if (Object.keys(nextFieldErrors).length > 0) {
      setLocalError(new Error("请检查标记的输入项"));
      return false;
    }
    return true;
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLocalError(null);
    if (!validateCurrentForm()) return;
    onSubmit(buildFormValue());
  }

  async function testConnection() {
    setLocalError(null);
    setTestError(null);
    setTestResult(null);
    if (!validateCurrentForm()) return;
    try {
      setTestResult(await onTestConnection(buildFormValue()));
    } catch (err) {
      setTestError(err);
    }
  }

  function toggleCapability(capability: CapabilityType) {
    setSupportedCapabilities((current) => current.includes(capability) ? current.filter((item) => item !== capability) : [...current, capability]);
  }

  const inputType = credentialsVisible ? "text" : "password";

  return (
    <div className="asset-modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <form className="settings-dialog wide" role="dialog" aria-modal="true" aria-busy={busy} noValidate onMouseDown={(event) => event.stopPropagation()} onSubmit={submit}>
        <div className="dialog-head">
          <h3>{engine ? "编辑引擎" : "创建引擎"}</h3>
          <button className="icon-button button" type="button" disabled={busy} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        <ApiErrorView error={error || localError} title={engine ? "无法更新应用引擎" : "无法创建应用引擎"} />
        <div className="settings-form two-column">
          <label>
            <FieldLabel required error={fieldErrors.name}>名称</FieldLabel>
            <input className={fieldErrors.name ? "field-input-error" : undefined} value={name} maxLength={100} required onChange={(event) => { setName(event.target.value); clearFieldError("name"); }} />
          </label>
          <label>
            <FieldLabel required>类型</FieldLabel>
            <select value={engineType} onChange={(event) => { setEngineType(event.target.value as AppEngineType); setTestResult(null); setTestError(null); clearFieldError("saas_platform_type"); }}>
              <option value="comfyui">ComfyUI</option>
              <option value="saas_api">SaaS API</option>
            </select>
          </label>
          {engineType === "saas_api" ? (
            <label>
              <FieldLabel required error={fieldErrors.saas_platform_type}>SaaS 平台类型</FieldLabel>
              <select className={fieldErrors.saas_platform_type ? "field-input-error" : undefined} value={saasPlatformType} onChange={(event) => { setSaaSPlatformType(event.target.value as SaaSPlatformType); clearFieldError("saas_platform_type"); }}>
                <option value="modelscope">ModelScope</option>
                <option value="custom_http">Custom HTTP</option>
              </select>
            </label>
          ) : null}
          <label className="span-two">
            <FieldLabel required error={fieldErrors.endpoint}>Endpoint</FieldLabel>
            <input className={fieldErrors.endpoint ? "field-input-error" : undefined} value={endpoint} required placeholder="https://..." onChange={(event) => { setEndpoint(event.target.value); clearFieldError("endpoint"); }} />
          </label>
          <label>
            <FieldLabel required>认证方式</FieldLabel>
            <select value={authType} onChange={(event) => { setAuthType(event.target.value as AppEngineAuthType); clearAuthFieldErrors(); }}>
              <option value="none">无</option>
              <option value="bearer_token">Bearer Token</option>
              <option value="api_key">API Key</option>
              <option value="ak_sk">AK/SK</option>
            </select>
          </label>
          {authType !== "none" ? (
            <div className="settings-form-field span-two">
              <div className="app-json-field-head">
                <FieldLabel required>认证配置</FieldLabel>
                <button className="icon-button app-json-icon-action" type="button" title={credentialsVisible ? "隐藏凭证" : "显示凭证"} aria-label={credentialsVisible ? "隐藏凭证" : "显示凭证"} data-tooltip={credentialsVisible ? "隐藏凭证" : "显示凭证"} onClick={() => setCredentialsVisible((value) => !value)}>
                  {credentialsVisible ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              <div className="settings-form two-column nested-form-grid">
                {authType === "bearer_token" ? (
                  <label className="span-two">
                    <FieldLabel required error={fieldErrors.token}>Token</FieldLabel>
                      <input className={fieldErrors.token ? "field-input-error" : undefined} type={inputType} value={token} required onChange={(event) => { setToken(event.target.value); clearFieldError("token"); }} />
                    </label>
                ) : null}
                {authType === "api_key" ? (
                  <label className="span-two">
                    <FieldLabel required error={fieldErrors.api_key}>API Key</FieldLabel>
                    <input className={fieldErrors.api_key ? "field-input-error" : undefined} type={inputType} value={apiKey} required onChange={(event) => { setApiKey(event.target.value); clearFieldError("api_key"); }} />
                  </label>
                ) : null}
                {authType === "ak_sk" ? (
                  <>
                    <label>
                      <FieldLabel required error={fieldErrors.access_key}>Access Key</FieldLabel>
                      <input className={fieldErrors.access_key ? "field-input-error" : undefined} type={inputType} value={accessKey} required onChange={(event) => { setAccessKey(event.target.value); clearFieldError("access_key"); }} />
                    </label>
                    <label>
                      <FieldLabel required error={fieldErrors.secret_key}>Secret Key</FieldLabel>
                      <input className={fieldErrors.secret_key ? "field-input-error" : undefined} type={inputType} value={secretKey} required onChange={(event) => { setSecretKey(event.target.value); clearFieldError("secret_key"); }} />
                    </label>
                  </>
                ) : null}
              </div>
            </div>
          ) : null}
          {engine ? (
            <label>
              <span>状态</span>
              <select value={status} onChange={(event) => setStatus(event.target.value as AppEngineStatus)}>
                <option value="active">启用</option>
                <option value="disabled">停用</option>
              </select>
            </label>
          ) : null}
          <label className="span-two">
            <span>描述</span>
            <input value={description} maxLength={500} onChange={(event) => setDescription(event.target.value)} />
          </label>
          <div className="settings-form-field span-two">
            <button className="advanced-toggle" type="button" aria-expanded={advancedOpen} onClick={() => setAdvancedOpen((value) => !value)}>
              <SlidersHorizontal size={16} />
              <span>高级配置</span>
              <ChevronDown className={advancedOpen ? "expanded" : ""} size={16} />
            </button>
            {advancedOpen ? (
              <div className="advanced-panel">
                {engineType === "saas_api" ? (
                  <div className="settings-form-field">
                    <span>支持能力类型</span>
                    <div className="capability-toggle-group" aria-label="支持能力类型">
                      {capabilityOptions.map(({ value, label, Icon }) => {
                        const selected = supportedCapabilities.includes(value);
                        return (
                          <button
                            key={value}
                            className={`capability-toggle ${selected ? "selected" : ""}`}
                            type="button"
                            title={label}
                            aria-label={label}
                            aria-pressed={selected}
                            data-tooltip={label}
                            onClick={() => toggleCapability(value)}
                          >
                            <Icon size={17} />
                            {selected ? <Check className="capability-toggle-check" size={11} /> : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : null}
                <label>
                  <span>能力标签</span>
                  <input value={tags} placeholder="GPU, image, video" onChange={(event) => setTags(event.target.value)} />
                </label>
                <label>
                  <FieldLabel error={fieldErrors.health_check_config}>健康检测配置 JSON</FieldLabel>
                  <textarea className={`app-json-textarea compact ${fieldErrors.health_check_config ? "field-input-error" : ""}`} value={healthCheckConfigText} placeholder={`{
  "mode": "http_ping",
  "path": "/"
}`} onChange={(event) => { setHealthCheckConfigText(event.target.value); clearFieldError("health_check_config"); }} />
                </label>
              </div>
            ) : null}
          </div>
        </div>
        {testResult ? (
          <div className="app-engine-test-result">
            <strong>连接测试结果：{formatHealthStatus(testResult.health_status)}</strong>
            <span>检测时间：{formatTime(testResult.checked_at)}</span>
            {typeof testResult.latency_ms === "number" ? <span>延迟：{testResult.latency_ms} ms</span> : null}
            {testResult.unhealthy_reason ? <span>原因：{testResult.unhealthy_reason}</span> : null}
          </div>
        ) : null}
        <ApiErrorView error={testError} title="连接测试失败" />
        <div className="form-actions">
          <button className="button" type="button" disabled={busy || testing} onClick={() => void testConnection()}>
            <Activity size={16} /> 连接测试
          </button>
          <button className="button" type="button" disabled={busy} onClick={onCancel}>取消</button>
          <button className="button primary" type="submit" disabled={busy}>{engine ? "保存" : "创建"}</button>
        </div>
      </form>
    </div>
  );
}

function TemplateTable({
  templates,
  loading,
  selectedIds,
  allSelected,
  indeterminate,
  onToggleAll,
  onToggleSelection,
  onOpen
}: {
  templates: AppTemplate[];
  loading: boolean;
  selectedIds: Set<string>;
  allSelected: boolean;
  indeterminate: boolean;
  onToggleAll: (checked: boolean) => void;
  onToggleSelection: (id: string, checked: boolean) => void;
  onOpen: (templateId: string) => void;
}) {
  return (
    <div className="table application-platform-table application-platform-template-table" aria-busy={loading}>
      <div className="table-head application-platform-template-row">
        <span className="table-sequence-cell">序号</span>
        <SelectionCell checked={allSelected} indeterminate={indeterminate} disabled={templates.length === 0} label="选择当前页模板" onChange={onToggleAll} />
        <span>模板</span><span>类型</span><span>归属</span><span>解析变量</span><span>引用应用</span><span>更新时间</span>
      </div>
      {templates.length === 0 ? (
        <div className="table-row task-empty-row">暂无应用模板</div>
      ) : templates.map((template, index) => (
        <div
          className="table-row application-platform-template-row clickable"
          key={template.id}
          role="button"
          tabIndex={0}
          onClick={() => onOpen(template.id)}
          onKeyDown={(event) => {
            if (event.key === "Enter") onOpen(template.id);
          }}
        >
          <span className="table-sequence-cell">{index + 1}</span>
          <SelectionCell checked={selectedIds.has(template.id)} label={`选择模板 ${template.name}`} onChange={(checked) => onToggleSelection(template.id, checked)} />
          <span>
            <strong>{template.name}</strong>
            <small>{template.id}</small>
          </span>
          <span>
            {formatKind(template.kind)}
            {template.kind === "saas_api" ? <small>{[template.saas_platform_type ? formatSaaSPlatformType(template.saas_platform_type) : null, template.capability_type ? formatCapabilityType(template.capability_type) : null].filter(Boolean).join(" / ") || "-"}</small> : null}
          </span>
          <span>{template.owner_user_id || "-"}</span>
          <span>{template.parsed_fields?.length ?? 0}</span>
          <span>{template.reference_application_count ?? 0}</span>
          <span>{formatTime(template.updated_at)}</span>
        </div>
      ))}
    </div>
  );
}

function ParsedFieldsTable({ fields }: { fields: AppTemplate["parsed_fields"] }) {
  return (
    <div className="table application-parsed-fields-table">
      <div className="table-head application-parsed-field-row">
        <span className="table-sequence-cell">序号</span><span>路径</span><span>类型</span><span>必填</span><span>显示建议</span>
      </div>
      {fields.length === 0 ? (
        <div className="table-row task-empty-row">暂无解析变量</div>
      ) : fields.map((field, index) => (
        <div className="table-row application-parsed-field-row" key={`${field.source_path}-${field.field_type}`}>
          <span className="table-sequence-cell">{index + 1}</span>
          <span>{field.source_path}</span>
          <span>{field.field_type}</span>
          <span>{field.required ? "是" : "否"}</span>
          <span>{field.label_hint || "-"}</span>
        </div>
      ))}
    </div>
  );
}

function StatusPill({ tone, children }: { tone: "success" | "danger" | "muted"; children: string }) {
  return <span className={`status-pill ${tone}`}>{children}</span>;
}

function FieldLabel({ children, required, error }: { children: string; required?: boolean; error?: string }) {
  return (
    <span className={`field-label${error ? " has-error" : ""}`}>
      <span>{children}</span>
      {required ? <RequiredMark /> : null}
      {error ? (
        <span className="field-inline-error" title={error}>
          <AlertCircle size={12} />
          {error}
        </span>
      ) : null}
    </span>
  );
}

function formatKind(kind: TemplateKind) {
  return kind === "saas_api" ? "SaaS API" : "ComfyUI";
}

function formatSaaSPlatformType(value: SaaSPlatformType) {
  if (value === "modelscope") return "ModelScope";
  return "Custom HTTP";
}

function formatCapabilityType(value: CapabilityType) {
  if (value === "image_generation") return "图像生成";
  if (value === "image_editing") return "图像编辑";
  return "视频生成";
}

function formatEngineStatus(status: AppEngineStatus) {
  return status === "active" ? "启用" : "停用";
}

function formatHealthStatus(status: AppEngineHealthStatus) {
  if (status === "healthy") return "健康";
  if (status === "unhealthy") return "异常";
  return "未知";
}

function parseCapabilityTags(value: string) {
  return value.split(",").map((item) => item.trim()).filter(Boolean);
}

function validateOptionalJsonObject(value: string, message: string): Record<string, unknown> | undefined {
  if (!value.trim()) return undefined;
  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    throw new Error(message);
  }
  if (!isPlainObject(parsed)) throw new Error(message);
  return parsed as Record<string, unknown>;
}

function validateAppEngineForm(value: { name: string; endpoint: string; engineType: AppEngineType; saasPlatformType: SaaSPlatformType; authType: AppEngineAuthType; token: string; apiKey: string; accessKey: string; secretKey: string; healthCheckConfigText: string }): AppEngineFieldErrors {
  const errors: AppEngineFieldErrors = {};
  if (!value.name.trim()) errors.name = "引擎名称不能为空";
  else if (/^\s/.test(value.name)) errors.name = "引擎名称不能以空格开头";

  if (value.engineType === "saas_api" && !value.saasPlatformType) errors.saas_platform_type = "SaaS 平台类型不能为空";

  const endpointError = validateAppEngineEndpoint(value.endpoint);
  if (endpointError) errors.endpoint = endpointError;

  if (value.authType === "bearer_token" && !value.token.trim()) errors.token = "Token 不能为空";
  if (value.authType === "api_key" && !value.apiKey.trim()) errors.api_key = "API Key 不能为空";
  if (value.authType === "ak_sk") {
    if (!value.accessKey.trim()) errors.access_key = "Access Key 不能为空";
    if (!value.secretKey.trim()) errors.secret_key = "Secret Key 不能为空";
  }

  try {
    validateOptionalJsonObject(value.healthCheckConfigText, "健康检测配置 JSON 必须是合法对象");
  } catch (err) {
    errors.health_check_config = err instanceof Error ? err.message : "健康检测配置 JSON 必须是合法对象";
  }
  return errors;
}

function validateAppEngineEndpoint(value: string): string | null {
  const endpoint = value.trim();
  if (!endpoint) return "Endpoint 不能为空";
  const explicitPort = endpoint.match(/^https?:\/\/(?:\[[^\]]+\]|[^/:?#]+):(\d+)(?:[/?#]|$)/i)?.[1];
  if (explicitPort) {
    const port = Number(explicitPort);
    if (!Number.isInteger(port) || port < 1 || port > 65535) return "Endpoint 端口必须在 1-65535 范围内";
  }

  let url: URL;
  try {
    url = new URL(endpoint);
  } catch {
    return "Endpoint 必须是合法的 http/https 地址";
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return "Endpoint 必须是合法的 http/https 地址";
  if (!isValidEndpointHost(url.hostname)) return "Endpoint 主机必须是域名、IP 或 localhost";
  if (url.port) {
    const port = Number(url.port);
    if (!Number.isInteger(port) || port < 1 || port > 65535) return "Endpoint 端口必须在 1-65535 范围内";
  }
  return null;
}

function isValidEndpointHost(hostname: string) {
  const host = hostname.replace(/^\[(.*)\]$/, "$1").toLowerCase();
  if (host === "localhost") return true;
  if (/^\d{1,3}(?:\.\d{1,3}){3}$/.test(host)) {
    return host.split(".").every((part) => Number(part) >= 0 && Number(part) <= 255);
  }
  if (host.includes(":")) return /^[0-9a-f:]+$/i.test(host);
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)*$/i.test(host);
}

function buildAuthConfig(authType: AppEngineAuthType, value: { token: string; apiKey: string; accessKey: string; secretKey: string }): AppEngineAuthConfig | undefined {
  if (authType === "none") return undefined;
  if (authType === "bearer_token") {
    if (!value.token.trim()) throw new Error("Token 不能为空");
    return { token: value.token.trim() };
  }
  if (authType === "api_key") {
    if (!value.apiKey.trim()) throw new Error("API Key 不能为空");
    return { api_key: value.apiKey.trim() };
  }
  if (!value.accessKey.trim() || !value.secretKey.trim()) throw new Error("Access Key 和 Secret Key 不能为空");
  return { access_key: value.accessKey.trim(), secret_key: value.secretKey.trim() };
}

function RequiredMark() {
  return <span className="required-mark" aria-hidden="true">*</span>;
}

function formatTime(value?: string) {
  if (!value) return "-";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleString();
}

function parseJSONObject(value: string, message: string): Record<string, unknown> {
  const parsed = JSON.parse(value) as unknown;
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new Error(message);
  }
  return parsed as Record<string, unknown>;
}

function validateTemplateConfigText(value: string, kind: TemplateKind): Record<string, unknown> {
  if (!value.trim()) throw new Error("JSON 配置内容不能为空");
  const config = parseJSONObject(value, "模板配置必须是 JSON object");
  if (kind === "comfyui") validateComfyUIApiJson(config);
  return config;
}

function parseFieldMappings(value: string): FieldMappingInput[] {
  const parsed = JSON.parse(value) as unknown;
  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error("字段映射必须是非空 JSON array");
  }
  return parsed.map((item, index) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      throw new Error(`第 ${index + 1} 个字段映射必须是 JSON object`);
    }
    const mapping = item as Partial<FieldMappingInput>;
    if (!mapping.field_key || !mapping.field_label || !mapping.field_type || !mapping.source_path || typeof mapping.sort_order !== "number") {
      throw new Error(`第 ${index + 1} 个字段映射缺少必填字段`);
    }
    return mapping as FieldMappingInput;
  });
}

interface ComfyNodeInput {
  name: string;
  path: string;
  valueLabel: string;
  isLinked: boolean;
  sourceId?: string;
  outputIndex?: number;
  targetHandle: string;
}

interface ComfyNodeData extends Record<string, unknown> {
  nodeId: string;
  classType: string;
  inputs: ComfyNodeInput[];
  outputHandles: string[];
  selectedInputPaths: string[];
  onToggleInput: (path: string) => void;
}

type ComfyTemplateGraphNode = Node<ComfyNodeData, "comfyTemplate">;

interface ComfyGraphData {
  nodes: ComfyTemplateGraphNode[];
  edges: Edge[];
  error?: string;
}

function buildComfyUIGraph(config: Record<string, unknown>, selectedInputPaths: Set<string>, onToggleInput: (path: string) => void): ComfyGraphData {
  try {
    const apiJson = extractComfyUIApiJson(config);
    validateComfyUIApiJson(apiJson);
    const nodeIds = Object.keys(apiJson);
    const nodeIdSet = new Set(nodeIds);
    const graph = new dagre.graphlib.Graph();
    graph.setGraph({ rankdir: "LR", nodesep: 42, ranksep: 86, marginx: 24, marginy: 24 });
    graph.setDefaultEdgeLabel(() => ({}));

    const outputHandles = new Map<string, Set<number>>();
    nodeIds.forEach((targetId) => {
      const node = apiJson[targetId] as Record<string, unknown>;
      collectComfyUIOutputHandles(node.inputs, nodeIdSet, outputHandles);
    });

    const nodes: ComfyTemplateGraphNode[] = nodeIds.map((nodeId) => {
      const node = apiJson[nodeId] as Record<string, unknown>;
      const classType = String(node.class_type);
      const inputs = buildComfyNodeInputs(nodeId, node.inputs, nodeIdSet);
      const nodeHeight = Math.max(104, 78 + inputs.length * 38);
      graph.setNode(nodeId, { width: 280, height: nodeHeight });
      return {
        id: nodeId,
        type: "comfyTemplate",
        sourcePosition: Position.Right,
        targetPosition: Position.Left,
        draggable: false,
        selectable: false,
        data: {
          nodeId,
          classType,
          inputs,
          outputHandles: Array.from(outputHandles.get(nodeId) || new Set([0])).map((index) => `out-${index}`),
          selectedInputPaths: Array.from(selectedInputPaths),
          onToggleInput
        },
        position: { x: 0, y: 0 }
      };
    });

    const edges: Edge[] = [];
    nodeIds.forEach((targetId) => {
      const node = apiJson[targetId] as Record<string, unknown>;
      collectComfyUIEdges(node.inputs, targetId, nodeIdSet, edges);
    });
    edges.forEach((edge) => graph.setEdge(edge.source, edge.target));
    dagre.layout(graph);

    return {
      nodes: nodes.map((node) => {
        const positioned = graph.node(node.id) as { x: number; y: number } | undefined;
        return {
          ...node,
          position: {
            x: (positioned?.x ?? 0) - 140,
            y: (positioned?.y ?? 0) - 60
          }
        };
      }),
      edges
    };
  } catch (err) {
    return { nodes: [], edges: [], error: err instanceof Error ? err.message : "无法渲染 ComfyUI 节点图" };
  }
}

function extractComfyUIApiJson(config: Record<string, unknown>): Record<string, unknown> {
  const raw = config.raw;
  if (typeof raw === "string") return parseJSONObject(raw, invalidComfyUIAPIJSONMessage);
  if (isPlainObject(raw)) return raw;
  return config;
}

function ComfyTemplateNode({ data }: NodeProps<ComfyTemplateGraphNode>) {
  const selected = new Set(data.selectedInputPaths);
  return (
    <div className="comfy-template-node">
      <div className="comfy-template-node-head">
        <strong>{data.classType}</strong>
        <small>{data.nodeId}</small>
      </div>
      <div className="comfy-template-inputs">
        {data.inputs.map((input) => {
          const checked = selected.has(input.path);
          return (
            <label className={`comfy-template-input ${checked ? "selected" : ""}`} key={input.path}>
              <Handle className="comfy-template-input-handle" type="target" position={Position.Left} id={input.targetHandle} />
              <input
                type="checkbox"
                checked={checked}
                onChange={() => data.onToggleInput(input.path)}
                onClick={(event) => event.stopPropagation()}
              />
              <span className="comfy-template-input-name">{input.name}</span>
              <span className={`comfy-template-input-value ${input.isLinked ? "linked" : ""}`}>{input.valueLabel}</span>
            </label>
          );
        })}
      </div>
      {data.outputHandles.map((handle, index) => (
        <Handle className="comfy-template-output-handle" type="source" position={Position.Right} id={handle} key={handle} style={{ top: 52 + index * 18 }} />
      ))}
    </div>
  );
}

function buildComfyNodeInputs(nodeId: string, inputs: unknown, nodeIds: Set<string>): ComfyNodeInput[] {
  if (!isPlainObject(inputs)) return [];
  return Object.entries(inputs).map(([name, value]) => {
    const linked = getComfyUIRef(value, nodeIds);
    const path = `${nodeId}.inputs.${name}`;
    return {
      name,
      path,
      valueLabel: linked ? `来自 ${linked.sourceId} / 输出 ${linked.outputIndex}` : formatComfyInputValue(value),
      isLinked: Boolean(linked),
      sourceId: linked?.sourceId,
      outputIndex: linked?.outputIndex,
      targetHandle: inputTargetHandle(name)
    };
  });
}

function collectComfyUIOutputHandles(value: unknown, nodeIds: Set<string>, handles: Map<string, Set<number>>) {
  const linked = getComfyUIRef(value, nodeIds);
  if (linked) {
    if (!handles.has(linked.sourceId)) handles.set(linked.sourceId, new Set());
    handles.get(linked.sourceId)?.add(linked.outputIndex);
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectComfyUIOutputHandles(item, nodeIds, handles));
    return;
  }
  if (isPlainObject(value)) {
    Object.values(value).forEach((item) => collectComfyUIOutputHandles(item, nodeIds, handles));
  }
}

function collectComfyUIEdges(value: unknown, targetId: string, nodeIds: Set<string>, edges: Edge[]) {
  if (isPlainObject(value)) {
    Object.entries(value).forEach(([inputName, inputValue]) => {
      const linked = getComfyUIRef(inputValue, nodeIds);
      if (linked) {
        edges.push({
          id: `${linked.sourceId}-${targetId}-${inputName}-${edges.length}`,
          source: linked.sourceId,
          target: targetId,
          sourceHandle: `out-${linked.outputIndex}`,
          targetHandle: inputTargetHandle(inputName),
          animated: false,
          type: "smoothstep"
        });
        return;
      }
      collectComfyUIEdges(inputValue, targetId, nodeIds, edges);
    });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item) => collectComfyUIEdges(item, targetId, nodeIds, edges));
  }
}

function getComfyUIRef(value: unknown, nodeIds: Set<string>): { sourceId: string; outputIndex: number } | null {
  if (Array.isArray(value) && value.length === 2 && typeof value[0] === "string" && typeof value[1] === "number" && nodeIds.has(value[0])) {
    return { sourceId: value[0], outputIndex: value[1] };
  }
  return null;
}

function inputTargetHandle(inputName: string) {
  return `in-${inputName.replace(/[^a-zA-Z0-9_-]/g, "_")}`;
}

function formatComfyInputValue(value: unknown): string {
  if (typeof value === "string") return value.length > 24 ? `${value.slice(0, 21)}...` : value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  if (value === null) return "null";
  if (Array.isArray(value)) return `[${value.length} 项]`;
  if (isPlainObject(value)) return "{...}";
  if (value === undefined) return "-";
  return String(value);
}

function validateComfyUIApiJson(value: unknown) {
  if (!isPlainObject(value)) throw new Error(invalidComfyUIAPIJSONMessage);
  if (Array.isArray(value.nodes) || Array.isArray(value.links)) throw new Error(invalidComfyUIAPIJSONMessage);

  const nodeIds = Object.keys(value);
  if (nodeIds.length === 0) throw new Error(invalidComfyUIAPIJSONMessage);
  const nodeIdSet = new Set(nodeIds);

  nodeIds.forEach((nodeId) => {
    if (!nodeId.trim()) throw new Error(invalidComfyUIAPIJSONMessage);
    const node = value[nodeId];
    if (!isPlainObject(node)) throw new Error(invalidComfyUIAPIJSONMessage);
    if (typeof node.class_type !== "string" || !node.class_type.trim()) throw new Error(invalidComfyUIAPIJSONMessage);
    if (!isPlainObject(node.inputs)) throw new Error(invalidComfyUIAPIJSONMessage);
    validateComfyUIInputRefs(node.inputs, nodeIdSet);
  });
}

function validateComfyUIInputRefs(value: unknown, nodeIds: Set<string>) {
  if (Array.isArray(value)) {
    if (value.length === 2 && typeof value[0] === "string" && typeof value[1] === "number" && !nodeIds.has(value[0])) {
      throw new Error(invalidComfyUIAPIJSONMessage);
    }
    value.forEach((item) => validateComfyUIInputRefs(item, nodeIds));
    return;
  }
  if (isPlainObject(value)) {
    Object.values(value).forEach((item) => validateComfyUIInputRefs(item, nodeIds));
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
