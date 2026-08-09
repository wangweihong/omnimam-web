import type { ReactNode } from "react";
import { Bot, Braces, ExternalLink, LoaderCircle, Pause, Pencil, Play, Plus, RefreshCw, RotateCcw, Square } from "lucide-react";
import { Link } from "react-router-dom";

import type {
  StudioAgentInvocation,
  StudioAgentMessage,
  StudioAgentStatus,
  StudioApplication,
  StudioSourceState,
} from "@/shared/api/generated/appstudio-client";
import { formatDateTime, getLocalizedErrorMessage, getStatusLabel, translate } from "@/i18n";
import { AppStudioSourceBrowser } from "./appstudio-source-browser";
import { Button } from "./button";
import { ConversationMessageRow } from "./conversation-message-row";
import { ListEmptyState, ListErrorState } from "./list-system";
import { StatusBadge } from "./status-badge";
import styles from "./studio-domains.module.css";

type WorkbenchView = "source" | "conversation";

export function AppStudioWorkbench({
  applications,
  application,
  sourceState,
  studioAgent,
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
  onNewProject,
  onSelectProject,
  onSelectedSourcePathChange,
  onWorkbenchViewChange,
  onAgentOperation,
  onReplaceAgent,
  onEditApplication,
  onRetryMessages,
  onCancelInvocation,
  onRestoreInvocation,
}: {
  applications: StudioApplication[];
  application: StudioApplication;
  sourceState?: StudioSourceState;
  studioAgent?: StudioAgentStatus;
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
    canOperateAtomicTasks: boolean;
  };
  selectedSourcePath: string | null;
  workbenchView: WorkbenchView;
  agentOperationPending: boolean;
  composer: ReactNode;
  onNewProject: () => void;
  onSelectProject: (applicationId: string) => void;
  onSelectedSourcePathChange: (path: string) => void;
  onWorkbenchViewChange: (view: WorkbenchView) => void;
  onAgentOperation: (action: "suspend" | "resume") => void;
  onReplaceAgent: () => void;
  onEditApplication: () => void;
  onRetryMessages: () => void;
  onCancelInvocation: (invocation: StudioAgentInvocation) => void;
  onRestoreInvocation: (invocation: StudioAgentInvocation) => void;
}) {
  return <>
    <div className={styles.projectSwitcher} aria-label={translate("conversation.projects", {}, "appstudio")}>
      <Button variant="outline" type="button" onClick={onNewProject}><Plus />{translate("conversation.newProject", {}, "appstudio")}</Button>
      <nav className={styles.projectSwitcherList}>
        {applications.map((project) => <button className={project.id === application.id ? styles.projectRailItemActive : styles.projectRailItem} type="button" key={project.id} onClick={() => onSelectProject(project.id)}>{project.name}</button>)}
      </nav>
    </div>
    <div className={styles.mobileWorkbenchTabs} role="tablist" aria-label={translate("source.browser", {}, "appstudio")}>
      <button type="button" role="tab" aria-selected={workbenchView === "source"} onClick={() => onWorkbenchViewChange("source")}>{translate("workbench.source", {}, "appstudio")}</button>
      <button type="button" role="tab" aria-selected={workbenchView === "conversation"} onClick={() => onWorkbenchViewChange("conversation")}>{translate("workbench.conversation", {}, "appstudio")}</button>
    </div>
    <div className={styles.appWorkspace}>
      <div className={workbenchView === "source" ? styles.workbenchSource : `${styles.workbenchSource} ${styles.mobileWorkbenchPaneHidden}`}>
        {permissions.canReadStudioSource && sourceState ? <AppStudioSourceBrowser applicationId={application.id} sourceRevision={sourceState.current_revision} selectedPath={selectedSourcePath} onSelectedPathChange={onSelectedSourcePathChange} /> : <div className={styles.sourceContentState}>{translate("states.unavailable")}</div>}
      </div>
      <div className={workbenchView === "conversation" ? styles.conversationWorkspace : `${styles.conversationWorkspace} ${styles.mobileWorkbenchPaneHidden}`}>
        <header className={styles.conversationHeader}>
          <div><h1>{application.name}</h1><StatusBadge value={application.status} />{studioAgent ? <><StatusBadge value={studioAgent.status} /><small>{translate("fields.generation", {}, "appstudio")} {studioAgent.generation}</small></> : null}</div>
          <div className={styles.conversationHeaderActions}>
            {permissions.canOperateStudioAgents && studioAgent?.status === "SUSPENDED" ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.resumeAgent", {}, "appstudio")} title={translate("actions.resumeAgent", {}, "appstudio")} disabled={agentOperationPending} onClick={() => onAgentOperation("resume")}><Play /></Button> : null}
            {permissions.canOperateStudioAgents && studioAgent && !["SUSPENDED", "DISABLED", "DELETING"].includes(studioAgent.status) ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.suspendAgent", {}, "appstudio")} title={translate("actions.suspendAgent", {}, "appstudio")} disabled={agentOperationPending} onClick={() => onAgentOperation("suspend")}><Pause /></Button> : null}
            {permissions.canOperateStudioAgents && studioAgent ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.replaceAgent", {}, "appstudio")} title={translate("actions.replaceAgent", {}, "appstudio")} onClick={onReplaceAgent}><RefreshCw /></Button> : null}
            {permissions.canManageStudioApplications ? <Button variant="ghost" size="icon" type="button" aria-label={translate("actions.edit", {}, "appstudio")} title={translate("actions.edit", {}, "appstudio")} onClick={onEditApplication}><Pencil /></Button> : null}
          </div>
        </header>
        <div className={styles.conversationFeed} aria-label={translate("conversation.projectSummary", {}, "appstudio")}>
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
            }} status={showInvocation ? <StatusBadge value={invocation.status} /> : undefined} actions={showInvocation ? <div className={styles.messageActions}>
                {permissions.canOperateStudioAgents && isActiveStudioInvocation(invocation) ? <Button size="sm" variant="outline" type="button" onClick={() => onCancelInvocation(invocation)}><Square />{translate("actions.cancelInvocation", {}, "appstudio")}</Button> : null}
                {permissions.canWriteStudioSource && invocation.resulting_source_revision != null && invocation.resulting_source_revision !== sourceState?.current_revision ? <Button size="sm" variant="outline" type="button" onClick={() => onRestoreInvocation(invocation)}><RotateCcw />{translate("actions.restoreRevision", { revision: invocation.resulting_source_revision }, "appstudio")}</Button> : null}
                {invocation.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="sm" variant="ghost"><Link to={`/task-center/atomic/${encodeURIComponent(invocation.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : null}
              </div> : undefined} />;
          })}
          {!messages.length && !messagesLoading && !messagesError ? <ListEmptyState title={translate("conversation.noMessages", {}, "appstudio")} /> : null}
          {invocations.filter((invocation) => !messages.some((message) => message.id === invocation.assistant_message_id)).map((invocation) => <div className={styles.assistantMessage} key={invocation.id}>
              <span><Bot />{translate("conversation.codingAgent", { generation: invocation.generation }, "appstudio")}<StatusBadge value={invocation.status} /></span>
              <p>{studioInvocationSummary(invocation)}</p>
              <div className={styles.messageActions}>
                {permissions.canOperateStudioAgents && isActiveStudioInvocation(invocation) ? <Button size="sm" variant="outline" type="button" onClick={() => onCancelInvocation(invocation)}><Square />{translate("actions.cancelInvocation", {}, "appstudio")}</Button> : null}
                {permissions.canWriteStudioSource && invocation.resulting_source_revision != null && invocation.resulting_source_revision !== sourceState?.current_revision ? <Button size="sm" variant="outline" type="button" onClick={() => onRestoreInvocation(invocation)}><RotateCcw />{translate("actions.restoreRevision", { revision: invocation.resulting_source_revision }, "appstudio")}</Button> : null}
                {invocation.atomic_task_id && permissions.canOperateAtomicTasks ? <Button asChild size="sm" variant="ghost"><Link to={`/task-center/atomic/${encodeURIComponent(invocation.atomic_task_id)}`}><ExternalLink />{translate("actions.viewTask", {}, "appstudio")}</Link></Button> : null}
              </div>
              <small>{formatDateTime(invocation.updated_at)}</small>
            </div>)}
        </div>
        {composer}
      </div>
    </div>
  </>;
}

function isActiveStudioInvocation(invocation: StudioAgentInvocation) {
  return ["QUEUED", "STARTING", "RUNNING", "WAITING_FOR_TOOL", "WAITING_FOR_USER"].includes(invocation.status);
}

function studioInvocationSummary(invocation: StudioAgentInvocation) {
  if (invocation.failure_message || invocation.failure_code) return invocation.failure_message || invocation.failure_code || "-";
  if (invocation.resulting_source_revision != null) return translate("conversation.revisionReady", { revision: invocation.resulting_source_revision }, "appstudio");
  return translate("conversation.invocationState", { status: getStatusLabel(invocation.status) }, "appstudio");
}
