import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ExternalLink, Eye, RefreshCw } from "lucide-react";
import { useNavigate, useParams } from "react-router-dom";
import {
  get_provider_capability,
  list_application_engine_types,
  list_provider_capabilities,
  type ApplicationEngineType,
  type ErrorResponse,
  type ProviderCapability,
  type ProviderCapabilityAvailability,
  type RegistryStatus
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { Button } from "../components/ui/button";
import { EmptyState } from "../components/ui/empty-state";
import { LoadingState } from "../components/ui/loading-state";
import { ListPagination, ListSearchField, ListSelectFilter, ListShell, ListTableViewport, ListToolbar } from "../components/ui/list";
import { Panel } from "../components/ui/panel";
import { ProviderCapabilityDetailPanel } from "../components/ui/provider-capability-detail-panel";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";

import { formatDateTime, getLocalizedErrorMessage, getStatusLabel, translate as i18nText } from "@/i18n";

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
          <ApiErrorView className="mb-0 flex-[1_1_520px]" error={error} title={i18nText("auto.730e5249a19e", {}, "application-platform")} />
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
          <div className="omni-table provider-capability-catalog-table" aria-label={i18nText("auto.08b82a180e2b", {}, "application-platform")} aria-busy={loading}>
            <div className="table-head provider-capability-catalog-row">
              <span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.245cb3737921", {}, "application-platform")}</span><span>Revision</span><span>{i18nText("auto.073d368bea8d", {}, "application-platform")}</span><span>{i18nText("providerCapability.kind", {}, "application-platform")}</span><span>{i18nText("providerCapability.origin", {}, "application-platform")}</span><span>{i18nText("auto.39cbe62d4fe5", {}, "application-platform")}</span><span>{i18nText("auto.2f633c646a6f", {}, "application-platform")}</span><span>Operation</span><span>Variant</span><span>{i18nText("auto.74643f80158b", {}, "application-platform")}</span><span>{i18nText("auto.e8b7bc8c1430", {}, "application-platform")}</span>
            </div>
            {loading && items.length === 0 ? <LoadingState variant="row" inTable>{i18nText("auto.e62d54a8a125", {}, "application-platform")}</LoadingState> : null}
            {!loading && !error && items.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.1a123665dcb1", {}, "application-platform")}</EmptyState> : null}
            {items.map((capability, index) => (
              <div
                className="omni-table-row provider-capability-catalog-row clickable"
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
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const response = unwrap(await get_provider_capability({ provider_capability_id: providerCapabilityId }));
      setCapability(response);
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
          <ApiErrorView className="mb-0 flex-[1_1_520px]" error={error} title={i18nText("auto.7a48361bc712", {}, "application-platform")} />
          <Button variant="outline" type="button" onClick={() => void load()} disabled={loading}><RefreshCw />{i18nText("auto.33a57499644a", {}, "application-platform")}</Button>
        </div>
      ) : null}
      {loading && !capability ? <Panel className="task-detail-empty">{i18nText("auto.d8212cd1bb4a", {}, "application-platform")}</Panel> : null}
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
            <ProviderCapabilityDetailPanel capability={capability} />
          </main>
        </div>
      ) : null}
    </section>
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

function DetailField({ label, value }: { label: string; value: ReactNode }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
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
