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
  Braces,
  CirclePlay,
  ExternalLink,
  LoaderCircle,
  MessageSquare,
  PackageCheck,
  Pencil,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
  Sparkles,
} from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";

import { ConfirmDialog } from "@/components/ConfirmDialog";
import { useToast } from "@/components/ToastViewport";
import {
  cancel_agent_invocation,
  close_agent_session,
  create_agent,
  create_agent_session,
  delete_agent,
  disable_agent,
  enable_agent,
  get_agent,
  get_agent_session,
  list_agent_invocations,
  list_agent_messages,
  list_agent_profiles,
  list_agent_sessions,
  list_agents,
  recover_agent_runtime,
  send_agent_message,
  start_agent_runtime,
  stop_agent_runtime,
  suspend_agent_runtime,
  type Agent,
  type AgentInvocation,
  type AgentMessage,
  type AgentProfile,
  type AgentSession,
  type ErrorResponse as AgentErrorResponse,
} from "@/shared/api/generated/agent-client";
import {
  archive_studio_application,
  cancel_studio_build,
  create_studio_application,
  create_studio_source_snapshot,
  get_studio_application,
  get_studio_preview_runtime,
  get_studio_source_state,
  list_studio_applications,
  list_studio_application_versions,
  list_studio_builds,
  list_studio_releases,
  refresh_studio_preview,
  update_studio_application,
  type ErrorResponse as AppStudioErrorResponse,
  type StudioApplication,
  type StudioBuild,
  type StudioRelease,
  type StudioSourceState,
} from "@/shared/api/generated/appstudio-client";
import { formatDateTime, formatNumber, getLocalizedErrorMessage, getStatusLabel, translate } from "@/i18n";
import { queryKeys } from "@/shared/query-keys";
import { Button } from "./button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "./card";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { DomainActions } from "./domain-page";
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
import { Textarea } from "./textarea";
import styles from "./studio-domains.module.css";

export interface StudioDomainPermissions {
  canReadAgents: boolean;
  canManageAgents: boolean;
  canInvokeAgents: boolean;
  canOperateAgentRuntime: boolean;
  canReadAgentProfiles: boolean;
  canReadStudioApplications: boolean;
  canManageStudioApplications: boolean;
  canReadStudioSource: boolean;
  canWriteStudioSource: boolean;
  canManageSnapshots: boolean;
  canManageBuilds: boolean;
  canOperatePreview: boolean;
  canManageReleases: boolean;
  canOperateAtomicTasks: boolean;
}

type ConfirmTarget =
  | { kind: "disable-agent" | "enable-agent" | "delete-agent"; agent: Agent }
  | { kind: "close-session"; session: AgentSession }
  | { kind: "cancel-invocation"; invocation: AgentInvocation }
  | { kind: "archive-application"; application: StudioApplication }
  | { kind: "cancel-build"; build: StudioBuild };

const agentFormSchema = z.object({
  name: z.string().trim().min(1, translate("validation.name", {}, "agent")),
  description: z.string().trim(),
  agent_profile_id: z.string().trim().min(1, translate("validation.profile", {}, "agent")),
});

