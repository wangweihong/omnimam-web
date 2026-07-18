import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, ChevronLeft, ExternalLink, Eye, RefreshCw } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  get_provider_capability,
  list_application_engine_types,
  list_provider_capabilities,
  type ApplicationEngineType,
  type CapabilityVariant,
  type ErrorResponse,
  type ProviderCapability,
  type ProviderCapabilityAvailability,
  type ProviderOperation,
  type RegistryStatus
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { Button } from "../components/ui/button";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { ProviderCapabilityParameterPreview } from "../components/ui/provider-capability-preview";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";

const defaultPageSize = 20;
const availabilityOptions: readonly [string, string][] = [
  ["__all", "全部"],
  ["available", "available"],
  ["disabled", "disabled"],
  ["unavailable", "unavailable"]
];

export function ProviderCapabilities() {
  const navigate = useNavigate();
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(defaultPageSize);
  const [keyword, setKeyword] = useState("");
  const [engineTypeID, setEngineTypeID] = useState("");
  const [availability, setAvailability] = useState<ProviderCapabilityAvailability | "">("");
  const [engineTypes, setEngineTypes] = useState<ApplicationEngineType[]>([]);
  const [items, setItems] = useState<ProviderCapability[]>([]);
  const [total, setTotal] = useState(0);
  const [registryStatus, setRegistryStatus] = useState<RegistryStatus>("ready");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  const currentPage = Math.min(pageNum, pageCount - 1);

  async function load(nextPageNum = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const response = await list_provider_capabilities({
        page_num: nextPageNum,
        page_size: pageSize,
        keyword: keyword.trim() || undefined,
        application_engine_type_id: engineTypeID || undefined,
        availability: availability || undefined
      });
      setItems(response.items || []);
      setTotal(response.total ?? response.items?.length ?? 0);
      setRegistryStatus(response.registry_status);
    } catch (loadError) {
      setError(loadError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    list_application_engine_types({ page_num: 0, page_size: 100 })
      .then((response) => setEngineTypes(response.items || []))
      .catch(() => setEngineTypes([]));
  }, []);

  useEffect(() => {
    void load(pageNum);
  }, [pageNum, pageSize, engineTypeID, availability]);

  function searchFromFirstPage() {
    if (pageNum === 0) void load(0);
    else setPageNum(0);
  }

  function openCapability(capability: ProviderCapability) {
    navigate(`/applications/provider-capabilities/${encodeURIComponent(capability.id)}`);
  }

  const engineTypeOptions = useMemo<readonly [string, string][]>(
    () => [["__all", "全部"], ...engineTypes.map((engineType) => [engineType.id, engineType.name] as [string, string])],
    [engineTypes]
  );

  return (
    <section className="application-platform-page provider-capability-page">
      <PageHeader title="应用平台 / Provider 能力" />
      {registryStatus === "degraded" ? <RegistryDegradedNotice /> : null}
      {error ? (
        <div className="provider-capability-error">
          <ApiErrorView error={error} title="无法加载 Provider 能力" />
          <Button variant="outline" type="button" onClick={() => void load(currentPage)} disabled={loading}>
            <RefreshCw /> 重试
          </Button>
        </div>
      ) : null}
      <ListShell className="application-platform-shell">
        <ListToolbar leading={<strong>Provider 能力列表</strong>}>
          <ListSearchField
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                searchFromFirstPage();
              }
            }}
            placeholder="搜索名称、ID 或 Revision..."
            aria-label="搜索 Provider 能力"
          />
          <ListSelectFilter
            label="引擎类型"
            value={engineTypeID || "__all"}
            onValueChange={(value) => {
              setEngineTypeID(value === "__all" ? "" : value);
              setPageNum(0);
            }}
            options={engineTypeOptions}
          />
          <ListSelectFilter
            label="可用性"
            value={availability || "__all"}
            onValueChange={(value) => {
              setAvailability(value === "__all" ? "" : value as ProviderCapabilityAvailability);
              setPageNum(0);
            }}
            options={availabilityOptions}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" type="button" aria-label="刷新 Provider 能力列表" onClick={() => void load(currentPage)} disabled={loading}>
                <RefreshCw className={loading ? "is-spinning" : undefined} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>刷新 Provider 能力列表</TooltipContent>
          </Tooltip>
        </ListToolbar>
        <ListTableViewport>
          <div className="table provider-capability-catalog-table" aria-label="Provider 能力列表" aria-busy={loading}>
            <div className="table-head provider-capability-catalog-row">
              <span>序号</span><span>能力</span><span>Revision</span><span>引擎类型</span><span>状态</span><span>模型</span><span>Operation</span><span>Variant</span><span>加载时间</span><span>动作</span>
            </div>
            {loading && items.length === 0 ? <div className="table-row task-empty-row">正在加载 Provider 能力...</div> : null}
            {!loading && !error && items.length === 0 ? <div className="table-row task-empty-row">暂无 Provider 能力</div> : null}
            {items.map((capability, index) => (
              <div
                className="table-row provider-capability-catalog-row clickable"
                key={capability.id}
                role="button"
                tabIndex={0}
                onClick={() => openCapability(capability)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    openCapability(capability);
                  }
                }}
              >
                <span className="table-sequence-cell">{index + 1}</span>
                <span><strong>{capability.name}</strong><small>{capability.id}</small></span>
                <span>{capability.revision}</span>
                <span>{capability.application_engine_type_id}</span>
                <span><StatusBadge value={capability.availability} /></span>
                <span>{capability.models.length}</span>
                <span>{capability.operations.length}</span>
                <span>{capability.variants.length}</span>
                <span>{formatDateTime(capability.loaded_at)}</span>
                <span className="task-actions" onClick={(event) => event.stopPropagation()}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" type="button" aria-label={`查看 ${capability.name}`} onClick={() => openCapability(capability)}><Eye /></Button>
                    </TooltipTrigger>
                    <TooltipContent>查看能力详情</TooltipContent>
                  </Tooltip>
                </span>
              </div>
            ))}
          </div>
        </ListTableViewport>
        <ListPagination
          total={total}
          itemCount={items.length}
          pageIndex={currentPage}
          pageSize={pageSize}
          pageCount={pageCount}
          loading={loading}
          onPageChange={setPageNum}
          onPageSizeChange={(nextPageSize) => {
            setPageSize(nextPageSize);
            setPageNum(0);
          }}
        />
      </ListShell>
    </section>
  );
}

