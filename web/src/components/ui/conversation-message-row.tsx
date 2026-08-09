import { Bot } from "lucide-react";

import styles from "./studio-domains.module.css";

export interface ConversationMessageDisplay {
  role: "user" | "assistant";
  label?: string;
  content: string;
  timestamp: string;
}

export function ConversationMessageRow({ message }: { message: ConversationMessageDisplay }) {
  const isUser = message.role === "user";

  return <div className={isUser ? styles.userMessage : styles.assistantMessage}>
    {!isUser ? <span><Bot />{message.label}</span> : null}
    <p>{message.content}</p>
    <small>{message.timestamp}</small>
  </div>;
}
