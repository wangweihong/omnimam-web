import { createContext, useContext, useLayoutEffect, useMemo, useState, type ReactNode } from "react";

export type WorkspaceLayoutMode = "management" | "canvas" | "workflow";

export interface WorkspaceHeaderConfig {
  title?: string;
  description?: string;
  status?: string;
  actions?: ReactNode;
  layoutMode?: WorkspaceLayoutMode;
  fullscreenAvailable?: boolean;
}

interface WorkspaceHeaderContextValue {
  header: WorkspaceHeaderConfig | null;
  setHeader: (header: WorkspaceHeaderConfig | null) => void;
}

const WorkspaceHeaderContext = createContext<WorkspaceHeaderContextValue | null>(null);

export function WorkspaceHeaderProvider({ children }: { children: ReactNode }) {
  const [header, setHeader] = useState<WorkspaceHeaderConfig | null>(null);
  const value = useMemo(() => ({ header, setHeader }), [header]);
  return <WorkspaceHeaderContext.Provider value={value}>{children}</WorkspaceHeaderContext.Provider>;
}

export function useWorkspaceHeader(config: WorkspaceHeaderConfig | null) {
  const context = useContext(WorkspaceHeaderContext);
  const setHeader = context?.setHeader;

  useLayoutEffect(() => {
    if (!setHeader) return;
    setHeader(config);
    return () => setHeader(null);
  }, [setHeader, config]);
}

export function useWorkspaceHeaderState() {
  const context = useContext(WorkspaceHeaderContext);
  if (!context) {
    return null;
  }
  return context.header;
}
