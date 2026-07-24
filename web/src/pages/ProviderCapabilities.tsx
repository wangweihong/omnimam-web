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

import { formatDateTime, formatNumber, getLocalizedErrorMessage, getStatusLabel, translate as i18nText } from "@/i18n";

const defaultPageSize = 20;
const availabilityOptions = ["available", "disabled", "unavailable"] as const;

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
    () => [["__all", i18nText("auto.e38923aaa49a", {}, "application-platform")], ...engineTypes.map((engineType) => [engineType.id, engineType.name] as [string, string])],
    [engineTypes]
  );

  return (
    <section className="application-platform-page provider-capability-page">
      <PageHeader title={i18nText("auto.7bffd4a870ec", {}, "application-platform")} />
      {registryStatus === "degraded" ? <RegistryDegradedNotice /> : null}
      {error ? (
        <div className="provider-capability-error">
          <ApiErrorView error={error} title={i18nText("auto.730e5249a19e", {}, "application-platform")} />
          <Button variant="outline" type="button" onClick={() => void load(currentPage)} disabled={loading}>
            <RefreshCw />{i18nText("auto.33a57499644a", {}, "application-platform")}</Button>
        </div>
      ) : null}
      <ListShell className="application-platform-shell">
        <ListToolbar leading={<strong>{i18nText("auto.08b82a180e2b", {}, "application-platform")}</strong>}>
          <ListSearchField
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                searchFromFirstPage();
              }
            }}
            placeholder={i18nText("auto.3a4360b74233", {}, "application-platform")}
            aria-label={i18nText("auto.3e63740c50de", {}, "application-platform")}
          />
          <ListSelectFilter
            label={i18nText("auto.073d368bea8d", {}, "application-platform")}
            value={engineTypeID || "__all"}
            onValueChange={(value) => {
              setEngineTypeID(value === "__all" ? "" : value);
              setPageNum(0);
            }}
            options={engineTypeOptions}
          />
          <ListSelectFilter
            label={i18nText("auto.386b9cc2338e", {}, "application-platform")}
            value={availability || "__all"}
            onValueChange={(value) => {
              setAvailability(value === "__all" ? "" : value as ProviderCapabilityAvailability);
              setPageNum(0);
            }}
            options={[["__all", i18nText("auto.e38923aaa49a", {}, "application-platform")], ...availabilityOptions.map((item) => [item, getStatusLabel(item)] as const)]}
          />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.3a5f6065e1d6", {}, "application-platform")} onClick={() => void load(currentPage)} disabled={loading}>
                <RefreshCw className={loading ? "is-spinning" : undefined} />
              </Button>
            </TooltipTrigger>
            <TooltipContent>{i18nText("auto.3a5f6065e1d6", {}, "application-platform")}</TooltipContent>
          </Tooltip>
        </ListToolbar>
        <ListTableViewport>
          <div className="table provider-capability-catalog-table" aria-label={i18nText("auto.08b82a180e2b", {}, "application-platform")} aria-busy={loading}>
            <div className="table-head provider-capability-catalog-row">
              <span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.245cb3737921", {}, "application-platform")}</span><span>Revision</span><span>{i18nText("auto.073d368bea8d", {}, "application-platform")}</span><span>{i18nText("providerCapability.kind", {}, "application-platform")}</span><span>{i18nText("providerCapability.origin", {}, "application-platform")}</span><span>{i18nText("auto.39cbe62d4fe5", {}, "application-platform")}</span><span>{i18nText("auto.2f633c646a6f", {}, "application-platform")}</span><span>Operation</span><span>Variant</span><span>{i18nText("auto.74643f80158b", {}, "application-platform")}</span><span>{i18nText("auto.e8b7bc8c1430", {}, "application-platform")}</span>
            </div>
            {loading && items.length === 0 ? <div className="table-row task-empty-row">{i18nText("auto.e62d54a8a125", {}, "application-platform")}</div> : null}
            {!loading && !error && items.length === 0 ? <div className="table-row task-empty-row">{i18nText("auto.1a123665dcb1", {}, "application-platform")}</div> : null}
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
                <span><strong>{getStatusLabel(capability.kind)}</strong><small>{getStatusLabel(capability.binding_policy)}</small></span>
                <span><StatusBadge value={capability.origin} /></span>
                <span><StatusBadge value={capability.availability} /></span>
                <span>{capability.models.length}</span>
                <span>{capability.operations.length}</span>
                <span>{capability.variants.length}</span>
                <span>{formatDateTime(capability.loaded_at)}</span>
                <span className="task-actions" onClick={(event) => event.stopPropagation()}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button variant="ghost" size="icon" type="button" aria-label={i18nText("auto.546aa614b8d9", {
                        value0: capability.name
                      }, "application-platform")} onClick={() => openCapability(capability)}><Eye /></Button>
                    </TooltipTrigger>
                    <TooltipContent>{i18nText("auto.f3037c7eb5c5", {}, "application-platform")}</TooltipContent>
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
      <PageHeader title={i18nText("auto.8b2a79fa2706", {}, "application-platform")} />
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button className="task-detail-back" type="button" onClick={() => navigate("/applications/provider-capabilities")}><ChevronLeft size={17} />{i18nText("auto.99f07a96b4fb", {}, "application-platform")}</button>
          <span>/</span><strong>{capability?.name || providerCapabilityId}</strong>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" size="icon" type="button" aria-label={i18nText("auto.be53836df2c8", {}, "application-platform")} onClick={() => void load()} disabled={loading}>
              <RefreshCw className={loading ? "is-spinning" : undefined} />
            </Button>
          </TooltipTrigger>
          <TooltipContent>{i18nText("auto.be53836df2c8", {}, "application-platform")}</TooltipContent>
        </Tooltip>
      </div>
      {error ? (
        <div className="provider-capability-error">
          <ApiErrorView error={error} title={i18nText("auto.7a48361bc712", {}, "application-platform")} />
          <Button variant="outline" type="button" onClick={() => void load()} disabled={loading}><RefreshCw />{i18nText("auto.33a57499644a", {}, "application-platform")}</Button>
        </div>
      ) : null}
      {loading && !capability ? <div className="panel task-detail-empty">{i18nText("auto.d8212cd1bb4a", {}, "application-platform")}</div> : null}
      {capability ? (
        <div className="provider-capability-detail-layout" aria-busy={loading}>
          <aside className="provider-capability-detail-sidebar">
            <h2>{capability.name}</h2>
            {capability.description ? <p>{capability.description}</p> : null}
            <dl>
              <DetailField label="Provider" value={displayValue(capability.provider.name)} />
              <DetailField label={i18nText("auto.1277b699899b", {}, "application-platform")} value={displayValue(capability.provider.model_owner)} />
              <DetailField label={i18nText("auto.22e42dbdf684", {}, "application-platform")} value={displayValue(capability.provider.serving_platform)} />
              <DetailField label={i18nText("auto.5f9095b3994b", {}, "application-platform")} value={capability.id} />
              <DetailField label="Revision" value={capability.revision} />
              <DetailField label={i18nText("providerCapability.kind", {}, "application-platform")} value={<StatusBadge value={capability.kind} />} />
              <DetailField label={i18nText("providerCapability.origin", {}, "application-platform")} value={<StatusBadge value={capability.origin} />} />
              <DetailField label={i18nText("providerCapability.bindingPolicy", {}, "application-platform")} value={<StatusBadge value={capability.binding_policy} />} />
              <DetailField label={i18nText("auto.39cbe62d4fe5", {}, "application-platform")} value={<StatusBadge value={capability.availability} />} />
              <DetailField label={i18nText("auto.74643f80158b", {}, "application-platform")} value={formatDateTime(capability.loaded_at)} />
              <DetailField label={i18nText("auto.999507106b6d", {}, "application-platform")} value={safeExternalURL(capability.provider.official_website) ? <a className="provider-sidebar-link" href={safeExternalURL(capability.provider.official_website)} target="_blank" rel="noreferrer">{i18nText("auto.bfd1132c4d9f", {}, "application-platform")}<ExternalLink aria-hidden="true" /></a> : "-"} />
            </dl>
            {capability.unavailable_summary ? (
              <div className="provider-capability-unavailable">
                <strong>{capability.unavailable_code || i18nText("auto.88fae70f495a", {}, "application-platform")}</strong>
                <p>{capability.unavailable_summary}</p>
              </div>
            ) : null}
          </aside>
          <main className="provider-capability-detail-main">
            {selectedVariant && selectedOperation && selectedModel ? (
              <>
                <section className="provider-capability-selector-section" aria-labelledby="provider-capability-operation-heading">
                  <h3 id="provider-capability-operation-heading">{i18nText("auto.245cb3737921", {}, "application-platform")}</h3>
                  <div className="provider-capability-choice-group">
                    {operations.map((operation) => (
                      <Button key={operation.id} type="button" variant={operation.id === selectedOperation.id ? "default" : "outline"} aria-pressed={operation.id === selectedOperation.id} onClick={() => selectOperation(operation.id)}>
                        {capabilityDefinitionLabel(operation)}
                      </Button>
                    ))}
                  </div>
                </section>
                <section className="provider-capability-selector-section" aria-labelledby="provider-capability-model-heading">
                  <h3 id="provider-capability-model-heading">{i18nText("auto.2f633c646a6f", {}, "application-platform")}</h3>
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
                    <h3 id="provider-capability-variant-heading">{i18nText("auto.c51bc993a0e1", {}, "application-platform")}</h3>
                    <Select value={selectedVariant.id} onValueChange={selectVariant}>
                      <SelectTrigger aria-label={i18nText("auto.23e044cca787", {}, "application-platform")}><SelectValue /></SelectTrigger>
                      <SelectContent>{pairVariants.map((variant) => <SelectItem key={variant.id} value={variant.id}>{variant.id}</SelectItem>)}</SelectContent>
                    </Select>
                  </section>
                ) : null}
                <ProviderCapabilityParameterPreview key={selectedVariant.id} variant={selectedVariant} contextLabel={`${capabilityDefinitionLabel(selectedOperation)} · ${selectedModel.display_name}`} />
              </>
            ) : <div className="application-detail-empty">{capability.kind === "engine_binding" ? i18nText("providerCapability.engineBindingNoCatalog", {}, "application-platform") : i18nText("auto.ce6a4a5ddc53", {}, "application-platform")}</div>}
            <ProviderCapabilityTechnicalDetails capability={capability} selectedVariant={selectedVariant} />
          </main>
        </div>
      ) : null}
    </section>
  );
}

