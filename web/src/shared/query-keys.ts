export const queryKeys = {
  tasks: {
    root: ["tasks"] as const,
    atomicLists: ["tasks", "atomic", "list"] as const,
    atomicList: (params: unknown) => ["tasks", "atomic", "list", params] as const,
    atomic: (id: string) => ["tasks", "atomic", id] as const,
    attempts: (id: string) => ["tasks", "atomic", id, "attempts"] as const,
    attemptList: (id: string, params: unknown) => ["tasks", "atomic", id, "attempts", params] as const,
    groups: ["tasks", "groups"] as const,
    groupList: (params: unknown) => ["tasks", "groups", "list", params] as const,
    group: (id: string) => ["tasks", "groups", id] as const,
    groupTasks: (id: string, params: unknown) => ["tasks", "groups", id, "tasks", params] as const,
    dags: ["tasks", "dags"] as const,
    dagList: (params: unknown) => ["tasks", "dags", "list", params] as const,
    dag: (id: string) => ["tasks", "dags", id] as const,
    dagTasksRoot: (id: string) => ["tasks", "dags", id, "tasks"] as const,
    dagTasks: (id: string, params: unknown) => [...queryKeys.tasks.dagTasksRoot(id), params] as const,
    dagEventsRoot: (id: string) => ["tasks", "dags", id, "events"] as const,
    dagEvents: (id: string, params: unknown) => [...queryKeys.tasks.dagEventsRoot(id), params] as const,
    dagTimelineRoot: (id: string) => ["tasks", "dags", id, "timeline"] as const,
    dagTimeline: (id: string, params: unknown) => [...queryKeys.tasks.dagTimelineRoot(id), params] as const,
    attemptLogsRoot: (taskId: string, attemptId: string) => ["tasks", "atomic", taskId, "attempts", attemptId, "logs"] as const,
    attemptLogs: (taskId: string, attemptId: string, params: unknown) => [...queryKeys.tasks.attemptLogsRoot(taskId, attemptId), params] as const,
    schedules: ["tasks", "schedules"] as const,
    scheduleList: (params: unknown) => ["tasks", "schedules", "list", params] as const,
    schedule: (id: string) => ["tasks", "schedules", id] as const,
    scheduleExecutions: (id: string, params: unknown) => ["tasks", "schedules", id, "executions", params] as const,
    scheduleReconcileState: (id: string) => ["tasks", "schedules", id, "reconcile-state"] as const
  },
  applicationRuns: {
    root: ["application-runs"] as const,
    detail: (id: string) => ["application-runs", id] as const
  },
  applications: {
    root: ["applications"] as const,
    lists: ["applications", "list"] as const,
    detail: (id: string) => ["applications", id] as const
  },
  workflowTestRuns: {
    root: ["workflow-test-runs"] as const,
    detail: (id: string) => ["workflow-test-runs", id] as const
  },
  assets: {
    root: ["assets"] as const,
    lists: ["assets", "list"] as const,
    detail: (id: string) => ["assets", id] as const,
    versions: (id: string) => ["assets", id, "versions"] as const
  },
  artifacts: {
    root: ["artifacts"] as const,
    detail: (id: string) => ["artifacts", id] as const
  },
  assetVersions: {
    root: ["asset-versions"] as const,
    detail: (id: string) => ["asset-versions", id] as const,
    representations: (id: string) => ["asset-versions", id, "representations"] as const
  },
  canvases: {
    root: ["canvases"] as const,
    lists: ["canvases", "list"] as const,
    detail: (id: string) => ["canvases", id] as const,
    versions: (id: string) => ["canvases", id, "versions"] as const,
    runs: (id: string) => ["canvases", id, "runs"] as const,
    run: (id: string) => ["canvas-runs", id] as const,
    nodeRun: (id: string) => ["canvas-node-runs", id] as const
  },
  notifications: {
    root: ["notifications"] as const,
    count: ["notifications", "unread-count"] as const,
    list: (params: unknown) => ["notifications", "list", params] as const,
    infiniteList: (filter: string) => ["notifications", "infinite-list", filter] as const
  },
  infrastructure: {
    root: ["infrastructure"] as const,
    runtimes: (params: unknown) => ["infrastructure", "runtimes", params] as const,
    nodes: (params: unknown) => ["infrastructure", "nodes", params] as const,
    profiles: ["infrastructure", "runtime-profiles"] as const
  },
  gitlab: {
    root: ["gitlab"] as const,
    repositories: (params: unknown) => ["gitlab", "repositories", params] as const,
    repository: (id: string) => ["gitlab", "repositories", id] as const,
    projects: (id: string, params: unknown) => ["gitlab", "repositories", id, "projects", params] as const
  },
  agents: {
    root: ["agents"] as const,
    profiles: ["agents", "profiles"] as const,
    list: (params: unknown) => ["agents", "list", params] as const,
    detail: (id: string) => ["agents", id] as const,
    sessions: (id: string, params: unknown) => ["agents", id, "sessions", params] as const,
    session: (id: string) => ["agent-sessions", id] as const,
    messages: (id: string, params: unknown) => ["agent-sessions", id, "messages", params] as const,
    invocations: (id: string, params: unknown) => ["agent-sessions", id, "invocations", params] as const,
  },
  appStudio: {
    root: ["appstudio"] as const,
    codingModels: ["appstudio", "coding-models"] as const,
    applications: (params: unknown) => ["appstudio", "applications", params] as const,
    application: (id: string) => ["appstudio", "applications", id] as const,
    agent: (id: string) => ["appstudio", "applications", id, "agent"] as const,
    messages: (id: string, params: unknown) => ["appstudio", "applications", id, "agent", "messages", params] as const,
    invocations: (id: string, params: unknown) => ["appstudio", "applications", id, "agent", "invocations", params] as const,
    source: (id: string) => ["appstudio", "applications", id, "source"] as const,
    sourceFiles: (id: string, params: unknown) => ["appstudio", "applications", id, "source", "files", params] as const,
    fileContent: (id: string, params: unknown) => ["appstudio", "applications", id, "source", "file-content", params] as const,
    builds: (id: string, params: unknown) => ["appstudio", "applications", id, "builds", params] as const,
    releases: (id: string, params: unknown) => ["appstudio", "applications", id, "releases", params] as const,
    versions: (id: string, params: unknown) => ["appstudio", "applications", id, "versions", params] as const,
    snapshots: (id: string, params: unknown) => ["appstudio", "applications", id, "snapshots", params] as const,
    preview: (id: string) => ["appstudio", "applications", id, "preview"] as const,
    runtimes: (id: string, params: unknown) => ["appstudio", "applications", id, "runtimes", params] as const,
    runtimeConfig: (versionId: string, environment: string) => ["appstudio", "versions", versionId, "runtime-config", environment] as const
  }
};
