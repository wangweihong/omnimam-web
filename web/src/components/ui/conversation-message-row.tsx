import { Bot } from "lucide-react";
import type { ReactNode } from "react";

import styles from "./studio-domains.module.css";

export interface ConversationMessageDisplay {
  role: "user" | "assistant";
  label?: string;
  content: string;
  timestamp: string;
}

export function ConversationMessageRow({ message, status, actions }: { message: ConversationMessageDisplay; status?: ReactNode; actions?: ReactNode }) {
  const isUser = message.role === "user";

  return <div className={isUser ? styles.userMessage : styles.assistantMessage}>
    {!isUser ? <span><Bot />{message.label}{status}</span> : null}
    <p>{message.content}</p>
    {actions}
    <small>{message.timestamp}</small>
  </div>;
}