type CapabilitySelection = { operationID: string; modelID: string; variantID: string };

const capabilityDefinitionLabels: Record<string, string> = {
  "video.text_to_video": "capabilities.textToVideo",
  "video.image_to_video": "capabilities.imageToVideo",
  "video.video_edit": "capabilities.videoEdit",
  "image.text_to_image": "capabilities.textToImage",
  "image.edit": "capabilities.imageEdit",
  "image.upscale": "capabilities.imageUpscale",
  "text.chat_completion": "capabilities.chatCompletion",
};

function preferredVariant(variants: CapabilityVariant[]) {
  return variants.find((variant) => variant.lifecycle.status !== "retired") || variants[0] || null;
}

function selectionForVariant(variant: CapabilityVariant | null): CapabilitySelection {
  return variant ? { operationID: variant.operation_id, modelID: variant.model_id, variantID: variant.id } : { operationID: "", modelID: "", variantID: "" };
}

function capabilityDefinitionLabel(operation: ProviderOperation) {
  const key = capabilityDefinitionLabels[operation.capability_definition_id];
  return key ? i18nText(key, {}, "application-platform") : operation.capability_definition_id;
}

function ProviderCapabilityTechnicalDetails({ capability, selectedVariant }: { capability: ProviderCapability; selectedVariant: CapabilityVariant | null }) {
  return (
    <details className="provider-capability-technical-details">
      <summary><span>{i18nText("auto.5d041ddfa73d", {}, "application-platform")}</span><ChevronDown aria-hidden="true" /></summary>
      <div className="provider-capability-technical-body">
        <DetailSection title={i18nText("auto.0740c8396809", {}, "application-platform")}>
          <div className="provider-capability-key-grid">
            <KeyValue label="Schema Version" value={capability.schema_version} />
            <KeyValue label={i18nText("auto.073d368bea8d", {}, "application-platform")} value={capability.application_engine_type_id} />
            <KeyValue label={i18nText("auto.818094648e4a", {}, "application-platform")} value={capability.enabled} />
            <KeyValue label={i18nText("auto.04053a4a40c7", {}, "application-platform")} value={selectedVariant?.id || "-"} />
          </div>
        </DetailSection>
        <DetailSection title={i18nText("auto.d8268f953bea", {}, "application-platform")} count={capability.sources.length}><SourceTable sources={capability.sources} /></DetailSection>
        <DetailSection title={i18nText("auto.34f4e35bee38", {}, "application-platform")} count={capability.models.length}>
          <div className="provider-detail-table-viewport">
            <div className="provider-detail-table provider-model-table">
              <div className="provider-detail-table-row header"><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.2f633c646a6f", {}, "application-platform")}</span><span>Provider Model ID</span><span>Family</span><span>Variant</span><span>{i18nText("auto.7890933b32d0", {}, "application-platform")}</span><span>{i18nText("auto.a1bf58f940ef", {}, "application-platform")}</span></div>
              {capability.models.map((model, index) => (
                <div className="provider-detail-table-row" key={model.id}>
                  <span>{index + 1}</span><span><strong>{model.display_name}</strong><small>{model.id}</small></span><span>{model.provider_model_id}</span><span>{model.family}</span><span>{model.variant}</span><span><StatusBadge value={model.lifecycle.status} /></span><span>{formatTokenLimits(model.context_window_tokens, model.maximum_output_tokens)}</span>
                  {model.limits ? <JsonDetails title={i18nText("auto.d2203475aa21", {}, "application-platform")} value={model.limits} /> : null}
                </div>
              ))}
            </div>
          </div>
        </DetailSection>
        <DetailSection title="Operation" count={capability.operations.length}>
          <div className="provider-detail-table-viewport">
            <div className="provider-detail-table provider-operation-table">
              <div className="provider-detail-table-row header"><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>Operation</span><span>{i18nText("auto.20619a44e7f7", {}, "application-platform")}</span><span>{i18nText("auto.9507a9165374", {}, "application-platform")}</span><span>{i18nText("auto.58b91aa991fe", {}, "application-platform")}</span><span>{i18nText("auto.74ecd0059087", {}, "application-platform")}</span></div>
              {capability.operations.map((operation, index) => <div className="provider-detail-table-row" key={operation.id}><span>{index + 1}</span><span><strong>{operation.id}</strong><small>{operation.description || "-"}</small></span><span>{operation.capability_definition_id}</span><span>{operation.execution_mode}</span><span>{operation.input_media_types.join(", ") || "-"}</span><span>{operation.output_media_types.join(", ") || "-"}</span></div>)}
            </div>
          </div>
        </DetailSection>
        <DetailSection title="Variant" count={capability.variants.length}>
          <VariantTable variants={capability.variants} selectedID={selectedVariant?.id || ""} />
          {selectedVariant ? <VariantDetail variant={selectedVariant} /> : null}
        </DetailSection>
        {capability.labels && Object.keys(capability.labels).length > 0 ? <DetailSection title="Labels"><KeyValueGrid value={capability.labels} /></DetailSection> : null}
        {capability.notes?.length ? <DetailSection title={i18nText("auto.e7d0e7ae4326", {}, "application-platform")}><ul className="provider-capability-notes">{capability.notes.map((note) => <li key={note}>{note}</li>)}</ul></DetailSection> : null}
        {capability.extensions && Object.keys(capability.extensions).length > 0 ? <DetailSection title="Extensions"><JsonPreview value={capability.extensions} /></DetailSection> : null}
      </div>
    </details>
  );
}

