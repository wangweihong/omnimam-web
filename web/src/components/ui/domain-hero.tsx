import type { ReactNode } from "react";

import styles from "./domain-hero.module.css";

interface DomainHeroProps {
  actions?: ReactNode;
  description: string;
  eyebrow: string;
  metrics?: Array<{
    label: ReactNode;
    value: ReactNode;
    detail?: ReactNode;
  }>;
  title: string;
}

export function DomainHero({ actions, description, eyebrow, metrics, title }: DomainHeroProps) {
  return (
    <section className={styles.root} aria-labelledby="domain-hero-title" data-slot="domain-hero">
      <div className={styles.layout}>
        <div className={styles.content}>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h1 className={styles.title} id="domain-hero-title">{title}</h1>
          <p className={styles.description}>{description}</p>
          {actions}
        </div>
        {metrics?.length ? (
          <div className={styles.metrics} aria-label={`${title} metrics`}>
            {metrics.slice(0, 4).map((metric, index) => (
              <div className={styles.metric} key={index}>
                <span>{metric.label}</span>
                <strong>{metric.value}</strong>
                {metric.detail ? <small>{metric.detail}</small> : null}
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}

export type { DomainHeroProps };
