import { Archive, Bot, Network, PanelsTopLeft } from "lucide-react";
import type { ReactNode } from "react";
import type { MeResponse } from "@omnimam/shared";
import { PageHeader } from "../components/PageHeader";
import { Panel } from "../components/ui/panel";
import { useTranslation } from "react-i18next";

interface Props {
  me: MeResponse | null;
}

export function Dashboard({ me }: Props) {
  const { t } = useTranslation("canvas");
  return (
    <section>
      <PageHeader title={t("dashboard.title")} />
      <div className="metric-grid">
        <Metric icon={<Archive />} label={t("dashboard.assetPlane")} value={t("dashboard.assetMetadata")} />
        <Metric icon={<Bot />} label={t("dashboard.modelService")} value={t("dashboard.providerAdapters")} />
        <Metric icon={<Network />} label={t("dashboard.asyncTasks")} value={t("dashboard.dbQueue")} />
        <Metric icon={<PanelsTopLeft />} label={t("dashboard.canvas")} value={t("dashboard.canvasWorkflow")} />
      </div>
      <Panel className="two-col">
        <div>
          <h2>{t("dashboard.currentUser")}</h2>
          <dl className="info-list">
            <dt>ID</dt>
            <dd>{me?.user?.id || "-"}</dd>
            <dt>{t("dashboard.name")}</dt>
            <dd>{me?.user?.name || "-"}</dd>
            <dt>{t("dashboard.roles")}</dt>
            <dd>{me?.roles?.join(", ") || "-"}</dd>
          </dl>
        </div>
        <div>
          <h2>{t("dashboard.featureFlags")}</h2>
          <div className="tag-list">
            {Object.entries(me?.feature_flags || {}).map(([key, enabled]) => (
              <span key={key} className={enabled ? "tag" : "tag off"}>{key}</span>
            ))}
            {!Object.keys(me?.feature_flags || {}).length ? <span className="muted-text">{t("dashboard.noFeatureFlags")}</span> : null}
          </div>
        </div>
      </Panel>
    </section>
  );
}

function Metric({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="metric">
      <div className="metric-icon">{icon}</div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
