import { Image, X } from "lucide-react";
import { translate as i18nText } from "@/i18n";
import styles from "./AttachmentPreview.module.css";

export interface AttachmentPreviewItem {
  id: string;
  name: string;
  mimeType: string;
  size: number;
}

export interface AttachmentPreviewProps {
  attachments: AttachmentPreviewItem[];
  formatSize: (size: number) => string;
  onRemove: (id: string) => void;
}

export function AttachmentPreview({ attachments, formatSize, onRemove }: AttachmentPreviewProps) {
  if (!attachments.length) return null;

  return (
    <div className={styles.tray} aria-label={i18nText("auto.852ed1b89d5d", {}, "ai-chat")}>
      {attachments.map((attachment) => (
        <div key={attachment.id} className={styles.card}>
          <div className={styles.preview}><Image size={18} /></div>
          <span className={styles.details}>
            <strong className={styles.name}>{attachment.name}</strong>
            <small className={styles.metadata}>{i18nText("auto.9432014b3659", {}, "ai-chat")}{attachment.mimeType} · {formatSize(attachment.size)}</small>
          </span>
          <button
            className="icon-button"
            type="button"
            title={i18nText("auto.533c3c1c388a", {}, "ai-chat")}
            aria-label={i18nText("auto.76c1be36a0e7", { value0: attachment.name }, "ai-chat")}
            onClick={() => onRemove(attachment.id)}
          >
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
