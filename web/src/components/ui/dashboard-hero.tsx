import { Button } from "./button";
import styles from "./dashboard-hero.module.css";

export interface DashboardHeroAction {
  label: string;
  onClick: () => void;
  variant?: "primary" | "secondary";
}

export interface DashboardHeroStat {
  detail: string;
  label: string;
  value: string;
}

interface DashboardHeroProps {
  actions: DashboardHeroAction[];
  description: string;
  eyebrow: string;
  stats: DashboardHeroStat[];
  title: string;
}

export function DashboardHero({ actions, description, eyebrow, stats, title }: DashboardHeroProps) {
  return (
    <section className={styles.root} aria-labelledby="dashboard-hero-title" data-slot="dashboard-hero">
      <div className={styles.grid}>
        <div>
          <span className={styles.eyebrow}>{eyebrow}</span>
          <h1 className={styles.title} id="dashboard-hero-title">{title}</h1>
          <p className={styles.description}>{description}</p>
          <div className={styles.actions}>
            {actions.map((action) => (
              <Button
                key={action.label}
                className={action.variant === "secondary" ? styles.secondaryAction : undefined}
                type="button"
                variant={action.variant === "secondary" ? "outline" : "default"}
                onClick={action.onClick}
              >
                {action.label}
              </Button>
            ))}
          </div>
        </div>

        <div className={styles.stats}>
          {stats.map((stat) => (
            <div className={styles.stat} data-slot="dashboard-hero-stat" key={stat.label}>
              <span className={styles.statLabel}>{stat.label}</span>
              <strong className={styles.statValue}>{stat.value}</strong>
              <small className={styles.statDetail}>{stat.detail}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
