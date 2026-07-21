import { ApiError } from "@omnimam/shared";
import { getLocalizedErrorMessage, translate } from "@/i18n";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { createContext, type ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";

import { translate as i18nText } from "@/i18n";

export type ToastTone = "success" | "info" | "warning" | "error";

export interface ToastAction {
  label: string;
  onClick: () => void;
}

export interface ToastOptions {
  action?: ToastAction;
  durationMs?: number;
}

export interface ToastMessage {
  id: string;
  tone: ToastTone;
  title: string;
  detail?: string;
  action?: ToastAction;
  durationMs: number;
}

interface ToastViewportProps {
  messages: ToastMessage[];
  onDismiss: (id: string) => void;
}

interface ToastContextValue {
  show: (tone: ToastTone, title: string, detail?: string, options?: ToastOptions) => void;
  success: (title: string, detail?: string, options?: ToastOptions) => void;
  info: (title: string, detail?: string, options?: ToastOptions) => void;
  warning: (title: string, detail?: string, options?: ToastOptions) => void;
  error: (title: string, error: unknown) => void;
}

const toneIcons = {
  success: CheckCircle2,
  info: Info,
  warning: AlertTriangle,
  error: AlertCircle
};

const ToastContext = createContext<ToastContextValue | null>(null);

export function toastErrorDetail(error: unknown) {
  if (error instanceof ApiError) {
    return getLocalizedErrorMessage(error);
  }
  if (error instanceof Error) {
    return error.message;
  }
  return translate("errors.unknown");
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);

  const show = useCallback((tone: ToastTone, title: string, detail?: string, options?: ToastOptions) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setMessages((current) => [...current, { id, tone, title, detail, action: options?.action, durationMs: options?.durationMs ?? 3500 }].slice(-4));
  }, []);

  const dismiss = useCallback((id: string) => {
    setMessages((current) => current.filter((message) => message.id !== id));
  }, []);

  const value = useMemo<ToastContextValue>(() => ({
    show,
    success: (title, detail, options) => show("success", title, detail, options),
    info: (title, detail, options) => show("info", title, detail, options),
    warning: (title, detail, options) => show("warning", title, detail, options),
    error: (title, error) => show("error", title, toastErrorDetail(error))
  }), [show]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastViewport messages={messages} onDismiss={dismiss} />
    </ToastContext.Provider>
  );
}

export function useToast() {
  const toast = useContext(ToastContext);
  if (!toast) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return toast;
}

export function ToastViewport({ messages, onDismiss }: ToastViewportProps) {
  if (messages.length === 0) return null;

  return (
    <div className="toast-viewport" aria-live="polite" aria-relevant="additions text">
      {messages.map((message) => (
        <ToastItem key={message.id} message={message} onDismiss={onDismiss} />
      ))}
    </div>
  );
}

function ToastItem({ message, onDismiss }: { message: ToastMessage; onDismiss: (id: string) => void }) {
  const Icon = toneIcons[message.tone];
  const isActionable = Boolean(message.action);

  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(message.id), message.durationMs);
    return () => window.clearTimeout(timer);
  }, [message.durationMs, message.id, onDismiss]);

  function runAction() {
    message.action?.onClick();
    onDismiss(message.id);
  }

  return (
    <div className={`app-toast ${message.tone} ${isActionable ? "actionable" : ""}`} role="status">
      <Icon size={18} />
      <div>
        <strong>{message.title}</strong>
        {message.detail ? <p>{message.detail}</p> : null}
        {message.action ? (
          <button className="toast-action" type="button" onClick={runAction}>
            {message.action.label}
          </button>
        ) : null}
      </div>
      <button className="toast-close" type="button" onClick={() => onDismiss(message.id)} aria-label={i18nText("auto.944f918509fa", {}, "common")}>
        <X size={15} />
      </button>
    </div>
  );
}
