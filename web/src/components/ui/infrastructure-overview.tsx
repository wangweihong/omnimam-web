import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RefreshCw } from "lucide-react";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastViewport";
import { formatDateTime, formatNumber, getLocalizedErrorMessage, translate } from "@/i18n";
import {
  delete_infra_runtime,
  list_infra_nodes,
  list_infra_runtime_profiles,
  list_infra_runtimes,
  reconcile_infra_runtime,
  type InfraNode,
  type InfraRuntime,
  type RuntimeProfile,
} from "@/shared/api/generated/infrastructure-client";
import { queryKeys } from "@/shared/query-keys";
import { IconButton } from "./icon-button";
import {
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListFilterBar,
  ListPage,
  ListPagination,
  ListSelectFilter,
  ListToolbar,
  type DataTableColumn,
  type RowAction,
} from "./list-system";
import { StatusBadge } from "./status-badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs";
import styles from "./infrastructure-overview.module.css";

export interface InfrastructurePermissions {
  canReadRuntimes: boolean;
  canReconcileRuntimes: boolean;
  canDeleteRuntimes: boolean;
  canReadNodes: boolean;
  canReadProfiles: boolean;
}

type InfrastructureTab = "runtimes" | "nodes" | "profiles";
type PageSize = 20 | 50 | 100;

const runtimeStatuses: InfraRuntime["status"][] = [
  "ACCEPTED",
  "VALIDATING",
  "SCHEDULING",
  "PREPARING",
  "RUNNING",
  "SUCCEEDED",
  "DEGRADED",
  "STOPPING",
  "STOPPED",
  "FAILED",
  "CANCELED",
  "EXPIRED",
  "DELETING",
  "DELETED",
];
const nodeStatuses: InfraNode["status"][] = ["ONLINE", "DRAINING", "OFFLINE", "DISABLED"];
const deletableRuntimeStatuses = new Set<InfraRuntime["status"]>(["SUCCEEDED", "STOPPED", "FAILED", "CANCELED", "EXPIRED"]);

export function InfrastructureOverview({ permissions }: { permissions: InfrastructurePermissions }) {
  const initialTab = permissions.canReadRuntimes ? "runtimes" : permissions.canReadNodes ? "nodes" : "profiles";
  const [activeTab, setActiveTab] = useState<InfrastructureTab>(initialTab);

  return (
    <section className={styles.root}>
      <header className={styles.header}><h1>{translate("title", {}, "infrastructure")}</h1></header>
      <Tabs value={activeTab} onValueChange={(value) => setActiveTab(value as InfrastructureTab)} className={styles.tabs}>
        <TabsList variant="line" className={styles.tabList} aria-label={translate("tabs.label", {}, "infrastructure")}>
          {permissions.canReadRuntimes ? <TabsTrigger value="runtimes" onClick={() => setActiveTab("runtimes")}>{translate("tabs.runtimes", {}, "infrastructure")}</TabsTrigger> : null}
          {permissions.canReadNodes ? <TabsTrigger value="nodes" onClick={() => setActiveTab("nodes")}>{translate("tabs.nodes", {}, "infrastructure")}</TabsTrigger> : null}
          {permissions.canReadProfiles ? <TabsTrigger value="profiles" onClick={() => setActiveTab("profiles")}>{translate("tabs.profiles", {}, "infrastructure")}</TabsTrigger> : null}
        </TabsList>
        {permissions.canReadRuntimes ? <TabsContent value="runtimes" className={styles.tabContent}><RuntimeList permissions={permissions} active={activeTab === "runtimes"} /></TabsContent> : null}
        {permissions.canReadNodes ? <TabsContent value="nodes" className={styles.tabContent}><NodeList active={activeTab === "nodes"} /></TabsContent> : null}
        {permissions.canReadProfiles ? <TabsContent value="profiles" className={styles.tabContent}><ProfileList active={activeTab === "profiles"} /></TabsContent> : null}
      </Tabs>
    </section>
  );
}

