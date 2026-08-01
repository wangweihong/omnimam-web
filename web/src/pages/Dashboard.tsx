import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import {
  ActivityItem,
  Button,
  DashboardHero,
  ModuleCard,
  Panel,
  PanelHeader,
  PanelMeta,
  PanelTitle,
  Progress,
  SectionHeader,
  WorkItem,
} from "../components/ui";

import styles from "./Dashboard.module.css";

export interface DashboardModule {
  id: string;
  itemCount: number;
  path: string;
  title: string;
}

interface Props {
  modules: DashboardModule[];
}

const modulePresentation = {
  assets: { icon: "◫", tone: "green" },
  "ai-chat": { icon: "◎", tone: "orange" },
  applications: { icon: "◈", tone: "purple" },
  "task-center": { icon: "✓", tone: "teal" },
  canvases: { icon: "✦", tone: "blue" },
  providers: { icon: "⌬", tone: "amber" },
} as const;

const fallbackPresentation = { icon: "◇", tone: "gray" } as const;

const recentWork = [
  { id: "canvas", thumbnail: "CV", tone: "blue", progress: 72, path: "/canvases" },
  { id: "application", thumbnail: "AP", tone: "purple", progress: 100, path: "/applications/apps" },
  { id: "collection", thumbnail: "AL", tone: "green", progress: 48, path: "/assets/collections" },
] as const;

const systemActivity = [
  { id: "worker", tone: "good" },
  { id: "models", tone: "warning" },
  { id: "appStudio", tone: "blue" },
] as const;

export function Dashboard({ modules }: Props) {
  const { t } = useTranslation("canvas");
  const navigate = useNavigate();

  return (
    <section>
      <DashboardHero
        eyebrow={t("dashboard.hero.status")}
        title={t("dashboard.hero.title")}
        description={t("dashboard.hero.description")}
        actions={[
          { label: t("dashboard.hero.newCanvas"), onClick: () => navigate("/canvases") },
          { label: t("dashboard.hero.assets"), onClick: () => navigate("/assets"), variant: "secondary" },
          { label: t("dashboard.hero.models"), onClick: () => navigate("/providers"), variant: "secondary" },
        ]}
        stats={[
          { label: "Assets", value: "12,846", detail: t("dashboard.hero.stats.assets") },
          { label: "Running", value: "18", detail: t("dashboard.hero.stats.running") },
          { label: "Models", value: "37", detail: t("dashboard.hero.stats.models") },
          { label: "Storage", value: "68%", detail: "8.2 TB / 12 TB" },
        ]}
      />
      <section className={styles.modulesSection} aria-labelledby="dashboard-modules-title">
        <SectionHeader
          headingId="dashboard-modules-title"
          title={t("dashboard.modules.title")}
          description={t("dashboard.modules.description")}
          actions={<Button type="button" variant="ghost">{t("dashboard.modules.customize")}</Button>}
        />
        <div className={styles.moduleGrid}>
          {modules.map((module) => {
            const presentation = modulePresentation[module.id as keyof typeof modulePresentation] ?? fallbackPresentation;
            return (
              <ModuleCard
                key={module.id}
                icon={presentation.icon}
                tone={presentation.tone}
                title={module.title}
                description={t(`dashboard.modules.cards.${module.id}.description`)}
                status={t("dashboard.modules.available")}
                meta={t("dashboard.modules.entryCount", { count: module.itemCount })}
                onClick={() => navigate(module.path)}
              />
            );
          })}
        </div>
      </section>
      <section className={styles.dashboardPanels} aria-label={t("dashboard.overview.ariaLabel")}>
        <Panel as="section" aria-labelledby="dashboard-recent-work-title">
          <PanelHeader>
            <div>
              <PanelTitle id="dashboard-recent-work-title">{t("dashboard.recentWork.title")}</PanelTitle>
              <PanelMeta>{t("dashboard.recentWork.description")}</PanelMeta>
            </div>
            <Button type="button" variant="ghost">{t("dashboard.recentWork.viewAll")}</Button>
          </PanelHeader>
          <div className={styles.workList}>
            {recentWork.map((item) => (
              <WorkItem
                key={item.id}
                thumbnail={item.thumbnail}
                tone={item.tone}
                title={t(`dashboard.recentWork.items.${item.id}.title`)}
                meta={t(`dashboard.recentWork.items.${item.id}.meta`)}
                trailing={(
                  <Progress
                    aria-label={t("dashboard.recentWork.progressLabel", {
                      title: t(`dashboard.recentWork.items.${item.id}.title`),
                    })}
                    label={item.progress === 100 ? t("dashboard.recentWork.ready") : undefined}
                    value={item.progress}
                  />
                )}
                onClick={() => navigate(item.path)}
              />
            ))}
          </div>
        </Panel>

        <Panel as="section" aria-labelledby="dashboard-system-activity-title">
          <PanelHeader>
            <div>
              <PanelTitle id="dashboard-system-activity-title">{t("dashboard.systemActivity.title")}</PanelTitle>
              <PanelMeta>{t("dashboard.systemActivity.description")}</PanelMeta>
            </div>
            <PanelMeta>{t("dashboard.systemActivity.live")}</PanelMeta>
          </PanelHeader>
          <div className={styles.activityList}>
            {systemActivity.map((item) => (
              <ActivityItem
                key={item.id}
                tone={item.tone}
                title={t(`dashboard.systemActivity.items.${item.id}.title`)}
                meta={t(`dashboard.systemActivity.items.${item.id}.meta`)}
              />
            ))}
          </div>
        </Panel>
      </section>
    </section>
  );
}
