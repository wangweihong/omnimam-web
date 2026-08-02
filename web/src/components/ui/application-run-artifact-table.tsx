import { ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { ApplicationArtifactRef } from "../../shared/api/generated/application-platform-client";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { EmptyState } from "./empty-state";
import { ListTableViewport } from "./list";

import { getAssetMediaTypeLabel, translate as i18nText } from "@/i18n";

interface ApplicationRunArtifactTableProps {
  refs: ApplicationArtifactRef[];
}

export function ApplicationRunArtifactTable({ refs }: ApplicationRunArtifactTableProps) {
  const navigate = useNavigate();
  return (
    <ListTableViewport>
      <div className="omni-table application-run-artifact-table">
        <div className="table-head application-run-artifact-row"><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.8983b59084a3", {}, "application-platform")}</span><span>{i18nText("auto.2728073460a8", {}, "application-platform")}</span><span>{i18nText("auto.33247bb54073", {}, "application-platform")}</span><span>{i18nText("auto.a2664b767297", {}, "application-platform")}</span><span>{i18nText("auto.168d3959a694", {}, "application-platform")}</span><span>{i18nText("auto.035b16f0f5eb", {}, "application-platform")}</span><span>{i18nText("auto.147d833e89ae", {}, "application-platform")}</span></div>
        {refs.length === 0 ? <EmptyState variant="row" inTable>{i18nText("auto.fa2ab7a03ce2", {}, "application-platform")}</EmptyState> : refs.map((ref, index) => {
          return (
            <div className="omni-table-row application-run-artifact-row" key={ref.id}>
              <span className="table-sequence-cell">{index + 1}</span>
              <span><strong>{ref.output_key}</strong><small>{ref.artifact_id} · #{ref.sequence}</small></span>
              <span>{getAssetMediaTypeLabel(ref.media_type)}</span>
              <span><StatusBadge value={ref.artifact_processing_status} /></span>
              <span><StatusBadge value={ref.artifact_registration_status} /></span>
              <span>{i18nText("terminology.artifact", {}, "application-platform")} v{ref.artifact_resource_version}<small>{i18nText("auto.d18b431d0a26", {}, "application-platform")}{ref.resource_version}</small></span>
              <span>{ref.last_error_code || "-"}</span>
              <span className="task-actions">
                <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.0a2728e49784", {
                  value0: ref.output_key
                }, "application-platform")} title={i18nText("auto.fb2be2d18559", {}, "application-platform")} onClick={() => navigate(`/assets/artifacts?keyword=${encodeURIComponent(ref.artifact_id)}`)}><ExternalLink /></Button>
                {ref.asset_id ? <Button variant="ghost" size="icon-sm" type="button" aria-label={i18nText("auto.eb952e7c687e", {
                  value0: ref.output_key
                }, "application-platform")} title={i18nText("auto.273534a3f154", {}, "application-platform")} onClick={() => navigate(`/assets/library/${encodeURIComponent(ref.asset_id || "")}`)}><ExternalLink /></Button> : null}
              </span>
            </div>
          );
        })}
      </div>
    </ListTableViewport>
  );
}
