import { ExternalLink, ImageOff } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { ApplicationArtifactRef } from "../../shared/api/generated/application-platform-client";
import type { Artifact } from "../../shared/api/generated/asset-library-client";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { ListTableViewport } from "./list";

interface ApplicationRunArtifactTableProps {
  refs: ApplicationArtifactRef[];
  facts: Map<string, Artifact>;
  loadingIds: Set<string>;
  errorIds: Set<string>;
}

export function ApplicationRunArtifactTable({ refs, facts, loadingIds, errorIds }: ApplicationRunArtifactTableProps) {
  const navigate = useNavigate();
  return (
    <ListTableViewport>
      <div className="table application-run-artifact-table">
        <div className="table-head application-run-artifact-row"><span>序号</span><span>预览</span><span>输出</span><span>处理状态</span><span>登记状态</span><span>版本</span><span>错误</span><span>操作</span></div>
        {refs.length === 0 ? <div className="table-row task-empty-row">暂无 Artifact</div> : refs.map((ref, index) => {
          const fact = facts.get(ref.artifact_id);
          const preview = controlledMediaURL(fact?.preview_ref || fact?.thumbnail_ref);
          const assetID = fact?.asset_id || ref.asset_id;
          return (
            <div className="table-row application-run-artifact-row" key={ref.id}>
              <span className="table-sequence-cell">{index + 1}</span>
              <span className="application-run-artifact-preview">{preview ? <img src={preview} alt={`${ref.output_key} 预览`} /> : <ImageOff aria-label="暂无预览" />}</span>
              <span><strong>{ref.output_key}</strong><small>{ref.artifact_id} · #{ref.sequence}</small></span>
              <span><StatusBadge value={fact?.processing_status || ref.artifact_processing_status} /></span>
              <span><StatusBadge value={fact?.registration_status || ref.artifact_registration_status} /></span>
              <span>Artifact v{fact?.resource_version ?? ref.artifact_resource_version}<small>投影 v{ref.resource_version}</small></span>
              <span>{fact?.processing_error_code || fact?.registration_error_code || ref.last_error_code || (errorIds.has(ref.artifact_id) ? "事实暂不可用" : loadingIds.has(ref.artifact_id) ? "读取中" : "-")}</span>
              <span className="task-actions">
                <Button variant="ghost" size="icon-sm" type="button" aria-label={`查看 Artifact ${ref.output_key}`} title="查看 Artifact" onClick={() => navigate(`/assets/artifacts?keyword=${encodeURIComponent(ref.artifact_id)}`)}><ExternalLink /></Button>
                {assetID ? <Button variant="ghost" size="icon-sm" type="button" aria-label={`查看素材 ${ref.output_key}`} title="查看素材" onClick={() => navigate(`/assets/library/${encodeURIComponent(assetID)}`)}><ExternalLink /></Button> : null}
              </span>
            </div>
          );
        })}
      </div>
    </ListTableViewport>
  );
}

function controlledMediaURL(value?: string | null) {
  if (!value) return null;
  if (value.startsWith("/")) return value;
  try {
    const url = new URL(value);
    return url.protocol === "https:" || url.protocol === "http:" ? value : null;
  } catch {
    return null;
  }
}
