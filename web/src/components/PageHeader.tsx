import type { ReactNode } from "react";
import { useMemo } from "react";
import { useWorkspaceHeader } from "./WorkspaceHeaderContext";

interface Props {
  title: string;
  description: string;
  actions?: ReactNode;
}

export function PageHeader({ title, description, actions }: Props) {
  const header = useMemo(() => ({ title, description, actions }), [title, description, actions]);
  useWorkspaceHeader(header);
  return null;
}
