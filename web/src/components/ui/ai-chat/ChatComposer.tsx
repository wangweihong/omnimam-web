import type { HTMLAttributes, ReactNode } from "react";
import styles from "./ChatComposer.module.css";

export const chatComposerStyles = styles;

export interface ChatComposerProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}

export function ChatComposer({ children, ...props }: ChatComposerProps) {
  return <footer {...props} className={styles.root}>{children}</footer>;
}