export function ProviderCapabilityDetail() {
  const navigate = useNavigate();
  const { providerCapabilityId = "" } = useParams();
  const [capability, setCapability] = useState<ProviderCapability | null>(null);
  const [selection, setSelection] = useState<CapabilitySelection>({ operationID: "", modelID: "", variantID: "" });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = unwrap(await get_provider_capability({ provider_capability_id: providerCapabilityId }));
      setCapability(response);
      setSelection((current) => {
        const retained = response.variants.find((variant) => variant.id === current.variantID);
        return selectionForVariant(retained || preferredVariant(response.variants));
      });
    } catch (loadError) {
      setError(loadError);
      setCapability(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [providerCapabilityId]);

  const operations = capability?.operations.filter((operation) => capability.variants.some((variant) => variant.operation_id === operation.id)) || [];
  const selectedOperation = operations.find((operation) => operation.id === selection.operationID) || operations[0] || null;
  const operationVariants = capability?.variants.filter((variant) => variant.operation_id === selectedOperation?.id) || [];
  const operationModelIDs = new Set(operationVariants.map((variant) => variant.model_id));
  const models = capability?.models.filter((model) => operationModelIDs.has(model.id)) || [];
  const selectedModel = models.find((model) => model.id === selection.modelID) || models[0] || null;
  const pairVariants = operationVariants.filter((variant) => variant.model_id === selectedModel?.id);
  const selectedVariant = pairVariants.find((variant) => variant.id === selection.variantID) || preferredVariant(pairVariants) || null;

  function selectOperation(operationID: string) {
    if (!capability) return;
    const variants = capability.variants.filter((variant) => variant.operation_id === operationID);
    const retainedModelVariants = variants.filter((variant) => variant.model_id === selection.modelID);
    setSelection(selectionForVariant(preferredVariant(retainedModelVariants) || preferredVariant(variants)));
  }

  function selectModel(modelID: string) {
    if (!capability || !selectedOperation) return;
    const variants = capability.variants.filter((variant) => variant.operation_id === selectedOperation.id && variant.model_id === modelID);
    setSelection(selectionForVariant(preferredVariant(variants)));
  }

  function selectVariant(variantID: string) {
    const variant = pairVariants.find((item) => item.id === variantID);
    if (variant) setSelection(selectionForVariant(variant));
  }

  return (
    <section className="application-platform-page provider-capability-detail-page">
      <PageHeader title="应用平台 / Provider 能力详情" />
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button className="task-detail-back" type="button" onClick={() => navigate("/applications/provider-capabilities")}><ChevronLeft size={17} /> 返回 Provider 能力列表</button>
          <span>/</span><strong>{capability?.name || providerCapabilityId}</strong>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon" type="button" aria-label="刷新 Provider 能力详情" onClick={() => void load()} disabled={loading}>
              <RefreshCw className={loading ? "is-spinning" : undefined} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>刷新 Provider 能力详情</TooltipContent>
        </Tooltip>
      </div>
      {error ? (
        <div className="provider-capability-error">
          <ApiErrorView error={error} title="无法加载 Provider 能力详情" />
          <Button variant="outline" type="button" onClick={() => void load()} disabled={loading}><RefreshCw /> 重试</Button>
        </div>
      ) : null}
      {loading && !capability ? <div className="panel task-detail-empty">正在加载 Provider 能力详情...</div> : null}
      {capability ? (
        <div className="provider-capability-detail-layout" aria-busy={loading}>
          <aside className="provider-capability-detail-sidebar">
            <h2>{capability.name}</h2>
            {capability.description ? <p>{capability.description}</p> : null}
            <dl>
              <DetailField label="Provider" value={displayValue(capability.provider.name)} />
              <DetailField label="模型所有者" value={displayValue(capability.provider.model_owner)} />
              <DetailField label="服务平台" value={displayValue(capability.provider.serving_platform)} />
              <DetailField label="能力 ID" value={capability.id} />
              <DetailField label="Revision" value={capability.revision} />
              <DetailField label="状态" value={<StatusBadge value={capability.availability} />} />
              <DetailField label="加载时间" value={formatDateTime(capability.loaded_at)} />
              <DetailField label="官方网站" value={safeExternalURL(capability.provider.official_website) ? <a className="provider-sidebar-link" href={safeExternalURL(capability.provider.official_website)} target="_blank" rel="noreferrer">访问官网<ExternalLink aria-hidden="true" /></a> : "-"} />
            </dl>
            {capability.unavailable_summary ? (
              <div className="provider-capability-unavailable">
                <strong>{capability.unavailable_code || "能力当前不可用"}</strong>
                <p>{capability.unavailable_summary}</p>
              </div>
            ) : null}
          </aside>
          <main className="provider-capability-detail-main">
            {selectedVariant && selectedOperation && selectedModel ? (
              <>
                <section className="provider-capability-selector-section" aria-labelledby="provider-capability-operation-heading">
                  <h3 id="provider-capability-operation-heading">能力</h3>
                  <div className="provider-capability-choice-group">
                    {operations.map((operation) => (
                      <Button key={operation.id} type="button" variant={operation.id === selectedOperation.id ? "default" : "outline"} aria-pressed={operation.id === selectedOperation.id} onClick={() => selectOperation(operation.id)}>
                        {capabilityDefinitionLabel(operation)}
                      </Button>
                    ))}
                  </div>
                </section>
                <section className="provider-capability-selector-section" aria-labelledby="provider-capability-model-heading">
                  <h3 id="provider-capability-model-heading">模型</h3>
                  <div className="provider-capability-model-options">
                    {models.map((model) => (
                      <Button key={model.id} type="button" variant={model.id === selectedModel.id ? "default" : "outline"} aria-pressed={model.id === selectedModel.id} onClick={() => selectModel(model.id)}>
                        {model.display_name}
                      </Button>
                    ))}
                  </div>
                </section>
                {pairVariants.length > 1 ? (
                  <section className="provider-capability-selector-section provider-capability-variant-selector" aria-labelledby="provider-capability-variant-heading">
                    <h3 id="provider-capability-variant-heading">配置版本</h3>
                    <Select value={selectedVariant.id} onValueChange={selectVariant}>
                      <SelectTrigger aria-label="选择 Capability Variant"><SelectValue /></SelectTrigger>
                      <SelectContent>{pairVariants.map((variant) => <SelectItem key={variant.id} value={variant.id}>{variant.id}</SelectItem>)}</SelectContent>
                    </Select>
                  </section>
                ) : null}
                <ProviderCapabilityParameterPreview key={selectedVariant.id} variant={selectedVariant} contextLabel={`${capabilityDefinitionLabel(selectedOperation)} · ${selectedModel.display_name}`} />
              </>
            ) : <div className="application-detail-empty">当前没有可查看的能力组合</div>}
            <ProviderCapabilityTechnicalDetails capability={capability} selectedVariant={selectedVariant} />
          </main>
        </div>
      ) : null}
    </section>
  );
}

