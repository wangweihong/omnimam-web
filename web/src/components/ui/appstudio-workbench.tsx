import type { ReactNode } from "react";
import { Bot, Braces, Code2, ExternalLink, LoaderCircle, Monitor, Pause, Pencil, Play, Plus, RefreshCw, RotateCcw, Square } from "lucide-react";
import { Link } from "react-router-dom";

import type {
  StudioAgentInvocation,
  StudioAgentMessage,
  StudioAgentRuntime,
  StudioAgentRuntimeHealth,
  StudioAgentRuntimeListResponse,
  StudioAgentRuntimeLogListResponse,
  StudioAgentStatus,
  StudioApplication,
  StudioPreviewRuntime,
  StudioSourceState,
} from "@/shared/api/generated/appstudio-client";
import { formatDateTime, getLocalizedErrorMessage, getStatusLabel, translate } from "@/i18n";
import { AppStudioSourceBrowser } from "./appstudio-source-browser";
import { Button } from "./button";
import { ConversationMessageRow } from "./conversation-message-row";
import { ListEmptyState, ListErrorState } from "./list-system";
import { StatusBadge } from "./status-badge";
import styles from "./studio-domains.module.css";

export type AppStudioWorkbenchView = "conversation" | "preview" | "source";

export function AppStudioWorkbench({
  application,
  sourceState,
  preview,
  previewLoading,
  previewError,
  studioAgent,
  studioRuntime,
  studioRuntimeHistory,
  studioRuntimeLogs,
  studioRuntimeHealth,
  runtimeDiagnosticsLoading,
  runtimeDiagnosticsError,
  messages,
  invocations,
  messagesLoading,
  messagesError,
  streamDegraded,
  permissions,
  selectedSourcePath,
  workbenchView,
  agentOperationPending,
  composer,
  primaryActions,
  onNewProject,
  onSelectedSourcePathChange,
  onWorkbenchViewChange,
  onAgentOperation,
  onReplaceAgent,
  onEditApplication,
  onRetryMessages,
  onRetryPreview,
  onRefreshPreview,
  onCancelInvocation,
  onRestoreInvocation,
  onRefreshRuntimeDiagnostics,
}: {
  application: StudioApplication;
  sourceState?: StudioSourceState;
  preview?: StudioPreviewRuntime | null;
  previewLoading: boolean;
  previewError: unknown;
  studioAgent?: StudioAgentStatus;
  studioRuntime?: StudioAgentRuntime;
  studioRuntimeHistory?: StudioAgentRuntimeListResponse;
  studioRuntimeLogs?: StudioAgentRuntimeLogListResponse;
  studioRuntimeHealth?: StudioAgentRuntimeHealth;
  runtimeDiagnosticsLoading: boolean;
  runtimeDiagnosticsError: unknown;
  messages: StudioAgentMessage[];
  invocations: StudioAgentInvocation[];
  messagesLoading: boolean;
  messagesError: unknown;
  streamDegraded: boolean;
  permissions: {
    canReadStudioSource: boolean;
    canWriteStudioSource: boolean;
    canOperateStudioAgents: boolean;
    canManageStudioApplications: boolean;
    canOperatePreview: boolean;
    canOperateAtomicTasks: boolean;
  };
  selectedSourcePath: string | null;
  workbenchView: AppStudioWorkbenchView;
  agentOperationPending: boolean;
  composer: ReactNode;
  primaryActions?: ReactNode;
  onNewProject: () => void;
  onSelectedSourcePathChange: (path: string) => void;
  onWorkbenchViewChange: (view: AppStudioWorkbenchView) => void;
  onAgentOperation: (action: "suspend" | "resume") => void;
  onReplaceAgent: () => void;
  onEditApplication: () => void;
  onRetryMessages: () => void;
  onRetryPreview: () => void;
  onRefreshPreview: () => void;
  onCancelInvocation: (invocation: StudioAgentInvocation) => void;
  onRestoreInvocation: (invocation: StudioAgentInvocation) => void;
  onRefreshRuntimeDiagnostics: () => void;
}) {
  return <>
    <header className={styles.studioLocalToolbar}>
      <Link className={styles.studioLocalBrand} to="/studio/appstudio"><span><Braces /></span><strong>OmniMAM AppStudio</strong><small>{application.name}</small></Link>
      <nav className={styles.studioLocalActions} aria-label={translate("conversation.projects", {}, "appstudio")}>
        <Button className={styles.canvasGhostButton} variant="ghost" size="sm" type="button" onClick={onNewProject}><Plus />{translate("conversation.newProject", {}, "appstudio")}</Button>
        <Button className={styles.canvasGhostButton} asChild variant="ghost" size="sm"><Link to="/studio/appstudio/projects">{translate("sections.all", {}, "appstudio")}</Link></Button>
        {primaryActions}
      </nav>
    </header>

    <div className={styles.mobileWorkbenchTabs} role="tablist" aria-label={translate("workbench.views", {}, "appstudio")}>
      <button type="button" role="tab" aria-selected={workbenchView === "conversation"} onClick={() => onWorkbenchViewChange("conversation")}>{translate("workbench.conversation", {}, "appstudio")}</button>
      <button type="button" role="tab" aria-selected={workbenchView === "preview"} onClick={() => onWorkbenchViewChange("preview")}>{translate("workbench.preview", {}, "appstudio")}</button>
      <button type="button" role="tab" aria-selected={workbenchView === "source"} onClick={() => onWorkbenchViewChange("source")}>{translate("workbench.source", {}, "appstudio")}</button>
    </div>

    <div className={styles.appWorkspace}>
      <div className={workbenchView === "conversation" ? styles.conversationWorkspace : `${styles.conversationWorkspace} ${styles.mobileWorkbenchPaneHidden}`}>
        <header className={styles.conversationHeader}>
          <div><h1>{application.name}</h1><StatusBadge value={application.status} />{studioAgent ? <><StatusBadge value={studioAgent.status} /><small>{translate("fields.generation", {}, "appstudio")} {studioAgent.generation}</small></> : null}</div>
          <div className={styles.conversationHeaderActions}>
            {permissions.canOperateStudioAgents && studioAgent?.status === "SUSPENDED" ? <Button className={styles.canvasGhostButton} variant="ghost" size="icon" type="button" aria-label={translate("actions.resumeAgent", {}, "appstudio")} title={translate("actions.resumeAgent", {}, "appstudio")} disabled={agentOperationPending} onClick={() => onAgentOperation("resume")}><Play /></Button> : null}
            {permissions.canOperateStudioAgents && studioAgent && !["SUSPENDED", "DISABLED", "DELETING"].includes(studioAgent.status) ? <Button className={styles.canvasGhostButton} variant="ghost" size="icon" type="button" aria-label={translate("actions.suspendAgent", {}, "appstudio")} title={translate("actions.suspendAgent", {}, "appstudio")} disabled={agentOperationPending} onClick={() => onAgentOperation("suspend")}><Pause /></Button> : null}
            {permissions.canOperateStudioAgents && studioAgent ? <Button className={styles.canvasGhostButton} variant="ghost" size="icon" type="button" aria-label={translate("actions.replaceAgent", {}, "appstudio")} title={translate("actions.replaceAgent", {}, "appstudio")} onClick={onReplaceAgent}><RefreshCw /></Button> : null}
            {permissions.canManageStudioApplications ? <Button className={styles.canvasGhostButton} variant="ghost" size="icon" type="button" aria-label={translate("actions.edit", {}, "appstudio")} title={translate("actions.edit", {}, "appstudio")} onClick={onEditApplication}><Pencil /></Button> : null}
          </div>
        </header>

        <div className={styles.conversationFeed} aria-label={translate("conversation.projectSummary", {}, "appstudio")}>
          <section className={`${styles.assistantMessage} ${styles.runtimeDiagnostics}`} aria-label={translate("runtimeDiagnostics.title", {}, "appstudio")}>
            <span><Bot />{translate("runtimeDiagnostics.title", {}, "appstudio")}</span>
            {runtimeDiagnosticsLoading ? <p>{translate("loading", {}, "appstudio")}</p> : runtimeDiagnosticsError ? <ListErrorState message={getLocalizedErrorMessage(runtimeDiagnosticsError)} onRetry={onRefreshRuntimeDiagnostics} /> : studioRuntime ? <>
              <p>{translate("runtimeDiagnostics.summary", { state: studioRuntime.state, health: studioRuntime.health_status, uptime: studioRuntime.uptime_seconds }, "appstudio")}</p>
              {studioRuntimeHealth ? <small>{translate("runtimeDiagnostics.health", { status: studioRuntimeHealth.status, source: studioRuntimeHealth.source }, "appstudio")} · {formatDateTime(studioRuntimeHealth.checked_at)}</small> : null}
              {studioRuntime.current_task ? <small>{translate("runtimeDiagnostics.currentTask", { type: studioRuntime.current_task.type, status: studioRuntime.current_task.status }, "appstudio")}</small> : null}
              {studioRuntimeLogs?.items.length ? <small>{translate("runtimeDiagnostics.logs", { count: studioRuntimeLogs.items.length }, "appstudio")}</small> : null}
              {studioRuntimeHistory?.total ? <small>{translate("runtimeDiagnostics.history", { count: studioRuntimeHistory.total }, "appstudio")}</small> : null}
              <Button className={styles.canvasGhostButton} variant="ghost" size="sm" type="button" onClick={onRefreshRuntimeDiagnostics}><RefreshCw />{translate("actions.refresh", {}, "appstudio")}</Button>
            </> : <p>{translate("runtimeDiagnostics.unavailable", {}, "appstudio")}</p>}
          </section>
          <div className={styles.assistantMessage}>
            <span><Braces />{translate("conversation.projectSummary", {}, "appstudio")}</span>
            <p>{application.description || translate("sections.summaryDesc", {}, "appstudio")}</p>
            <small>{formatDateTime(application.updated_at)}</small>
          </div>
          {messagesLoading ? <div className={styles.conversationState}><LoaderCircle className="animate-spin" />{translate("conversation.loadingMessages", {}, "appstudio")}</div> : null}
          {messagesError ? <ListErrorState message={getLocalizedErrorMessage(messagesError)} onRetry={onRetryMessages} /> : null}
          {streamDegraded ? <div className={styles.conversationState} role="status">{translate("conversation.streamDegraded", {}, "appstudio")}</div> : null}
          {messages.map((message) => {
            const invocation = message.invocation_id ? invocations.find((item) => item.id === message.invocation_id) : undefined;
            const showInvocation = invocation && message.id === invocation.assistant_message_id;
            return <ConversationMessageRow key={message.id} message={{
              role: message.role === "USER" ? "user" : "assistant",
              label: invocation ? translate("conversation.codingAgent", { generation: invocation.generation }, "appstudio") : message.role,
              content: message.content || (invocation && isActiveStudioInvocation(invocation) ? translate("conversation.agentWorking", {}, "appstudio") : ""),
              timestamp: formatDateTime(message.created_at),
            }} status={showInvocation ? <StatusBadge value={invocation.status} /> : undefined} actions={showInvocation ? <InvocationActions invocation={invocation} sourceState={sourceState} permissions={permissions} onCancel={onCancelInvocation} onRestore={onRestoreInvocation} /> : undefined} />;
          })}
          {!messages.length && !messagesLoading && !messagesError ? <ListEmptyState title={translate("conversation.noMessages", {}, "appstudio")} /> : null}
          {invocations.filter((invocation) => !messages.some((message) => message.id === invocation.assistant_message_id)).map((invocation) => <div className={styles.assistantMessage} key={invocation.id}>
            <span><Bot />{translate("conversation.codingAgent", { generation: invocation.generation }, "appstudio")}<StatusBadge value={invocation.status} /></span>
            <p>{studioInvocationSummary(invocation)}</p>
            <InvocationActions invocation={invocation} sourceState={sourceState} permissions={permissions} onCancel={onCancelInvocation} onRestore={onRestoreInvocation} />
            <small>{formatDateTime(invocation.updated_at)}</small>
          </div>)}
        </div>
        {composer}
      </div>

      <div className={workbenchView === "conversation" ? styles.workbenchStage : `${styles.workbenchStage} ${styles.mobileWorkbenchPaneVisible}`}>
        <header className={styles.previewToolbar}>
          <div className={styles.previewSegmented} role="tablist" aria-label={translate("workbench.rightPane", {}, "appstudio")}>
            <button type="button" role="tab" aria-selected={workbenchView !== "source"} onClick={() => onWorkbenchViewChange("preview")}><Monitor />{translate("workbench.preview", {}, "appstudio")}</button>
            <button type="button" role="tab" aria-selected={workbenchView === "source"} onClick={() => onWorkbenchViewChange("source")}><Code2 />{translate("workbench.source", {}, "appstudio")}</button>
          </div>
          <div className={styles.previewAddress} title={preview?.endpoint_summary?.display_ref ?? undefined}>{preview?.endpoint_summary?.display_ref || translate("preview.noEndpoint", {}, "appstudio")}</div>
          <div className={styles.previewActions}>
            {permissions.canOperatePreview ? <Button className={styles.canvasGhostButton} variant="ghost" size="icon" type="button" aria-label={translate("actions.previewCheck", {}, "appstudio")} title={translate("actions.previewCheck", {}, "appstudio")} onClick={onRefreshPreview}><RefreshCw /></Button> : null}
            {isHttpUrl(preview?.endpoint_summary?.display_ref) ? <Button className={styles.canvasGhostButton} asChild variant="ghost" size="icon"><a href={preview?.endpoint_summary?.display_ref ?? undefined} target="_blank" rel="noreferrer" aria-label={translate("actions.openEndpoint", {}, "appstudio")} title={translate("actions.openEndpoint", {}, "appstudio")}><ExternalLink /></a></Button> : null}
          </div>
        </header>
        <div className={styles.workbenchStageBody}>
          {workbenchView === "source" ? (
            permissions.canReadStudioSource && sourceState ? <AppStudioSourceBrowser applicationId={application.id} sourceRevision={sourceState.current_revision} selectedPath={selectedSourcePath} onSelectedPathChange={onSelectedSourcePathChange} /> : <div className={styles.previewState}>{translate("states.unavailable")}</div>
          ) : <PreviewStage preview={preview} loading={previewLoading} error={previewError} canOperate={permissions.canOperatePreview} onRetry={onRetryPreview} onRefresh={onRefreshPreview} />}
        </div>
        <footer className={styles.previewStatus}>
          <span><i data-active={preview?.status === "RUNNING" || undefined} />{translate("preview.statusLine", { status: preview?.status ?? "STOPPED", revision: preview?.source_revision ?? "-" }, "appstudio")}</span>
          <span>{preview?.endpoint_summary?.status ?? translate("preview.noEndpoint", {}, "appstudio")}</span>
        </footer>
      </div>
    </div>
  </>;
}

