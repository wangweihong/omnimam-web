import type { ReactNode } from "react";
import { X } from "lucide-react";
import styles from "./ModelSelector.module.css";

export const modelSelectorStyles = styles;

export interface ModelSelectorProps {
  title: ReactNode;
  children: ReactNode;
  onClose: () => void;
}

export function ModelSelector({ title, children, onClose }: ModelSelectorProps) {
  return (
    <div className={`asset-modal-backdrop ${styles.backdrop}`} role="presentation" onMouseDown={onClose}>
      <div className={`settings-dialog ${styles.dialog}`} role="dialog" aria-modal="true" onMouseDown={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <h3>{title}</h3>
          <button className="dialog-close" type="button" onClick={onClose}><X size={18} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}
