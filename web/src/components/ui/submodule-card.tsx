import * as React from "react";

import { cn } from "@/lib/utils";

import styles from "./submodule-card.module.css";

type SubmoduleCardProps = Omit<React.ComponentPropsWithoutRef<"button">, "title"> & {
  description: React.ReactNode;
  icon: React.ReactNode;
  title: React.ReactNode;
};

const SubmoduleCard = React.forwardRef<HTMLButtonElement, SubmoduleCardProps>(function SubmoduleCard(
  { className, description, icon, title, type = "button", ...props },
  ref,
) {
  return (
    <button
      {...props}
      ref={ref}
      className={cn(styles.root, className)}
      data-slot="submodule-card"
      type={type}
    >
      <span className={styles.icon} data-slot="submodule-card-icon" aria-hidden="true">{icon}</span>
      <span className={styles.copy}>
        <strong className={styles.title} data-slot="submodule-card-title">{title}</strong>
        <small className={styles.description} data-slot="submodule-card-description">{description}</small>
      </span>
      <span className={styles.arrow} aria-hidden="true">→</span>
    </button>
  );
});

export { SubmoduleCard };
export type { SubmoduleCardProps };
