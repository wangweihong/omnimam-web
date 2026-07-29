import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Clipboard, Download, FilePenLine, LoaderCircle, Save, X } from "lucide-react";
import { Children, isValidElement, lazy, Suspense, useEffect, useRef, useState, type ReactNode } from "react";
import ReactMarkdown from "react-markdown";
import rehypeHighlight from "rehype-highlight";
import rehypeSlug from "rehype-slug";
import remarkGfm from "remark-gfm";

import { useToast } from "../ToastViewport";
import {
  create_asset_version,
  get_asset_representation_access_url,
  read_asset_representation_content,
  set_current_asset_version,
  type AssetDetail,
  type AssetVersion,
  type BusinessError,
} from "../../shared/api/generated/asset-library-client";
import { queryKeys } from "../../shared/query-keys";
import { getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import { Button } from "./button";
import {
  MAX_MARKDOWN_BYTES,
  markdownByteLength,
  safeMarkdownUrl,
  type AssetMarkdownSource,
  updateCanonicalMarkdown,
} from "./asset-markdown";
import { Tabs, TabsList, TabsTrigger } from "./tabs";
import { Tooltip, TooltipContent, TooltipTrigger } from "./tooltip";
import { uploadAssetFileVersion } from "./asset-upload-queue";

const LazyAssetMarkdownEditor = lazy(() => import("./asset-markdown-editor").then((module) => ({ default: module.AssetMarkdownEditor })));

interface AssetMarkdownWorkspaceProps {
  detail: AssetDetail;
  source: AssetMarkdownSource;
  canReadContent: boolean;
  canReadRepresentations: boolean;
  canUpdate: boolean;
  canUpload: boolean;
  editing: boolean;
  showEditAction?: boolean;
  onEditingChange: (editing: boolean) => void;
  onDirtyChange: (dirty: boolean) => void;
  onRequestExit: () => void;
}

type MobilePane = "edit" | "preview";

export function AssetMarkdownWorkspace({
  detail,
  source,
  canReadContent,
  canReadRepresentations,
  canUpdate,
  canUpload,
  editing,
  showEditAction = false,
  onEditingChange,
  onDirtyChange,
  onRequestExit,
}: AssetMarkdownWorkspaceProps) {
  const toast = useToast();
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [baseline, setBaseline] = useState("");
  const [mobilePane, setMobilePane] = useState<MobilePane>("edit");
  const [saveError, setSaveError] = useState<unknown>();
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const saveControllerRef = useRef<AbortController>();
  const sourceKey = source.kind === "canonical"
    ? `canonical:${detail.current_version?.id || ""}`
    : `representation:${source.representation.id}`;
  const canRead = canReadContent && (source.kind === "canonical" || canReadRepresentations);
  const canEdit = source.kind === "canonical" ? canUpdate : canUpload;

  const contentQuery = useQuery({
    queryKey: ["asset-markdown", source.kind === "representation" ? source.representation.id : sourceKey],
    queryFn: async ({ signal }) => {
      if (source.kind !== "representation") return { content: source.content, tooLarge: false };
      const blob = await read_asset_representation_content(
        { representation_id: source.representation.id, disposition: "inline" },
        { signal },
      );
      if (blob.size > MAX_MARKDOWN_BYTES) return { content: "", tooLarge: true };
      return { content: stripByteOrderMark(await blob.text()), tooLarge: false };
    },
    enabled: canRead && source.kind === "representation" && detail.asset.size_bytes <= MAX_MARKDOWN_BYTES,
    staleTime: 5 * 60_000,
  });

  const canonicalTooLarge = source.kind === "canonical" && markdownByteLength(source.content) > MAX_MARKDOWN_BYTES;
  const representationTooLarge = source.kind === "representation"
    && (detail.asset.size_bytes > MAX_MARKDOWN_BYTES || contentQuery.data?.tooLarge);
  const tooLarge = Boolean(canonicalTooLarge || representationTooLarge);
  const content = source.kind === "canonical" ? source.content : contentQuery.data?.content;
  const dirty = editing && draft !== baseline;

  useEffect(() => {
    if (content === undefined || dirty) return;
    setDraft(content);
    setBaseline(content);
  }, [content, dirty, sourceKey]);

  useEffect(() => {
    onDirtyChange(dirty);
  }, [dirty, onDirtyChange]);

  useEffect(() => {
    if (!dirty) return;
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [dirty]);

  useEffect(() => () => {
    saveControllerRef.current?.abort();
    onDirtyChange(false);
  }, [onDirtyChange]);

  async function saveVersion() {
    if (!dirty || saving || markdownByteLength(draft) > MAX_MARKDOWN_BYTES) return;
    const controller = new AbortController();
    saveControllerRef.current = controller;
    setSaving(true);
    setSaveError(undefined);
    setUploadProgress(0);
    let createdVersion: AssetVersion;

    try {
      if (source.kind === "canonical") {
        createdVersion = unwrap(await create_asset_version(
          { asset_id: detail.asset.id },
          {
            canonical_content: updateCanonicalMarkdown(source, draft),
            profile_version: source.profileVersion,
          },
          { signal: controller.signal },
        ));
      } else {
        const file = new File([draft], source.fileName, { type: source.mimeType });
        const result = await uploadAssetFileVersion({
          file,
          targetAssetId: detail.asset.id,
          profileVersion: source.profileVersion,
          signal: controller.signal,
          onProgress: setUploadProgress,
        });
        createdVersion = result.asset_version;
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) {
        setSaveError(error);
        toast.error(i18nText("workspace.markdownSaveFailed", {}, "asset-library"), error);
      }
      setSaving(false);
      saveControllerRef.current = undefined;
      return;
    }

    setBaseline(draft);
    try {
      unwrap(await set_current_asset_version({
        asset_id: detail.asset.id,
        version_id: createdVersion.id,
      }, { signal: controller.signal }));
      toast.success(
        i18nText("workspace.markdownSaveSuccess", {}, "asset-library"),
        i18nText("workspace.markdownCurrentVersion", { version: createdVersion.version_no }, "asset-library"),
      );
    } catch (error) {
      toast.warning(
        i18nText("workspace.markdownVersionCreated", {}, "asset-library"),
        i18nText("workspace.markdownSetCurrentFailed", { version: createdVersion.version_no }, "asset-library"),
      );
    } finally {
      setSaving(false);
      saveControllerRef.current = undefined;
      setUploadProgress(0);
      onDirtyChange(false);
      onEditingChange(false);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: queryKeys.assets.root }),
        queryClient.invalidateQueries({ queryKey: ["asset-markdown"] }),
      ]);
    }
  }

  async function downloadMarkdown() {
    try {
      if (source.kind === "representation") {
        const access = unwrap(await get_asset_representation_access_url({
          representation_id: source.representation.id,
          disposition: "attachment",
        }));
        triggerDownload(access.access_url, source.fileName);
      } else {
        const objectUrl = URL.createObjectURL(new Blob([source.content], { type: "text/markdown;charset=UTF-8" }));
        triggerDownload(objectUrl, markdownFileName(detail.asset.display_name));
        window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
      }
    } catch (error) {
      toast.error(i18nText("workspace.downloadFailed", {}, "asset-library"), error);
    }
  }

  if (!canRead) {
    return <MarkdownState title={i18nText("workspace.contentPermissionRequired", {}, "asset-library")} />;
  }

  if (tooLarge) {
    return (
      <MarkdownState
        title={i18nText("workspace.markdownTooLarge", {}, "asset-library")}
        action={<Button variant="outline" type="button" onClick={() => void downloadMarkdown()}><Download />{i18nText("workspace.download", {}, "asset-library")}</Button>}
      />
    );
  }

  if (source.kind === "representation" && contentQuery.isLoading) {
    return <MarkdownState loading title={i18nText("workspace.markdownLoading", {}, "asset-library")} />;
  }

  if (source.kind === "representation" && contentQuery.error) {
    return (
      <MarkdownState
        title={i18nText("workspace.markdownLoadFailed", {}, "asset-library")}
        action={<Button variant="outline" type="button" onClick={() => void contentQuery.refetch()}>{i18nText("storage.retry", {}, "asset-library")}</Button>}
      />
    );
  }

  if (content === undefined) {
    return <MarkdownState title={i18nText("workspace.previewUnavailable", {}, "asset-library")} />;
  }

  if (!editing) {
    return (
      <div className="asset-markdown-workspace asset-markdown-readonly">
        {showEditAction && canEdit ? (
          <div className="asset-markdown-toolbar">
            <Button size="sm" type="button" onClick={() => onEditingChange(true)}><FilePenLine />{i18nText("workspace.editMarkdown", {}, "asset-library")}</Button>
          </div>
        ) : null}
        <div className="asset-markdown-scroll">
          <MarkdownDocument content={content} />
        </div>
      </div>
    );
  }

  return (
    <div className="asset-markdown-workspace asset-markdown-editing" aria-busy={saving}>
      <div className="asset-markdown-toolbar">
        <Tabs value={mobilePane} onValueChange={(value) => setMobilePane(value as MobilePane)}>
          <TabsList className="asset-markdown-mobile-tabs">
            <TabsTrigger value="edit">{i18nText("workspace.markdownEditTab", {}, "asset-library")}</TabsTrigger>
            <TabsTrigger value="preview">{i18nText("workspace.markdownPreviewTab", {}, "asset-library")}</TabsTrigger>
          </TabsList>
        </Tabs>
        <div className="asset-markdown-actions">
          {saving && source.kind === "representation" ? <span role="status">{i18nText("workspace.markdownSavingProgress", { progress: uploadProgress }, "asset-library")}</span> : null}
          <Button variant="outline" size="sm" type="button" disabled={saving} onClick={onRequestExit}><X />{i18nText("actions.cancel", {}, "common")}</Button>
          {saving && source.kind === "representation" ? (
            <Button variant="outline" size="sm" type="button" onClick={() => saveControllerRef.current?.abort()}>{i18nText("workspace.markdownCancelSave", {}, "asset-library")}</Button>
          ) : null}
          <Button size="sm" type="button" disabled={!dirty || saving || markdownByteLength(draft) > MAX_MARKDOWN_BYTES} onClick={() => void saveVersion()}>
            {saving ? <LoaderCircle className="animate-spin" /> : <Save />}{i18nText("workspace.markdownSaveVersion", {}, "asset-library")}
          </Button>
        </div>
      </div>
      {saveError ? <div className="asset-markdown-save-error" role="alert">{getErrorMessage(saveError)}</div> : null}
      <div className={`asset-markdown-editor-grid show-${mobilePane}`}>
        <section className="asset-markdown-editor-pane" aria-label={i18nText("workspace.markdownEditor", {}, "asset-library")}>
          <Suspense fallback={<MarkdownState loading title={i18nText("workspace.markdownLoading", {}, "asset-library")} />}>
            <LazyAssetMarkdownEditor value={draft} onChange={setDraft} />
          </Suspense>
        </section>
        <section className="asset-markdown-preview-pane" aria-label={i18nText("workspace.markdownPreview", {}, "asset-library")}>
          <MarkdownDocument content={draft} />
        </section>
      </div>
    </div>
  );
}

