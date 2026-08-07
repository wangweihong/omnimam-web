import { useEffect, useState, type ReactNode } from "react";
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
  Pause,
  Pencil,
  Play,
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
import { ApiError } from "@/shared/api/client";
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
  cancel_studio_agent_invocation,
  cancel_studio_build,
  create_studio_application,
  create_studio_application_version,
  create_studio_build,
  create_studio_release,
  create_studio_source_snapshot,
  get_runtime_config,
  get_studio_agent_status,
  get_studio_application,
  get_studio_preview_runtime,
  get_studio_source_snapshot,
  get_studio_source_state,
  list_studio_applications,
  list_studio_agent_invocations,
  list_studio_application_versions,
  list_studio_builds,
  list_studio_releases,
  list_studio_runtime_instances,
  replace_runtime_config,
  refresh_studio_preview,
  replace_studio_agent,
  restore_studio_source_revision,
  resume_studio_agent,
  send_studio_agent_message,
  suspend_studio_agent,
  update_studio_application,
  type ErrorResponse as AppStudioErrorResponse,
  type StudioApplication,
  type StudioApplicationVersion,
  type StudioAgentInvocation,
  type StudioBuild,
  type StudioRelease,
  type StudioRuntimeInstance,
  type StudioSourceSnapshot,
  type StudioSourceState,
} from "@/shared/api/generated/appstudio-client";
import { listModelOptions, type ProviderModel } from "@/shared/api/generated/user-model-client";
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
  canReadStudioAgents: boolean;
  canOperateStudioAgents: boolean;
  canReadStudioSource: boolean;
  canWriteStudioSource: boolean;
  canManageSnapshots: boolean;
  canManageBuilds: boolean;
  canOperatePreview: boolean;
  canManageRuntimeConfigs: boolean;
  canManageReleases: boolean;
  canOperateAtomicTasks: boolean;
}

type ConfirmTarget =
  | { kind: "disable-agent" | "enable-agent" | "delete-agent"; agent: Agent }
  | { kind: "close-session"; session: AgentSession }
  | { kind: "cancel-invocation"; invocation: AgentInvocation }
  | { kind: "cancel-studio-invocation" | "restore-studio-invocation"; invocation: StudioAgentInvocation }
  | { kind: "replace-studio-agent" }
  | { kind: "archive-application"; application: StudioApplication }
  | { kind: "cancel-build"; build: StudioBuild };

const agentFormSchema = z.object({
  name: z.string().trim().min(1, translate("validation.name", {}, "agent")),
  description: z.string().trim(),
  agent_profile_id: z.string().trim().min(1, translate("validation.profile", {}, "agent")),
});

