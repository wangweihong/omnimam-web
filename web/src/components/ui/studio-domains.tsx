import { useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  ArrowRight,
  ArrowUp,
  Archive,
  Bot,
  Boxes,
  Braces,
  CirclePlay,
  Code2,
  ExternalLink,
  LoaderCircle,
  MessageSquare,
  PackageCheck,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  ServerCog,
  Square,
  Sparkles,
  Workflow,
  Wrench,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastViewport";
import {
  cancel_agent_invocation,
  close_agent_session,
  create_agent,
  create_agent_invocation,
  create_agent_session,
  delete_agent,
  disable_agent,
  enable_agent,
  get_agent,
  get_agent_runtime,
  get_agent_session,
  list_agent_invocations,
  list_agent_runtime_providers,
  list_agent_sessions,
  list_agents,
  rebuild_agent_runtime,
  reconcile_agent_runtime_provider,
  start_agent_runtime,
  suspend_agent,
  suspend_agent_runtime,
  type Agent,
  type AgentInvocation,
  type AgentSession,
  type ErrorResponse as AgentErrorResponse,
  type RuntimeProvider,
} from "@/shared/api/generated/agent-client";
import {
  archive_studio_application,
  cancel_studio_build,
  create_studio_application,
  create_studio_source_snapshot,
  get_studio_application,
  get_studio_application_workspace,
  get_studio_preview_runtime,
  list_studio_applications,
  list_studio_application_versions,
  list_studio_builds,
  list_studio_releases,
  run_studio_preview_check,
  update_studio_application,
  type ErrorResponse as AppStudioErrorResponse,
  type StudioApplication,
  type StudioBuild,
  type StudioRelease,
  type StudioWorkspace,
} from "@/shared/api/generated/appstudio-client";
import { formatDateTime, formatNumber, getLocalizedErrorMessage, getStatusLabel, translate } from "@/i18n";
import { queryKeys } from "@/shared/query-keys";
import { Button } from "./button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "./card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { DomainActions, DomainPage, DomainSummary, RecentContent, SubmoduleGrid } from "./domain-page";
import { DomainHero } from "./domain-hero";
import { Input } from "./input";
import { Label } from "./label";
import {
  DataTable,
  ListEmptyState,
  ListErrorState,
  ListFilterBar,
  ListPage,
  ListPagination,
  ListSearch,
  ListSelectFilter,
  ListToolbar,
  type DataTableColumn,
} from "./list-system";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "./select";
import { StatusBadge } from "./status-badge";
import { SubmoduleCard } from "./submodule-card";
import { Textarea } from "./textarea";
import { WorkItem } from "./work-item";
import styles from "./studio-domains.module.css";

export interface StudioDomainPermissions {
  canReadAgents: boolean;
  canManageAgents: boolean;
  canInvokeAgents: boolean;
  canOperateAgentRuntime: boolean;
  canReadAgentWorkspaces: boolean;
  canAdminRuntimeProviders: boolean;
  canReadStudioApplications: boolean;
  canManageStudioApplications: boolean;
  canReadStudioWorkspaces: boolean;
  canWriteStudioWorkspaces: boolean;
  canManageSnapshots: boolean;
  canManageBuilds: boolean;
  canOperatePreview: boolean;
  canManageReleases: boolean;
  canOperateAtomicTasks: boolean;
  canOperateTaskGroups: boolean;
}

type ConfirmTarget =
  | { kind: "disable-agent" | "enable-agent" | "suspend-agent" | "delete-agent"; agent: Agent }
  | { kind: "close-session"; session: AgentSession }
  | { kind: "cancel-invocation"; invocation: AgentInvocation }
  | { kind: "archive-application"; application: StudioApplication }
  | { kind: "cancel-build"; build: StudioBuild };

const agentFormSchema = z.object({
  name: z.string().trim().min(1, translate("validation.name", {}, "agent")),
  description: z.string().trim(),
  provider: z.enum(["hermes", "opencode"]),
  system_prompt: z.string(),
});

const sessionFormSchema = z.object({ title: z.string().trim() });
const invocationFormSchema = z.object({ content: z.string().trim().min(1, translate("validation.message", {}, "agent")) });
const quickCreateSchema = z.object({ requirement: z.string().trim().min(1, translate("validation.requirement", {}, "appstudio")) });
const appCreateSchema = z.object({ name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")), description: z.string().trim() });
const appEditSchema = z.object({ name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")), description: z.string().trim() });
const previewSchema = z.object({ checks: z.string().trim().min(1, translate("validation.checks", {}, "appstudio")) });

export function InfrastructureOverview({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const providerQuery = useQuery({
    queryKey: queryKeys.agents.providers({ overview: true }),
    enabled: permissions.canAdminRuntimeProviders,
    queryFn: async () => unwrapAgent(await list_agent_runtime_providers({ page_num: 0, page_size: 100 })),
  });
  const agentQuery = useQuery({
    queryKey: queryKeys.agents.list({ infrastructure: true }),
    enabled: permissions.canReadAgents,
    queryFn: async () => unwrapAgent(await list_agents({ page_num: 0, page_size: 100 })),
  });
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.applications({ infrastructure: true }),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications({ page_num: 0, page_size: 100 })),
  });
  const reconcile = useMutation({
    mutationFn: async ({ provider, repair }: { provider: RuntimeProvider; repair: boolean }) => unwrapAgent(await reconcile_agent_runtime_provider(
      { runtime_provider_id: provider.id },
      { idempotency_key: createIdempotencyKey(), repair },
    )),
    onSuccess: (result) => {
      toast.success(translate("toast.submitted", {}, "infrastructure"), undefined, permissions.canOperateAtomicTasks ? {
        action: { label: translate("actions.viewTask", {}, "infrastructure"), onClick: () => navigate(`/task-center/atomic/${encodeURIComponent(result.atomic_task_id)}`) },
      } : undefined);
      void queryClient.invalidateQueries({ queryKey: ["agent-runtime-providers"] });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "infrastructure"), error),
  });
  const providers = providerQuery.data?.items ?? [];
  const agents = agentQuery.data?.items ?? [];
  const activeAgentRuntimes = agents.filter((agent) => agent.current_runtime && agent.current_runtime.state !== "DELETED").length;
  const unavailableProviders = providers.filter((provider) => provider.status === "UNAVAILABLE" || provider.status === "DEGRADED").length;
  const error = providerQuery.error ?? agentQuery.error ?? applicationQuery.error;

  return (
    <DomainPage
      tone="system"
      hero={<DomainHero
        eyebrow={translate("hero.eyebrow", {}, "infrastructure")}
        title={translate("hero.title", {}, "infrastructure")}
        description={translate("hero.description", {}, "infrastructure")}
        metrics={[
          { label: translate("metrics.providers", {}, "infrastructure"), value: permissions.canAdminRuntimeProviders ? formatNumber(providerQuery.data?.total) : "-" },
          { label: translate("metrics.agents", {}, "infrastructure"), value: permissions.canReadAgents ? formatNumber(activeAgentRuntimes) : "-" },
          { label: translate("metrics.studio", {}, "infrastructure"), value: "-" },
          { label: translate("metrics.alerts", {}, "infrastructure"), value: permissions.canAdminRuntimeProviders ? formatNumber(unavailableProviders) : "-" },
        ]}
      />}
      submodules={<SubmoduleGrid title={translate("sections.capabilities", {}, "infrastructure")} description={translate("sections.capabilitiesDesc", {}, "infrastructure")}>
        <SubmoduleCard icon={<ServerCog />} title={translate("capabilities.providers", {}, "infrastructure")} description={translate("capabilities.providersDesc", {}, "infrastructure")} onClick={() => navigate("/studio/infrastructure")} />
        <SubmoduleCard icon={<Bot />} title={translate("capabilities.agents", {}, "infrastructure")} description={translate("capabilities.agentsDesc", {}, "infrastructure")} onClick={() => navigate("/studio/agents")} />
        <SubmoduleCard icon={<Boxes />} title={translate("capabilities.appstudio", {}, "infrastructure")} description={translate("capabilities.appstudioDesc", {}, "infrastructure")} onClick={() => navigate("/studio/appstudio")} />
        <SubmoduleCard icon={<Workflow />} title={translate("capabilities.tasks", {}, "infrastructure")} description={translate("capabilities.tasksDesc", {}, "infrastructure")} onClick={() => navigate("/task-center")} />
      </SubmoduleGrid>}
      summary={<DomainSummary title={translate("sections.summary", {}, "infrastructure")} description={translate("sections.summaryDesc", {}, "infrastructure")} items={[
        { label: translate("summary.active", {}, "infrastructure"), value: countProviders(providers, "ACTIVE") },
        { label: translate("summary.degraded", {}, "infrastructure"), value: countProviders(providers, "DEGRADED") },
        { label: translate("summary.unavailable", {}, "infrastructure"), value: countProviders(providers, "UNAVAILABLE") },
        { label: translate("summary.disabled", {}, "infrastructure"), value: countProviders(providers, "DISABLED") },
      ]} />}
      recent={<RecentContent
        title={translate("sections.recent", {}, "infrastructure")}
        description={translate("sections.recentDesc", {}, "infrastructure")}
        action={permissions.canAdminRuntimeProviders ? <Button variant="ghost" type="button" onClick={() => void providerQuery.refetch()}><RefreshCw />{translate("actions.refresh", {}, "infrastructure")}</Button> : null}
        state={!permissions.canAdminRuntimeProviders ? translate("restricted", {}, "infrastructure") : providerQuery.isLoading ? translate("states.loading") : error ? getLocalizedErrorMessage(error) : providers.length ? undefined : translate("empty", {}, "infrastructure")}
      >
        {providers.map((provider) => <WorkItem
          key={provider.id}
          thumbnail={provider.provider_type === "docker" ? "D" : "K"}
          tone={provider.status === "ACTIVE" ? "green" : provider.status === "DEGRADED" ? "orange" : "neutral"}
          title={provider.name}
          meta={`${provider.provider_type} · ${getStatusLabel(provider.status)} · ${formatDateTime(provider.last_health_check_at)}`}
          trailing={<div className={styles.inlineActions}>
            <Button size="table" variant="ghost" type="button" disabled={reconcile.isPending} onClick={() => reconcile.mutate({ provider, repair: false })}>{translate("actions.reconcile", {}, "infrastructure")}</Button>
            <Button size="table" variant="outline" type="button" disabled={reconcile.isPending} onClick={() => reconcile.mutate({ provider, repair: true })}><Wrench />{translate("actions.repair", {}, "infrastructure")}</Button>
          </div>}
        />)}
      </RecentContent>}
    />
  );
}

export function AgentOverview({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [kind, setKind] = useState("");
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const listParams = { page_num: page, page_size: pageSize, keyword: submittedKeyword || undefined, kinds: kind || undefined, statuses: status || undefined, sort_field: "updated_at", sort_order: "desc" as const };
  const agentQuery = useQuery({
    queryKey: queryKeys.agents.list(listParams),
    enabled: permissions.canReadAgents,
    queryFn: async () => unwrapAgent(await list_agents(listParams)),
  });
  const providerQuery = useQuery({
    queryKey: queryKeys.agents.providers({ agentOverview: true }),
    enabled: permissions.canAdminRuntimeProviders,
    queryFn: async () => unwrapAgent(await list_agent_runtime_providers({ page_num: 0, page_size: 100 })),
  });
  const agents = agentQuery.data?.items ?? [];
  const statusCount = (value: Agent["status"]) => agents.filter((agent) => agent.status === value).length;

  return (
    <section className={`${styles.root} ${styles.agents}`}>
      <DomainHero
        eyebrow={translate("hero.eyebrow", {}, "agent")}
        title={translate("hero.title", {}, "agent")}
        description={translate("hero.description", {}, "agent")}
        actions={<DomainActions>{permissions.canManageAgents ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{translate("actions.create", {}, "agent")}</Button> : null}</DomainActions>}
        metrics={[
          { label: translate("metrics.agents", {}, "agent"), value: formatNumber(agentQuery.data?.total) },
          { label: translate("metrics.running", {}, "agent"), value: formatNumber(statusCount("RUNNING")) },
          { label: translate("metrics.suspended", {}, "agent"), value: formatNumber(statusCount("SUSPENDED")) },
          { label: translate("metrics.providers", {}, "agent"), value: permissions.canAdminRuntimeProviders ? formatNumber(providerQuery.data?.total) : "-" },
        ]}
      />
      <ListPage
        className={styles.cardList}
        aria-label={translate("sections.recent", {}, "agent")}
        toolbar={<ListToolbar
          search={<ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={() => { setSubmittedKeyword(keyword.trim()); setPage(0); }} placeholder={translate("actions.search")} aria-label={translate("actions.search")} />}
          filters={<ListFilterBar>
            <ListSelectFilter label={translate("fields.kind", {}, "agent")} value={kind || "__all"} onValueChange={(value) => { setKind(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("states.all")], ["platform", translate("kinds.platform", {}, "agent")], ["coding", translate("kinds.coding", {}, "agent")]]} />
            <ListSelectFilter label={translate("fields.status", {}, "agent")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("states.all")], ["READY", getStatusLabel("READY")], ["RUNNING", getStatusLabel("RUNNING")], ["IDLE", getStatusLabel("IDLE")], ["SUSPENDED", getStatusLabel("SUSPENDED")], ["ERROR", getStatusLabel("ERROR")], ["DISABLED", getStatusLabel("DISABLED")]]} />
          </ListFilterBar>}
          utilityActions={<Button variant="outline" size="icon" type="button" aria-label={translate("actions.refresh", {}, "agent")} title={translate("actions.refresh", {}, "agent")} disabled={agentQuery.isFetching} onClick={() => void agentQuery.refetch()}><RefreshCw className={agentQuery.isFetching ? "animate-spin" : ""} /></Button>}
          primaryActions={permissions.canManageAgents ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{translate("actions.create", {}, "agent")}</Button> : undefined}
        />}
        pagination={<ListPagination pagination={{ page, pageSize, total: agentQuery.data?.total ?? 0 }} itemCount={agents.length} loading={agentQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
      >
        {agentQuery.isLoading ? <div className={styles.listState}><LoaderCircle className="animate-spin" />{translate("loading", {}, "agent")}</div> : agentQuery.error ? <ListErrorState message={getLocalizedErrorMessage(agentQuery.error)} onRetry={() => void agentQuery.refetch()} /> : agents.length ? (
          <div className={styles.cardGrid}>
            {agents.map((agent) => <button className={styles.resourceCard} type="button" key={agent.id} onClick={() => navigate(`/studio/agents/${encodeURIComponent(agent.id)}`)}>
              <span className={styles.resourceIcon}>{agent.kind === "coding" ? <Code2 /> : <Bot />}</span>
              <StatusBadge value={agent.status} />
              <strong>{agent.name}</strong>
              <p>{agent.description || `${translate(`kinds.${agent.kind}`, {}, "agent")} · ${translate(`providers.${agent.provider}`, {}, "agent")}`}</p>
              <div className={styles.tagRow}><span>{translate(`kinds.${agent.kind}`, {}, "agent")}</span><span>{translate(`providers.${agent.provider}`, {}, "agent")}</span><span>{agent.workspace.name}</span></div>
              <small>{formatDateTime(agent.last_active_at || agent.updated_at)}</small>
            </button>)}
          </div>
        ) : <ListEmptyState title={translate("empty", {}, "agent")} />}
      </ListPage>
      <AgentFormDialog open={createOpen} onOpenChange={setCreateOpen} onSaved={(agent) => { setCreateOpen(false); void agentQuery.refetch(); navigate(`/studio/agents/${encodeURIComponent(agent.id)}`); }} />
    </section>
  );
}

export function AgentDetailPage({ permissions }: { permissions: StudioDomainPermissions }) {
  const { agentId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [sessionOpen, setSessionOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const agentQuery = useQuery({
    queryKey: queryKeys.agents.detail(agentId),
    enabled: Boolean(agentId),
    queryFn: async () => unwrapAgent(await get_agent({ agent_id: agentId })),
  });
  const sessionQuery = useQuery({
    queryKey: queryKeys.agents.sessions(agentId, { detail: true }),
    enabled: Boolean(agentId) && permissions.canInvokeAgents,
    queryFn: async () => unwrapAgent(await list_agent_sessions({ agent_id: agentId, page_num: 0, page_size: 100, sort_field: "updated_at", sort_order: "desc" })),
  });
  const runtimeQuery = useQuery({
    queryKey: queryKeys.agents.runtime(agentId),
    enabled: Boolean(agentId) && permissions.canOperateAgentRuntime,
    queryFn: async () => unwrapAgent(await get_agent_runtime({ agent_id: agentId })),
  });
  const runtimeAction = useMutation({
    mutationFn: async (kind: "start" | "suspend" | "rebuild") => {
      if (kind === "start") return unwrapAgent(await start_agent_runtime({ agent_id: agentId }, { idempotency_key: createIdempotencyKey() }));
      if (kind === "rebuild") return unwrapAgent(await rebuild_agent_runtime({ agent_id: agentId }, { idempotency_key: createIdempotencyKey() }));
      return unwrapAgent(await suspend_agent_runtime({ agent_id: agentId }));
    },
    onSuccess: (_, kind) => {
      toast.success(translate(kind === "start" ? "toast.runtimeStarted" : kind === "rebuild" ? "toast.runtimeRebuilt" : "toast.runtimeSuspended", {}, "agent"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.agents.runtime(agentId) });
      void queryClient.invalidateQueries({ queryKey: queryKeys.agents.detail(agentId) });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "agent"), error),
  });
  const agent = agentQuery.data;
  const runtime = runtimeQuery.data?.data ?? null;
  const sessions = sessionQuery.data?.items ?? [];

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "disable-agent") await disable_agent({ agent_id: confirm.agent.id });
      if (confirm.kind === "enable-agent") await enable_agent({ agent_id: confirm.agent.id });
      if (confirm.kind === "suspend-agent") await suspend_agent({ agent_id: confirm.agent.id });
      if (confirm.kind === "delete-agent") {
        await delete_agent({ agent_id: confirm.agent.id });
        navigate("/studio/agents");
        return;
      }
      setConfirm(null);
      toast.success(translate("toast.actionDone", {}, "agent"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.agents.detail(agentId) });
    } catch (error) {
      toast.error(translate("loadFailed", {}, "agent"), error);
    }
  }

  if (agentQuery.isLoading) return <div className={styles.pageState}><LoaderCircle className="animate-spin" />{translate("states.loading")}</div>;
  if (agentQuery.error || !agent) return <ListErrorState message={agentQuery.error ? getLocalizedErrorMessage(agentQuery.error) : translate("detailNotFound", {}, "agent")} onRetry={() => void agentQuery.refetch()} />;

  return (
    <section className={`${styles.root} ${styles.agents}`}>
      <DomainHero
        eyebrow={`${translate(`kinds.${agent.kind}`, {}, "agent")} · ${translate(`providers.${agent.provider}`, {}, "agent")}`}
        title={agent.name}
        description={agent.description || translate("hero.description", {}, "agent")}
        metrics={[
          { label: translate("fields.status", {}, "agent"), value: getStatusLabel(agent.status) },
          { label: translate("fields.workspaceType", {}, "agent"), value: agent.workspace_type },
          { label: translate("fields.workspace", {}, "agent"), value: agent.workspace.name },
          { label: translate("metrics.running", {}, "agent"), value: runtime ? getStatusLabel(runtime.state) : "-" },
        ]}
        actions={<DomainActions>
          {permissions.canInvokeAgents && !agent.disabled ? <Button type="button" onClick={() => setSessionOpen(true)}><MessageSquare />{translate("actions.newSession", {}, "agent")}</Button> : null}
          {permissions.canManageAgents ? <>
            <Button variant="outline" type="button" onClick={() => setConfirm({ kind: agent.disabled ? "enable-agent" : "disable-agent", agent })}>{translate(agent.disabled ? "actions.enable" : "actions.disable", {}, "agent")}</Button>
            <Button variant="outline" type="button" onClick={() => setConfirm({ kind: "suspend-agent", agent })}>{translate("actions.suspendRuntime", {}, "agent")}</Button>
          </> : null}
        </DomainActions>}
      />
      <div className={styles.detailColumns}>
        <Card>
          <CardHeader><CardTitle>{translate("sections.runtime", {}, "agent")}</CardTitle><CardDescription>{translate("sections.runtimeDesc", {}, "agent")}</CardDescription></CardHeader>
          <CardContent className={styles.detailList}>
            <Detail label={translate("fields.status", {}, "agent")} value={<StatusBadge value={runtime?.state ?? agent.current_runtime?.state ?? "SUSPENDED"} />} />
            <Detail label={translate("fields.runtimeProvider", {}, "agent")} value={runtime?.runtime_provider.name ?? agent.preferred_runtime_provider?.name ?? "-"} />
            <Detail label={translate("fields.provider", {}, "agent")} value={translate(`providers.${agent.provider}`, {}, "agent")} />
            <Detail label={translate("fields.lastActive", {}, "agent")} value={formatDateTime(agent.last_active_at)} />
          </CardContent>
          {permissions.canOperateAgentRuntime ? <div className={styles.cardActions}>
            {!runtime || runtime.state === "SUSPENDED" || runtime.state === "FAILED" ? <Button size="table" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("start")}><CirclePlay />{translate("actions.startRuntime", {}, "agent")}</Button> : null}
            {runtime && runtime.state === "RUNNING" ? <Button size="table" variant="outline" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("suspend")}><Square />{translate("actions.suspendRuntime", {}, "agent")}</Button> : null}
            <Button size="table" variant="outline" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("rebuild")}><RotateCcw />{translate("actions.rebuildRuntime", {}, "agent")}</Button>
          </div> : null}
        </Card>
        <Card>
          <CardHeader><CardTitle>{translate("fields.workspace", {}, "agent")}</CardTitle><CardDescription>{agent.workspace.name}</CardDescription></CardHeader>
          <CardContent className={styles.detailList}>
            <Detail label={translate("fields.workspaceType", {}, "agent")} value={agent.workspace.workspace_type} />
            <Detail label={translate("fields.status", {}, "agent")} value={<StatusBadge value={agent.workspace.status} />} />
            <Detail label={translate("fields.createdAt", {}, "agent")} value={formatDateTime(agent.created_at)} />
            <Detail label={translate("fields.systemPrompt", {}, "agent")} value={agent.system_prompt || "-"} />
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <div><CardTitle>{translate("sections.sessions", {}, "agent")}</CardTitle><CardDescription>{translate("sections.sessionsDesc", {}, "agent")}</CardDescription></div>
          {permissions.canInvokeAgents ? <CardAction><Button size="table" type="button" onClick={() => setSessionOpen(true)}><Plus />{translate("actions.newSession", {}, "agent")}</Button></CardAction> : null}
        </CardHeader>
        <CardContent className={styles.tableContent}>
          <DataTable
            aria-label={translate("sections.sessions", {}, "agent")}
            rows={sessions}
            columns={agentSessionColumns()}
            getRowId={(session) => session.id}
            loading={sessionQuery.isLoading}
            errorState={sessionQuery.error ? <ListErrorState message={getLocalizedErrorMessage(sessionQuery.error)} onRetry={() => void sessionQuery.refetch()} /> : undefined}
            emptyState={<ListEmptyState title={translate("states.noData")} />}
            onRowClick={(session) => navigate(`/studio/agents/${encodeURIComponent(agent.id)}/sessions/${encodeURIComponent(session.id)}`)}
            minWidth={820}
          />
        </CardContent>
      </Card>
      {permissions.canManageAgents ? <div className={styles.dangerActions}><Button variant="danger" type="button" onClick={() => setConfirm({ kind: "delete-agent", agent })}>{translate("actions.delete", {}, "agent")}</Button></div> : null}
      <SessionFormDialog agent={agent} open={sessionOpen} onOpenChange={setSessionOpen} onSaved={(session) => { setSessionOpen(false); void sessionQuery.refetch(); navigate(`/studio/agents/${encodeURIComponent(agent.id)}/sessions/${encodeURIComponent(session.id)}`); }} />
      {confirm ? <ConfirmDialog title={confirmTitle(confirm)} description={confirmDescription(confirm)} tone={confirm.kind === "delete-agent" ? "danger" : "default"} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
    </section>
  );
}