function PreviewStage({ preview, loading, error, canOperate, onRetry, onRefresh }: { preview?: StudioPreviewRuntime | null; loading: boolean; error: unknown; canOperate: boolean; onRetry: () => void; onRefresh: () => void }) {
  if (!canOperate) return <PreviewState icon={<Monitor />} title={translate("preview.unavailable", {}, "appstudio")} />;
  if (loading) return <PreviewState icon={<LoaderCircle className="animate-spin" />} title={translate("preview.loading", {}, "appstudio")} />;
  if (error) return <div className={styles.previewState}><ListErrorState message={getLocalizedErrorMessage(error)} onRetry={onRetry} /></div>;

  const endpoint = preview?.endpoint_summary;
  const displayRef = endpoint?.display_ref;
  const eligible = preview?.status === "RUNNING"
    && endpoint?.status === "READY"
    && (endpoint.visibility === "USER_ACCESSIBLE" || endpoint.visibility === "PUBLIC")
    && isHttpUrl(displayRef);

  if (eligible) return <div className={styles.previewFrame}><iframe src={displayRef ?? undefined} title={translate("preview.frameTitle", {}, "appstudio")} referrerPolicy="strict-origin-when-cross-origin" /></div>;

  let key = "unavailable";
  if (preview?.status === "PENDING") key = "pending";
  else if (preview?.status === "STOPPED") key = "stopped";
  else if (preview?.status === "FAILED") key = "failed";
  else if (preview?.status === "EXPIRED") key = "expired";
  else if (endpoint?.status === "PENDING") key = "endpointPending";
  else if (displayRef && !isHttpUrl(displayRef)) key = "invalidReference";
  else if (!displayRef) key = "noEndpoint";

  return <PreviewState icon={<Monitor />} title={translate(`preview.${key}`, {}, "appstudio")} action={<Button type="button" onClick={onRefresh}><RefreshCw />{translate("actions.previewCheck", {}, "appstudio")}</Button>} />;
}

