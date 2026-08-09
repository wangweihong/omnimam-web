import { useQuery } from "@tanstack/react-query";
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
import {
  list_assets,
  list_storage_backends,
  type BusinessError,
  type StorageBackendListResponse,
} from "../shared/api/generated/asset-library-client";
import { list_atomic_tasks } from "../shared/api/generated/task-center-client";
import { queryKeys } from "../shared/query-keys";

import styles from "./Dashboard.module.css";

export interface DashboardModule {
  description: string;
  id: string;
  itemCount: number;
  path: string;
  title: string;
}

interface Props {
  canReadAssets?: boolean;
  canReadRunningTasks?: boolean;
  canReadStorage?: boolean;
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

export function Dashboard({ canReadAssets = false, canReadRunningTasks = false, canReadStorage = false, modules }: Props) {
  const { t } = useTranslation("canvas");
  const navigate = useNavigate();
  const assets = useQuery({
    queryKey: [...queryKeys.assets.lists, "dashboard-count"],
    queryFn: async () => unwrap(await list_assets({ page_num: 0, page_size: 1 })),
    enabled: canReadAssets,
  });
  const runningTasks = useQuery({
    queryKey: queryKeys.tasks.atomicList({ status: "RUNNING", pageSize: 1 }),
    queryFn: () => list_atomic_tasks({ page_num: 0, page_size: 1, status: "RUNNING" }),
    enabled: canReadRunningTasks,
  });
  const storage = useQuery({
    queryKey: ["storage-backends", "dashboard-capacity"],
    queryFn: async () => unwrap(await list_storage_backends({ page_num: 0, page_size: 100 })),
    enabled: canReadStorage,
  });

  const assetCount = assets.data?.total;
  const runningTaskCount = runningTasks.data?.total;
  const storageCapacity = sumStorageQuota(storage.data);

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
          { label: "Assets", value: formatCount(assetCount), detail: t("dashboard.hero.stats.assets") },
          { label: "Running", value: formatCount(runningTaskCount), detail: t("dashboard.hero.stats.running") },
          { label: "Models", value: "37", detail: t("dashboard.hero.stats.models") },
          {
            label: "Storage",
            value: storageCapacity === undefined ? "-" : formatBytes(storageCapacity),
            detail: storage.data ? t("dashboard.hero.stats.storage", { count: storage.data.total }) : "-",
          },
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
                description={module.description}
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

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(value.message);
  return value as T;
}

function formatCount(value: number | undefined) {
  return value === undefined ? "-" : new Intl.NumberFormat().format(value);
}

function sumStorageQuota(value: StorageBackendListResponse | undefined) {
  if (!value) return undefined;
  return value.items.reduce((total, backend) => total + backend.quota, 0);
}

function formatBytes(value: number) {
  if (value < 1024) return `${value} B`;
  const units = ["KB", "MB", "GB", "TB", "PB"];
  let amount = value;
  let unit = -1;
  do {
    amount /= 1024;
    unit += 1;
  } while (amount >= 1024 && unit < units.length - 1);
  return `${amount.toFixed(amount >= 10 ? 0 : 1)} ${units[unit]}`;
}
