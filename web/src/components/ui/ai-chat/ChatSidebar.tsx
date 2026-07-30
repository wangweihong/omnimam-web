import type { ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./ChatSidebar.module.css";

export const chatSidebarStyles = styles;

export interface ChatSidebarProps {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
}

export function ChatSidebar({ title, children, onClose }: ChatSidebarProps) {
  return (
    <div className="asset-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <div className={`settings-dialog wide ${styles.dialog}`} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <h3>{title}</h3>
          <button className="dialog-close" type="button" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
