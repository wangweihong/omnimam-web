import type { ReactNode } from "react";
import styles from "./MessageList.module.css";

export interface MessageListProps {
  children: ReactNode;
  empty: boolean;
  emptyContent: ReactNode;
}

export function MessageList({ children, empty, emptyContent }: MessageListProps) {
  return (
    <main className={styles.root}>
      {children}
      {empty ? <div className={styles.empty}>{emptyContent}</div> : null}
    </main>
  );
}