type CapabilitySelection = { operationID: string; modelID: string; variantID: string };

const capabilityDefinitionLabels: Record<string, string> = {
  "video.text_to_video": "文生视频",
  "video.image_to_video": "图生视频",
  "video.video_edit": "多模态参考生成",
  "image.text_to_image": "文生图",
  "image.edit": "图像编辑",
  "image.upscale": "图像放大",
  "text.chat_completion": "对话补全",
};

function preferredVariant(variants: CapabilityVariant[]) {
  return variants.find((variant) => variant.lifecycle.status !== "retired") || variants[0] || null;
}

function selectionForVariant(variant: CapabilityVariant | null): CapabilitySelection {
  return variant ? { operationID: variant.operation_id, modelID: variant.model_id, variantID: variant.id } : { operationID: "", modelID: "", variantID: "" };
}

function capabilityDefinitionLabel(operation: ProviderOperation) {
  return capabilityDefinitionLabels[operation.capability_definition_id] || operation.capability_definition_id;
}

function ProviderCapabilityTechnicalDetails({ capability, selectedVariant }: { capability: ProviderCapability; selectedVariant: CapabilityVariant | null }) {
  return (
    <details className="provider-capability-technical-details">
      <summary><span>技术详情</span><ChevronDown aria-hidden="true" /></summary>
      <div className="provider-capability-technical-body">
        <DetailSection title="契约信息">
          <div className="provider-capability-key-grid">
            <KeyValue label="Schema Version" value={capability.schema_version} />
            <KeyValue label="引擎类型" value={capability.application_engine_type_id} />
            <KeyValue label="配置启用" value={capability.enabled} />
            <KeyValue label="当前 Variant" value={selectedVariant?.id || "-"} />
          </div>
        </DetailSection>
        <DetailSection title="信息来源" count={capability.sources.length}><SourceTable sources={capability.sources} /></DetailSection>
        <DetailSection title="模型元数据" count={capability.models.length}>
          <div className="provider-detail-table-viewport">
            <div className="provider-detail-table provider-model-table">
              <div className="provider-detail-table-row header"><span>序号</span><span>模型</span><span>Provider Model ID</span><span>Family</span><span>Variant</span><span>生命周期</span><span>上下文 / 最大输出</span></div>
              {capability.models.map((model, index) => (
                <div className="provider-detail-table-row" key={model.id}>
                  <span>{index + 1}</span><span><strong>{model.display_name}</strong><small>{model.id}</small></span><span>{model.provider_model_id}</span><span>{model.family}</span><span>{model.variant}</span><span><StatusBadge value={model.lifecycle.status} /></span><span>{formatTokenLimits(model.context_window_tokens, model.maximum_output_tokens)}</span>
                  {model.limits ? <JsonDetails title="模型限制" value={model.limits} /> : null}
                </div>
              ))}
            </div>
          </div>
        </DetailSection>
        <DetailSection title="Operation" count={capability.operations.length}>
          <div className="provider-detail-table-viewport">
            <div className="provider-detail-table provider-operation-table">
              <div className="provider-detail-table-row header"><span>序号</span><span>Operation</span><span>能力定义</span><span>执行模式</span><span>输入媒体</span><span>输出媒体</span></div>
              {capability.operations.map((operation, index) => <div className="provider-detail-table-row" key={operation.id}><span>{index + 1}</span><span><strong>{operation.id}</strong><small>{operation.description || "-"}</small></span><span>{operation.capability_definition_id}</span><span>{operation.execution_mode}</span><span>{operation.input_media_types.join(", ") || "-"}</span><span>{operation.output_media_types.join(", ") || "-"}</span></div>)}
            </div>
          </div>
        </DetailSection>
        <DetailSection title="Variant" count={capability.variants.length}>
          <VariantTable variants={capability.variants} selectedID={selectedVariant?.id || ""} />
          {selectedVariant ? <VariantDetail variant={selectedVariant} /> : null}
        </DetailSection>
        {capability.labels && Object.keys(capability.labels).length > 0 ? <DetailSection title="Labels"><KeyValueGrid value={capability.labels} /></DetailSection> : null}
        {capability.notes?.length ? <DetailSection title="备注"><ul className="provider-capability-notes">{capability.notes.map((note) => <li key={note}>{note}</li>)}</ul></DetailSection> : null}
        {capability.extensions && Object.keys(capability.extensions).length > 0 ? <DetailSection title="Extensions"><JsonPreview value={capability.extensions} /></DetailSection> : null}
      </div>
    </details>
  );
}