function RegistryDegradedNotice() {
  return (
    <div className="provider-capability-registry-warning" role="status">
      <AlertTriangle aria-hidden="true" />
      <div><strong>{i18nText("auto.0052d86dcf74", {}, "application-platform")}</strong><p>{i18nText("auto.86e99f13cefe", {}, "application-platform")}</p></div>
    </div>
  );
}

function DetailSection({ title, count, children }: { title: string; count?: number; children: ReactNode }) {
  return (
    <section className="provider-capability-detail-section">
      <div className="provider-capability-detail-section-head"><h3>{title}</h3>{count !== undefined ? <span>{count}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span> : null}</div>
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
        <KeyValue label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} value={provider.name} />
        <KeyValue label={i18nText("auto.8feb1f401a92", {}, "application-platform")} value={provider.code} />
        <KeyValue label={i18nText("auto.1277b699899b", {}, "application-platform")} value={provider.model_owner} />
        <KeyValue label={i18nText("auto.22e42dbdf684", {}, "application-platform")} value={provider.serving_platform} />
        <div><span>{i18nText("auto.999507106b6d", {}, "application-platform")}</span>{website ? <a href={website} target="_blank" rel="noreferrer">{website}<ExternalLink aria-hidden="true" /></a> : <strong>-</strong>}</div>
      </div>
      {Object.keys(extensions).length > 0 ? <JsonDetails title={i18nText("auto.01dcc44e81e6", {}, "application-platform")} value={extensions} /> : null}
    </>
  );
}