export function MarkdownDocument({ content }: { content: string }) {
  return (
    <article className="asset-markdown-document">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeSlug, prefixMarkdownIds, rehypeHighlight]}
        skipHtml
        urlTransform={safeMarkdownUrl}
        components={{
          a: ({ href, children, ...props }) => {
            const external = Boolean(href && /^https?:/i.test(href));
            return <a {...props} href={href || undefined} target={external ? "_blank" : undefined} rel={external ? "noopener noreferrer" : undefined}>{children}</a>;
          },
          img: ({ src, alt }) => src
            ? <img src={src} alt={alt || ""} loading="lazy" referrerPolicy="no-referrer" />
            : <span className="asset-markdown-image-placeholder">{alt || i18nText("workspace.markdownRelativeImage", {}, "asset-library")}</span>,
          pre: ({ children }) => <MarkdownCodeBlock>{children}</MarkdownCodeBlock>,
          table: ({ children, ...props }) => <div className="asset-markdown-table-scroll"><table {...props}>{children}</table></div>,
        }}
      >
        {content}
      </ReactMarkdown>
    </article>
  );
}

function MarkdownCodeBlock({ children }: { children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  const text = reactNodeText(children).replace(/\n$/, "");

  async function copy() {
    await navigator.clipboard.writeText(text);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1500);
  }

  return (
    <div className="asset-markdown-code-block">
      <Tooltip>
        <TooltipTrigger asChild>
          <Button className="asset-markdown-copy-button" variant="ghost" size="icon-sm" type="button" aria-label={i18nText("workspace.markdownCopyCode", {}, "asset-library")} onClick={() => void copy()}>
            {copied ? <Check /> : <Clipboard />}
          </Button>
        </TooltipTrigger>
        <TooltipContent>{copied ? i18nText("workspace.markdownCodeCopied", {}, "asset-library") : i18nText("workspace.markdownCopyCode", {}, "asset-library")}</TooltipContent>
      </Tooltip>
      <pre>{children}</pre>
    </div>
  );
}

