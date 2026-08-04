import * as React from "react";

import { cn } from "@/lib/utils";

import { Panel, PanelHeader, PanelMeta, PanelTitle } from "./panel";
import styles from "./domain-page.module.css";

type DomainPageTone = "agents" | "apps" | "appstudio" | "assets" | "canvas" | "models" | "system" | "tasks";

interface DomainPageProps extends Omit<React.ComponentPropsWithoutRef<"section">, "children"> {
  hero: React.ReactNode;
  recent: React.ReactNode;
  submodules?: React.ReactNode;
  summary: React.ReactNode;
  tone: DomainPageTone;
}

function DomainPage({ className, hero, recent, submodules, summary, tone, ...props }: DomainPageProps) {
  return (
    <section
      {...props}
      className={cn(styles.root, styles[tone], className)}
      data-domain={tone}
      data-slot="domain-page"
    >
      {hero}
      <div className={styles.columns} data-slot="domain-page-columns">
        {submodules ?? null}
        {summary}
      </div>
      {recent}
    </section>
  );
}

function DomainActions({ children, className, ...props }: React.ComponentPropsWithoutRef<"div">) {
  if (!React.Children.toArray(children).length) return null;

  return (
    <div {...props} className={cn(styles.actions, className)} data-slot="domain-actions">
      {children}
    </div>
  );
}

interface DomainPanelProps {
  action?: React.ReactNode;
  children: React.ReactNode;
  description: React.ReactNode;
  title: React.ReactNode;
}

function SubmoduleGrid({ action, children, description, title }: DomainPanelProps) {
  const titleId = React.useId();

  return (
    <Panel as="section" aria-labelledby={titleId} data-slot="submodule-grid">
      <PanelHeader>
        <div>
          <PanelTitle id={titleId}>{title}</PanelTitle>
          <PanelMeta>{description}</PanelMeta>
        </div>
        {action}
      </PanelHeader>
      <div className={styles.submoduleGrid} data-slot="submodule-grid-items">{children}</div>
    </Panel>
  );
}

interface DomainSummaryItem {
  label: React.ReactNode;
  value: React.ReactNode;
}

interface DomainSummaryProps extends Omit<DomainPanelProps, "action" | "children"> {
  items: DomainSummaryItem[];
  meta?: React.ReactNode;
}

function DomainSummary({ description, items, meta, title }: DomainSummaryProps) {
  const titleId = React.useId();

  return (
    <Panel as="section" aria-labelledby={titleId} data-slot="domain-summary">
      <PanelHeader>
        <div>
          <PanelTitle id={titleId}>{title}</PanelTitle>
          <PanelMeta>{description}</PanelMeta>
        </div>
        {meta === undefined ? null : <PanelMeta>{meta}</PanelMeta>}
      </PanelHeader>
      <div className={styles.summaryList} data-slot="domain-summary-list">
        {items.map((item, index) => (
          <div className={styles.summaryRow} data-slot="domain-summary-row" key={index}>
            <span className={styles.summaryLabel}>{item.label}</span>
            <strong className={styles.summaryValue}>{item.value}</strong>
          </div>
        ))}
      </div>
    </Panel>
  );
}

interface RecentContentProps extends DomainPanelProps {
  state?: React.ReactNode;
}

function RecentContent({ action, children, description, state, title }: RecentContentProps) {
  const titleId = React.useId();

  return (
    <Panel className={styles.recentPanel} as="section" aria-labelledby={titleId} data-slot="recent-content">
      <PanelHeader>
        <div>
          <PanelTitle id={titleId}>{title}</PanelTitle>
          <PanelMeta>{description}</PanelMeta>
        </div>
        {action}
      </PanelHeader>
      <div className={styles.recentList} data-slot="recent-content-list">
        {state === undefined ? children : <div className={styles.recentState} role="status">{state}</div>}
      </div>
    </Panel>
  );
}

export { DomainActions, DomainPage, DomainSummary, RecentContent, SubmoduleGrid };
export type { DomainPageProps, DomainPageTone, DomainSummaryItem, DomainSummaryProps, RecentContentProps };
