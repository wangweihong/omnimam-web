import { ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Download, FileUp, GitBranch, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import {
  createCanvas,
  deleteCanvas,
  exportCanvas,
  importCanvas,
  listCanvases,
  updateCanvasMeta,
  type CanvasExportPayload,
  type CanvasRecord
} from "@omnimam/shared";
import { ApiErrorView } from "../components/ApiErrorView";
import { PageHeader } from "../components/PageHeader";
import { useTranslation } from "react-i18next";

function downloadJSON(name: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}

export function Canvases() {
  const { t } = useTranslation("canvas");
  const navigate = useNavigate();
  const importInputRef = useRef<HTMLInputElement | null>(null);
  const [canvases, setCanvases] = useState<CanvasRecord[]>([]);
  const [error, setError] = useState<unknown>(null);
  const [busy, setBusy] = useState("");

  async function load() {
    setError(null);
    try {
      const resp = await listCanvases();
      setCanvases(resp.canvases || []);
    } catch (err) {
      setError(err);
    }
  }

  async function create(kind: "classic" | "smart") {
    setBusy(kind);
    setError(null);
    try {
      const resp = await createCanvas({
        kind,
        icon: kind === "smart" ? "sparkles" : "layers",
        title: kind === "smart" ? t("list.smartTitle") : t("list.untitled")
      });
      navigate(`/canvases/${resp.canvas.id}`);
    } catch (err) {
      setError(err);
    } finally {
      setBusy("");
    }
  }

  async function rename(canvas: CanvasRecord) {
    const next = window.prompt(t("list.renamePrompt"), canvas.title || canvas.name || "");
    if (!next || next === canvas.title) return;
    setError(null);
    try {
      await updateCanvasMeta(canvas.id, { title: next });
      await load();
    } catch (err) {
      setError(err);
    }
  }

  async function remove(canvas: CanvasRecord) {
    if (!window.confirm(t("list.deleteConfirm", { name: canvas.title || canvas.name || canvas.id }))) return;
    setError(null);
    try {
      await deleteCanvas(canvas.id);
      await load();
    } catch (err) {
      setError(err);
    }
  }

  async function exportOne(canvas: CanvasRecord) {
    setError(null);
    try {
      const data = await exportCanvas(canvas.id);
      downloadJSON(`${canvas.title || canvas.id}.omnimam-canvas.json`, data.canvas);
    } catch (err) {
      setError(err);
    }
  }

  async function importFile(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setError(null);
    try {
      const payload = JSON.parse(await file.text()) as CanvasExportPayload | { canvas?: CanvasExportPayload };
      const canvas = (
        typeof payload === "object" && payload !== null && "canvas" in payload && payload.canvas ? payload.canvas : payload
      ) as CanvasExportPayload;
      const resp = await importCanvas(canvas);
      navigate(`/canvases/${resp.canvas.id}`);
    } catch (err) {
      setError(err);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  const headerActions = useMemo(() => (
    <>
      <button className="button" type="button" onClick={() => void load()}>
        <RefreshCw size={16} /> {t("list.refresh")}
      </button>
      <button className="button" type="button" onClick={() => importInputRef.current?.click()}>
        <FileUp size={16} /> {t("list.importJson")}
      </button>
      <button className="button" type="button" disabled={busy === "classic"} onClick={() => void create("classic")}>
        <Plus size={16} /> {t("list.classic")}
      </button>
      <button className="button primary" type="button" disabled={busy === "smart"} onClick={() => void create("smart")}>
        <Sparkles size={16} /> {t("list.smart")}
      </button>
      <input ref={importInputRef} hidden type="file" accept="application/json,.json" onChange={importFile} />
    </>
  ), [busy, t]);

  return (
    <section>
      <PageHeader
        title={t("list.title")}
        actions={headerActions}
      />
      <ApiErrorView error={error} />
      <div className="canvas-grid">
        {canvases.map((canvas) => (
          <article className="canvas-card canvas-list-card" key={canvas.id} onDoubleClick={() => navigate(`/canvases/${canvas.id}`)}>
            <button className="canvas-card-main" type="button" onClick={() => navigate(`/canvases/${canvas.id}`)}>
              {canvas.kind === "smart" ? <Sparkles size={20} /> : <GitBranch size={20} />}
              <strong>{canvas.title || canvas.name || canvas.id}</strong>
              <span>{t("list.summary", { kind: canvas.kind === "smart" ? t("list.smart") : t("list.classic"), count: canvas.node_count || 0 })}</span>
              <p>{canvas.description || t("list.openHint")}</p>
            </button>
            <div className="canvas-card-actions">
              <button className="icon-button" type="button" title={t("list.rename")} aria-label={t("list.rename")} onClick={() => void rename(canvas)}>
                Aa
              </button>
              <button className="icon-button" type="button" title={t("list.export")} aria-label={t("list.export")} onClick={() => void exportOne(canvas)}>
                <Download size={15} />
              </button>
              <button className="icon-button danger" type="button" title={t("list.delete")} aria-label={t("list.delete")} onClick={() => void remove(canvas)}>
                <Trash2 size={15} />
              </button>
            </div>
          </article>
        ))}
        {!canvases.length && (
          <article className="canvas-card ghost">
            <GitBranch size={20} />
            <strong>{t("list.empty")}</strong>
            <p>{t("list.emptyHint")}</p>
          </article>
        )}
      </div>
    </section>
  );
}
