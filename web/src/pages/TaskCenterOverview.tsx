import { useQuery } from "@tanstack/react-query";
import { Atom, CalendarClock, GitBranch, Layers3, Play, RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";

import {
  Button,
  DomainActions,
  DomainHero,
  DomainPage,
  DomainSummary,
  Progress,
  RecentContent,
  SubmoduleCard,
  SubmoduleGrid,
  WorkItem,
} from "../components/ui";
import {
  list_atomic_tasks,
  type AtomicTask,
  type AtomicTaskStatus,
} from "../shared/api/generated/task-center-client";
import { queryKeys } from "../shared/query-keys";
import { formatDateTime, formatNumber, getStatusLabel, getTaskDisplayName } from "../i18n";

interface TaskCenterOverviewProps {
  canManageSchedules: boolean;
  canOperateAtomic: boolean;
  canOperateGroups: boolean;
}

const summaryStatuses = ["RUNNING", "PENDING", "FAILED"] as const satisfies readonly AtomicTaskStatus[];

export function TaskCenterOverview({ canManageSchedules, canOperateAtomic, canOperateGroups }: TaskCenterOverviewProps) {
  const { t } = useTranslation("task-center");
  const navigate = useNavigate();
  const recentQuery = useQuery({
    queryKey: queryKeys.tasks.atomicList({ overview: "recent" }),
    enabled: canOperateAtomic,
    queryFn: () => list_atomic_tasks({ page_num: 0, page_size: 3 }),
  });
  const runningQuery = useTaskStatusSummary("RUNNING", canOperateAtomic);
  const pendingQuery = useTaskStatusSummary("PENDING", canOperateAtomic);
  const failedQuery = useTaskStatusSummary("FAILED", canOperateAtomic);
  const unavailable = t("overview.summary.unavailable");
  const recentTasks = recentQuery.data?.items ?? [];
  const allPath = canOperateAtomic
    ? "/task-center/atomic"
    : canOperateGroups
      ? "/task-center/dags"
      : canManageSchedules
        ? "/task-center/schedules"
        : undefined;

  const submodules = [
    canOperateAtomic ? { id: "running", icon: <Play />, path: "/task-center/atomic?status=RUNNING" } : null,
    canOperateAtomic ? { id: "atomic", icon: <Atom />, path: "/task-center/atomic" } : null,
    canOperateGroups ? { id: "groups", icon: <Layers3 />, path: "/task-center/groups" } : null,
    canOperateGroups ? { id: "dags", icon: <GitBranch />, path: "/task-center/dags" } : null,
    canManageSchedules ? { id: "schedules", icon: <CalendarClock />, path: "/task-center/schedules" } : null,
    canOperateAtomic ? { id: "failures", icon: <RotateCcw />, path: "/task-center/atomic?status=FAILED" } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  const recentState = !canOperateAtomic
    ? t("overview.recent.restricted")
    : recentQuery.isLoading
      ? t("overview.recent.loading")
      : recentQuery.isError
        ? t("overview.recent.loadFailed")
        : recentTasks.length
          ? undefined
          : t("overview.recent.empty");

  return (
    <DomainPage
      tone="tasks"
      hero={<DomainHero
        eyebrow={t("overview.hero.eyebrow")}
        title={t("overview.hero.title")}
        description={t("overview.hero.description")}
        actions={<DomainActions>
          {canOperateAtomic ? <>
            <Button type="button" onClick={() => navigate("/task-center/atomic?status=RUNNING")}>{t("overview.hero.viewRunning")}</Button>
            <Button type="button" variant="outline" onClick={() => navigate("/task-center/atomic?status=FAILED")}>{t("overview.hero.viewFailures")}</Button>
          </> : canOperateGroups ? (
            <Button type="button" onClick={() => navigate("/task-center/dags")}>{t("overview.hero.viewDags")}</Button>
          ) : canManageSchedules ? (
            <Button type="button" onClick={() => navigate("/task-center/schedules")}>{t("overview.hero.viewSchedules")}</Button>
          ) : null}
        </DomainActions>}
      />}
      submodules={(
        <SubmoduleGrid
          title={t("overview.submodules.title")}
          description={t("overview.submodules.description")}
          action={allPath ? <Button type="button" variant="ghost" onClick={() => navigate(allPath)}>{t("overview.viewAll")}</Button> : null}
        >
          {submodules.map((item) => (
            <SubmoduleCard
              key={item.id}
              icon={item.icon}
              title={t(`overview.submodules.items.${item.id}.title`)}
              description={t(`overview.submodules.items.${item.id}.description`)}
              onClick={() => navigate(item.path)}
            />
          ))}
        </SubmoduleGrid>
      )}
      summary={(
        <DomainSummary
          title={t("overview.summary.title")}
          description={t("overview.summary.description")}
          meta={t("overview.realtime")}
          items={[
            { label: t("overview.summary.running"), value: formatMetric(runningQuery.data?.total, unavailable) },
            { label: t("overview.summary.queued"), value: formatMetric(pendingQuery.data?.total, unavailable) },
            { label: t("overview.summary.completedToday"), value: unavailable },
            { label: t("overview.summary.failed"), value: formatMetric(failedQuery.data?.total, unavailable) },
          ]}
        />
      )}
      recent={(
        <RecentContent
          title={t("overview.recent.title")}
          description={t("overview.recent.description")}
          action={canOperateAtomic ? <Button type="button" variant="ghost" onClick={() => navigate("/task-center/atomic")}>{t("overview.filter")}</Button> : null}
          state={recentState}
        >
          {recentTasks.map((task, index) => (
            <WorkItem
              key={task.id}
              thumbnail={taskInitials(task)}
              tone={(["blue", "green", "lavender"] as const)[index % 3]}
              title={taskName(task)}
              meta={t("overview.recent.itemMeta", {
                status: getStatusLabel(task.status),
                time: formatDateTime(task.updated_at),
              })}
              trailing={<TaskProgress task={task} />}
              onClick={() => navigate(`/task-center/atomic/${encodeURIComponent(task.id)}`)}
            />
          ))}
        </RecentContent>
      )}
    />
  );
}

function useTaskStatusSummary(status: typeof summaryStatuses[number], enabled: boolean) {
  return useQuery({
    queryKey: queryKeys.tasks.atomicList({ overview: "summary", status }),
    enabled,
    queryFn: () => list_atomic_tasks({ page_num: 0, page_size: 1, status }),
  });
}

function TaskProgress({ task }: { task: AtomicTask }) {
  const percentage = Math.round(Math.max(0, Math.min(1, task.progress)) * 100);
  return <Progress aria-label={`${taskName(task)}: ${percentage}%`} label={`${percentage}%`} value={percentage} active={task.status === "RUNNING"} />;
}

function taskName(task: AtomicTask) {
  return getTaskDisplayName({ name: task.name || task.function_ref, nameI18n: task.name_i18n });
}

function taskInitials(task: AtomicTask) {
  const words = taskName(task).trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "--";
  if (words.length > 1) return words.slice(0, 2).map((word) => word[0]).join("").toLocaleUpperCase();
  return [...words[0]].slice(0, 2).join("").toLocaleUpperCase();
}

function formatMetric(value: number | undefined, fallback: string) {
  return value === undefined ? fallback : formatNumber(value);
}

export type { TaskCenterOverviewProps };
