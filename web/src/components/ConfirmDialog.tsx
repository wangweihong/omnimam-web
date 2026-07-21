import { useEffect } from "react";
import { AlertCircle, AlertTriangle, X } from "lucide-react";
import { toastErrorDetail } from "./ToastViewport";
import { translate } from "@/i18n";

interface ConfirmDialogProps {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  busy?: boolean;
  error?: unknown;
  closeOnBackdrop?: boolean;
  tone?: "default" | "danger";
  onCancel: () => void;
  onConfirm: () => void | Promise<void>;
}

export function ConfirmDialog({
  title,
  description,
  confirmLabel = translate("actions.confirm"),
  cancelLabel = translate("actions.cancel"),
  busy = false,
  error,
  closeOnBackdrop = true,
  tone = "default",
  onCancel,
  onConfirm
}: ConfirmDialogProps) {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape" && !busy) {
        onCancel();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [busy, onCancel]);

  return (
    <div className="asset-modal-backdrop" role="presentation" onClick={() => closeOnBackdrop && !busy && onCancel()}>
      <div className="settings-dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-busy={busy} onClick={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <div className="confirm-dialog-head">
            <span className={`confirm-dialog-icon ${tone === "danger" ? "danger" : ""}`}>
              <AlertTriangle size={16} />
            </span>
            <div>
              <h3>{title}</h3>
              <small>{description}</small>
            </div>
          </div>
          <button className="icon-button button" type="button" aria-label={translate("actions.close")} disabled={busy} onClick={onCancel}>
            <X size={16} />
          </button>
        </div>
        {error ? (
          <div className="confirm-dialog-error" role="alert">
            <AlertCircle size={16} />
            <span>{toastErrorDetail(error)}</span>
          </div>
        ) : null}
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button className={`button ${tone === "danger" ? "danger" : "primary"}`} type="button" disabled={busy} onClick={() => void onConfirm()}>
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
