import { useEffect, useState } from "react";

import { ApiErrorView } from "../ApiErrorView";
import { StatusBadge } from "../StatusBadge";
import {
  list_engine_instances,
  type EngineInstanceSummary,
} from "../../shared/api/generated/application-platform-client";
import { Button } from "./button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "./dialog";
import {
  ListPagination,
  ListSearchField,
  ListShell,
  ListTableViewport,
  ListToolbar,
} from "./list";

const pageSizes = [10, 20, 50, 100];

function EngineInstanceSelectorDialog({
  engineTypeID,
  title,
  selectedID,
  onCancel,
  onSelect,
}: {
  engineTypeID: string;
  title: string;
  selectedID: string;
  onCancel: () => void;
  onSelect: (engine: EngineInstanceSummary) => void;
}) {
  const [engines, setEngines] = useState<EngineInstanceSummary[]>([]);
  const [keyword, setKeyword] = useState("");
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  async function load(nextPage = pageNum) {
    setLoading(true);
    setError(null);
    try {
      const response = await list_engine_instances({
        page_num: nextPage,
        page_size: pageSize,
        keyword: keyword || undefined,
        application_engine_type_id: engineTypeID,
        sort_field: "name",
        sort_order: "asc",
      });
      setEngines(response.items || []);
      setTotal(response.total || 0);
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [pageNum, pageSize, engineTypeID]);

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="workflow-engine-selector-dialog">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
        </DialogHeader>
        <ApiErrorView error={error} title="无法加载引擎列表" />
        <ListShell className="workflow-engine-selector-list">
          <ListToolbar leading={<strong>引擎列表</strong>}>
            <ListSearchField
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key !== "Enter") return;
                event.preventDefault();
                pageNum === 0 ? void load(0) : setPageNum(0);
              }}
              placeholder="搜索引擎..."
              aria-label="搜索引擎实例"
            />
          </ListToolbar>
          <ListTableViewport>
            <div
              className="table application-platform-table"
              aria-label="可选引擎列表"
            >
              <div className="table-head workflow-engine-selector-row">
                <span>序号</span>
                <span>引擎</span>
                <span>类型</span>
                <span>启用</span>
                <span>健康</span>
                <span>区域</span>
              </div>
              {engines.map((engine, index) => (
                <div
                  className={`table-row workflow-engine-selector-row clickable${selectedID === engine.id ? " is-selected" : ""}`}
                  key={engine.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelect(engine)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(engine);
                    }
                  }}
                >
                  <span className="table-sequence-cell">{index + 1}</span>
                  <span>
                    <strong>{engine.name}</strong>
                    <small>{engine.description || engine.id}</small>
                  </span>
                  <span>{engine.application_engine_type_id}</span>
                  <span>
                    <StatusBadge value={engine.enabled ? "enabled" : "disabled"} />
                  </span>
                  <span>
                    <StatusBadge value={engine.health_status} />
                  </span>
                  <span>{engine.region || "-"}</span>
                </div>
              ))}
              {!loading && engines.length === 0 ? (
                <div className="table-row task-empty-row">
                  暂无可选引擎实例
                </div>
              ) : null}
            </div>
          </ListTableViewport>
          <ListPagination
            total={total}
            itemCount={engines.length}
            pageIndex={pageNum}
            pageSize={pageSize}
            pageCount={pageCount}
            loading={loading}
            pageSizeOptions={pageSizes}
            onPageChange={setPageNum}
            onPageSizeChange={(value) => {
              setPageSize(value);
              setPageNum(0);
            }}
          />
        </ListShell>
        <DialogFooter>
          <Button variant="outline" type="button" onClick={onCancel}>
            取消
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export { EngineInstanceSelectorDialog };