export function AgentSessionPage({ permissions }: { permissions: StudioDomainPermissions }) {
  const { sessionId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const sessionQuery = useQuery({
    queryKey: queryKeys.agents.session(sessionId),
    enabled: Boolean(sessionId),
    queryFn: async () => unwrapAgent(await get_agent_session({ session_id: sessionId })),
  });
  const invocationQuery = useQuery({
    queryKey: queryKeys.agents.invocations(sessionId, { page_num: 0, page_size: 100 }),
    enabled: Boolean(sessionId),
    queryFn: async () => unwrapAgent(await list_agent_invocations({ session_id: sessionId, page_num: 0, page_size: 100, sort_field: "created_at", sort_order: "desc" })),
  });
  const form = useForm<z.infer<typeof invocationFormSchema>>({ resolver: zodResolver(invocationFormSchema), defaultValues: { content: "" } });
  const sendInvocation = useMutation({
    mutationFn: async (values: z.infer<typeof invocationFormSchema>) => unwrapAgent(await create_agent_invocation({ session_id: sessionId }, { content: values.content, idempotency_key: createIdempotencyKey() })),
    onSuccess: () => {
      form.reset();
      toast.success(translate("toast.messageSent", {}, "agent"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.agents.invocations(sessionId, { page_num: 0, page_size: 100 }) });
      void invocationQuery.refetch();
      void sessionQuery.refetch();
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "agent"), error),
  });
  const session = sessionQuery.data;
  const invocations = invocationQuery.data?.items ?? [];

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "close-session") await close_agent_session({ session_id: confirm.session.id });
      if (confirm.kind === "cancel-invocation") await cancel_agent_invocation({ invocation_id: confirm.invocation.id });
      setConfirm(null);
      toast.success(translate("toast.actionDone", {}, "agent"));
      void sessionQuery.refetch();
      void invocationQuery.refetch();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "agent"), error);
    }
  }

  if (sessionQuery.isLoading) return <div className={styles.pageState}><LoaderCircle className="animate-spin" />{translate("states.loading")}</div>;
  if (sessionQuery.error || !session) return <ListErrorState message={sessionQuery.error ? getLocalizedErrorMessage(sessionQuery.error) : translate("sessionNotFound", {}, "agent")} onRetry={() => void sessionQuery.refetch()} />;

  return (
    <section className={`${styles.root} ${styles.agents}`}>
      <DomainHero
        eyebrow={`${session.agent.name} · ${getStatusLabel(session.status)}`}
        title={session.title || session.name}
        description={session.summary || translate("sections.sessionsDesc", {}, "agent")}
        metrics={[
          { label: translate("fields.status", {}, "agent"), value: getStatusLabel(session.status) },
          { label: translate("metrics.running", {}, "agent"), value: formatNumber(invocationQuery.data?.total) },
          { label: translate("fields.lastActive", {}, "agent"), value: formatDateTime(session.last_message_at) },
          { label: translate("fields.workspace", {}, "agent"), value: session.agent.name },
        ]}
        actions={<DomainActions>
          <Button variant="outline" type="button" onClick={() => navigate(`/studio/agents/${encodeURIComponent(session.agent_id)}`)}><Bot />{session.agent.name}</Button>
          {permissions.canInvokeAgents && session.status !== "CLOSED" ? <Button variant="outline" type="button" onClick={() => setConfirm({ kind: "close-session", session })}>{translate("actions.closeSession", {}, "agent")}</Button> : null}
        </DomainActions>}
      />
      {permissions.canInvokeAgents && session.status !== "CLOSED" ? <Card>
        <CardHeader><CardTitle>{translate("fields.message", {}, "agent")}</CardTitle></CardHeader>
        <CardContent>
          <form className={styles.composer} onSubmit={form.handleSubmit((values) => sendInvocation.mutate(values))}>
            <Textarea aria-invalid={Boolean(form.formState.errors.content)} {...form.register("content")} />
            {form.formState.errors.content ? <span className={styles.fieldError}>{form.formState.errors.content.message}</span> : null}
            <Button type="submit" disabled={sendInvocation.isPending}>{sendInvocation.isPending ? <LoaderCircle className="animate-spin" /> : <Send />}{translate("actions.send", {}, "agent")}</Button>
          </form>
        </CardContent>
      </Card> : null}
      <Card>
        <CardHeader><CardTitle>Invocation</CardTitle><CardDescription>{translate("sections.sessionsDesc", {}, "agent")}</CardDescription></CardHeader>
        <CardContent className={styles.tableContent}>
          <DataTable
            aria-label="Invocation"
            rows={invocations}
            columns={agentInvocationColumns(permissions, setConfirm)}
            getRowId={(invocation) => invocation.id}
            loading={invocationQuery.isLoading}
            errorState={invocationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(invocationQuery.error)} onRetry={() => void invocationQuery.refetch()} /> : undefined}
            emptyState={<ListEmptyState title={translate("states.noData")} />}
            minWidth={920}
          />
        </CardContent>
      </Card>
      {confirm ? <ConfirmDialog title={confirmTitle(confirm)} description={confirmDescription(confirm)} tone="default" onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
    </section>
  );
}

