import type { HTMLAttributes, ReactNode } from "react";
import styles from "./MessageItem.module.css";

export const messageItemStyles = styles;

export interface MessageItemProps extends Omit<HTMLAttributes<HTMLDivElement>, "role"> {
  messageRole: "user" | "assistant";
  children: ReactNode;
}

export function MessageItem({ messageRole, children, ...props }: MessageItemProps) {
  return (
    <div {...props} className={styles.root} data-role={messageRole}>
      {children}
    </div>
  );
}
