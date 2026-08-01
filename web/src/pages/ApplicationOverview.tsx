import { useQuery } from "@tanstack/react-query";
import { Activity, Boxes, FileCode2, GitBranch, Workflow } from "lucide-react";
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
  list_applications,
  type Application,
} from "../shared/api/generated/application-platform-client";
import { queryKeys } from "../shared/query-keys";
import { formatDateTime, formatNumber } from "../i18n";

interface ApplicationOverviewProps {
  canManageApplications: boolean;
  canManageTemplates: boolean;
  canReadApplications: boolean;
  canReadCapabilities: boolean;
  canReadEngines: boolean;
  canReadWorkflows: boolean;
}

export function ApplicationOverview({
  canManageApplications,
  canManageTemplates,
  canReadApplications,
  canReadCapabilities,
  canReadEngines,
  canReadWorkflows,
}: ApplicationOverviewProps) {
  const { t } = useTranslation("application-platform");
  const navigate = useNavigate();
  const applicationsQuery = useQuery({
    queryKey: [...queryKeys.applications.lists, "overview"],
    enabled: canReadApplications,
    queryFn: () => list_applications({ page_num: 0, page_size: 3 }),
  });
  const recentApplications = applicationsQuery.data?.items ?? [];
  const unavailable = t("overview.summary.unavailable");
  const submodules = [
    canReadApplications ? { id: "applications", icon: <Boxes />, path: "/applications/apps" } : null,
    canManageTemplates ? { id: "templates", icon: <FileCode2 />, path: "/applications/templates" } : null,
    canReadWorkflows ? { id: "workflows", icon: <GitBranch />, path: "/applications/workflows" } : null,
    canReadCapabilities ? { id: "capabilities", icon: <Workflow />, path: "/applications/provider-capabilities" } : null,
    canReadEngines ? { id: "engines", icon: <Activity />, path: "/applications/engines" } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  const recentState = !canReadApplications
    ? t("overview.recent.restricted")
    : applicationsQuery.isLoading
      ? t("overview.recent.loading")
      : applicationsQuery.isError
        ? t("overview.recent.loadFailed")
        : recentApplications.length
          ? undefined
          : t("overview.recent.empty");

  return (
    <DomainPage
      tone="apps"
      hero={<DomainHero
        eyebrow={t("overview.hero.eyebrow")}
        title={t("overview.hero.title")}
        description={t("overview.hero.description")}
        actions={canManageApplications ? <DomainActions>
          <Button type="button" onClick={() => navigate("/applications/apps?create=1")}>{t("overview.hero.newApplication")}</Button>
        </DomainActions> : null}
      />}
      submodules={(
        <SubmoduleGrid
          title={t("overview.submodules.title")}
          description={t("overview.submodules.description")}
          action={canReadApplications ? <Button type="button" variant="ghost" onClick={() => navigate("/applications/apps")}>{t("overview.viewAll")}</Button> : null}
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
            { label: t("overview.summary.allApplications"), value: formatMetric(applicationsQuery.data?.total, unavailable) },
            { label: t("overview.summary.published"), value: unavailable },
            { label: t("overview.summary.drafts"), value: unavailable },
            { label: t("overview.summary.runsToday"), value: unavailable },
          ]}
        />
      )}
      recent={(
        <RecentContent
          title={t("overview.recent.title")}
          description={t("overview.recent.description")}
          action={canReadApplications ? <Button type="button" variant="ghost" onClick={() => navigate("/applications/apps")}>{t("overview.filter")}</Button> : null}
          state={recentState}
        >
          {recentApplications.map((application) => (
            <WorkItem
              key={application.id}
              thumbnail={applicationInitials(application.name)}
              tone="purple"
              title={application.name}
              meta={t("overview.recent.itemMeta", {
                visibility: application.visibility === "global" ? t("overview.visibility.global") : t("overview.visibility.private"),
                status: application.current_version_id ? t("overview.status.published") : t("overview.status.draft"),
                time: formatDateTime(application.updated_at),
              })}
              trailing={<ApplicationVersionProgress application={application} publishedLabel={t("overview.status.published")} draftLabel={t("overview.status.draft")} />}
              onClick={() => navigate(`/applications/apps/${encodeURIComponent(application.id)}`)}
            />
          ))}
        </RecentContent>
      )}
    />
  );
}

function ApplicationVersionProgress({ application, draftLabel, publishedLabel }: { application: Application; draftLabel: string; publishedLabel: string }) {
  const published = Boolean(application.current_version_id);
  const label = published ? publishedLabel : draftLabel;
  return <Progress aria-label={`${application.name}: ${label}`} aria-valuetext={label} label={label} value={published ? 100 : 0} />;
}

function formatMetric(value: number | undefined, fallback: string) {
  return value === undefined ? fallback : formatNumber(value);
}

function applicationInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "--";
  if (words.length > 1) return words.slice(0, 2).map((word) => word[0]).join("").toLocaleUpperCase();
  return [...words[0]].slice(0, 2).join("").toLocaleUpperCase();
}

export type { ApplicationOverviewProps };
