import { type ReactNode, useEffect, useMemo, useState } from "react";
import { AlertTriangle, ChevronLeft, ExternalLink, RefreshCw } from "lucide-react";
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
} from "../components/ui/list-system";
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
  const providerCapabilityColumns: DataTableColumn<ProviderCapability>[] = [
    {
      id: "name",
      header: i18nText("auto.245cb3737921", {}, "application-platform"),
      width: "minmax(230px, 1.8fr)",
      render: (capability) => <span><strong>{capability.name}</strong><small className="block truncate text-muted-foreground">{capability.id}</small></span>,
    },
    {
      id: "revision",
      header: "Revision",
      width: "minmax(130px, .9fr)",
      render: (capability) => capability.revision,
    },
    {
      id: "engine_type",
      header: i18nText("auto.073d368bea8d", {}, "application-platform"),
      width: "minmax(160px, 1fr)",
      render: (capability) => capability.application_engine_type_id,
    },
    {
      id: "kind",
      header: i18nText("providerCapability.kind", {}, "application-platform"),
      width: "minmax(150px, 1fr)",
      render: (capability) => <span><strong>{getStatusLabel(capability.kind)}</strong><small className="block truncate text-muted-foreground">{getStatusLabel(capability.binding_policy)}</small></span>,
    },
    {
      id: "origin",
      header: i18nText("providerCapability.origin", {}, "application-platform"),
      width: "minmax(120px, .8fr)",
      render: (capability) => <StatusBadge value={capability.origin} />,
    },
    {
      id: "availability",
      header: i18nText("auto.39cbe62d4fe5", {}, "application-platform"),
      width: "minmax(120px, .8fr)",
      render: (capability) => <StatusBadge value={capability.availability} />,
    },
    {
      id: "models",
      header: i18nText("auto.2f633c646a6f", {}, "application-platform"),
      width: "minmax(88px, .6fr)",
      align: "center",
      render: (capability) => capability.models.length,
    },
    {
      id: "operations",
      header: "Operation",
      width: "minmax(104px, .7fr)",
      align: "center",
      render: (capability) => capability.operations.length,
    },
    {
      id: "variants",
      header: "Variant",
      width: "minmax(88px, .6fr)",
      align: "center",
      render: (capability) => capability.variants.length,
    },
    {
      id: "loaded_at",
      header: i18nText("auto.74643f80158b", {}, "application-platform"),
      width: "minmax(160px, 1fr)",
      render: (capability) => formatDateTime(capability.loaded_at),
    },
  ];

  function providerCapabilityRowActions(capability: ProviderCapability): RowAction<ProviderCapability>[] {
    return [{
      id: "view",
      label: i18nText("auto.f3037c7eb5c5", {}, "application-platform"),
      onSelect: openCapability,
    }];
  }

  return (
    <section className="application-platform-page provider-capability-page">
      <PageHeader title={i18nText("auto.7bffd4a870ec", {}, "application-platform")} />
      {registryStatus === "degraded" ? <RegistryDegradedNotice /> : null}
      <ListPage
        aria-label={i18nText("auto.08b82a180e2b", {}, "application-platform")}
        toolbar={(
          <ListSystemToolbar
            search={(
              <ListSearch
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                onSearch={searchFromFirstPage}
                placeholder={i18nText("auto.3a4360b74233", {}, "application-platform")}
                aria-label={i18nText("auto.3e63740c50de", {}, "application-platform")}
              />
            )}
            filters={(
              <ListFilterBar>
                <ListSystemSelectFilter
                  label={i18nText("auto.073d368bea8d", {}, "application-platform")}
                  value={engineTypeID || "__all"}
                  onValueChange={(value) => { setEngineTypeID(value === "__all" ? "" : value); setPageNum(0); }}
                  options={engineTypeOptions}
                />
                <ListSystemSelectFilter
                  label={i18nText("auto.386b9cc2338e", {}, "application-platform")}
                  value={availability || "__all"}
                  onValueChange={(value) => { setAvailability(value === "__all" ? "" : value as ProviderCapabilityAvailability); setPageNum(0); }}
                  options={[["__all", i18nText("auto.e38923aaa49a", {}, "application-platform")], ...availabilityOptions.map((item) => [item, getStatusLabel(item)] as const)]}
                />
              </ListFilterBar>
            )}
            utilityActions={(
              <IconButton size="table" label={i18nText("auto.3a5f6065e1d6", {}, "application-platform")} disabled={loading} onClick={() => void load(currentPage)}>
                <RefreshCw className={loading ? "animate-spin" : ""} />
              </IconButton>
            )}
          />
        )}
        pagination={(
          <ListSystemPagination
            pagination={{ page: currentPage, pageSize: pageSize as 20 | 50 | 100, total }}
            itemCount={items.length}
            loading={loading}
            pageSizeOptions={[20, 50, 100]}
            onPageChange={setPageNum}
            onPageSizeChange={(nextPageSize) => { setPageSize(nextPageSize); setPageNum(0); }}
          />
        )}
      >
        <DataTable
          aria-label={i18nText("auto.08b82a180e2b", {}, "application-platform")}
          rows={items}
          columns={providerCapabilityColumns}
          getRowId={(capability) => capability.id}
          getRowLabel={(capability) => capability.name}
          rowActions={providerCapabilityRowActions}
          onRowClick={openCapability}
          loading={loading}
          busy={loading}
          emptyState={<ListEmptyState title={i18nText("auto.1a123665dcb1", {}, "application-platform")} />}
          errorState={error ? <ListErrorState title={i18nText("auto.730e5249a19e", {}, "application-platform")} message={getLocalizedErrorMessage(error)} onRetry={() => void load(currentPage)} /> : undefined}
          minWidth={1600}
        />
      </ListPage>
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