function SourceTable({ sources }: { sources: Record<string, unknown>[] }) {
  return (
    <div className="provider-detail-table-viewport">
      <div className="provider-detail-table provider-source-table">
        <div className="provider-detail-table-row header"><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.0849562a58c2", {}, "application-platform")}</span><span>{i18nText("auto.81cfd1d7322b", {}, "application-platform")}</span><span>{i18nText("auto.afdc1e84b689", {}, "application-platform")}</span><span>{i18nText("auto.f8b71a60d5ee", {}, "application-platform")}</span><span>{i18nText("auto.8d1bfc6395f0", {}, "application-platform")}</span><span>{i18nText("auto.4818af0d4d66", {}, "application-platform")}</span></div>
        {sources.map((source, index) => {
          const url = safeExternalURL(source.url);
          return (
            <div className="provider-detail-table-row" key={`${String(source.title)}-${index}`}><span>{index + 1}</span><span>{displayValue(source.title)}</span><span>{displayValue(source.type)}</span><span>{displayValue(source.checked_at)}</span><span>{displayValue(source.source_updated_at)}</span><span>{displayValue(source.scope)}</span><span>{url ? <a className="provider-source-link" href={url} target="_blank" rel="noreferrer" aria-label={i18nText("auto.404a9c854bed", {
              value0: displayValue(source.title)
            }, "application-platform")}><ExternalLink /></a> : "-"}</span></div>
          );
        })}
      </div>
    </div>
  );
}