function RuntimeList({ permissions, active }: { permissions: InfrastructurePermissions; active: boolean }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [status, setStatus] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<InfraRuntime | null>(null);
  const params = { page_num: page, page_size: pageSize, status: status || undefined };
  const runtimeQuery = useQuery({
    queryKey: queryKeys.infrastructure.runtimes(params),
    enabled: active,
    queryFn: () => list_infra_runtimes(params),
  });
  const reconcileMutation = useMutation({
    mutationFn: (runtime: InfraRuntime) => reconcile_infra_runtime({ runtime_id: runtime.id }, {}),
    onSuccess: () => {
      toast.success(translate("toast.reconciled", {}, "infrastructure"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.infrastructure.root });
    },
    onError: (error) => toast.error(translate("errors.reconcile", {}, "infrastructure"), error),
  });
  const deleteMutation = useMutation({
    mutationFn: (runtime: InfraRuntime) => delete_infra_runtime({ runtime_id: runtime.id }, {}),
    onSuccess: () => {
      setDeleteTarget(null);
      toast.success(translate("toast.deleted", {}, "infrastructure"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.infrastructure.root });
    },
  });
  const rows = runtimeQuery.data?.items ?? [];
  const busy = reconcileMutation.isPending || deleteMutation.isPending;
  const rowActions = permissions.canReconcileRuntimes || permissions.canDeleteRuntimes
    ? (runtime: InfraRuntime): RowAction<InfraRuntime>[] => {
      const actions: RowAction<InfraRuntime>[] = [];
      if (permissions.canReconcileRuntimes) actions.push({ id: "reconcile", label: translate("actions.reconcile", {}, "infrastructure"), disabled: busy, onSelect: (item) => reconcileMutation.mutate(item) });
      if (permissions.canDeleteRuntimes && deletableRuntimeStatuses.has(runtime.status)) actions.push({ id: "delete", label: translate("actions.delete", {}, "infrastructure"), variant: "danger", disabled: busy, onSelect: setDeleteTarget });
      return actions;
    }
    : undefined;

  return <>
    <ListPage
      aria-label={translate("tabs.runtimes", {}, "infrastructure")}
      toolbar={<ListToolbar
        filters={<ListFilterBar><ListSelectFilter label={translate("fields.status", {}, "infrastructure")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("states.all")], ...runtimeStatuses.map((value) => [value, statusLabel(value)] as const)]} /></ListFilterBar>}
        utilityActions={<IconButton size="table" label={translate("actions.refresh", {}, "infrastructure")} disabled={runtimeQuery.isFetching} onClick={() => void runtimeQuery.refetch()}><RefreshCw className={runtimeQuery.isFetching ? "animate-spin" : ""} /></IconButton>}
      />}
      pagination={<ListPagination pagination={{ page, pageSize, total: runtimeQuery.data?.total ?? 0 }} itemCount={rows.length} loading={runtimeQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
    >
      <DataTable aria-label={translate("tabs.runtimes", {}, "infrastructure")} rows={rows} columns={runtimeColumns()} getRowId={(row) => row.id} getRowLabel={(row) => row.id} rowActions={rowActions} loading={runtimeQuery.isLoading} busy={busy} errorState={runtimeQuery.error ? <ListErrorState message={getLocalizedErrorMessage(runtimeQuery.error)} onRetry={() => void runtimeQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("empty.runtimes", {}, "infrastructure")} />} minWidth={1120} />
    </ListPage>
    {deleteTarget ? <ConfirmDialog title={translate("confirm.deleteTitle", {}, "infrastructure")} description={translate("confirm.deleteDescription", { id: deleteTarget.id }, "infrastructure")} confirmLabel={translate("actions.delete", {}, "infrastructure")} tone="danger" busy={deleteMutation.isPending} error={deleteMutation.error} onCancel={() => { deleteMutation.reset(); setDeleteTarget(null); }} onConfirm={async () => { await deleteMutation.mutateAsync(deleteTarget); }} /> : null}
  </>;
}

function NodeList({ active }: { active: boolean }) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const [status, setStatus] = useState("");
  const params = { page_num: page, page_size: pageSize, status: status || undefined };
  const nodeQuery = useQuery({ queryKey: queryKeys.infrastructure.nodes(params), enabled: active, queryFn: () => list_infra_nodes(params) });
  const rows = nodeQuery.data?.items ?? [];

  return <ListPage
    aria-label={translate("tabs.nodes", {}, "infrastructure")}
    toolbar={<ListToolbar
      filters={<ListFilterBar><ListSelectFilter label={translate("fields.status", {}, "infrastructure")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("states.all")], ...nodeStatuses.map((value) => [value, statusLabel(value)] as const)]} /></ListFilterBar>}
      utilityActions={<IconButton size="table" label={translate("actions.refresh", {}, "infrastructure")} disabled={nodeQuery.isFetching} onClick={() => void nodeQuery.refetch()}><RefreshCw className={nodeQuery.isFetching ? "animate-spin" : ""} /></IconButton>}
    />}
    pagination={<ListPagination pagination={{ page, pageSize, total: nodeQuery.data?.total ?? 0 }} itemCount={rows.length} loading={nodeQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
  >
    <DataTable aria-label={translate("tabs.nodes", {}, "infrastructure")} rows={rows} columns={nodeColumns()} getRowId={(row) => row.id} getRowLabel={(row) => row.id} loading={nodeQuery.isLoading} errorState={nodeQuery.error ? <ListErrorState message={getLocalizedErrorMessage(nodeQuery.error)} onRetry={() => void nodeQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("empty.nodes", {}, "infrastructure")} />} minWidth={820} />
  </ListPage>;
}

function ProfileList({ active }: { active: boolean }) {
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<PageSize>(20);
  const profileQuery = useQuery({ queryKey: queryKeys.infrastructure.profiles, enabled: active, queryFn: () => list_infra_runtime_profiles() });
  const allRows = profileQuery.data?.items ?? [];
  const rows = allRows.slice(page * pageSize, (page + 1) * pageSize);

  return <ListPage
    aria-label={translate("tabs.profiles", {}, "infrastructure")}
    toolbar={<ListToolbar utilityActions={<IconButton size="table" label={translate("actions.refresh", {}, "infrastructure")} disabled={profileQuery.isFetching} onClick={() => void profileQuery.refetch()}><RefreshCw className={profileQuery.isFetching ? "animate-spin" : ""} /></IconButton>} />}
    pagination={<ListPagination pagination={{ page, pageSize, total: profileQuery.data?.total ?? 0 }} itemCount={rows.length} loading={profileQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
  >
    <DataTable aria-label={translate("tabs.profiles", {}, "infrastructure")} rows={rows} columns={profileColumns()} getRowId={(row) => `${row.id}:${row.revision}`} getRowLabel={(row) => row.id} loading={profileQuery.isLoading} errorState={profileQuery.error ? <ListErrorState message={getLocalizedErrorMessage(profileQuery.error)} onRetry={() => void profileQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("empty.profiles", {}, "infrastructure")} />} minWidth={920} />
  </ListPage>;
}

function runtimeColumns(): DataTableColumn<InfraRuntime>[] {
  return [
    { id: "runtime", header: translate("fields.runtime", {}, "infrastructure"), width: "minmax(220px, 1.5fr)", render: (runtime) => <span className={styles.identity}><strong className={styles.mono}>{runtime.id}</strong><small>{runtime.request_id}</small></span> },
    { id: "status", header: translate("fields.status", {}, "infrastructure"), width: "130px", render: (runtime) => <StatusBadge value={runtime.status} label={statusLabel(runtime.status)} /> },
    { id: "mode", header: translate("fields.mode", {}, "infrastructure"), width: "100px", render: (runtime) => translate(`modes.${runtime.runtime_mode.toLowerCase()}`, {}, "infrastructure") },
    { id: "owner", header: translate("fields.owner", {}, "infrastructure"), width: "minmax(190px, 1.2fr)", render: (runtime) => <span className={styles.identity}><strong>{translate(`owners.${runtime.owner_domain}`, {}, "infrastructure")}</strong><small>{runtime.owner_reference}</small></span> },
    { id: "profile", header: translate("fields.profile", {}, "infrastructure"), width: "minmax(170px, 1fr)", render: (runtime) => <span className={styles.identity}><strong>{runtime.runtime_profile_id}</strong><small>{runtime.runtime_profile_revision}</small></span> },
    { id: "provider", header: translate("fields.provider", {}, "infrastructure"), width: "110px", render: (runtime) => runtime.provider_type },
    { id: "updated", header: translate("fields.updatedAt", {}, "infrastructure"), width: "180px", render: (runtime) => formatDateTime(runtime.updated_at) },
  ];
}

function nodeColumns(): DataTableColumn<InfraNode>[] {
  return [
    { id: "node", header: translate("fields.node", {}, "infrastructure"), width: "minmax(220px, 1.5fr)", render: (node) => <strong className={styles.mono}>{node.id}</strong> },
    { id: "status", header: translate("fields.status", {}, "infrastructure"), width: "130px", render: (node) => <StatusBadge value={node.status} label={statusLabel(node.status)} /> },
    { id: "cpu", header: translate("fields.cpu", {}, "infrastructure"), width: "120px", render: (node) => formatNumber(node.cpu_cores) },
    { id: "memory", header: translate("fields.memory", {}, "infrastructure"), width: "150px", render: (node) => `${formatNumber(node.memory_mb)} MB` },
    { id: "gpu", header: translate("fields.gpu", {}, "infrastructure"), width: "120px", render: (node) => formatNumber(node.gpu_count ?? 0) },
    { id: "provider", header: translate("fields.provider", {}, "infrastructure"), width: "120px", render: (node) => node.provider_type },
  ];
}

function profileColumns(): DataTableColumn<RuntimeProfile>[] {
  return [
    { id: "profile", header: translate("fields.profile", {}, "infrastructure"), width: "minmax(220px, 1.4fr)", render: (profile) => <span className={styles.identity}><strong>{profile.id}</strong><small>{profile.revision}</small></span> },
    { id: "status", header: translate("fields.status", {}, "infrastructure"), width: "130px", render: (profile) => <StatusBadge value={profile.status} label={statusLabel(profile.status)} /> },
    { id: "mode", header: translate("fields.mode", {}, "infrastructure"), width: "120px", render: (profile) => translate(`modes.${profile.runtime_mode.toLowerCase()}`, {}, "infrastructure") },
    { id: "provider", header: translate("fields.provider", {}, "infrastructure"), width: "120px", render: (profile) => profile.provider_type },
    { id: "capabilities", header: translate("fields.capabilities", {}, "infrastructure"), width: "minmax(260px, 1.6fr)", render: (profile) => profile.capabilities?.length ? <span className={styles.capabilities}>{profile.capabilities.map((capability) => <span key={capability}>{capability}</span>)}</span> : "-" },
  ];
}

function statusLabel(status: string) {
  return translate(`status.${status.toLowerCase()}`, {}, "infrastructure");
}