function RegistryDegradedNotice() {
  return (
    <div className="provider-capability-registry-warning" role="status">
      <AlertTriangle aria-hidden="true" />
      <div><strong>Provider 能力注册表已降级</strong><p>当前能力目录可能不完整或不可用，请联系管理员检查服务启动状态。</p></div>
    </div>
  );
}

function DetailSection({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="provider-capability-detail-section">
      <div className="provider-capability-detail-section-head"><h3>{title}</h3>{count !== undefined ? <span>{count} 项</span> : null}</div>
      <div className="provider-capability-detail-section-body">{children}</div>
    </section>
  );
}

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function ProviderMetadata({ provider }: { provider: Record<string, unknown> }) {
  const website = safeExternalURL(provider.official_website);
  const knownKeys = new Set(["code", "name", "model_owner", "serving_platform", "official_website"]);
  const extensions = Object.fromEntries(Object.entries(provider).filter(([key]) => !knownKeys.has(key)));
  return (
    <>
      <div className="provider-capability-key-grid">
        <KeyValue label="名称" value={provider.name} />
        <KeyValue label="代码" value={provider.code} />
        <KeyValue label="模型所有者" value={provider.model_owner} />
        <KeyValue label="服务平台" value={provider.serving_platform} />
        <div><span>官方网站</span>{website ? <a href={website} target="_blank" rel="noreferrer">{website}<ExternalLink aria-hidden="true" /></a> : <strong>-</strong>}</div>
      </div>
      {Object.keys(extensions).length > 0 ? <JsonDetails title="其他 Provider 字段" value={extensions} /> : null}
    </>
  );
}

