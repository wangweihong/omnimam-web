import { type DragEvent, type FormEvent, type KeyboardEvent, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Background, Controls, Handle, ReactFlow, type Edge, type Node, type NodeProps, type NodeTypes, Position } from "@xyflow/react";
import dagre from "@dagrejs/dagre";
import { ArrowLeft, ChevronLeft, ChevronRight, Eraser, Plus, RefreshCw, Search, Upload, X } from "lucide-react";
import {
  create_app_template,
  create_application,
  get_app_template,
  list_app_templates,
  list_applications,
  type AppTemplate,
  type Application,
  type FieldMappingInput,
  type TemplateKind
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../components/ToastViewport";
import "@xyflow/react/dist/style.css";

export type ApplicationPlatformViewMode = "applications" | "templates";

const pageSizeOptions = [10, 20, 50, 100];
const defaultPageSize = 20;
const invalidComfyUIAPIJSONMessage = "非法 ComfyUI API JSON";

export function ApplicationPlatform({ viewMode }: { viewMode: ApplicationPlatformViewMode }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [applications, setApplications] = useState<Application[]>([]);
  const [templates, setTemplates] = useState<AppTemplate[]>([]);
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
  const [templateConfigText, setTemplateConfigText] = useState("{}");
  const [applicationName, setApplicationName] = useState("");
  const [applicationDescription, setApplicationDescription] = useState("");
  const [applicationTemplateId, setApplicationTemplateId] = useState("");
  const [applicationMappingsText, setApplicationMappingsText] = useState("[\n  {\n    \"field_key\": \"\",\n    \"field_label\": \"\",\n    \"field_type\": \"\",\n    \"source_path\": \"\",\n    \"sort_order\": 0\n  }\n]");

  const pageTotal = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageTotal - 1);
  const pageStart = total === 0 ? 0 : currentPage * pageSize + 1;
  const rowCount = viewMode === "applications" ? applications.length : templates.length;
  const pageEnd = Math.min(total, currentPage * pageSize + rowCount);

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
        setApplications(resp.items || []);
        setTotal(resp.total ?? 0);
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

  useEffect(() => {
    void load();
  }, [viewMode, pageNum, pageSize, kind]);

  useEffect(() => {
    setPageNum(0);
  }, [viewMode]);

  function refreshFirstPage() {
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
    setKind(nextKind);
    setPageNum(0);
  }

  function changePage(nextPageNum: number) {
    setPageNum(Math.max(0, Math.min(pageTotal - 1, nextPageNum)));
  }

  function changePageSize(nextPageSize: number) {
    setPageSize(nextPageSize);
    setPageNum(0);
  }

  function openCreateTemplateDialog() {
    setDialogError(null);
    setTemplateName("");
    setTemplateDescription("");
    setTemplateKind((kind || "comfyui") as TemplateKind);
    setTemplateConfigText("{}");
    setDialog("template");
  }

  function openCreateApplicationDialog() {
    setDialogError(null);
    setApplicationName("");
    setApplicationDescription("");
    setApplicationTemplateId("");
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
      const template = await create_app_template({
        name: templateName.trim(),
        description: templateDescription.trim() || undefined,
        kind: templateKind,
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
      if (!applicationTemplateId.trim()) throw new Error("模板 ID 不能为空");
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
          <ApplicationTable applications={applications} loading={loading} />
        ) : (
          <TemplateTable templates={templates} loading={loading} onOpen={(templateId) => navigate(`/applications/templates/${encodeURIComponent(templateId)}`)} />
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
          configText={templateConfigText}
          onNameChange={setTemplateName}
          onDescriptionChange={setTemplateDescription}
          onKindChange={setTemplateKind}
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
          templateId={applicationTemplateId}
          mappingsText={applicationMappingsText}
          onNameChange={setApplicationName}
          onDescriptionChange={setApplicationDescription}
          onTemplateIdChange={setApplicationTemplateId}
          onMappingsTextChange={setApplicationMappingsText}
          onCancel={closeDialog}
          onSubmit={handleCreateApplication}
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
  configText,
  onNameChange,
  onDescriptionChange,
  onKindChange,
  onConfigTextChange,
  onCancel,
  onSubmit
}: {
  busy: boolean;
  error: unknown;
  name: string;
  description: string;
  kind: TemplateKind;
  configText: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onKindChange: (value: TemplateKind) => void;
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
          <label className="span-two">
            <span>描述</span>
            <input value={description} maxLength={500} onChange={(event) => onDescriptionChange(event.target.value)} />
          </label>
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
  templateId,
  mappingsText,
  onNameChange,
  onDescriptionChange,
  onTemplateIdChange,
  onMappingsTextChange,
  onCancel,
  onSubmit
}: {
  busy: boolean;
  error: unknown;
  name: string;
  description: string;
  templateId: string;
  mappingsText: string;
  onNameChange: (value: string) => void;
  onDescriptionChange: (value: string) => void;
  onTemplateIdChange: (value: string) => void;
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
            <span className="field-label">模板 ID <RequiredMark /></span>
            <input value={templateId} required onChange={(event) => onTemplateIdChange(event.target.value)} />
          </label>
          <label className="span-two">
            <span>描述</span>
            <input value={description} maxLength={500} onChange={(event) => onDescriptionChange(event.target.value)} />
          </label>
          <label className="span-two">
            <span className="field-label">字段映射 JSON <RequiredMark /></span>
            <textarea value={mappingsText} required onChange={(event) => onMappingsTextChange(event.target.value)} />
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

function ApplicationTable({ applications, loading }: { applications: Application[]; loading: boolean }) {
  return (
    <div className="table application-platform-table application-platform-app-table" aria-busy={loading}>
      <div className="table-head application-platform-app-row">
        <span>应用</span><span>类型</span><span>归属</span><span>模板</span><span>字段映射</span><span>更新时间</span>
      </div>
      {applications.length === 0 ? (
        <div className="table-row task-empty-row">暂无应用配置</div>
      ) : applications.map((application) => (
        <div className="table-row application-platform-app-row" key={application.id}>
          <span>
            <strong>{application.name}</strong>
            <small>{application.id}</small>
          </span>
          <span>{formatKind(application.kind)}</span>
          <span>{application.owner_user_id || "-"}</span>
          <span>{application.template_id}</span>
          <span>{application.field_mappings?.length ?? 0}</span>
          <span>{formatTime(application.updated_at)}</span>
        </div>
      ))}
    </div>
  );
}

function TemplateTable({ templates, loading, onOpen }: { templates: AppTemplate[]; loading: boolean; onOpen: (templateId: string) => void }) {
  return (
    <div className="table application-platform-table application-platform-template-table" aria-busy={loading}>
      <div className="table-head application-platform-template-row">
        <span>模板</span><span>类型</span><span>归属</span><span>解析变量</span><span>引用应用</span><span>更新时间</span>
      </div>
      {templates.length === 0 ? (
        <div className="table-row task-empty-row">暂无应用模板</div>
      ) : templates.map((template) => (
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
          <span>
            <strong>{template.name}</strong>
            <small>{template.id}</small>
          </span>
          <span>{formatKind(template.kind)}</span>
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
        <span>路径</span><span>类型</span><span>必填</span><span>显示建议</span>
      </div>
      {fields.length === 0 ? (
        <div className="table-row task-empty-row">暂无解析变量</div>
      ) : fields.map((field) => (
        <div className="table-row application-parsed-field-row" key={`${field.source_path}-${field.field_type}`}>
          <span>{field.source_path}</span>
          <span>{field.field_type}</span>
          <span>{field.required ? "是" : "否"}</span>
          <span>{field.label_hint || "-"}</span>
        </div>
      ))}
    </div>
  );
}

function formatKind(kind: TemplateKind) {
  return kind === "saas_api" ? "SaaS API" : "ComfyUI";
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
