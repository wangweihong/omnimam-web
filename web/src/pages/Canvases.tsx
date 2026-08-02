import { zodResolver } from "@hookform/resolvers/zod";
import { GitBranch, LoaderCircle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";

import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  ListPagination,
  ListSearchField,
  ListSelectFilter,
  ListShell,
  ListTableViewport,
  ListToolbar,
} from "../components/ui/list";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";
import {
  create_canvas,
  delete_canvas,
  list_canvases,
  type CanvasListItem,
  type ErrorResponse,
  type Visibility,
} from "../shared/api/generated/workflow-canvas-client";
import { translate as i18nText } from "@/i18n";

export interface CanvasListPermissions {
  canRead: boolean;
  canCreate: boolean;
  canDelete: boolean;
}

const canvasText = (key: string, values: Record<string, unknown> = {}) => i18nText(`v17.${key}`, values, "canvas");
const createSchema = () => z.object({
  name: z.string().trim().min(1, canvasText("nameRequired")).max(120, canvasText("nameTooLong")),
  description: z.string().max(1000, canvasText("descriptionTooLong")),
  visibility: z.enum(["PRIVATE", "PROJECT"]),
});

type CreateValues = z.infer<ReturnType<typeof createSchema>>;
const pageSizes = [10, 20, 50, 100];