function SourceTable({ sources }: { sources: Record<string, unknown>[] }) {
  return (
    <div className="provider-detail-table-viewport">
      <div className="provider-detail-table provider-source-table">
        <div className="provider-detail-table-row header"><span>序号</span><span>来源</span><span>类型</span><span>核验日期</span><span>来源更新</span><span>范围</span><span>链接</span></div>
        {sources.map((source, index) => {
          const url = safeExternalURL(source.url);
          return <div className="provider-detail-table-row" key={`${String(source.title)}-${index}`}><span>{index + 1}</span><span>{displayValue(source.title)}</span><span>{displayValue(source.type)}</span><span>{displayValue(source.checked_at)}</span><span>{displayValue(source.source_updated_at)}</span><span>{displayValue(source.scope)}</span><span>{url ? <a className="provider-source-link" href={url} target="_blank" rel="noreferrer" aria-label={`打开来源 ${displayValue(source.title)}`}><ExternalLink /></a> : "-"}</span></div>;
        })}
      </div>
    </div>
  );
}

function VariantTable({ variants, selectedID }: { variants: CapabilityVariant[]; selectedID: string }) {
  return (
    <div className="provider-detail-table-viewport">
      <div className="provider-detail-table provider-variant-table">
        <div className="provider-detail-table-row header"><span>序号</span><span>Variant</span><span>模型</span><span>Operation</span><span>生命周期</span><span>不支持参数</span></div>
        {variants.map((variant, index) => (
          <div className={`provider-detail-table-row ${variant.id === selectedID ? "selected" : ""}`} key={variant.id}>
            <span>{index + 1}</span><span>{variant.id}</span><span>{variant.model_id}</span><span>{variant.operation_id}</span><span><StatusBadge value={variant.lifecycle.status} /></span><span>{variant.unsupported_parameters?.join(", ") || "-"}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function VariantDetail({ variant }: { variant: CapabilityVariant }) {
  return (
    <div className="provider-variant-detail">
      <div className="provider-variant-detail-head"><strong>{variant.id}</strong><span>{variant.model_id} / {variant.operation_id}</span></div>
      {variant.unsupported_parameters?.length ? <div className="provider-variant-meta"><strong>不支持参数</strong><span>{variant.unsupported_parameters.join(", ")}</span></div> : null}
      {variant.notes?.length ? <div className="provider-variant-meta"><strong>备注</strong><ul>{variant.notes.map((note) => <li key={note}>{note}</li>)}</ul></div> : null}
      <div className="provider-schema-grid"><JsonPreview title="Input Schema" value={variant.input_schema} /><JsonPreview title="Output Schema" value={variant.output_schema} /></div>
    </div>
  );
}

function KeyValueGrid({ value }: { value: Record<string, unknown> }) {
  return <div className="provider-capability-key-grid">{Object.entries(value).map(([key, item]) => <KeyValue key={key} label={key} value={item} />)}</div>;
}

function KeyValue({ label, value }: { label: string; value: unknown }) {
  return <div><span>{label}</span><strong>{displayValue(value)}</strong></div>;
}

function JsonDetails({ title, value }: { title: string; value: unknown }) {
  return <details className="provider-json-details"><summary>{title}</summary><JsonPreview value={value} /></details>;
}

function JsonPreview({ title, value }: { title?: string; value: unknown }) {
  return <div className="provider-json-preview">{title ? <strong>{title}</strong> : null}<pre>{JSON.stringify(value, null, 2)}</pre></div>;
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (isErrorResponse(value)) throw new Error(value.messages?.["zh-CN"] || value.message || value.code);
  return value as T;
}

function isErrorResponse(value: unknown): value is ErrorResponse {
  return Boolean(value && typeof value === "object" && "code" in value && "value" in value && "message" in value);
}

function safeExternalURL(value: unknown) {
  if (typeof value !== "string") return "";
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : "";
  } catch {
    return "";
  }
}

function displayValue(value: unknown) {
  if (value === undefined || value === null || value === "") return "-";
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

function formatTokenLimits(contextWindow?: number, maximumOutput?: number) {
  if (!contextWindow && !maximumOutput) return "-";
  return `${contextWindow ? contextWindow.toLocaleString() : "-"} / ${maximumOutput ? maximumOutput.toLocaleString() : "-"}`;
}

function formatDateTime(value: string) {
  if (!value) return "-";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}
