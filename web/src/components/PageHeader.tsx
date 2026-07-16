import type { ReactNode } from "react";
import { useMemo } from "react";
import { useWorkspaceHeader } from "./WorkspaceHeaderContext";

interface Props {
  title: string;
  actions?: ReactNode;
}

export function PageHeader({ title, actions }: Props) {
  const header = useMemo(() => ({ title, actions }), [title, actions]);
  useWorkspaceHeader(header);
  return null;
}