export function Canvases({ permissions }: { permissions: CanvasListPermissions }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const [canvases, setCanvases] = useState<CanvasListItem[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState("");
  const [visibility, setVisibility] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [dialogError, setDialogError] = useState<unknown>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [deleting, setDeleting] = useState<CanvasListItem | null>(null);
  const form = useForm<CreateValues>({
    resolver: zodResolver(createSchema()),
    defaultValues: { name: "", description: "", visibility: "PRIVATE" },
  });

  async function load(nextPage = pageNum) {
    if (!permissions.canRead) return;
    setLoading(true);
    setError(null);
    try {
      const response = unwrap(await list_canvases({
        page_num: nextPage,
        page_size: pageSize,
        keyword: keyword || undefined,
        visibility: visibility ? visibility as Visibility : undefined,
        sort_field: "updated_at",
        sort_order: "desc",
      }));
      setCanvases(response.items);
      setTotal(response.total);
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { void load(); }, [pageNum, pageSize, visibility, permissions.canRead]);
  useEffect(() => {
    if (searchParams.get("create") !== "1") return;
    const next = new URLSearchParams(searchParams);
    next.delete("create");
    setSearchParams(next, { replace: true });
    if (permissions.canCreate) openCreateDialog();
  }, [permissions.canCreate, searchParams, setSearchParams]);

  function openCreateDialog() {
    form.reset({ name: "", description: "", visibility: "PRIVATE" });
    setDialogError(null);
    setCreateOpen(true);
  }

  async function create(values: CreateValues) {
    setBusy(true);
    setDialogError(null);
    try {
      const canvas = unwrap(await create_canvas({
        name: values.name,
        description: values.description,
        visibility: values.visibility,
        draft_graph: { nodes: [], edges: [], flows: [], groups: [], viewport: { x: 0, y: 0, zoom: 1 } },
      }));
      setCreateOpen(false);
      toast.success(canvasText("canvasCreated"), canvas.name);
      navigate(`/canvases/${encodeURIComponent(canvas.canvas_id)}`);
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!deleting) return;
    setBusy(true);
    setDialogError(null);
    try {
      unwrap(await delete_canvas({ canvas_id: deleting.canvas_id }));
      toast.success(canvasText("canvasDeleted"), deleting.name);
      setDeleting(null);
      await load(pageNum);
    } catch (nextError) {
      setDialogError(nextError);
    } finally {
      setBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section className="canvas-management-page">
      <PageHeader title={canvasText("canvas")} />
      {!permissions.canRead ? <ApiErrorView error={new Error(canvasText("noReadPermission"))} title={canvasText("cannotAccess")} /> : null}
      <ApiErrorView error={error} title={canvasText("listLoadFailed")} />
      {permissions.canRead ? (
        <ListShell className="canvas-list-shell">
          <ListToolbar leading={<strong>{canvasText("canvasList")}</strong>}>
            <ListSearchField
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => { if (event.key === "Enter") pageNum === 0 ? void load(0) : setPageNum(0); }}
              placeholder={canvasText("searchCanvasName")}
              aria-label={canvasText("searchCanvas")}
            />
            <ListSelectFilter
              label={canvasText("visibility")}
              value={visibility || "__all"}
              onValueChange={(value) => { setVisibility(value === "__all" ? "" : value); setPageNum(0); }}
              options={[["__all", canvasText("all")], ["PRIVATE", canvasText("private")], ["PROJECT", canvasText("project")]]}
            />
            <Tooltip><TooltipTrigger asChild><Button variant="outline" size="icon" aria-label={canvasText("refreshList")} disabled={loading} onClick={() => void load()}><RefreshCw className={loading ? "spin" : ""} /></Button></TooltipTrigger><TooltipContent>{canvasText("refreshList")}</TooltipContent></Tooltip>
            {permissions.canCreate ? <Button onClick={openCreateDialog}><Plus />{canvasText("createCanvas")}</Button> : null}
          </ListToolbar>
          <ListTableViewport>
            <div className="omni-table canvas-management-table">
              <div className="table-head canvas-management-row"><span>{canvasText("index")}</span><span>{canvasText("name")}</span><span>{canvasText("visibility")}</span><span>{canvasText("draft")}</span><span>{canvasText("latestVersion")}</span><span>{canvasText("updatedAt")}</span><span>{canvasText("actions")}</span></div>
              {canvases.map((canvas, index) => (
                <div className="omni-table-row canvas-management-row clickable" key={canvas.canvas_id} role="button" tabIndex={0} onClick={() => navigate(`/canvases/${encodeURIComponent(canvas.canvas_id)}`)} onKeyDown={(event) => { if (event.key === "Enter") navigate(`/canvases/${encodeURIComponent(canvas.canvas_id)}`); }}>
                  <span>{index + 1}</span>
                  <span className="canvas-management-name"><GitBranch /><span><strong>{canvas.name}</strong><small>{canvas.description || canvas.canvas_id}</small></span></span>
                  <span>{canvas.visibility === "PROJECT" ? canvasText("project") : canvasText("private")}</span>
                  <span>r{canvas.draft_revision}</span>
                  <span>{canvas.latest_version > 0 ? `v${canvas.latest_version}` : canvasText("unpublished")}</span>
                  <span>{new Date(canvas.updated_at).toLocaleString()}</span>
                  <span className="canvas-management-actions">{permissions.canDelete ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon-sm" aria-label={canvasText("deleteCanvasAria", { name: canvas.name })} onClick={(event) => { event.stopPropagation(); setDialogError(null); setDeleting(canvas); }}><Trash2 /></Button></TooltipTrigger><TooltipContent>{canvasText("deleteCanvas")}</TooltipContent></Tooltip> : null}</span>
                </div>
              ))}
              {!loading && !canvases.length ? <div className="canvas-management-empty"><GitBranch /><strong>{canvasText("empty")}</strong><span>{canvasText("emptyHint")}</span></div> : null}
            </div>
          </ListTableViewport>
          <ListPagination total={total} itemCount={canvases.length} pageIndex={pageNum} pageSize={pageSize} pageCount={pageCount} loading={loading} pageSizeOptions={pageSizes} onPageChange={setPageNum} onPageSizeChange={(size) => { setPageSize(size); setPageNum(0); }} />
        </ListShell>
      ) : null}

      <Dialog open={createOpen} onOpenChange={(open) => !busy && setCreateOpen(open)}>
        <DialogContent variant="panel" className="overflow-hidden" aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{canvasText("createCanvas")}</DialogTitle></DialogHeader>
          <form className="workflow-dialog-form" onSubmit={form.handleSubmit(create)}>
            <div className="workflow-form-grid">
              <div><Label htmlFor="new-canvas-name">{canvasText("name")}<span className="required-mark" aria-hidden="true">*</span></Label><Input id="new-canvas-name" autoFocus {...form.register("name")} aria-invalid={Boolean(form.formState.errors.name)} />{form.formState.errors.name ? <small className="field-error">{form.formState.errors.name.message}</small> : null}</div>
              <div><Label>{canvasText("visibility")}<span className="required-mark" aria-hidden="true">*</span></Label><Select value={form.watch("visibility")} onValueChange={(value) => form.setValue("visibility", value as CreateValues["visibility"])}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="PRIVATE">{canvasText("private")}</SelectItem><SelectItem value="PROJECT">{canvasText("project")}</SelectItem></SelectContent></Select></div>
              <div className="full"><Label htmlFor="new-canvas-description">{canvasText("description")}</Label><Textarea id="new-canvas-description" {...form.register("description")} />{form.formState.errors.description ? <small className="field-error">{form.formState.errors.description.message}</small> : null}</div>
            </div>
            {dialogError ? <ApiErrorView error={dialogError} title={canvasText("createFailed")} /> : null}
            <DialogFooter><Button type="button" variant="outline" disabled={busy} onClick={() => setCreateOpen(false)}>{canvasText("cancel")}</Button><Button type="submit" disabled={busy}>{busy ? <LoaderCircle className="spin" /> : <Plus />}{canvasText("create")}</Button></DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      {deleting ? <ConfirmDialog title={canvasText("deleteCanvas")} description={canvasText("deleteDescription", { name: deleting.name })} confirmLabel={canvasText("deleteCanvas")} tone="danger" busy={busy} error={dialogError} onCancel={() => setDeleting(null)} onConfirm={remove} /> : null}
    </section>
  );
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (value && typeof value === "object" && "code" in value && "retryable" in value) {
    const error = value as ErrorResponse;
    throw new Error(error.detail || error.message);
  }
  return value as T;
}
