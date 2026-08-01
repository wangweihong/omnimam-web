import type { ReactNode } from "react";

import styles from "./domain-hero.module.css";

interface DomainHeroProps {
  actions?: ReactNode;
  description: string;
  eyebrow: string;
  title: string;
}

export function DomainHero({ actions, description, eyebrow, title }: DomainHeroProps) {
  return (
    <section className={styles.root} aria-labelledby="domain-hero-title" data-slot="domain-hero">
      <div className={styles.content}>
        <span className={styles.eyebrow}>{eyebrow}</span>
        <h1 className={styles.title} id="domain-hero-title">{title}</h1>
        <p className={styles.description}>{description}</p>
        {actions}
      </div>
    </section>
  );
}

export type { DomainHeroProps };