function MarkdownState({ title, loading = false, action }: { title: string; loading?: boolean; action?: ReactNode }) {
  return (
    <div className="asset-markdown-state" role="status">
      {loading ? <LoaderCircle className="animate-spin" /> : null}
      <strong>{title}</strong>
      {action}
    </div>
  );
}

function prefixMarkdownIds() {
  return (tree: MarkdownTreeNode) => {
    visitMarkdownTree(tree, (node) => {
      if (!node.properties) return;
      if (typeof node.properties.id === "string" && !node.properties.id.startsWith("markdown-")) {
        node.properties.id = `markdown-${node.properties.id}`;
      }
      if (typeof node.properties.href === "string" && node.properties.href.startsWith("#")) {
        node.properties.href = `#markdown-${node.properties.href.slice(1)}`;
      }
    });
  };
}

interface MarkdownTreeNode {
  children?: MarkdownTreeNode[];
  properties?: Record<string, unknown>;
}

function visitMarkdownTree(node: MarkdownTreeNode, visitor: (node: MarkdownTreeNode) => void) {
  visitor(node);
  node.children?.forEach((child) => visitMarkdownTree(child, visitor));
}

function reactNodeText(node: ReactNode): string {
  return Children.toArray(node).map((child) => {
    if (typeof child === "string" || typeof child === "number") return String(child);
    if (isValidElement<{ children?: ReactNode }>(child)) return reactNodeText(child.props.children);
    return "";
  }).join("");
}

function stripByteOrderMark(value: string) {
  return value.charCodeAt(0) === 0xfeff ? value.slice(1) : value;
}

function markdownFileName(value: string) {
  return /\.(?:md|markdown)$/i.test(value) ? value : `${value}.md`;
}

function triggerDownload(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.rel = "noopener";
  link.click();
}

function getErrorMessage(error: unknown) {
  if (error instanceof Error) return error.message;
  return i18nText("workspace.markdownSaveFailed", {}, "asset-library");
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
