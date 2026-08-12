export interface StudioDomainPermissions {
  canReadAgents: boolean;
  canManageAgents: boolean;
  canInvokeAgents: boolean;
  canOperateAgentRuntime: boolean;
  canReadAgentProfiles: boolean;
  canReadStudioApplications: boolean;
  canManageStudioApplications: boolean;
  canReadStudioAgents: boolean;
  canReadStudioRuntimeLogs?: boolean;
  canOperateStudioAgents: boolean;
  canReadStudioSource: boolean;
  canWriteStudioSource: boolean;
  canManageSnapshots: boolean;
  canManageBuilds: boolean;
  canOperatePreview: boolean;
  canManageRuntimeConfigs: boolean;
  canManageReleases: boolean;
  canOperateAtomicTasks: boolean;
  canOperateTaskGroups?: boolean;
}
