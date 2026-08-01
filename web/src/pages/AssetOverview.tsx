import { useQuery } from "@tanstack/react-query";
import { FolderTree, Images, PackageOpen, Trash2 } from "lucide-react";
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
  list_assets,
  type BusinessError,
  type UserAsset,
} from "../shared/api/generated/asset-library-client";
import { queryKeys } from "../shared/query-keys";
import { formatDateTime, formatNumber, getAssetMediaTypeLabel, getLocalizedErrorMessage, getStatusLabel } from "../i18n";
import type { AssetPermissions } from "./Assets";

interface AssetOverviewProps {
  canReadAssets: boolean;
  permissions: AssetPermissions;
}

const assetToneByMediaType = {
  image: "green",
  video: "blue",
  audio: "purple",
  text: "orange",
  document: "lavender",
  model_3d: "neutral",
  prompt: "purple",
  prompt_template: "lavender",
  pdf: "orange",
  other: "neutral",
} as const;

export function AssetOverview({ canReadAssets, permissions }: AssetOverviewProps) {
  const { t } = useTranslation("asset-library");
  const navigate = useNavigate();
  const overviewQuery = useQuery({
    queryKey: [...queryKeys.assets.lists, "overview"],
    enabled: canReadAssets,
    queryFn: async () => unwrap(await list_assets({
      page_num: 0,
      page_size: 3,
      status: "active",
      sort_field: "updated_at",
      sort_order: "desc",
    })),
  });

  const submodules = [
    canReadAssets ? {
      id: "browser",
      icon: <Images />,
      path: "/assets/library",
    } : null,
    permissions.canReadCollections ? {
      id: "collections",
      icon: <FolderTree />,
      path: "/assets/collections",
    } : null,
    permissions.canReadArtifacts ? {
      id: "artifacts",
      icon: <PackageOpen />,
      path: "/assets/artifacts",
    } : null,
    canReadAssets && permissions.canDelete ? {
      id: "recycleBin",
      icon: <Trash2 />,
      path: "/assets/recycle-bin",
    } : null,
  ].filter((item): item is NonNullable<typeof item> => Boolean(item));

  const total = overviewQuery.data?.total;
  const recentAssets = overviewQuery.data?.items ?? [];
  const unavailable = t("overview.summary.unavailable");

  return (
    <DomainPage
      tone="assets"
      hero={<DomainHero
        eyebrow={t("overview.hero.eyebrow")}
        title={t("overview.hero.title")}
        description={t("overview.hero.description")}
        actions={<DomainActions>
          {permissions.canUpload ? (
            <Button type="button" onClick={() => navigate("/assets/library")}>{t("overview.hero.upload")}</Button>
          ) : null}
          {permissions.canManageCollections ? (
            <Button type="button" variant="outline" onClick={() => navigate("/assets/collections")}>{t("overview.hero.newCollection")}</Button>
          ) : null}
        </DomainActions>}
      />}
      submodules={(
        <SubmoduleGrid
          title={t("overview.submodules.title")}
          description={t("overview.submodules.description")}
          action={canReadAssets ? <Button type="button" variant="ghost" onClick={() => navigate("/assets/library")}>{t("overview.viewAll")}</Button> : null}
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
            { label: t("overview.summary.allAssets"), value: formatMetric(total, unavailable) },
            { label: t("overview.summary.addedToday"), value: unavailable },
            { label: t("overview.summary.processing"), value: unavailable },
            { label: t("overview.summary.storageUsed"), value: unavailable },
          ]}
        />
      )}
      recent={(
        <RecentContent
          title={t("overview.recent.title")}
          description={t("overview.recent.description")}
          action={<Button type="button" variant="ghost" onClick={() => navigate("/assets/library")}>{t("overview.filter")}</Button>}
          state={!recentAssets.length ? (overviewQuery.isLoading ? t("overview.recent.loading") : t("overview.recent.empty")) : undefined}
        >
          {recentAssets.map((asset) => (
            <WorkItem
              key={asset.id}
              thumbnail={assetInitials(asset.display_name)}
              tone={assetToneByMediaType[asset.media_type]}
              title={asset.display_name}
              meta={t("overview.recent.itemMeta", {
                type: getAssetMediaTypeLabel(asset.media_type),
                time: formatDateTime(asset.updated_at),
              })}
              trailing={<AssetStatusProgress asset={asset} label={getStatusLabel(asset.current_version?.status ?? asset.status)} />}
              onClick={() => navigate(`/assets/library/${encodeURIComponent(asset.id)}`)}
            />
          ))}
        </RecentContent>
      )}
    />
  );
}

function AssetStatusProgress({ asset, label }: { asset: UserAsset; label: string }) {
  const status = asset.current_version?.status;
  const complete = status === "ready" || status === "ready_with_warnings";
  return <Progress aria-label={`${asset.display_name}: ${label}`} aria-valuetext={label} label={label} value={complete ? 100 : 0} />;
}

function formatMetric(value: number | undefined, fallback: string) {
  return value === undefined ? fallback : formatNumber(value);
}

function assetInitials(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (!words.length) return "--";
  if (words.length > 1) return words.slice(0, 2).map((word) => word[0]).join("").toLocaleUpperCase();
  return [...words[0]].slice(0, 2).join("").toLocaleUpperCase();
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
