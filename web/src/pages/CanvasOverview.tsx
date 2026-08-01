import { useQuery } from "@tanstack/react-query";
import { PanelsTopLeft } from "lucide-react";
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
  list_canvas_runs,
  list_canvases,
  type CanvasListItem,
  type ErrorResponse,
} from "../shared/api/generated/workflow-canvas-client";
import { queryKeys } from "../shared/query-keys";
import { formatDateTime, formatNumber } from "../i18n";

interface CanvasOverviewProps {
  canCreate: boolean;
  canRead: boolean;
  canReadRuns: boolean;
}

export function CanvasOverview({ canCreate, canRead, canReadRuns }: CanvasOverviewProps) {
  const { t } = useTranslation("canvas");
  const navigate = useNavigate();
  const canvasesQuery = useQuery({
    queryKey: [...queryKeys.canvases.lists, "overview"],
    enabled: canRead,
    queryFn: async () => unwrap(await list_canvases({
      page_num: 0,
      page_size: 3,
      sort_field: "updated_at",
      sort_order: "desc",
    })),
  });
  const runningQuery = useQuery({
    queryKey: [...queryKeys.canvases.root, "overview", "running"],
    enabled: canReadRuns,
    queryFn: async () => unwrap(await list_canvas_runs({
      page_num: 0,
      page_size: 1,
      status: "RUNNING",
      sort_field: "created_at",
      sort_order: "desc",
    })),
  });

  const recentCanvases = canvasesQuery.data?.items ?? [];
  const unavailable = t("overview.summary.unavailable");

  return (
    <DomainPage
      tone="canvas"
      hero={<DomainHero
        eyebrow={t("overview.hero.eyebrow")}
        title={t("overview.hero.title")}
        description={t("overview.hero.description")}
        actions={canCreate ? <DomainActions>
          <Button type="button" onClick={() => navigate("/canvases?create=1")}>{t("overview.hero.newCanvas")}</Button>
        </DomainActions> : null}
      />}
      submodules={(
        <SubmoduleGrid
          title={t("overview.submodules.title")}
          description={t("overview.submodules.description")}
          action={<Button type="button" variant="ghost" onClick={() => navigate("/canvases")}>{t("overview.viewAll")}</Button>}
        >
          <SubmoduleCard
            icon={<PanelsTopLeft />}
            title={t("overview.submodules.myCanvases.title")}
            description={t("overview.submodules.myCanvases.description")}
            onClick={() => navigate("/canvases")}
          />
        </SubmoduleGrid>
      )}
      summary={(
        <DomainSummary
          title={t("overview.summary.title")}
          description={t("overview.summary.description")}
          meta={t("overview.realtime")}
          items={[
            { label: t("overview.summary.totalCanvases"), value: formatMetric(canvasesQuery.data?.total, unavailable) },
            { label: t("overview.summary.running"), value: formatMetric(runningQuery.data?.total, unavailable) },
            { label: t("overview.summary.runsToday"), value: unavailable },
            { label: t("overview.summary.awaitingReview"), value: unavailable },
          ]}
        />
      )}
      recent={(
        <RecentContent
          title={t("overview.recent.title")}
          description={t("overview.recent.description")}
          action={<Button type="button" variant="ghost" onClick={() => navigate("/canvases")}>{t("overview.filter")}</Button>}
          state={!recentCanvases.length ? (canvasesQuery.isLoading ? t("overview.recent.loading") : t("overview.recent.empty")) : undefined}
        >
          {recentCanvases.map((canvas) => (
            <WorkItem
              key={canvas.canvas_id}
              thumbnail={canvasInitials(canvas.name)}
              tone="blue"
              title={canvas.name}
              meta={t("overview.recent.itemMeta", {
                visibility: canvas.visibility === "PROJECT" ? t("v17.project") : t("v17.private"),
                time: formatDateTime(canvas.updated_at),
              })}
              trailing={<CanvasVersionProgress canvas={canvas} draftLabel={t("v17.draft")} />}
              onClick={() => navigate(`/canvases/${encodeURIComponent(canvas.canvas_id)}`)}
            />
          ))}
        </RecentContent>
      )}
    />
  );
}

function CanvasVersionProgress({ canvas, draftLabel }: { canvas: CanvasListItem; draftLabel: string }) {
  const published = canvas.latest_version > 0;
  const label = published ? `v${canvas.latest_version}` : `${draftLabel} r${canvas.draft_revision}`;
  return <Progress aria-label={`${canvas.name}: ${label}`} aria-valuetext={label} label={label} value={published ? 100 : 0} />;
}

function formatMetric(value: number | undefined, fallback: string) {
  return value === undefined ? fallback : formatNumber(value);
}

function canvasInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "--";
  if (words.length > 1) return words.slice(0, 2).map((word) => word[0]).join("").toLocaleUpperCase();
  return [...words[0]].slice(0, 2).join("").toLocaleUpperCase();
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (value && typeof value === "object" && "code" in value && "retryable" in value) {
    const error = value as ErrorResponse;
    throw new Error(error.detail || error.message);
  }
  return value as T;
}
