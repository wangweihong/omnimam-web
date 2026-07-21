import { ExternalLink } from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { ApplicationArtifactRef } from "../../shared/api/generated/application-platform-client";
import { StatusBadge } from "../StatusBadge";
import { Button } from "./button";
import { ListTableViewport } from "./list";

interface ApplicationRunArtifactTableProps {
  refs: ApplicationArtifactRef[];
}

export function ApplicationRunArtifactTable({ refs }: ApplicationRunArtifactTableProps) {
  const navigate = useNavigate();
  return (
    <ListTableViewport>
      <div className="table application-run-artifact-table">
        <div className="table-head application-run-artifact-row"><span>序号</span><span>输出</span><span>媒体类型</span><span>处理状态</span><span>登记状态</span><span>版本</span><span>错误</span><span>操作</span></div>
        {refs.length === 0 ? <div className="table-row task-empty-row">暂无 Artifact</div> : refs.map((ref, index) => {
          return (
            <div className="table-row application-run-artifact-row" key={ref.id}>
              <span className="table-sequence-cell">{index + 1}</span>
              <span><strong>{ref.output_key}</strong><small>{ref.artifact_id} · #{ref.sequence}</small></span>
              <span>{ref.media_type}</span>
              <span><StatusBadge value={ref.artifact_processing_status} /></span>
              <span><StatusBadge value={ref.artifact_registration_status} /></span>
              <span>Artifact v{ref.artifact_resource_version}<small>投影 v{ref.resource_version}</small></span>
              <span>{ref.last_error_code || "-"}</span>
              <span className="task-actions">
                <Button variant="ghost" size="icon-sm" type="button" aria-label={`查看 Artifact ${ref.output_key}`} title="查看 Artifact" onClick={() => navigate(`/assets/artifacts?keyword=${encodeURIComponent(ref.artifact_id)}`)}><ExternalLink /></Button>
                {ref.asset_id ? <Button variant="ghost" size="icon-sm" type="button" aria-label={`查看素材 ${ref.output_key}`} title="查看素材" onClick={() => navigate(`/assets/library/${encodeURIComponent(ref.asset_id || "")}`)}><ExternalLink /></Button> : null}
              </span>
            </div>
          );
        })}
      </div>
    </ListTableViewport>
  );
}