const sessionFormSchema = z.object({ title: z.string().trim() });
const invocationFormSchema = z.object({ content: z.string().trim().min(1, translate("validation.message", {}, "agent")) });
const codingModelSchema = z.string().trim().min(1, translate("validation.model", {}, "appstudio"));
const quickCreateSchema = z.object({ requirement: z.string().trim().min(1, translate("validation.requirement", {}, "appstudio")), coding_model_id: codingModelSchema });
const appCreateSchema = z.object({
  name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")),
  description: z.string().trim(),
  initial_requirement: z.string().trim().min(1, translate("validation.requirement", {}, "appstudio")),
  coding_model_id: codingModelSchema,
});
const appEditSchema = z.object({ name: z.string().trim().min(1, translate("validation.name", {}, "appstudio")), description: z.string().trim() });
const studioMessageSchema = z.object({ instruction: z.string().trim().min(1, translate("validation.instruction", {}, "appstudio")) });
const versionCreateSchema = z.object({ version: z.string().trim().min(1, translate("validation.version", {}, "appstudio")) });
const buildCreateSchema = z.object({ studio_application_version_id: z.string().trim().min(1, translate("validation.version", {}, "appstudio")) });
const runtimeConfigSchema = z.object({
  studio_application_version_id: z.string().trim().min(1, translate("validation.version", {}, "appstudio")),
  environment: z.enum(["preview", "production"]),
  public_config: z.string().trim().refine((value) => {
    try {
      const parsed = JSON.parse(value || "{}");
      return Boolean(parsed) && typeof parsed === "object" && !Array.isArray(parsed);
    } catch {
      return false;
    }
  }, translate("validation.jsonObject", {}, "appstudio")),
  secret_references: z.string(),
  integration_references: z.string(),
});
const releaseCreateSchema = z.object({
  studio_build_id: z.string().trim().min(1, translate("validation.build", {}, "appstudio")),
  studio_application_version_id: z.string().trim().min(1, translate("validation.version", {}, "appstudio")),
  environment: z.enum(["preview", "production"]),
});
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
  const [suggestionOffset, setSuggestionOffset] = useState(0);
  const quickForm = useForm<z.infer<typeof quickCreateSchema>>({ resolver: zodResolver(quickCreateSchema), defaultValues: { requirement: "", coding_model_id: "" } });
  const listParams = { page_num: 0, page_size: 20 };
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.applications(listParams),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications(listParams)),
  });
  const codingModelQuery = useQuery({
    queryKey: queryKeys.appStudio.codingModels,
    enabled: permissions.canManageStudioApplications,
    queryFn: () => listModelOptions({ usage: "agent.coding", sort_field: "display_name", sort_order: "asc" }),
  });
  const codingModels = codingModelQuery.data?.items ?? [];
  const applications = applicationQuery.data?.items ?? [];
  const recentApplications = [...applications]
    .sort((left, right) => Date.parse(right.updated_at) - Date.parse(left.updated_at))
    .slice(0, 3);
  const suggestionKeys = ["imageTool", "contentDashboard", "reviewWorkspace", "eventWebsite", "dataViewer", "portfolio"];
  const visibleSuggestionKeys = Array.from({ length: 4 }, (_, index) => suggestionKeys[(suggestionOffset + index) % suggestionKeys.length]);
  const quickCreate = useMutation({
    mutationFn: async ({ requirement, coding_model_id }: z.infer<typeof quickCreateSchema>) => {
      const description = requirement.trim();
      return unwrapAppStudio(await create_studio_application({
        name: deriveApplicationName(description),
        description,
        initial_requirement: description,
        coding_model_selection: { source_type: "USER_PROVIDER_MODEL", source_ref: coding_model_id },
        idempotency_key: createIdempotencyKey(),
      }));
    },
    onSuccess: (created) => {
      quickForm.reset();
      toast.success(translate("toast.created", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: ["appstudio", "applications"] });
      navigate(`/studio/appstudio/${encodeURIComponent(created.application.id)}`);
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
            <div className={styles.quickCreateControls}>
              <Controller control={quickForm.control} name="coding_model_id" render={({ field }) => <CodingModelSelect models={codingModels} value={field.value} onValueChange={field.onChange} disabled={codingModelQuery.isLoading || quickCreate.isPending} />} />
              <Button className={styles.quickCreateSubmit} size="icon-lg" type="submit" aria-label={translate("quickCreate.submit", {}, "appstudio")} title={translate("quickCreate.submit", {}, "appstudio")} disabled={quickCreate.isPending || codingModelQuery.isLoading || !codingModels.length}>
                {quickCreate.isPending ? <LoaderCircle className="animate-spin" /> : <ArrowUp />}
              </Button>
            </div>
            {quickForm.formState.errors.requirement ? <span className={styles.quickCreateError}>{quickForm.formState.errors.requirement.message}</span> : null}
            {quickForm.formState.errors.coding_model_id ? <span className={styles.quickCreateError}>{quickForm.formState.errors.coding_model_id.message}</span> : null}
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
          <Button asChild variant="ghost" size="sm"><Link to="/studio/appstudio/projects">{translate("quickCreate.showAll", {}, "appstudio")}<ArrowRight /></Link></Button>
        </div>
        {applicationQuery.isLoading ? <div className={styles.listState}><LoaderCircle className="animate-spin" />{translate("loading", {}, "appstudio")}</div> : applicationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(applicationQuery.error)} onRetry={() => void applicationQuery.refetch()} /> : recentApplications.length ? (
          <div className={`${styles.cardGrid} ${styles.recentGrid}`}>
            {recentApplications.map((application) => <ApplicationProjectCard key={application.id} application={application} onOpen={() => navigate(`/studio/appstudio/${encodeURIComponent(application.id)}`)} />)}
          </div>
        ) : <ListEmptyState title={translate("empty", {}, "appstudio")} />}
      </div>
    </section>
  );
}

