import { type DragEvent, type FormEvent, type KeyboardEvent, useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Eraser, Plus, RefreshCw, Search, Upload, X } from "lucide-react";
import {
  create_app_template,
  create_application,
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

export type ApplicationPlatformViewMode = "applications" | "templates";

const pageSizeOptions = [10, 20, 50, 100];
const defaultPageSize = 20;
const invalidComfyUIAPIJSONMessage = "非法 ComfyUI API JSON";

export function ApplicationPlatform({ viewMode }: { viewMode: ApplicationPlatformViewMode }) {
  const toast = useToast();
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
          <TemplateTable templates={templates} loading={loading} />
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

function TemplateTable({ templates, loading }: { templates: AppTemplate[]; loading: boolean }) {
  return (
    <div className="table application-platform-table application-platform-template-table" aria-busy={loading}>
      <div className="table-head application-platform-template-row">
        <span>模板</span><span>类型</span><span>归属</span><span>解析变量</span><span>引用应用</span><span>更新时间</span>
      </div>
      {templates.length === 0 ? (
        <div className="table-row task-empty-row">暂无应用模板</div>
      ) : templates.map((template) => (
        <div className="table-row application-platform-template-row" key={template.id}>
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