export function AppStudioOverview({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [suggestionOffset, setSuggestionOffset] = useState(0);
  const quickForm = useForm<z.infer<typeof quickCreateSchema>>({ resolver: zodResolver(quickCreateSchema), defaultValues: { requirement: "" } });
  const listParams = { page_num: page, page_size: pageSize, keyword: submittedKeyword || undefined, statuses: status || undefined, sort_field: "updated_at", sort_order: "desc" as const };
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.applications(listParams),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications(listParams)),
  });
  const applications = applicationQuery.data?.items ?? [];
  const recentApplications = applications.slice(0, 3);
  const suggestionKeys = ["imageTool", "contentDashboard", "reviewWorkspace", "eventWebsite", "dataViewer", "portfolio"];
  const visibleSuggestionKeys = Array.from({ length: 4 }, (_, index) => suggestionKeys[(suggestionOffset + index) % suggestionKeys.length]);
  const quickCreate = useMutation({
    mutationFn: async ({ requirement }: z.infer<typeof quickCreateSchema>) => {
      const description = requirement.trim();
      return unwrapAppStudio(await create_studio_application({ name: deriveApplicationName(description), description }));
    },
    onSuccess: (created) => {
      quickForm.reset();
      toast.success(translate("toast.created", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: ["appstudio", "applications"] });
      navigate(`/studio/appstudio/${encodeURIComponent(created.id)}`);
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });

  return (
    <section className={`${styles.root} ${styles.appstudio}`}>
      <div className={styles.quickCreateHero}>
        <div className={styles.quickCreateHeading}>
          <span><Sparkles />AppStudio</span>
          <h1>{translate("quickCreate.title", {}, "appstudio")}</h1>
        </div>
        {permissions.canManageStudioApplications ? <>
          <form className={styles.quickCreateForm} aria-label={translate("quickCreate.formLabel", {}, "appstudio")} onSubmit={quickForm.handleSubmit((values) => quickCreate.mutate(values))}>
            <Textarea
              className={styles.quickCreateInput}
              rows={4}
              placeholder={translate("quickCreate.placeholder", {}, "appstudio")}
              aria-invalid={Boolean(quickForm.formState.errors.requirement)}
              {...quickForm.register("requirement")}
            />
            <Button className={styles.quickCreateSubmit} size="icon-lg" type="submit" aria-label={translate("quickCreate.submit", {}, "appstudio")} title={translate("quickCreate.submit", {}, "appstudio")} disabled={quickCreate.isPending}>
              {quickCreate.isPending ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
            </Button>
            {quickForm.formState.errors.requirement ? <span className={styles.quickCreateError}>{quickForm.formState.errors.requirement.message}</span> : null}
          </form>
          <div className={styles.suggestionBar}>
            <div className={styles.suggestionActions}>
              {visibleSuggestionKeys.map((key) => <Button key={key} variant="outline" size="sm" type="button" onClick={() => quickForm.setValue("requirement", translate(`quickCreate.suggestions.${key}`, {}, "appstudio"), { shouldValidate: true })}>{translate(`quickCreate.suggestions.${key}`, {}, "appstudio")}</Button>)}
            </div>
            <Button variant="ghost" size="sm" type="button" onClick={() => setSuggestionOffset((offset) => (offset + 4) % suggestionKeys.length)}><RefreshCw />{translate("quickCreate.refreshSuggestions", {}, "appstudio")}</Button>
          </div>
        </> : null}
      </div>

      <div className={styles.recentSection}>
        <div className={styles.sectionHeading}>
          <h2>{translate("sections.recent", {}, "appstudio")}</h2>
          <Button variant="ghost" size="sm" type="button" aria-expanded={showAll} onClick={() => setShowAll((value) => !value)}>{translate(showAll ? "quickCreate.showRecent" : "quickCreate.showAll", {}, "appstudio")}<ArrowRight /></Button>
        </div>
        {!showAll ? applicationQuery.isLoading ? <div className={styles.listState}><LoaderCircle className="animate-spin" />{translate("loading", {}, "appstudio")}</div> : applicationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(applicationQuery.error)} onRetry={() => void applicationQuery.refetch()} /> : recentApplications.length ? (
          <div className={`${styles.cardGrid} ${styles.recentGrid}`}>
            {recentApplications.map((application) => <ApplicationProjectCard key={application.id} application={application} onOpen={() => navigate(`/studio/appstudio/${encodeURIComponent(application.id)}`)} />)}
          </div>
        ) : <ListEmptyState title={translate("empty", {}, "appstudio")} /> : null}
      </div>

      {showAll ? <ListPage
        className={styles.cardList}
        aria-label={translate("sections.recent", {}, "appstudio")}
        toolbar={<ListToolbar
          search={<ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={() => { setSubmittedKeyword(keyword.trim()); setPage(0); }} placeholder={translate("actions.search")} aria-label={translate("actions.search")} />}
          filters={<ListFilterBar><ListSelectFilter label={translate("fields.status", {}, "appstudio")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("states.all")], ["CREATING", getStatusLabel("CREATING")], ["READY", getStatusLabel("READY")], ["ERROR", getStatusLabel("ERROR")], ["ARCHIVED", getStatusLabel("ARCHIVED")]]} /></ListFilterBar>}
          utilityActions={<Button variant="outline" size="icon" type="button" aria-label={translate("actions.refresh", {}, "appstudio")} title={translate("actions.refresh", {}, "appstudio")} disabled={applicationQuery.isFetching} onClick={() => void applicationQuery.refetch()}><RefreshCw className={applicationQuery.isFetching ? "animate-spin" : ""} /></Button>}
          primaryActions={permissions.canManageStudioApplications ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{translate("actions.create")}</Button> : null}
        />}
        pagination={<ListPagination pagination={{ page, pageSize, total: applicationQuery.data?.total ?? 0 }} itemCount={applications.length} loading={applicationQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
      >
        {applicationQuery.isLoading ? <div className={styles.listState}><LoaderCircle className="animate-spin" />{translate("loading", {}, "appstudio")}</div> : applicationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(applicationQuery.error)} onRetry={() => void applicationQuery.refetch()} /> : applications.length ? (
          <div className={styles.cardGrid}>
            {applications.map((application) => <ApplicationProjectCard key={application.id} application={application} onOpen={() => navigate(`/studio/appstudio/${encodeURIComponent(application.id)}`)} />)}
          </div>
        ) : <ListEmptyState title={translate("empty", {}, "appstudio")} />}
      </ListPage> : null}
      <AppCreateDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        onCreated={(created) => {
          void queryClient.invalidateQueries({ queryKey: ["appstudio", "applications"] });
          navigate(`/studio/appstudio/${encodeURIComponent(created.id)}`);
        }}
      />
    </section>
  );
}