export function AppStudioProjectsPage({ permissions }: { permissions: StudioDomainPermissions }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState<20 | 50 | 100>(20);
  const [keyword, setKeyword] = useState("");
  const [submittedKeyword, setSubmittedKeyword] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const listParams = { page_num: page, page_size: pageSize, keyword: submittedKeyword || undefined };
  const applicationQuery = useQuery({
    queryKey: queryKeys.appStudio.applications(listParams),
    enabled: permissions.canReadStudioApplications,
    queryFn: async () => unwrapAppStudio(await list_studio_applications(listParams)),
  });
  const applications = applicationQuery.data?.items ?? [];

  return (
    <section className={`${styles.root} ${styles.appstudio}`}>
      <ListPage
        className={styles.cardList}
        aria-label={translate("sections.all", {}, "appstudio")}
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
      </ListPage>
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
  const [versionOpen, setVersionOpen] = useState(false);
  const [buildOpen, setBuildOpen] = useState(false);
  const [runtimeConfigOpen, setRuntimeConfigOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [latestSnapshot, setLatestSnapshot] = useState<StudioSourceSnapshot | null>(null);
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null);
  const studioMessageForm = useForm<z.infer<typeof studioMessageSchema>>({ resolver: zodResolver(studioMessageSchema), defaultValues: { instruction: "" } });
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
  const studioAgentQuery = useQuery({
    queryKey: queryKeys.appStudio.agent(studioApplicationId),
    enabled: Boolean(studioApplicationId) && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await get_studio_agent_status({ studio_application_id: studioApplicationId })),
    refetchInterval: 5000,
  });
  const studioInvocationQuery = useQuery({
    queryKey: queryKeys.appStudio.invocations(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canReadStudioAgents,
    queryFn: async () => unwrapAppStudio(await list_studio_agent_invocations({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
    refetchInterval: 3000,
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
  const runtimeQuery = useQuery({
    queryKey: queryKeys.appStudio.runtimes(studioApplicationId, { detail: true }),
    enabled: Boolean(studioApplicationId) && permissions.canManageReleases,
    queryFn: async () => unwrapAppStudio(await list_studio_runtime_instances({ studio_application_id: studioApplicationId, page_num: 0, page_size: 100 })),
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
  const versions = versionQuery.data?.items ?? [];
  const runtimes = runtimeQuery.data?.items ?? [];
  const preview = previewQuery.data ?? null;
  const studioAgent = studioAgentQuery.data;
  const studioInvocations = [...(studioInvocationQuery.data?.items ?? [])].sort((left, right) => Date.parse(left.created_at) - Date.parse(right.created_at));
  const snapshotQuery = useQuery({
    queryKey: queryKeys.appStudio.snapshots(studioApplicationId, { id: latestSnapshot?.id }),
    enabled: Boolean(studioApplicationId && latestSnapshot?.id && latestSnapshot.status === "PENDING"),
    queryFn: async () => unwrapAppStudio(await get_studio_source_snapshot({ studio_application_id: studioApplicationId, source_snapshot_id: latestSnapshot!.id })),
    refetchInterval: (query) => query.state.data?.status === "PENDING" ? 2000 : false,
  });
  useEffect(() => {
    if (snapshotQuery.data) setLatestSnapshot(snapshotQuery.data);
  }, [snapshotQuery.data]);
  const snapshot = useMutation({
    mutationFn: async () => {
      if (!sourceState) throw new Error(translate("states.unavailable"));
      return unwrapAppStudio(await create_studio_source_snapshot(
        { studio_application_id: studioApplicationId },
        { source_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
      ));
    },
    onSuccess: (createdSnapshot) => {
      setLatestSnapshot(createdSnapshot);
      toast.success(translate("toast.snapshotCreated", {}, "appstudio"));
      void queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.snapshots(studioApplicationId, { detail: true }) });
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });
  const sendStudioMessage = useMutation({
    mutationFn: async ({ instruction }: z.infer<typeof studioMessageSchema>) => unwrapAppStudio(await send_studio_agent_message(
      { studio_application_id: studioApplicationId },
      { instruction, idempotency_key: createIdempotencyKey() },
    )),
    onSuccess: () => {
      studioMessageForm.reset();
      toast.success(translate("toast.messageSent", {}, "appstudio"));
      void studioInvocationQuery.refetch();
      void studioAgentQuery.refetch();
    },
    onError: (error) => toast.error(translate("loadFailed", {}, "appstudio"), error),
  });
  const operateStudioAgent = useMutation({
    mutationFn: async (action: "suspend" | "resume") => action === "suspend"
      ? unwrapAppStudio(await suspend_studio_agent({ studio_application_id: studioApplicationId }, { request_id: createIdempotencyKey() }))
      : unwrapAppStudio(await resume_studio_agent({ studio_application_id: studioApplicationId }, { request_id: createIdempotencyKey() })),
    onSuccess: (_, action) => {
      toast.success(translate(action === "suspend" ? "toast.agentSuspended" : "toast.agentResumed", {}, "appstudio"));
      void studioAgentQuery.refetch();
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
      if (confirm.kind === "cancel-studio-invocation") {
        await cancel_studio_agent_invocation(
          { studio_application_id: studioApplicationId, agent_invocation_id: confirm.invocation.id },
          { request_id: createIdempotencyKey() },
        );
        toast.success(translate("toast.invocationCancelled", {}, "appstudio"));
        void studioInvocationQuery.refetch();
        void studioAgentQuery.refetch();
      }
      if (confirm.kind === "restore-studio-invocation" && sourceState && confirm.invocation.resulting_source_revision != null) {
        await restore_studio_source_revision(
          { studio_application_id: studioApplicationId },
          { source_revision: confirm.invocation.resulting_source_revision, base_revision: sourceState.current_revision, idempotency_key: createIdempotencyKey() },
        );
        toast.success(translate("toast.revisionRestored", {}, "appstudio"));
        void sourceStateQuery.refetch();
        void studioInvocationQuery.refetch();
      }
      if (confirm.kind === "replace-studio-agent") {
        await replace_studio_agent({ studio_application_id: studioApplicationId }, { idempotency_key: createIdempotencyKey() });
        toast.success(translate("toast.agentReplaced", {}, "appstudio"));
        void studioAgentQuery.refetch();
        void studioInvocationQuery.refetch();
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
            <div><h1>{application.name}</h1><StatusBadge value={application.status} />{studioAgent ? <><StatusBadge value={studioAgent.status} /><small>{translate("fields.generation", {}, "appstudio")} {studioAgent.generation}</small></> : null}</div>
            <div className={styles.conversationHeaderActions}>
              {permissions.canOperateStudioAgents && studioAgent?.status === "SUSPENDED" ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.resumeAgent", {}, "appstudio")} title={translate("actions.resumeAgent", {}, "appstudio")} disabled={operateStudioAgent.isPending} onClick={() => operateStudioAgent.mutate("resume")}><Play /></Button> : null}
              {permissions.canOperateStudioAgents && studioAgent && !["SUSPENDED", "DISABLED", "DELETING"].includes(studioAgent.status) ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.suspendAgent", {}, "appstudio")} title={translate("actions.suspendAgent", {}, "appstudio")} disabled={operateStudioAgent.isPending} onClick={() => operateStudioAgent.mutate("suspend")}><Pause /></Button> : null}
              {permissions.canOperateStudioAgents && studioAgent ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.replaceAgent", {}, "appstudio")} title={translate("actions.replaceAgent", {}, "appstudio")} onClick={() => setConfirm({ kind: "replace-studio-agent" })}><RefreshCw /></Button> : null}
              {permissions.canManageStudioApplications ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.edit", {}, "appstudio")} title={translate("actions.edit", {}, "appstudio")} onClick={() => setEditOpen(true)}><Pencil /></Button> : null}
            </div>
          </header>
          <div className={styles.conversationFeed} aria-label={translate("conversation.projectSummary", {}, "appstudio")}>
            <div className={styles.assistantMessage}>
              <span><Braces />{translate("conversation.projectSummary", {}, "appstudio")}</span>
              <p>{application.description || translate("sections.summaryDesc", {}, "appstudio")}</p>
              <small>{formatDateTime(application.updated_at)}</small>
            </div>
            {studioInvocationQuery.isLoading ? <div className={styles.conversationState}><LoaderCircle className="animate-spin" />{translate("conversation.loadingInvocations", {}, "appstudio")}</div> : null}
            {studioInvocationQuery.error ? <ListErrorState message={getLocalizedErrorMessage(studioInvocationQuery.error)} onRetry={() => void studioInvocationQuery.refetch()} /> : null}
            {studioInvocations.map((invocation) => <div className={styles.assistantMessage} key={invocation.id}>
              <span><Bot />{translate("conversation.codingAgent", { generation: invocation.generation }, "appstudio")}<StatusBadge value={invocation.status} /></span>
              <p>{studioInvocationSummary(invocation)}</p>
              <div className={styles.messageActions}>
                {permissions.canOperateStudioAgents && isActiveStudioInvocation(invocation) ? <Button size="sm" variant="outline" type="button" onClick={() => setConfirm({ kind: "cancel-studio-invocation", invocation })}><Square />{translate("actions.cancelInvocation", {}, "appstudio")}</Button> : null}
                {permissions.canWriteStudioSource && invocation.resulting_source_revision != null && invocation.resulting_source_revision !== sourceState?.current_revision ? <Button size="sm" variant="outline" type="button" onClick={() => setConfirm({ kind: "restore-studio-invocation", invocation })}><RotateCcw />{translate("actions.restoreRevision", { revision: invocation.resulting_source_revision }, "appstudio")}</Button> : null}
                {invocation.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="sm" variant="ghost"><Link to={`/task-center/atomic/${encodeURIComponent(invocation.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : null}
              </div>
              <small>{formatDateTime(invocation.updated_at)}</small>
            </div>)}
          </div>
          {permissions.canOperateStudioAgents ? <form className={styles.conversationComposer} onSubmit={studioMessageForm.handleSubmit((values) => sendStudioMessage.mutate(values))}>
            <Textarea rows={3} placeholder={translate("conversation.messagePlaceholder", {}, "appstudio")} aria-invalid={Boolean(studioMessageForm.formState.errors.instruction)} disabled={sendStudioMessage.isPending || studioAgent?.status === "SUSPENDED"} {...studioMessageForm.register("instruction")} />
            <Button size="icon-lg" type="submit" aria-label={translate("actions.sendInstruction", {}, "appstudio")} title={translate("actions.sendInstruction", {}, "appstudio")} disabled={sendStudioMessage.isPending || studioAgent?.status === "SUSPENDED"}>{sendStudioMessage.isPending ? <LoaderCircle className="animate-spin" /> : <Send />}</Button>
            {studioMessageForm.formState.errors.instruction ? <span className={styles.quickCreateError}>{studioMessageForm.formState.errors.instruction.message}</span> : null}
          </form> : null}
        </div>
      </div>
      <details className={styles.projectDetails} open>
        <summary>{translate("conversation.projectDetails", {}, "appstudio")}</summary>
        <div className={styles.projectDetailsContent}>
          <div className={styles.inlineActions}>
            {permissions.canOperatePreview && sourceState ? <Button variant="outline" type="button" onClick={() => setPreviewOpen(true)}><CirclePlay />{translate("actions.previewCheck", {}, "appstudio")}</Button> : null}
            {permissions.canManageSnapshots && sourceState ? <Button variant="outline" type="button" disabled={snapshot.isPending} onClick={() => snapshot.mutate()}>{snapshot.isPending ? <LoaderCircle className="animate-spin" /> : <PackageCheck />}{translate("actions.createSnapshot", {}, "appstudio")}</Button> : null}
            {permissions.canManageSnapshots ? <Button variant="outline" type="button" disabled={latestSnapshot?.status !== "READY"} onClick={() => setVersionOpen(true)}><Plus />{translate("actions.createVersion", {}, "appstudio")}</Button> : null}
            {permissions.canManageBuilds ? <Button variant="outline" type="button" disabled={!versions.length} onClick={() => setBuildOpen(true)}><Plus />{translate("actions.createBuild", {}, "appstudio")}</Button> : null}
            {permissions.canManageRuntimeConfigs ? <Button variant="outline" type="button" disabled={!versions.length} onClick={() => setRuntimeConfigOpen(true)}><Plus />{translate("actions.configureRuntime", {}, "appstudio")}</Button> : null}
            {permissions.canManageReleases ? <Button type="button" disabled={!builds.some((build) => build.status === "SUCCEEDED") || !versions.length} onClick={() => setReleaseOpen(true)}><Plus />{translate("actions.createRelease", {}, "appstudio")}</Button> : null}
          </div>
          <div className={styles.detailColumns}>
            <Card><CardHeader><CardTitle>{translate("sections.source", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.revision", {}, "appstudio")} value={sourceState?.current_revision ?? "-"} /><Detail label={translate("fields.status", {}, "appstudio")} value={sourceState ? <StatusBadge value={sourceState.status} /> : "-"} /><Detail label={translate("fields.snapshot", {}, "appstudio")} value={latestSnapshot ? <StatusBadge value={latestSnapshot.status} /> : "-"} /><Detail label={translate("fields.updatedAt", {}, "appstudio")} value={formatDateTime(sourceState?.updated_at ?? application.updated_at)} /></CardContent></Card>
            <Card><CardHeader><CardTitle>{translate("fields.preview", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.detailList}><Detail label={translate("fields.status", {}, "appstudio")} value={<StatusBadge value={preview?.status ?? "STOPPED"} />} /><Detail label={translate("fields.revision", {}, "appstudio")} value={preview?.source_revision ?? "-"} /><Detail label={translate("fields.endpoint", {}, "appstudio")} value={<RuntimeEndpoint displayRef={preview?.endpoint_summary?.display_ref} />} /></CardContent></Card>
          </div>
          <Card><CardHeader><CardTitle>{translate("sections.builds", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.builds", {}, "appstudio")} rows={builds} columns={studioBuildColumns(permissions, setConfirm)} getRowId={(build) => build.id} loading={buildQuery.isLoading} errorState={buildQuery.error ? <ListErrorState message={getLocalizedErrorMessage(buildQuery.error)} onRetry={() => void buildQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></CardContent></Card>
          <Card><CardHeader><CardTitle>{translate("sections.releases", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.releases", {}, "appstudio")} rows={releases} columns={studioReleaseColumns()} getRowId={(release) => release.id} loading={releaseQuery.isLoading} errorState={releaseQuery.error ? <ListErrorState message={getLocalizedErrorMessage(releaseQuery.error)} onRetry={() => void releaseQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={980} /></CardContent></Card>
          <Card><CardHeader><CardTitle>{translate("sections.runtimes", {}, "appstudio")}</CardTitle></CardHeader><CardContent className={styles.tableContent}><DataTable aria-label={translate("sections.runtimes", {}, "appstudio")} rows={runtimes} columns={studioRuntimeColumns()} getRowId={(runtime) => runtime.id} loading={runtimeQuery.isLoading} errorState={runtimeQuery.error ? <ListErrorState message={getLocalizedErrorMessage(runtimeQuery.error)} onRetry={() => void runtimeQuery.refetch()} /> : undefined} emptyState={<ListEmptyState title={translate("states.noData")} />} minWidth={900} /></CardContent></Card>
          <div className={styles.metaFooter}><span>{translate("fields.createdAt", {}, "appstudio")}: {formatDateTime(application.created_at)}</span><span>{translate("fields.updatedAt", {}, "appstudio")}: {formatDateTime(application.updated_at)}</span><span>Versions: {formatNumber(versionQuery.data?.total)}</span></div>
          {permissions.canManageStudioApplications ? <div className={styles.dangerActions}><Button variant="danger" type="button" onClick={() => setConfirm({ kind: "archive-application", application })}><Archive />{translate("actions.archive", {}, "appstudio")}</Button></div> : null}
        </div>
      </details>
      <AppEditDialog application={application} open={editOpen} onOpenChange={setEditOpen} onSaved={() => { setEditOpen(false); void applicationQuery.refetch(); }} />
      {sourceState ? <PreviewCheckDialog applicationId={application.id} sourceState={sourceState} open={previewOpen} onOpenChange={setPreviewOpen} onSaved={() => { setPreviewOpen(false); void previewQuery.refetch(); }} /> : null}
      {latestSnapshot ? <VersionCreateDialog applicationId={application.id} snapshot={latestSnapshot} open={versionOpen} onOpenChange={setVersionOpen} onCreated={() => { setVersionOpen(false); void versionQuery.refetch(); }} /> : null}
      <BuildCreateDialog applicationId={application.id} versions={versions} open={buildOpen} onOpenChange={setBuildOpen} onCreated={() => { setBuildOpen(false); void buildQuery.refetch(); }} />
      <RuntimeConfigDialog versions={versions} open={runtimeConfigOpen} onOpenChange={setRuntimeConfigOpen} />
      <ReleaseCreateDialog applicationId={application.id} builds={builds} versions={versions} open={releaseOpen} onOpenChange={setReleaseOpen} onCreated={() => { setReleaseOpen(false); void releaseQuery.refetch(); void runtimeQuery.refetch(); }} />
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
  const form = useForm<z.infer<typeof appCreateSchema>>({ resolver: zodResolver(appCreateSchema), defaultValues: { name: "", description: "", initial_requirement: "", coding_model_id: "" } });
  const codingModelQuery = useQuery({
    queryKey: queryKeys.appStudio.codingModels,
    enabled: open,
    queryFn: () => listModelOptions({ usage: "agent.coding", sort_field: "display_name", sort_order: "asc" }),
  });
  const codingModels = codingModelQuery.data?.items ?? [];

  async function submit(values: z.infer<typeof appCreateSchema>) {
    try {
      const created = unwrapAppStudio(await create_studio_application({
        name: values.name,
        description: values.description || undefined,
        initial_requirement: values.initial_requirement,
        coding_model_selection: { source_type: "USER_PROVIDER_MODEL", source_ref: values.coding_model_id },
        idempotency_key: createIdempotencyKey(),
      }));
      form.reset();
      onOpenChange(false);
      toast.success(translate("toast.created", {}, "appstudio"));
      onCreated(created.application);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }

  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.createProject", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.name", {}, "appstudio")} required error={form.formState.errors.name?.message}><Input {...form.register("name")} /></FormField><FormField label={translate("fields.codingModel", {}, "appstudio")} required error={form.formState.errors.coding_model_id?.message}><Controller control={form.control} name="coding_model_id" render={({ field }) => <CodingModelSelect models={codingModels} value={field.value} onValueChange={field.onChange} disabled={codingModelQuery.isLoading} />} /></FormField><FormField label={translate("fields.description", {}, "appstudio")}><Textarea {...form.register("description")} /></FormField><FormField label={translate("fields.initialRequirement", {}, "appstudio")} required error={form.formState.errors.initial_requirement?.message}><Textarea rows={6} {...form.register("initial_requirement")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || codingModelQuery.isLoading || !codingModels.length}>{form.formState.isSubmitting ? <LoaderCircle className="animate-spin" /> : <Plus />}{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function CodingModelSelect({ models, value, onValueChange, disabled }: { models: ProviderModel[]; value: string; onValueChange: (value: string) => void; disabled?: boolean }) {
  return <Select value={value} onValueChange={onValueChange} disabled={disabled}><SelectTrigger aria-label={translate("fields.codingModel", {}, "appstudio")}><SelectValue placeholder={translate("actions.selectCodingModel", {}, "appstudio")} /></SelectTrigger><SelectContent>{models.map((model) => <SelectItem key={model.id} value={model.id}>{codingModelLabel(model)}</SelectItem>)}</SelectContent></Select>;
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

function VersionCreateDialog({ applicationId, snapshot, open, onOpenChange, onCreated }: { applicationId: string; snapshot: StudioSourceSnapshot; open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof versionCreateSchema>>({ resolver: zodResolver(versionCreateSchema), defaultValues: { version: "" } });
  async function submit(values: z.infer<typeof versionCreateSchema>) {
    try {
      unwrapAppStudio(await create_studio_application_version(
        { studio_application_id: applicationId },
        { source_snapshot_id: snapshot.id, version: values.version, idempotency_key: createIdempotencyKey() },
      ));
      form.reset();
      toast.success(translate("toast.versionCreated", {}, "appstudio"));
      onCreated();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.createVersion", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.snapshot", {}, "appstudio")}><Input value={`${snapshot.source_revision} · ${snapshot.content_digest || snapshot.id}`} disabled /></FormField><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.version?.message}><Input {...form.register("version")} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || snapshot.status !== "READY"}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function BuildCreateDialog({ applicationId, versions, open, onOpenChange, onCreated }: { applicationId: string; versions: StudioApplicationVersion[]; open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const toast = useToast();
  const form = useForm<z.infer<typeof buildCreateSchema>>({ resolver: zodResolver(buildCreateSchema), defaultValues: { studio_application_version_id: "" } });
  async function submit(values: z.infer<typeof buildCreateSchema>) {
    const version = versions.find((item) => item.id === values.studio_application_version_id);
    if (!version) return;
    try {
      unwrapAppStudio(await create_studio_build(
        { studio_application_id: applicationId },
        { source_snapshot_id: version.source_snapshot_id, studio_application_version_id: version.id, idempotency_key: createIdempotencyKey() },
      ));
      form.reset();
      toast.success(translate("toast.buildCreated", {}, "appstudio"));
      onCreated();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.createBuild", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.studio_application_version_id?.message}><Controller control={form.control} name="studio_application_version_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectVersion", {}, "appstudio")} /></SelectTrigger><SelectContent>{versions.map((version) => <SelectItem key={version.id} value={version.id}>{version.version}</SelectItem>)}</SelectContent></Select>} /></FormField><DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function RuntimeConfigDialog({ versions, open, onOpenChange }: { versions: StudioApplicationVersion[]; open: boolean; onOpenChange: (open: boolean) => void }) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<z.infer<typeof runtimeConfigSchema>>({ resolver: zodResolver(runtimeConfigSchema), defaultValues: { studio_application_version_id: "", environment: "preview", public_config: "{}", secret_references: "", integration_references: "" } });
  const versionId = form.watch("studio_application_version_id");
  const environment = form.watch("environment");
  const configQuery = useQuery({
    queryKey: queryKeys.appStudio.runtimeConfig(versionId, environment),
    enabled: open && Boolean(versionId),
    retry: false,
    queryFn: async () => unwrapAppStudio(await get_runtime_config({ studio_application_version_id: versionId, environment })),
  });
  useEffect(() => {
    const config = configQuery.data;
    if (!config) return;
    form.setValue("public_config", JSON.stringify(config.public_config ?? {}, null, 2));
    form.setValue("secret_references", config.secret_references.join("\n"));
    form.setValue("integration_references", config.integration_references.join("\n"));
  }, [configQuery.data, form]);
  async function submit(values: z.infer<typeof runtimeConfigSchema>) {
    try {
      const body = {
        public_config: JSON.parse(values.public_config || "{}") as Record<string, unknown>,
        secret_references: splitReferences(values.secret_references),
        integration_references: splitReferences(values.integration_references),
        resource_version: configQuery.data?.resource_version,
      };
      unwrapAppStudio(await replace_runtime_config({ studio_application_version_id: values.studio_application_version_id, environment: values.environment }, body));
      await queryClient.invalidateQueries({ queryKey: queryKeys.appStudio.runtimeConfig(values.studio_application_version_id, values.environment) });
      toast.success(translate("toast.runtimeConfigured", {}, "appstudio"));
      onOpenChange(false);
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  const loadBlocked = Boolean(configQuery.error && !(configQuery.error instanceof ApiError && configQuery.error.status === 404));
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.configureRuntime", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.studio_application_version_id?.message}><Controller control={form.control} name="studio_application_version_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectVersion", {}, "appstudio")} /></SelectTrigger><SelectContent>{versions.map((version) => <SelectItem key={version.id} value={version.id}>{version.version}</SelectItem>)}</SelectContent></Select>} /></FormField><FormField label={translate("fields.environment", {}, "appstudio")}><Controller control={form.control} name="environment" render={({ field }) => <EnvironmentSelect value={field.value} onValueChange={field.onChange} />}/></FormField><div className={styles.fullWidth}><FormField label={translate("fields.publicConfig", {}, "appstudio")} error={form.formState.errors.public_config?.message}><Textarea rows={6} {...form.register("public_config")} /></FormField></div><FormField label={translate("fields.secretReferences", {}, "appstudio")}><Textarea rows={4} {...form.register("secret_references")} /></FormField><FormField label={translate("fields.integrationReferences", {}, "appstudio")}><Textarea rows={4} {...form.register("integration_references")} /></FormField>{loadBlocked ? <div className={styles.fullWidth}><ListErrorState message={getLocalizedErrorMessage(configQuery.error)} onRetry={() => void configQuery.refetch()} /></div> : null}<DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || configQuery.isLoading || loadBlocked}>{translate("actions.save")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function ReleaseCreateDialog({ applicationId, builds, versions, open, onOpenChange, onCreated }: { applicationId: string; builds: StudioBuild[]; versions: StudioApplicationVersion[]; open: boolean; onOpenChange: (open: boolean) => void; onCreated: () => void }) {
  const toast = useToast();
  const successfulBuilds = builds.filter((build) => build.status === "SUCCEEDED");
  const form = useForm<z.infer<typeof releaseCreateSchema>>({ resolver: zodResolver(releaseCreateSchema), defaultValues: { studio_build_id: "", studio_application_version_id: "", environment: "production" } });
  const buildId = form.watch("studio_build_id");
  const versionId = form.watch("studio_application_version_id");
  const environment = form.watch("environment");
  const selectedBuild = successfulBuilds.find((build) => build.id === buildId);
  const compatibleVersions = selectedBuild ? versions.filter((version) => version.source_snapshot_id === selectedBuild.source_snapshot_id) : [];
  useEffect(() => {
    if (versionId && !compatibleVersions.some((version) => version.id === versionId)) form.setValue("studio_application_version_id", "");
  }, [compatibleVersions, form, versionId]);
  const configQuery = useQuery({
    queryKey: queryKeys.appStudio.runtimeConfig(versionId, environment),
    enabled: open && Boolean(versionId),
    retry: false,
    queryFn: async () => unwrapAppStudio(await get_runtime_config({ studio_application_version_id: versionId, environment })),
  });
  async function submit(values: z.infer<typeof releaseCreateSchema>) {
    const config = configQuery.data;
    if (!config) return;
    try {
      unwrapAppStudio(await create_studio_release({ studio_application_id: applicationId }, { ...values, runtime_config_id: config.id, idempotency_key: createIdempotencyKey() }));
      form.reset();
      toast.success(translate("toast.releaseCreated", {}, "appstudio"));
      onCreated();
    } catch (error) {
      toast.error(translate("loadFailed", {}, "appstudio"), error);
    }
  }
  return <Dialog open={open} onOpenChange={onOpenChange}><DialogContent><DialogHeader><DialogTitle>{translate("actions.createRelease", {}, "appstudio")}</DialogTitle></DialogHeader><form className={styles.form} onSubmit={form.handleSubmit(submit)}><FormField label={translate("fields.build", {}, "appstudio")} required error={form.formState.errors.studio_build_id?.message}><Controller control={form.control} name="studio_build_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange}><SelectTrigger><SelectValue placeholder={translate("actions.selectBuild", {}, "appstudio")} /></SelectTrigger><SelectContent>{successfulBuilds.map((build) => <SelectItem key={build.id} value={build.id}>{build.name}</SelectItem>)}</SelectContent></Select>} /></FormField><FormField label={translate("fields.version", {}, "appstudio")} required error={form.formState.errors.studio_application_version_id?.message}><Controller control={form.control} name="studio_application_version_id" render={({ field }) => <Select value={field.value} onValueChange={field.onChange} disabled={!selectedBuild}><SelectTrigger><SelectValue placeholder={translate("actions.selectVersion", {}, "appstudio")} /></SelectTrigger><SelectContent>{compatibleVersions.map((version) => <SelectItem key={version.id} value={version.id}>{version.version}</SelectItem>)}</SelectContent></Select>} /></FormField><FormField label={translate("fields.environment", {}, "appstudio")}><Controller control={form.control} name="environment" render={({ field }) => <EnvironmentSelect value={field.value} onValueChange={field.onChange} />}/></FormField>{versionId && !configQuery.isLoading && !configQuery.data ? <div className={styles.fullWidth}><p>{translate("states.runtimeConfigRequired", {}, "appstudio")}</p></div> : null}<DialogFooter><Button variant="outline" type="button" onClick={() => onOpenChange(false)}>{translate("actions.cancel")}</Button><Button type="submit" disabled={form.formState.isSubmitting || configQuery.isLoading || !configQuery.data}>{translate("actions.create")}</Button></DialogFooter></form></DialogContent></Dialog>;
}

function EnvironmentSelect({ value, onValueChange }: { value: "preview" | "production"; onValueChange: (value: "preview" | "production") => void }) {
  return <Select value={value} onValueChange={(next) => onValueChange(next as "preview" | "production")}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="preview">Preview</SelectItem><SelectItem value="production">Production</SelectItem></SelectContent></Select>;
}

function splitReferences(value: string) {
  return value.split("\n").map((item) => item.trim()).filter(Boolean);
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
    { id: "name", header: translate("fields.build", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (build) => <strong>{build.name}</strong> },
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

function studioRuntimeColumns(): DataTableColumn<StudioRuntimeInstance>[] {
  return [
    { id: "name", header: translate("fields.runtimeInstance", {}, "appstudio"), width: "minmax(220px, 1.5fr)", render: (runtime) => <span className={styles.identityCell}><strong>{runtime.id}</strong><small>{runtime.studio_release_id}</small></span> },
    { id: "environment", header: translate("fields.environment", {}, "appstudio"), width: "130px", render: (runtime) => runtime.environment },
    { id: "status", header: translate("fields.status", {}, "appstudio"), width: "140px", render: (runtime) => <StatusBadge value={runtime.status} /> },
    { id: "health", header: translate("fields.health", {}, "appstudio"), width: "140px", render: (runtime) => <StatusBadge value={runtime.health_status} /> },
    { id: "current", header: translate("fields.current", {}, "appstudio"), width: "100px", render: (runtime) => runtime.is_current ? translate("states.yes", {}, "appstudio") : translate("states.no", {}, "appstudio") },
    { id: "endpoint", header: translate("fields.endpoint", {}, "appstudio"), width: "minmax(220px, 1.4fr)", render: (runtime) => <RuntimeEndpoint displayRef={runtime.endpoint_summary?.display_ref} /> },
  ];
}

function RuntimeEndpoint({ displayRef }: { displayRef?: string | null }) {
  if (!displayRef) return "-";
  if (!/^https?:\/\//i.test(displayRef)) return displayRef;
  return <Button asChild size="table" variant="link"><a href={displayRef} target="_blank" rel="noreferrer"><ExternalLink />{translate("actions.openEndpoint", {}, "appstudio")}</a></Button>;
}

function confirmTitle(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("actions.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("actions.enable", {}, "agent");
  if (target.kind === "delete-agent") return translate("actions.delete", {}, "agent");
  if (target.kind === "close-session") return translate("actions.closeSession", {}, "agent");
  if (target.kind === "cancel-invocation") return translate("actions.cancel");
  if (target.kind === "cancel-studio-invocation") return translate("actions.cancelInvocation", {}, "appstudio");
  if (target.kind === "restore-studio-invocation") return translate("actions.restoreStage", {}, "appstudio");
  if (target.kind === "replace-studio-agent") return translate("actions.replaceAgent", {}, "appstudio");
  if (target.kind === "archive-application") return translate("actions.archive", {}, "appstudio");
  return translate("actions.cancelBuild", {}, "appstudio");
}

function confirmDescription(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("confirm.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("confirm.enable", {}, "agent");
  if (target.kind === "delete-agent") return translate("confirm.delete", {}, "agent");
  if (target.kind === "close-session") return translate("confirm.closeSession", {}, "agent");
  if (target.kind === "cancel-invocation") return translate("actions.cancel");
  if (target.kind === "cancel-studio-invocation") return translate("confirm.cancelInvocation", {}, "appstudio");
  if (target.kind === "restore-studio-invocation") return translate("confirm.restoreRevision", { revision: target.invocation.resulting_source_revision ?? "-" }, "appstudio");
  if (target.kind === "replace-studio-agent") return translate("confirm.replaceAgent", {}, "appstudio");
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

function codingModelLabel(model: ProviderModel) {
  return `${model.display_name || model.model} · ${model.provider_name}`;
}

function isActiveStudioInvocation(invocation: StudioAgentInvocation) {
  return ["QUEUED", "STARTING", "RUNNING", "WAITING_FOR_TOOL", "WAITING_FOR_USER"].includes(invocation.status);
}

function studioInvocationSummary(invocation: StudioAgentInvocation) {
  if (invocation.failure_message || invocation.failure_code) return invocation.failure_message || invocation.failure_code || "-";
  if (invocation.resulting_source_revision != null) return translate("conversation.revisionReady", { revision: invocation.resulting_source_revision }, "appstudio");
  return translate("conversation.invocationState", { status: getStatusLabel(invocation.status) }, "appstudio");
}

function unwrapAgent<T>(value: T | AgentErrorResponse): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}

function unwrapAppStudio<T>(value: T | AppStudioErrorResponse): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