const sessionFormSchema = z.object({ title: z.string().trim() });
const invocationFormSchema = z.object({ content: z.string().trim().min(1, translate("validation.message", {}, "agent")) });
const quickCreateSchema = z.object({ requirement: z.string().trim().min(1, translate("validation.requirement", {}, "appstudio")) });
const appCreateSchema = z.object({ name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")), description: z.string().trim() });
const appEditSchema = z.object({ name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")), description: z.string().trim() });
export function AgentOverview({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const listParams = { page_num: page, page_size: pageSize, keyword: submittedKeyword || undefined, statuses: status || undefined };
  const agentQuery = useQuery({
    queryKey: queryKeys.agents.list(listParams),
    enabled: permissions.canReadAgents,
    queryFn: async () => unwrapAgent(await list_agents(listParams)),
  });
  const profileQuery = useQuery({
    queryKey: queryKeys.agents.profiles,
    enabled: permissions.canReadAgentProfiles,
    queryFn: async () => unwrapAgent(await list_agent_profiles()),
  });
  const agents = agentQuery.data?.items ?? [];
  const profiles = profileQuery.data?.items ?? [];
  const profileNames = new Map(profiles.map((profile) => [profile.id, profile.name]));
  const statusCount = (value: Agent["status"]) => agents.filter((agent) => agent.status === value).length;

  return (
    <section className={`${styles.root} ${styles.agents}`}>
      <DomainHero
        eyebrow={translate("hero.eyebrow", {}, "agent")}
        title={translate("hero.title", {}, "agent")}
        description={translate("hero.description", {}, "agent")}
        actions={<DomainActions>{permissions.canManageAgents && permissions.canReadAgentProfiles ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{translate("actions.create", {}, "agent")}</Button> : null}</DomainActions>}
        metrics={[
          { label: translate("metrics.agents", {}, "agent"), value: formatNumber(agentQuery.data?.total) },
          { label: translate("metrics.running", {}, "agent"), value: formatNumber(statusCount("RUNNING")) },
          { label: translate("metrics.suspended", {}, "agent"), value: formatNumber(statusCount("SUSPENDED")) },
          { label: translate("metrics.profiles", {}, "agent"), value: permissions.canReadAgentProfiles ? formatNumber(profileQuery.data?.total) : "-" },
        ]}
      />
      <ListPage
        className={styles.cardList}
        aria-label={translate("sections.recent", {}, "agent")}
        toolbar={<ListToolbar
          search={<ListSearch value={keyword} onChange={(event) => setKeyword(event.target.value)} onSearch={() => { setSubmittedKeyword(keyword.trim()); setPage(0); }} placeholder={translate("actions.search")} aria-label={translate("actions.search")} />}
          filters={<ListFilterBar>
            <ListSelectFilter label={translate("fields.status", {}, "agent")} value={status || "__all"} onValueChange={(value) => { setStatus(value === "__all" ? "" : value); setPage(0); }} options={[["__all", translate("states.all")], ["READY", getStatusLabel("READY")], ["RUNNING", getStatusLabel("RUNNING")], ["IDLE", getStatusLabel("IDLE")], ["SUSPENDED", getStatusLabel("SUSPENDED")], ["ERROR", getStatusLabel("ERROR")], ["DISABLED", getStatusLabel("DISABLED")]]} />
          </ListFilterBar>}
          utilityActions={<Button variant="outline" size="icon" type="button" aria-label={translate("actions.refresh", {}, "agent")} title={translate("actions.refresh", {}, "agent")} disabled={agentQuery.isFetching} onClick={() => void agentQuery.refetch()}><RefreshCw className={agentQuery.isFetching ? "animate-spin" : ""} /></Button>}
          primaryActions={permissions.canManageAgents && permissions.canReadAgentProfiles ? <Button type="button" onClick={() => setCreateOpen(true)}><Plus />{translate("actions.create", {}, "agent")}</Button> : undefined}
        />}
        pagination={<ListPagination pagination={{ page, pageSize, total: agentQuery.data?.total ?? 0 }} itemCount={agents.length} loading={agentQuery.isFetching} onPageChange={setPage} onPageSizeChange={(value) => { setPageSize(value); setPage(0); }} />}
      >
        {agentQuery.isLoading ? <div className={styles.listState}><LoaderCircle className="animate-spin" />{translate("loading", {}, "agent")}</div> : agentQuery.error ? <ListErrorState message={getLocalizedErrorMessage(agentQuery.error)} onRetry={() => void agentQuery.refetch()} /> : agents.length ? (
          <div className={styles.cardGrid}>
            {agents.map((agent) => <button className={styles.resourceCard} type="button" key={agent.id} onClick={() => navigate(`/studio/agents/${encodeURIComponent(agent.id)}`)}>
              <span className={styles.resourceIcon}><Bot /></span>
              <StatusBadge value={agent.status} />
              <strong>{agent.name}</strong>
              <p>{agent.description || translate("hero.description", {}, "agent")}</p>
              <div className={styles.tagRow}><span>{translate(`kinds.${agent.kind}`, {}, "agent")}</span><span>{profileNames.get(agent.agent_profile_id) || agent.agent_profile_id}</span><span>{agent.agent_profile_revision || "-"}</span></div>
              <small>{formatDateTime(agent.last_active_at || agent.updated_at)}</small>
            </button>)}
          </div>
        ) : <ListEmptyState title={translate("empty", {}, "agent")} />}
      </ListPage>
      <AgentFormDialog profiles={profiles} open={createOpen} onOpenChange={setCreateOpen} onSaved={(agent) => { setCreateOpen(false); void agentQuery.refetch(); navigate(`/studio/agents/${encodeURIComponent(agent.id)}`); }} />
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
    queryFn: async () => unwrapAgent(await list_agent_sessions({ agent_id: agentId, page_num: 0, page_size: 100 })),
  });
  const runtimeAction = useMutation({
    mutationFn: async (kind: "start" | "suspend" | "recover" | "stop") => {
      if (kind === "start") return unwrapAgent(await start_agent_runtime({ agent_id: agentId }, { request_id: createIdempotencyKey() }));
      if (kind === "recover") return unwrapAgent(await recover_agent_runtime({ agent_id: agentId }, { request_id: createIdempotencyKey() }));
      if (kind === "stop") return unwrapAgent(await stop_agent_runtime({ agent_id: agentId }, { request_id: createIdempotencyKey() }));
      return unwrapAgent(await suspend_agent_runtime({ agent_id: agentId }, { request_id: createIdempotencyKey() }));
    },
    onSuccess: (_, kind) => {
      const toastKey = { start: "toast.runtimeStart", suspend: "toast.runtimeSuspend", recover: "toast.runtimeRecover", stop: "toast.runtimeStop" }[kind];
      toast.success(translate(toastKey, {}, "agent"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.agents.detail(agentId) });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "agent"), error),
  });
  const agent = agentQuery.data;
  const sessions = sessionQuery.data?.items ?? [];

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "disable-agent") await disable_agent({ agent_id: confirm.agent.id }, { request_id: createIdempotencyKey() });
      if (confirm.kind === "enable-agent") await enable_agent({ agent_id: confirm.agent.id });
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
        eyebrow={translate(`kinds.${agent.kind}`, {}, "agent")}
        title={agent.name}
        description={agent.description || translate("hero.description", {}, "agent")}
        metrics={[
          { label: translate("fields.status", {}, "agent"), value: getStatusLabel(agent.status) },
          { label: translate("fields.profile", {}, "agent"), value: agent.agent_profile_id },
          { label: translate("fields.profileRevision", {}, "agent"), value: agent.agent_profile_revision || "-" },
          { label: translate("fields.lastActive", {}, "agent"), value: formatDateTime(agent.last_active_at) },
        ]}
        actions={<DomainActions>
          {permissions.canInvokeAgents && !agent.disabled ? <Button type="button" onClick={() => setSessionOpen(true)}><MessageSquare />{translate("actions.newSession", {}, "agent")}</Button> : null}
          {permissions.canManageAgents ? <>
            <Button variant="outline" type="button" onClick={() => setConfirm({ kind: agent.disabled ? "enable-agent" : "disable-agent", agent })}>{translate(agent.disabled ? "actions.enable" : "actions.disable", {}, "agent")}</Button>
          </> : null}
        </DomainActions>}
      />
      <div className={styles.detailColumns}>
        <Card>
          <CardHeader><CardTitle>{translate("sections.runtime", {}, "agent")}</CardTitle><CardDescription>{translate("sections.runtimeDesc", {}, "agent")}</CardDescription></CardHeader>
          <CardContent className={styles.detailList}>
            <Detail label={translate("fields.status", {}, "agent")} value={<StatusBadge value={agent.status} />} />
            <Detail label={translate("fields.profile", {}, "agent")} value={agent.agent_profile_id} />
            <Detail label={translate("fields.profileRevision", {}, "agent")} value={agent.agent_profile_revision || "-"} />
            <Detail label={translate("fields.lastActive", {}, "agent")} value={formatDateTime(agent.last_active_at)} />
          </CardContent>
          {permissions.canOperateAgentRuntime ? <div className={styles.cardActions}>
            {["READY", "SUSPENDED"].includes(agent.status) ? <Button size="table" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("start")}><CirclePlay />{translate("actions.startRuntime", {}, "agent")}</Button> : null}
            {["RUNNING", "IDLE"].includes(agent.status) ? <Button size="table" variant="outline" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("suspend")}><Square />{translate("actions.suspendRuntime", {}, "agent")}</Button> : null}
            {agent.status === "ERROR" ? <Button size="table" variant="outline" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("recover")}><RotateCcw />{translate("actions.recoverRuntime", {}, "agent")}</Button> : null}
            {["STARTING", "RUNNING", "IDLE", "SUSPENDED", "ERROR"].includes(agent.status) ? <Button size="table" variant="outline" type="button" disabled={runtimeAction.isPending} onClick={() => runtimeAction.mutate("stop")}><Square />{translate("actions.stopRuntime", {}, "agent")}</Button> : null}
          </div> : null}
        </Card>
        <Card>
          <CardHeader><CardTitle>{translate("fields.profile", {}, "agent")}</CardTitle><CardDescription>{agent.agent_profile_id}</CardDescription></CardHeader>
          <CardContent className={styles.detailList}>
            <Detail label={translate("fields.kind", {}, "agent")} value={translate(`kinds.${agent.kind}`, {}, "agent")} />
            <Detail label={translate("fields.profileRevision", {}, "agent")} value={agent.agent_profile_revision || "-"} />
            <Detail label={translate("fields.createdAt", {}, "agent")} value={formatDateTime(agent.created_at)} />
            <Detail label={translate("fields.updatedAt", {}, "agent")} value={formatDateTime(agent.updated_at)} />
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
  const { agentId = "", sessionId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const queryClient = useQueryClient();
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const sessionQuery = useQuery({
    queryKey: queryKeys.agents.session(sessionId),
    enabled: Boolean(sessionId),
    queryFn: async () => unwrapAgent(await get_agent_session({ session_id: sessionId })),
  });
  const agentQuery = useQuery({
    queryKey: queryKeys.agents.detail(agentId),
    enabled: Boolean(agentId),
    queryFn: async () => unwrapAgent(await get_agent({ agent_id: agentId })),
  });
  const messageQuery = useQuery({
    queryKey: queryKeys.agents.messages(sessionId, { page_num: 0, page_size: 100 }),
    enabled: Boolean(sessionId),
    queryFn: async () => unwrapAgent(await list_agent_messages({ session_id: sessionId, page_num: 0, page_size: 100 })),
  });
  const invocationQuery = useQuery({
    queryKey: queryKeys.agents.invocations(sessionId, { page_num: 0, page_size: 100 }),
    enabled: Boolean(sessionId),
    queryFn: async () => unwrapAgent(await list_agent_invocations({ session_id: sessionId, page_num: 0, page_size: 100 })),
  });
  const form = useForm<z.infer<typeof invocationFormSchema>>({ resolver: zodResolver(invocationFormSchema), defaultValues: { content: "" } });
  const sendMessage = useMutation({
    mutationFn: async (values: z.infer<typeof invocationFormSchema>) => unwrapAgent(await send_agent_message({ session_id: sessionId }, { content: values.content, idempotency_key: createIdempotencyKey() })),
    onSuccess: () => {
      form.reset();
      toast.success(translate("toast.messageSent", {}, "agent"));
      void messageQuery.refetch();
      void queryClient.invalidateQueries({ queryKey: queryKeys.agents.invocations(sessionId, { page_num: 0, page_size: 100 }) });
      void invocationQuery.refetch();
      void sessionQuery.refetch();
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "agent"), error),
  });
  const session = sessionQuery.data;
  const agent = agentQuery.data;
  const messages = messageQuery.data?.items ?? [];
  const invocations = invocationQuery.data?.items ?? [];

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "close-session") await close_agent_session({ session_id: confirm.session.id }, { request_id: createIdempotencyKey() });
      if (confirm.kind === "cancel-invocation") await cancel_agent_invocation({ invocation_id: confirm.invocation.id }, { request_id: createIdempotencyKey() });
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
        eyebrow={`${agent?.name || translate("hero.title", {}, "agent")} · ${getStatusLabel(session.status)}`}
        title={session.title || session.id}
        description={translate("sections.sessionsDesc", {}, "agent")}
        metrics={[
          { label: translate("fields.status", {}, "agent"), value: getStatusLabel(session.status) },
          { label: translate("metrics.messages", {}, "agent"), value: formatNumber(messageQuery.data?.total) },
          { label: translate("metrics.running", {}, "agent"), value: formatNumber(invocationQuery.data?.total) },
          { label: translate("fields.lastActive", {}, "agent"), value: formatDateTime(session.updated_at) },
        ]}
        actions={<DomainActions>
          <Button variant="outline" type="button" onClick={() => navigate(`/studio/agents/${encodeURIComponent(session.agent_id)}`)}><Bot />{agent?.name || session.agent_id}</Button>
          {permissions.canInvokeAgents && session.status !== "CLOSED" ? <Button variant="outline" type="button" onClick={() => setConfirm({ kind: "close-session", session })}>{translate("actions.closeSession", {}, "agent")}</Button> : null}
        </DomainActions>}
      />
      {permissions.canInvokeAgents && session.status !== "CLOSED" ? <Card>
        <CardHeader><CardTitle>{translate("fields.message", {}, "agent")}</CardTitle></CardHeader>
        <CardContent>
          <form className={styles.composer} onSubmit={form.handleSubmit((values) => sendMessage.mutate(values))}>
            <Textarea aria-invalid={Boolean(form.formState.errors.content)} {...form.register("content")} />
            {form.formState.errors.content ? <span className={styles.fieldError}>{form.formState.errors.content.message}</span> : null}
            <Button type="submit" disabled={sendMessage.isPending}>{sendMessage.isPending ? <LoaderCircle className="animate-spin" /> : <Send />}{translate("actions.send", {}, "agent")}</Button>
          </form>
        </CardContent>
      </Card> : null}
      <Card>
        <CardHeader><CardTitle>{translate("sections.messages", {}, "agent")}</CardTitle></CardHeader>
        <CardContent className={styles.conversationFeed}>
          {messages.map((message) => <AgentMessageRow key={message.id} message={message} />)}
          {!messages.length && !messageQuery.isLoading ? <ListEmptyState title={translate("states.noData")} /> : null}
        </CardContent>
      </Card>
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
  const [createOpen, setCreateOpen] = useState(false);
  const [showAll, setShowAll] = useState(false);
  const [suggestionOffset, setSuggestionOffset] = useState(0);
  const quickForm = useForm<z.infer<typeof quickCreateSchema>>({ resolver: zodResolver(quickCreateSchema), defaultValues: { requirement: "" } });
  const listParams = { page_num: page, page_size: pageSize, keyword: submittedKeyword || undefined };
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
    queryFn: async () => unwrapAppStudio(await list_studio_applications({ page_num: 0, page_size: 20 })),
  });
  const sourceStateQuery = useQuery({
    queryKey: queryKeys.appStudio.source(studioApplicationId),
    enabled: Boolean(studioApplicationId) && permissions.canReadStudioSource,
    queryFn: async () => unwrapAppStudio(await get_studio_source_state({ studio_application_id: studioApplicationId })),
  });
  const buildQuery = useQuery({
    queryKey: queryKeys.appStudio.builds(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageBuilds,
    queryFn: async () => unwrapAppStudio(await list_studio_builds({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const releaseQuery = useQuery({
    queryKey: queryKeys.appStudio.releases(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageReleases,
    queryFn: async () => unwrapAppStudio(await list_studio_releases({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const versionQuery = useQuery({
    queryKey: queryKeys.appStudio.versions(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageSnapshots,
    queryFn: async () => unwrapAppStudio(await list_studio_application_versions({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
  });
  const application = applicationQuery.data;
  const sourceState = sourceStateQuery.data;
  const previewQuery = useQuery({
    queryKey: queryKeys.appStudio.preview(studioApplicationId),
    enabled: Boolean(studioApplicationId) && permissions.canOperatePreview,
    queryFn: async () => unwrapAppStudio(await get_studio_preview_runtime({ studio_application_id: studioApplicationId })),
  });
  const builds = buildQuery.data?.items ?? [];
  const releases = releaseQuery.data?.items ?? [];
  const preview = previewQuery.data ?? null;
  const snapshot = useMutation({
    mutationFn: async () => {
      if (!sourceState) throw new Error(translate("states.unavailable"));
      return unwrapAppStudio(await create_studio_source_snapshot(
        { studio_application_id: studioApplicationId },
        { source_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
      ));
    },
    onSuccess: () => {
      toast.success(translate("toast.snapshotCreated", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.snapshots(studioApplicationId, { detail: true }) });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });

  async function runConfirm() {
    if (!confirm) return;
    try {
      if (confirm.kind === "archive-application") {
        await archive_studio_application({ studio_application_id: confirm.application.id }, { request_id: createIdempotencyKey() });
        toast.success(translate("toast.archived", {}, "appstudio"));
        navigate("/studio/appstudio");
        return;
      }
      if (confirm.kind === "cancel-build") {
        await cancel_studio_build({ studio_build_id: confirm.build.id }, { request_id: createIdempotencyKey() });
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
          <div className={styles.conversationFeed} aria-label={translate("conversation.projectSummary", {}, "appstudio")}>
            <div className={styles.assistantMessage}>
              <span><Braces />{translate("conversation.projectSummary", {}, "appstudio")}</span>
              <p>{application.description || translate("sections.summaryDesc", {}, "appstudio")}</p>
              <small>{formatDateTime(application.updated_at)}</small>
            </div>
          </div>
        </div>
      </div>
      <details className={styles.projectDetails}>
        <summary>{translate("conversation.projectDetails", {}, "appstudio")}</summary>
        <div className={styles.projectDetailsContent}>
          <div className={styles.inlineActions}>
            {permissions.canOperatePreview && sourceState ? <Button variant="outline" type="button" onClick={() => setPreviewOpen(true)}><CirclePlay />{translate("actions.previewCheck", {}, "appstudio")}</Button> : null}
            {permissions.canManageSnapshots && sourceState ? <Button variant="outline" type="button" disabled={snapshot.isPending} onClick={() => snapshot.mutate()}>{snapshot.isPending ? <LoaderCircle className="animate-spin" /> : <PackageCheck />}{translate("actions.createSnapshot", {}, "appstudio")}</Button> : null}
          </div>
          <div className={styles.detailColumns}>
            <Card><CardHeader><CardTitle>{translate("sections.source", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.revision", {}, "appstudio")} value={sourceState?.current_revision ?? "-"} /><Detail label={translate("fields.status", {}, "appstudio")} value={sourceState ? <StatusBadge value={sourceState.status} /> : "-"} /><Detail label={translate("fields.updatedAt", {}, "appstudio")} value={formatDateTime(sourceState?.updated_at ?? application.updated_at)} /></CardContent></Card>
            <Card><CardHeader><CardTitle>{translate("fields.preview", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.status", {}, "appstudio")} value={<StatusBadge value={preview?.status ?? "STOPPED"} />} /><Detail label={translate("fields.revision", {}, "appstudio")} value={preview?.source_revision ?? "-"} /><Detail label={translate("fields.endpoint", {}, "appstudio")} value={preview?.endpoint_summary?.display_ref || "-"} /></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>{translate("sections.builds", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.builds", {}, "appstudio")} rows={builds} columns={studioBuildColumns(permissions, setConfirm)} getRowId={(build) => build.id} loading={buildQuery.isLoading} errorState={buildQuery.error ? <ListErrorState message={getLocalizedErrorMessage(buildQuery.error)} onRetry={() => void buildQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></CardContent></Card>
          <Card><CardHeader><CardTitle>{translate("sections.releases", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.releases", {}, "appstudio")} rows={releases} columns={studioReleaseColumns()} getRowId={(release) => release.id} loading={releaseQuery.isLoading} errorState={releaseQuery.error ? <ListErrorState message={getLocalizedErrorMessage(releaseQuery.error)} onRetry={() => void releaseQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></CardContent></Card>
          <div className={styles.metaFooter}><span>{translate("fields.createdAt", {}, "appstudio")}: {formatDateTime(application.created_at)}</span><span>{translate("fields.updatedAt", {}, "appstudio")}: {formatDateTime(application.updated_at)}</span><span>Versions: {formatNumber(versionQuery.data?.total)}</span></div>
          {permissions.canManageStudioApplications ? <div className={styles.dangerActions}><Button variant="danger" type="button" onClick={() => setConfirm({ kind: "archive-application", application })}><Archive />{translate("actions.archive", {}, "appstudio")}</Button></div> : null}
        </div>
      </details>
      <AppEditDialog application={application} open={editOpen} onOpenChange={setEditOpen} onSaved={() => { setEditOpen(false); void applicationQuery.refetch(); }} />
      {sourceState ? <PreviewCheckDialog applicationId={application.id} sourceState={sourceState} open={previewOpen} onOpenChange={setPreviewOpen} onSaved={() => { setPreviewOpen(false); void previewQuery.refetch(); }} /> : null}
      {confirm ? <ConfirmDialog title={confirmTitle(confirm)} description={confirmDescription(confirm)} tone={confirm.kind === "archive-application" ? "danger" : "default"} onCancel={() => setConfirm(null)} onConfirm={runConfirm} /> : null}
    </section>
  );
}

function AgentFormDialog({ profiles, open, onOpenChange, onSaved }: { profiles: AgentProfile[]; open: boolean; onOpenChange: (open: boolean) => void; onSaved: (agent: Agent) => void }) {
  const toast = useToast();
  const availableProfiles = profiles.filter((profile) => profile.status === "ACTIVE" && profile.supported_agent_kinds.includes("platform"));
  const form = useForm<z.infer<typeof agentFormSchema>>({
    resolver: zodResolver(agentFormSchema),
    defaultValues: { name: "", description: "", agent_profile_id: "" },
  });

  async function submit(values: z.infer<typeof agentFormSchema>) {
    try {
      const agent = unwrapAgent(await create_agent({
        name: values.name,
        description: values.description || undefined,
        agent_profile_id: values.agent_profile_id,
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
            <FormField label={translate("fields.profile", {}, "agent")} required error={form.formState.errors.agent_profile_id?.message}>
              <Controller control={form.control} name="agent_profile_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectProfile", {}, "agent")} /></SelectTrigger><SelectContent>{availableProfiles.map((profile) => <SelectItem key={profile.id} value={profile.id}>{profile.name}</SelectItem>)}</SelectContent></Select>} />
            </FormField>
            <div className={styles.fullWidth}><FormField label={translate("fields.description", {}, "agent")}><Textarea {...form.register("description")} /></FormField></div>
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
      const session = unwrapAgent(await create_agent_session({ agent_id: agent.id }, { title: values.title || undefined }));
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

function PreviewCheckDialog({ applicationId, sourceState, open, onOpenChange, onSaved }: { applicationId: string; sourceState: StudioSourceState; open: boolean; onOpenChange: (open: boolean) => void; onSaved: () => void }) {
  const toast = useToast();
  const [submitting, setSubmitting] = useState(false);
  async function submit() {
    setSubmitting(true);
    try {
      unwrapAppStudio(await refresh_studio_preview(
        { studio_application_id: applicationId },
        { source_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
      ));
      toast.success(translate("toast.previewRequested", {}, "appstudio"));
      onSaved();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    } finally {
      setSubmitting(false);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.previewCheck", {}, "appstudio")}</DialogTitle></DialogHeader><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="button" disabled={submitting} onClick={() => void submit()}>{submitting ? <LoaderCircle className="animate-spin" /> : <CirclePlay />}{translate("actions.submit")}</Button></DialogFooter></DialogContent></Dialog>;
}

function FormField({ label, required, error, children }: { label: ReactNode; required?: boolean; error?: ReactNode; children: ReactNode }) {
  return <div className={styles.field}><Label>{label}{required ? <span className={styles.required} aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className={styles.fieldError}>{error}</span> : null}</div>;
}

function Detail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return <div className={styles.detailRow}><span>{label}</span><strong>{value}</strong></div>;
}

function AgentMessageRow({ message }: { message: AgentMessage }) {
  const isUser = message.role === "USER";
  return <div className={isUser ? styles.userMessage : styles.assistantMessage}>
    {!isUser ? <span><Bot />{message.role}</span> : null}
    <p>{message.content}</p>
    <small>{formatDateTime(message.created_at)}</small>
  </div>;
}

function agentSessionColumns(): DataTableColumn<AgentSession>[] {
  return [
    { id: "title", header: translate("fields.sessionTitle", {}, "agent"), width: "minmax(240px, 1.8fr)", render: (session) => <span className={styles.identityCell}><strong>{session.title || session.id}</strong><small>{formatDateTime(session.updated_at)}</small></span> },
    { id: "status", header: translate("fields.status", {}, "agent"), width: "140px", render: (session) => <StatusBadge value={session.status} /> },
    { id: "runtime", header: translate("fields.runtimeSession", {}, "agent"), width: "minmax(160px, 1fr)", render: (session) => session.runtime_session_ref || "-" },
    { id: "updated", header: translate("fields.lastActive", {}, "agent"), width: "180px", render: (session) => formatDateTime(session.updated_at) },
  ];
}

function agentInvocationColumns(permissions: StudioDomainPermissions, onConfirm: (target: ConfirmTarget) => void): DataTableColumn<AgentInvocation>[] {
  return [
    { id: "name", header: "Invocation", width: "minmax(240px, 1.6fr)", render: (invocation) => <span className={styles.identityCell}><strong>{invocation.type}</strong><small>{invocation.failure_code || invocation.id}</small></span> },
    { id: "status", header: translate("fields.status", {}, "agent"), width: "140px", render: (invocation) => <StatusBadge value={invocation.status} /> },
    { id: "task", header: translate("fields.atomicTask", {}, "agent"), width: "minmax(170px, 1fr)", render: (invocation) => invocation.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="table" variant="link"><Link to={`/task-center/atomic/${encodeURIComponent(invocation.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "agent")}</Link></Button> : "-" },
    { id: "updated", header: translate("fields.lastActive", {}, "agent"), width: "180px", render: (invocation) => formatDateTime(invocation.updated_at) },
    { id: "action", header: translate("list.actions"), width: "130px", align: "end", render: (invocation) => permissions.canInvokeAgents && ["QUEUED", "STARTING", "RUNNING", "WAITING_FOR_TOOL", "WAITING_FOR_USER"].includes(invocation.status) ? <Button size="table" variant="danger" type="button" onClick={() => onConfirm({ kind: "cancel-invocation", invocation })}>{translate("actions.cancel")}</Button> : "-" },
  ];
}

function studioBuildColumns(permissions: StudioDomainPermissions, onConfirm: (target: ConfirmTarget) => void): DataTableColumn<StudioBuild>[] {
  return [
    { id: "name", header: translate("fields.build", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (build) => <span className={styles.identityCell}><strong>{build.id}</strong><small>{build.source_snapshot_id}</small></span> },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (build) => <StatusBadge value={build.status} /> },
    { id: "snapshot", header: "Source Snapshot", width: "minmax(170px, 1fr)", render: (build) => build.source_snapshot_id },
    { id: "task", header: "Task Center", width: "minmax(170px, 1fr)", render: (build) => build.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="table" variant="link"><Link to={`/task-center/atomic/${encodeURIComponent(build.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "180px", render: (build) => formatDateTime(build.created_at) },
    { id: "action", header: translate("list.actions"), width: "130px", align: "end", render: (build) => ["PENDING", "RUNNING"].includes(build.status) ? <Button size="table" variant="danger" type="button" onClick={() => onConfirm({ kind: "cancel-build", build })}>{translate("actions.cancelBuild", {}, "appstudio")}</Button> : "-" },
  ];
}

function studioReleaseColumns(): DataTableColumn<StudioRelease>[] {
  return [
    { id: "name", header: translate("fields.release", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (release) => <span className={styles.identityCell}><strong>{release.id}</strong><small>{release.studio_application_version_id}</small></span> },
    { id: "environment", header: translate("fields.environment", {}, "appstudio"), width: "130px", render: (release) => release.environment },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (release) => <StatusBadge value={release.status} /> },
    { id: "artifact", header: translate("fields.artifact", {}, "appstudio"), width: "minmax(180px, 1fr)", render: (release) => release.artifact_digest },
    { id: "endpoint", header: translate("fields.runtimeInstance", {}, "appstudio"), width: "minmax(180px, 1fr)", render: (release) => release.runtime_instance_id || "-" },
    { id: "created", header: translate("fields.createdAt", {}, "appstudio"), width: "180px", render: (release) => formatDateTime(release.created_at) },
  ];
}

function confirmTitle(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("actions.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("actions.enable", {}, "agent");
  if (target.kind === "delete-agent") return translate("actions.delete", {}, "agent");
  if (target.kind === "close-session") return translate("actions.closeSession", {}, "agent");
  if (target.kind === "cancel-invocation") return translate("actions.cancel");
  if (target.kind === "archive-application") return translate("actions.archive", {}, "appstudio");
  return translate("actions.cancelBuild", {}, "appstudio");
}

function confirmDescription(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("confirm.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("confirm.enable", {}, "agent");
  if (target.kind === "delete-agent") return translate("confirm.delete", {}, "agent");
  if (target.kind === "close-session") return translate("confirm.closeSession", {}, "agent");
  if (target.kind === "cancel-invocation") return translate("actions.cancel");
  if (target.kind === "archive-application") return translate("confirm.archive", {}, "appstudio");
  return translate("confirm.cancelBuild", {}, "appstudio");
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