function VariantTable({ variants, selectedID }: { variants: CapabilityVariant[]; selectedID: string }) {
  return (
    <div className="provider-detail-table-viewport">
      <div className="provider-detail-table provider-variant-table">
        <div className="provider-detail-table-row header"><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>Variant</span><span>{i18nText("auto.2f633c646a6f", {}, "application-platform")}</span><span>Operation</span><span>{i18nText("auto.7890933b32d0", {}, "application-platform")}</span><span>{i18nText("auto.b0b6a2bee1ae", {}, "application-platform")}</span></div>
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
      {variant.unsupported_parameters?.length ? <div className="provider-variant-meta"><strong>{i18nText("auto.b0b6a2bee1ae", {}, "application-platform")}</strong><span>{variant.unsupported_parameters.join(", ")}</span></div> : null}
      {variant.notes?.length ? <div className="provider-variant-meta"><strong>{i18nText("auto.e7d0e7ae4326", {}, "application-platform")}</strong><ul>{variant.notes.map((note) => <li key={note}>{note}</li>)}</ul></div> : null}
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
  if (isErrorResponse(value)) throw new Error(getLocalizedErrorMessage(value));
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
  return `${contextWindow ? formatNumber(contextWindow) : "-"} / ${maximumOutput ? formatNumber(maximumOutput) : "-"}`;
}