function PreviewState({ icon, title, action }: { icon: ReactNode; title: string; action?: ReactNode }) {
  return <div className={styles.previewState}><span>{icon}</span><p>{title}</p>{action}</div>;
}

function InvocationActions({ invocation, sourceState, permissions, onCancel, onRestore }: { invocation: StudioAgentInvocation; sourceState?: StudioSourceState; permissions: { canOperateStudioAgents: boolean; canWriteStudioSource: boolean; canOperateAtomicTasks: boolean }; onCancel: (invocation: StudioAgentInvocation) => void; onRestore: (invocation: StudioAgentInvocation) => void }) {
  return <div className={styles.messageActions}>
    {permissions.canOperateStudioAgents && isActiveStudioInvocation(invocation) ? <Button size="sm" variant="outline" type="button" onClick={() => onCancel(invocation)}><Square />{translate("actions.cancelInvocation", {}, "appstudio")}</Button> : null}
    {permissions.canWriteStudioSource && invocation.resulting_source_revision != null && invocation.resulting_source_revision !== sourceState?.current_revision ? <Button size="sm" variant="outline" type="button" onClick={() => onRestore(invocation)}><RotateCcw />{translate("actions.restoreRevision", { revision: invocation.resulting_source_revision }, "appstudio")}</Button> : null}
    {invocation.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="sm" variant="ghost"><Link to={`/task-center/atomic/${encodeURIComponent(invocation.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : null}
  </div>;
}

function isHttpUrl(value?: string | null): value is string {
  return Boolean(value && /^https?:\/\//i.test(value));
}

function isActiveStudioInvocation(invocation: StudioAgentInvocation) {
  return ["QUEUED", "STARTING", "RUNNING", "WAITING_FOR_TOOL", "WAITING_FOR_USER"].includes(invocation.status);
}

function studioInvocationSummary(invocation: StudioAgentInvocation) {
  if (invocation.failure_message || invocation.failure_code) return invocation.failure_message || invocation.failure_code || "-";
  if (invocation.resulting_source_revision != null) return translate("conversation.revisionReady", { revision: invocation.resulting_source_revision }, "appstudio");
  return translate("conversation.invocationState", { status: getStatusLabel(invocation.status) }, "appstudio");
}