function ApplicationProjectCard({ application, onOpen }: { application: StudioApplication; onOpen: () => void }) {
  return <button className={styles.resourceCard} type="button" onClick={onOpen}>
    <span className={styles.resourceIcon}><Braces /></span>
    <StatusBadge value={application.status} />
    <strong>{application.name}</strong>
    <p>{application.description || "-"}</p>
    <small>{translate("fields.updatedAt", {}, "appstudio")}: {formatDateTime(application.updated_at)}</small>
  </button>;
}

export function AppStudioDetailPage({ permissions }: { permissions: StudioDomainPermissions }) {
  const { studioApplicationId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [editOpen, setEditOpen] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.application(studioApplicationId),
    enabled: Boolean(studioApplicationId),
    queryFn: async () => unwrapAppStudio(await get_studio_application({ studio_application_id: studioApplicationId })),
  });
  const projectListQuery = useQuery({
    queryKey: queryKeys.appStudio.applications({ projectRail: true }),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications({ page_num: 0, page_size: 20, sort_field: "updated_at", sort_order: "desc" })),
  });
  const workspaceQuery = useQuery({
    queryKey: queryKeys.appStudio.workspaces(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canReadStudioWorkspaces,
    queryFn: async () => unwrapAppStudio(await get_studio_application_workspace({ studio_application_id: studioApplicationId })),
  });
  const codingAgentQuery = useQuery({
    queryKey: queryKeys.agents.list({ appStudioWorkspace: applicationQuery.data?.workspace_id }),
    enabled: Boolean(applicationQuery.data?.workspace_id) && permissions.canReadAgents,
    queryFn: async () => unwrapAgent(await list_agents({ page_num: 0, page_size: 100, kinds: "coding", sort_field: "updated_at", sort_order: "desc" })),
  });
  const codingAgent = codingAgentQuery.data?.items.find((agent) => agent.workspace_type === "studio" && agent.workspace_id === applicationQuery.data?.workspace_id);
  const sessionQuery = useQuery({
    queryKey: queryKeys.agents.sessions(codingAgent?.id ?? "", { appStudio: studioApplicationId }),
    enabled: Boolean(codingAgent?.id) && permissions.canInvokeAgents,
    queryFn: async () => unwrapAgent(await list_agent_sessions({ agent_id: codingAgent?.id ?? "", page_num: 0, page_size: 20, sort_field: "updated_at", sort_order: "desc" })),
  });
  const session = sessionQuery.data?.items[0];
  const invocationQuery = useQuery({
    queryKey: queryKeys.agents.invocations(session?.id ?? "", { appStudio: studioApplicationId }),
    enabled: Boolean(session?.id) && permissions.canInvokeAgents,
    queryFn: async () => unwrapAgent(await list_agent_invocations({ session_id: session?.id ?? "", page_num: 0, page_size: 100, sort_field: "created_at", sort_order: "asc" })),
  });
  const instructionForm = useForm<z.infer<typeof invocationFormSchema>>({ resolver: zodResolver(invocationFormSchema), defaultValues: { content: "" } });
  const sendInstruction = useMutation({
    mutationFn: async (values: z.infer<typeof invocationFormSchema>) => {
      if (!codingAgent) throw new Error(translate("conversation.agentPreparing", {}, "appstudio"));
      const activeSession = session ?? unwrapAgent(await create_agent_session(
        { agent_id: codingAgent.id },
        { title: applicationQuery.data?.name, idempotency_key: createIdempotencyKey() },
      ));
      const invocation = unwrapAgent(await create_agent_invocation(
        { session_id: activeSession.id },
        { content: values.content, idempotency_key: createIdempotencyKey() },
      ));
      return { session: activeSession, invocation };
    },
    onSuccess: ({ session: activeSession }) => {
      instructionForm.reset();
      toast.success(translate("toast.messageSent", {}, "agent"));
      void queryClient.invalidateQueries({ queryKey: ["agents", codingAgent?.id, "sessions"] });
      void queryClient.invalidateQueries({ queryKey: ["agent-sessions", activeSession.id, "invocations"] });
      void sessionQuery.refetch();
      if (session?.id === activeSession.id) void invocationQuery.refetch();
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "agent"), error),
  });
  const buildQuery = useQuery({
    queryKey: queryKeys.appStudio.builds(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageBuilds,
    queryFn: async () => unwrapAppStudio(await list_studio_builds({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100, sort_field: "created_at", sort_order: "desc" })),
  });
  const releaseQuery = useQuery({
    queryKey: queryKeys.appStudio.releases(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageReleases,
    queryFn: async () => unwrapAppStudio(await list_studio_releases({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100, sort_field: "created_at", sort_order: "desc" })),
  });
  const versionQuery = useQuery({
    queryKey: queryKeys.appStudio.versions(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageSnapshots,
    queryFn: async () => unwrapAppStudio(await list_studio_application_versions({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const application = applicationQuery.data;
  const workspace = workspaceQuery.data;
  const previewQuery = useQuery({
    queryKey: queryKeys.appStudio.preview(workspace?.id ?? ""),
    enabled: Boolean(workspace?.id) && permissions.canOperatePreview,
    queryFn: async () => unwrapAppStudio(await get_studio_preview_runtime({ workspace_id: workspace?.id ?? "" })),
  });
  const builds = buildQuery.data?.items ?? [];
  const releases = releaseQuery.data?.items ?? [];
  const invocations = invocationQuery.data?.items ?? [];
  const conversationMessages = invocations.flatMap((invocation) => invocation.messages).sort((left, right) => left.created_at.localeCompare(right.created_at) || left.sequence_no - right.sequence_no);
  const preview = previewQuery.data?.data ?? null;
  const snapshot = useMutation({
    mutationFn: async () => {
      if (!workspace) throw new Error(translate("states.unavailable"));
      return unwrapAppStudio(await create_studio_source_snapshot({ workspace_id: workspace.id }, { workspace_revision: workspace.current_revision, idempotency_key: createIdempotencyKey() }));
    },
    onSuccess: () => {
      toast.success(translate("toast.snapshotCreated", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: ["appstudio", "workspaces", workspace?.id, "snapshots"] });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "archive-application") {
        await archive_studio_application({ studio_application_id: confirm.application.id });
        toast.success(translate("toast.archived", {}, "appstudio"));
        navigate("/studio/appstudio");
        return;
      }
      if (confirm.kind === "cancel-build") {
        await cancel_studio_build({ studio_build_id: confirm.build.id });
        toast.success(translate("toast.buildCancelled", {}, "appstudio"));
        void buildQuery.refetch();
      }
      setConfirm(null);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }

  if (applicationQuery.isLoading) return <div className={styles.pageState}><LoaderCircle className="animate-spin" />{translate("states.loading")}</div>;
  if (applicationQuery.error || !application) return <ListErrorState message={applicationQuery.error ? getLocalizedErrorMessage(applicationQuery.error) : translate("notFound", {}, "appstudio")} onRetry={() => void applicationQuery.refetch()} />;

  return (
    <section className={`${styles.root} ${styles.appstudio}`}>
      <div className={styles.appWorkspace}>
        <aside className={styles.projectRail} aria-label={translate("conversation.projects", {}, "appstudio")}>
          <Button variant="outline" type="button" onClick={() => navigate("/studio/appstudio")}><Plus />{translate("conversation.newProject", {}, "appstudio")}</Button>
          <span className={styles.projectRailLabel}>{translate("sections.recent", {}, "appstudio")}</span>
          <nav className={styles.projectRailList}>
            {(projectListQuery.data?.items ?? []).map((project) => <button className={project.id === application.id ? styles.projectRailItemActive : styles.projectRailItem} type="button" key={project.id} onClick={() => navigate(`/studio/appstudio/${encodeURIComponent(project.id)}`)}>{project.name}</button>)}
          </nav>
        </aside>
        <div className={styles.conversationWorkspace}>
          <header className={styles.conversationHeader}>
            <div><h1>{application.name}</h1><StatusBadge value={application.status} /></div>
            {permissions.canManageStudioApplications ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.edit", {}, "appstudio")} title={translate("actions.edit", {}, "appstudio")} onClick={() => setEditOpen(true)}><Pencil /></Button> : null}
          </header>
          <div className={styles.conversationFeed} aria-label={translate("conversation.messages", {}, "appstudio")}>
            {application.description ? <div className={styles.userMessage}><p>{application.description}</p></div> : null}
            {invocationQuery.isLoading ? <div className={styles.conversationState}><LoaderCircle className="animate-spin" />{translate("conversation.loading", {}, "appstudio")}</div> : null}
            {invocationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(invocationQuery.error)} onRetry={() => void invocationQuery.refetch()} /> : null}
            {conversationMessages.map((message) => message.role === "user" ? <div className={styles.userMessage} key={message.id}><p>{message.content}</p><small>{formatDateTime(message.created_at)}</small></div> : message.role === "assistant" ? <div className={styles.assistantMessage} key={message.id}><span><Sparkles />{translate("conversation.agent", {}, "appstudio")}</span><p>{message.content}</p><small>{formatDateTime(message.created_at)}</small></div> : <div className={styles.activityMessage} key={message.id}><Wrench /><span>{message.content}</span></div>)}
            {!conversationMessages.length && !invocationQuery.isLoading ? <div className={styles.assistantMessage}><span><Sparkles />{translate("conversation.agent", {}, "appstudio")}</span><p>{codingAgent ? translate("conversation.ready", {}, "appstudio") : translate("conversation.agentPreparing", {}, "appstudio")}</p></div> : null}
            {invocations.some((invocation) => ["QUEUED", "WAITING_RUNTIME", "RESTORING_CONTEXT", "RUNNING"].includes(invocation.status)) ? <div className={styles.activityMessage}><LoaderCircle className="animate-spin" /><span>{translate("conversation.working", {}, "appstudio")}</span></div> : null}
          </div>
          {permissions.canInvokeAgents ? <form className={styles.conversationComposer} onSubmit={instructionForm.handleSubmit((values) => sendInstruction.mutate(values))}>
            <Textarea rows={3} placeholder={codingAgent ? translate("conversation.placeholder", {}, "appstudio") : translate("conversation.agentPreparing", {}, "appstudio")} aria-invalid={Boolean(instructionForm.formState.errors.content)} disabled={!codingAgent || sendInstruction.isPending} {...instructionForm.register("content")} />
            <Button size="icon-lg" type="submit" aria-label={translate("conversation.send", {}, "appstudio")} title={translate("conversation.send", {}, "appstudio")} disabled={!codingAgent || sendInstruction.isPending}>{sendInstruction.isPending ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}</Button>
            {instructionForm.formState.errors.content ? <span className={styles.fieldError}>{instructionForm.formState.errors.content.message}</span> : null}
          </form> : null}
        </div>
      </div>
      <details className={styles.projectDetails}>
        <summary>{translate("conversation.projectDetails", {}, "appstudio")}</summary>
        <div className={styles.projectDetailsContent}>
          <div className={styles.inlineActions}>
            {permissions.canOperatePreview && workspace ? <Button variant="outline" type="button" onClick={() => setPreviewOpen(true)}><CirclePlay />{translate("actions.previewCheck", {}, "appstudio")}</Button> : null}
            {permissions.canManageSnapshots && workspace ? <Button variant="outline" type="button" disabled={snapshot.isPending} onClick={() => snapshot.mutate()}>{snapshot.isPending ? <LoaderCircle className="animate-spin" /> : <PackageCheck />}{translate("actions.createSnapshot", {}, "appstudio")}</Button> : null}
          </div>
          <div className={styles.detailColumns}>
            <Card><CardHeader><CardTitle>{translate("sections.workspace", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.revision", {}, "appstudio")} value={workspace?.current_revision ?? "-"} /><Detail label={translate("fields.status", {}, "appstudio")} value={workspace ? <StatusBadge value={workspace.status} /> : "-"} /><Detail label={translate("fields.updatedAt", {}, "appstudio")} value={formatDateTime(workspace?.updated_at ?? application.updated_at)} /></CardContent></Card>
            <Card><CardHeader><CardTitle>{translate("fields.preview", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.status", {}, "appstudio")} value={<StatusBadge value={preview?.status ?? "stopped"} />} /><Detail label={translate("fields.revision", {}, "appstudio")} value={preview?.workspace_revision ?? "-"} /><Detail label={translate("actions.openEndpoint", {}, "appstudio")} value={preview?.endpoint?.url ? <Button asChild size="table" variant="link"><a href={preview.endpoint.url} target="_blank" rel="noreferrer"><ExternalLink />{preview.endpoint.url}</a></Button> : "-"} /></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>{translate("sections.builds", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.builds", {}, "appstudio")} rows={builds} columns={studioBuildColumns(permissions, setConfirm)} getRowId={(build) => build.id} loading={buildQuery.isLoading} errorState={buildQuery.error ? <ListErrorState message={getLocalizedErrorMessage(buildQuery.error)} onRetry={() => void buildQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></CardContent></Card>
          <Card><CardHeader><CardTitle>{translate("sections.releases", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.releases", {}, "appstudio")} rows={releases} columns={studioReleaseColumns()} getRowId={(release) => release.id} loading={releaseQuery.isLoading} errorState={releaseQuery.error ? <ListErrorState message={getLocalizedErrorMessage(releaseQuery.error)} onRetry={() => void releaseQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></CardContent></Card>
          <div className={styles.metaFooter}><span>{translate("fields.createdAt", {}, "appstudio")}: {formatDateTime(application.created_at)}</span><span>{translate("fields.updatedAt", {}, "appstudio")}: {formatDateTime(application.updated_at)}</span><span>Versions: {formatNumber(versionQuery.data?.total)}</span></div>
          {permissions.canManageStudioApplications ? <div className={styles.dangerActions}><Button variant="danger" type="button" onClick={() => setConfirm({ kind: "archive-application", application })}><Archive />{translate("actions.archive", {}, "appstudio")}</Button></div> : null}
        </div>
      </details>
      <AppEditDialog application={application} open={editOpen} onOpenChange={setEditOpen} onSaved={() => { setEditOpen(false); void applicationQuery.refetch(); }} />
      {workspace ? <PreviewCheckDialog workspace={workspace} open={previewOpen} onOpenChange={setPreviewOpen} onSaved={() => { setPreviewOpen(false); void previewQuery.refetch(); }} /> : null}
      {confirm ? <ConfirmDialog title={confirmTitle(confirm)} description={confirmDescription(confirm)} tone={confirm.kind === "archive-application" ? "danger" : "default"} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
    </section>
  );
}

function AgentFormDialog({ open, onOpenChange, onSaved }: { open: boolean; onOpenChange: (open: boolean) => void; onSaved: (agent: Agent) => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof agentFormSchema>>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: { name: "", description: "", provider: "hermes", system_prompt: "" },
  });

  async function submit(values: z.infer<typeof agentFormSchema>) {
    try {
      const agent = unwrapAgent(await create_agent({
        name: values.name,
        description: values.description || undefined,
        kind: "platform",
        provider: values.provider,
        system_prompt: values.system_prompt || undefined,
      }));
      form.reset();
      toast.success(translate("toast.created", {}, "agent"));
      onSaved(agent);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "agent"), error);
    }
  }

  return <>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>{translate("actions.create", {}, "agent")}</DialogTitle></DialogHeader>
        <form className={styles.form} onSubmit={form.handleSubmit(submit)}>
          <div className={styles.formGrid}>
            <FormField label={translate("fields.name", {}, "agent")} required error={form.formState.errors.name?.message}><Input {...form.register("name")} /></FormField>
            <FormField label={translate("fields.provider", {}, "agent")} required>
              <Controller control={form.control} name="provider" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="hermes">Hermes</SelectItem><SelectItem value="opencode">OpenCode</SelectItem></SelectContent></Select>} />
            </FormField>
            <div className={styles.fullWidth}><FormField label={translate("fields.description", {}, "agent")}><Textarea {...form.register("description")} /></FormField></div>
            <div className={styles.fullWidth}><FormField label={translate("fields.systemPrompt", {}, "agent")}><Textarea {...form.register("system_prompt")} /></FormField></div>
          </div>
          <DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? <LoaderCircle className="animate-spin" /> : <Plus />}{translate("actions.create", {}, "agent")}</Button></DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  </>;
}

function SessionFormDialog({ agent, open, onOpenChange, onSaved }: { agent: Agent; open: boolean; onOpenChange: (open: boolean) => void; onSaved: (session: AgentSession) => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof sessionFormSchema>>({ resolver: zodResolver(sessionFormSchema), defaultValues: { title: "" } });
  async function submit(values: z.infer<typeof sessionFormSchema>) {
    try {
      const session = unwrapAgent(await create_agent_session({ agent_id: agent.id }, { title: values.title || undefined, idempotency_key: createIdempotencyKey() }));
      form.reset();
      toast.success(translate("toast.sessionCreated", {}, "agent"));
      onSaved(session);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "agent"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.newSession", {}, "agent")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.sessionTitle", {}, "agent")}><Input {...form.register("title")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function AppEditDialog({ application, open, onOpenChange, onSaved }: { application: StudioApplication; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof appEditSchema>>({ resolver: zodResolver(appEditSchema), values: { name: application.name, description: application.description ?? "" } });
  async function submit(values: z.infer<typeof appEditSchema>) {
    try {
      unwrapAppStudio(await update_studio_application({ studio_application_id: application.id }, { name: values.name, description: values.description }));
      toast.success(translate("toast.updated", {}, "appstudio"));
      onSaved();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.edit", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.name", {}, "appstudio")} required error={form.formState.errors.name?.message}><Input {...form.register("name")} /></FormField><FormField label={translate("fields.description", {}, "appstudio")}><Textarea {...form.register("description")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{translate("actions.save")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function AppCreateDialog({ open, onOpenChange, onCreated }: { open: boolean; onOpenChange: (open: boolean) => void; onCreated: (application: StudioApplication) => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof appCreateSchema>>({ resolver: zodResolver(appCreateSchema), defaultValues: { name: "", description: "" } });

  async function submit(values: z.infer<typeof appCreateSchema>) {
    try {
      const application = unwrapAppStudio(await create_studio_application({ name: values.name, description: values.description || undefined }));
      form.reset();
      onOpenChange(false);
      toast.success(translate("toast.created", {}, "appstudio"));
      onCreated(application);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.create")} {translate("metrics.projects", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.name", {}, "appstudio")} required error={form.formState.errors.name?.message}><Input {...form.register("name")} /></FormField><FormField label={translate("fields.description", {}, "appstudio")}><Textarea {...form.register("description")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{form.formState.isSubmitting ? <LoaderCircle className="animate-spin" /> : <Plus />}{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function PreviewCheckDialog({ workspace, open, onOpenChange, onSaved }: { workspace: StudioWorkspace; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof previewSchema>>({ resolver: zodResolver(previewSchema), defaultValues: { checks: "" } });
  async function submit(values: z.infer<typeof previewSchema>) {
    try {
      unwrapAppStudio(await run_studio_preview_check({ workspace_id: workspace.id }, { workspace_revision: workspace.current_revision, checks: values.checks, idempotency_key: createIdempotencyKey() }));
      toast.success(translate("toast.previewRequested", {}, "appstudio"));
      onSaved();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.previewCheck", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.checks", {}, "appstudio")} required error={form.formState.errors.checks?.message}><Input {...form.register("checks")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{translate("actions.submit")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function FormField({ label, required, error, children }: { label: ReactNode; required?: boolean; error?: ReactNode; children: ReactNode }) {
  return <div className={styles.field}><Label>{label}{required ? <span className={styles.required} aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className={styles.fieldError}>{error}</span> : null}</div>;
}

function Detail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return <div className={styles.detailRow}><span>{label}</span><strong>{value}</strong></div>;
}

function agentSessionColumns(): DataTableColumn<AgentSession>[] {
  return [
    { id: "title", header: translate("fields.sessionTitle", {}, "agent"), width: "minmax(240px, 1.8fr)", render: (session) => <span className={styles.identityCell}><strong>{session.title || session.name}</strong><small>{formatDateTime(session.last_message_at || session.updated_at)}</small></span> },
    { id: "status", header: translate("fields.status", {}, "agent"), width: "140px", render: (session) => <StatusBadge value={session.status} /> },
    { id: "runtime", header: translate("sections.runtime", {}, "agent"), width: "minmax(160px, 1fr)", render: (session) => session.current_runtime ? <StatusBadge value={session.current_runtime.state} /> : "-" },
    { id: "updated", header: translate("fields.lastActive", {}, "agent"), width: "180px", render: (session) => formatDateTime(session.last_invocation_at || session.updated_at) },
  ];
}

function agentInvocationColumns(permissions: StudioDomainPermissions, onConfirm: (target: ConfirmTarget) => void): DataTableColumn<AgentInvocation>[] {
  return [
    { id: "name", header: "Invocation", width: "minmax(240px, 1.6fr)", render: (invocation) => <span className={styles.identityCell}><strong>{invocation.name}</strong><small>{invocation.output_summary || invocation.error_message || `#${invocation.sequence_no}`}</small></span> },
    { id: "status", header: translate("fields.status", {}, "agent"), width: "140px", render: (invocation) => <StatusBadge value={invocation.status} /> },
    { id: "task", header: translate("fields.atomicTask", {}, "agent"), width: "minmax(170px, 1fr)", render: (invocation) => permissions.canOperateAtomicTasks ? <Button asChild size="table" variant="link"><Link to={`/task-center/atomic/${encodeURIComponent(invocation.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "agent")}</Link></Button> : "-" },
    { id: "updated", header: translate("fields.lastActive", {}, "agent"), width: "180px", render: (invocation) => formatDateTime(invocation.completed_at || invocation.updated_at) },
    { id: "action", header: translate("list.actions"), width: "130px", align: "end", render: (invocation) => permissions.canInvokeAgents && ["QUEUED", "WAITING_RUNTIME", "RESTORING_CONTEXT", "RUNNING"].includes(invocation.status) ? <Button size="table" variant="danger" type="button" onClick={() => onConfirm({ kind: "cancel-invocation", invocation })}>{translate("actions.cancel")}</Button> : "-" },
  ];
}

function studioBuildColumns(permissions: StudioDomainPermissions, onConfirm: (target: ConfirmTarget) => void): DataTableColumn<StudioBuild>[] {
  return [
    { id: "name", header: translate("fields.build", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (build) => <span className={styles.identityCell}><strong>{build.name}</strong><small>{build.build_profile}</small></span> },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (build) => <StatusBadge value={build.status} /> },
    { id: "snapshot", header: "Source Snapshot", width: "minmax(170px, 1fr)", render: (build) => build.source_snapshot.name },
    { id: "task", header: "Task Center", width: "minmax(170px, 1fr)", render: (build) => build.task_group_id && permissions.canOperateTaskGroups ? <Button asChild size="table" variant="link"><Link to={`/task-center/groups/${encodeURIComponent(build.task_group_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : build.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="table" variant="link"><Link to={`/task-center/atomic/${encodeURIComponent(build.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "180px", render: (build) => formatDateTime(build.created_at) },
    { id: "action", header: translate("list.actions"), width: "130px", align: "end", render: (build) => ["pending", "validating", "building", "packaging"].includes(build.status) ? <Button size="table" variant="danger" type="button" onClick={() => onConfirm({ kind: "cancel-build", build })}>{translate("actions.cancelBuild", {}, "appstudio")}</Button> : "-" },
  ];
}

function studioReleaseColumns(): DataTableColumn<StudioRelease>[] {
  return [
    { id: "name", header: translate("fields.release", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (release) => <span className={styles.identityCell}><strong>{release.name}</strong><small>{release.application_version.version}</small></span> },
    { id: "environment", header: translate("fields.environment", {}, "appstudio"), width: "130px", render: (release) => release.environment },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (release) => <StatusBadge value={release.status} /> },
    { id: "artifact", header: translate("fields.artifact", {}, "appstudio"), width: "minmax(180px, 1fr)", render: (release) => release.artifact?.content_digest || release.artifact_digest },
    { id: "endpoint", header: translate("actions.openEndpoint", {}, "appstudio"), width: "minmax(180px, 1fr)", render: (release) => release.endpoint?.url ? <Button asChild size="table" variant="link"><a href={release.endpoint.url} target="_blank" rel="noreferrer"><ExternalLink />{release.hostname || release.endpoint.url}</a></Button> : "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "180px", render: (release) => formatDateTime(release.released_at || release.created_at) },
  ];
}

function confirmTitle(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("actions.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("actions.enable", {}, "agent");
  if (target.kind === "suspend-agent") return translate("actions.suspendRuntime", {}, "agent");
  if (target.kind === "delete-agent") return translate("actions.delete", {}, "agent");
  if (target.kind === "close-session") return translate("actions.closeSession", {}, "agent");
  if (target.kind === "cancel-invocation") return translate("actions.cancel");
  if (target.kind === "archive-application") return translate("actions.archive", {}, "appstudio");
  return translate("actions.cancelBuild", {}, "appstudio");
}

function confirmDescription(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("confirm.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("confirm.enable", {}, "agent");
  if (target.kind === "suspend-agent") return translate("confirm.suspend", {}, "agent");
  if (target.kind === "delete-agent") return translate("confirm.delete", {}, "agent");
  if (target.kind === "close-session") return translate("confirm.closeSession", {}, "agent");
  if (target.kind === "cancel-invocation") return translate("actions.cancel");
  if (target.kind === "archive-application") return translate("confirm.archive", {}, "appstudio");
  return translate("confirm.cancelBuild", {}, "appstudio");
}

function countProviders(providers: RuntimeProvider[], status: RuntimeProvider["status"]) {
  return formatNumber(providers.filter((provider) => provider.status === status).length);
}

function createIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function deriveApplicationName(requirement: string) {
  const normalized = requirement.replace(/\s+/g, " ").trim();
  return normalized.split(/[。！？.!?]/, 1)[0] || normalized;
}

function unwrapAgent<T>(value: T | AgentErrorResponse): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}

function unwrapAppStudio<T>(value: T | AppStudioErrorResponse): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
