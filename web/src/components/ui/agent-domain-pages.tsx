import { useEffect, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import {
  Bot,
  CirclePlay,
  ExternalLink,
  LoaderCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Send,
  Square,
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
  type AgentProfile,
  type AgentSession,
  type ErrorResponse as AgentErrorResponse,
} from "@/shared/api/generated/agent-client";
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
import { ConversationMessageRow } from "./conversation-message-row";
import styles from "./studio-domains.module.css";

import type { StudioDomainPermissions } from "./studio-domain-types";


type ConfirmTarget =
  | { kind: "disable-agent" | "enable-agent" | "delete-agent"; agent: Agent }
  | { kind: "close-session"; session: AgentSession }
  | { kind: "cancel-invocation"; invocation: AgentInvocation };

const agentFormSchema = z.object({
  name: z.string().trim().min(1, translate("validation.name", {}, "agent")),
  description: z.string().trim(),
  agent_profile_id: z.string().trim().min(1, translate("validation.profile", {}, "agent")),
});

const sessionFormSchema = z.object({ title: z.string().trim() });
const invocationFormSchema = z.object({ content: z.string().trim().min(1, translate("validation.message", {}, "agent")) });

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
          {messages.map((message) => <ConversationMessageRow key={message.id} message={{
            role: message.role === "USER" ? "user" : "assistant",
            label: message.role,
            content: message.content,
            timestamp: formatDateTime(message.created_at),
          }} />)}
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


function FormField({ label, required, error, children }: { label: ReactNode; required?: boolean; error?: ReactNode; children: ReactNode }) {
  return <div className={styles.field}><Label>{label}{required ? <span className={styles.required} aria-hidden="true">*</span> : null}</Label>{children}{error ? <span className={styles.fieldError}>{error}</span> : null}</div>;
}

function Detail({ label, value }: { label: ReactNode; value: ReactNode }) {
  return <div className={styles.detailRow}><span>{label}</span><strong>{value}</strong></div>;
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

function confirmTitle(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("actions.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("actions.enable", {}, "agent");
  if (target.kind === "delete-agent") return translate("actions.delete", {}, "agent");
  if (target.kind === "close-session") return translate("actions.closeSession", {}, "agent");
  return translate("actions.cancel");
}

function confirmDescription(target: ConfirmTarget) {
  if (target.kind === "disable-agent") return translate("confirm.disable", {}, "agent");
  if (target.kind === "enable-agent") return translate("confirm.enable", {}, "agent");
  if (target.kind === "delete-agent") return translate("confirm.delete", {}, "agent");
  if (target.kind === "close-session") return translate("confirm.closeSession", {}, "agent");
  return translate("actions.cancel");
}


function createIdempotencyKey() {
  return typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function unwrapAgent<T>(value: T | AgentErrorResponse): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
