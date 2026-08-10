import { useEffect, useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Tree, type NodeRendererProps } from "react-arborist";
import { ChevronDown, ChevronRight, FileCode2, Folder, FolderOpen, LoaderCircle, Shield } from "lucide-react";

import {
  get_studio_file_content,
  list_studio_source_files,
  type SourceFile,
} from "@/shared/api/generated/appstudio-client";
import { getLocalizedErrorMessage, translate } from "@/i18n";
import { queryKeys } from "@/shared/query-keys";
import { ListErrorState } from "./list-system";
import { ReadOnlyCodeViewer, type CodeViewerLanguage } from "./read-only-code-viewer";
import styles from "./studio-domains.module.css";

interface SourceTreeNode {
  name: string;
  path: string;
  children?: SourceTreeNode[];
  file?: SourceFile;
}

export function AppStudioSourceBrowser({
  applicationId,
  sourceRevision,
  selectedPath,
  onSelectedPathChange,
}: {
  applicationId: string;
  sourceRevision: number;
  selectedPath: string | null;
  onSelectedPathChange: (path: string) => void;
}) {
  const filesQuery = useQuery({
    queryKey: queryKeys.appStudio.sourceFiles(applicationId, { sourceRevision }),
    queryFn: () => listAllSourceFiles(applicationId, sourceRevision),
  });
  const files = filesQuery.data ?? [];
  const selectedFile = files.find((file) => file.path === selectedPath);
  const contentQuery = useQuery({
    queryKey: queryKeys.appStudio.fileContent(applicationId, { path: selectedPath, sourceRevision }),
    enabled: Boolean(selectedPath && selectedFile && !selectedFile.deleted),
    queryFn: () => get_studio_file_content({
      studio_application_id: applicationId,
      path: selectedPath!,
      source_revision: sourceRevision,
    }),
  });
  const tree = useMemo(() => buildSourceTree(files), [files]);
  const treeContainerRef = useRef<HTMLDivElement>(null);
  const treeHeight = useElementHeight(treeContainerRef, 320);

  return (
    <section className={styles.sourceBrowser} aria-label={translate("source.browser", {}, "appstudio")}>
      <div className={styles.sourceTreePane}>
        <header className={styles.sourcePaneHeader}>
          <strong>{translate("source.files", {}, "appstudio")}</strong>
          <small>{translate("source.revision", { revision: sourceRevision }, "appstudio")}</small>
        </header>
        {filesQuery.isLoading ? <div className={styles.sourcePaneState}><LoaderCircle className="animate-spin" />{translate("source.loadingFiles", {}, "appstudio")}</div> : null}
        {filesQuery.error ? <ListErrorState message={getLocalizedErrorMessage(filesQuery.error)} onRetry={() => void filesQuery.refetch()} /> : null}
        {!filesQuery.isLoading && !filesQuery.error && tree.length === 0 ? <div className={styles.sourcePaneState}>{translate("source.empty", {}, "appstudio")}</div> : null}
        {tree.length ? <div ref={treeContainerRef} className={styles.sourceTree}>
          <Tree<SourceTreeNode>
            data={tree}
            idAccessor="path"
            childrenAccessor={(node) => node.children ?? null}
            width="100%"
            height={treeHeight}
            rowHeight={30}
            indent={14}
            paddingTop={6}
            paddingBottom={6}
            openByDefault
            selection={selectedPath ?? undefined}
            disableDrag
            disableDrop
            disableEdit
            disableMultiSelection
            disableSelect={(node) => !node.file || node.file.deleted}
            onActivate={(node) => {
              if (node.data.file && !node.data.file.deleted) onSelectedPathChange(node.data.path);
            }}
          >
            {SourceTreeNodeRow}
          </Tree>
        </div> : null}
      </div>
      <div className={styles.sourceContentPane}>
        <header className={styles.sourcePaneHeader}>
          <strong title={selectedFile?.path}>{selectedFile?.path || translate("source.selectFile", {}, "appstudio")}</strong>
          {selectedFile ? <span className={styles.sourceFileMeta}>
            {selectedFile.protected ? <span title={translate("source.protected", {}, "appstudio")}><Shield />{translate("source.protected", {}, "appstudio")}</span> : null}
            <small>{formatBytes(selectedFile.size_bytes)}</small>
            <small className={styles.sourceDigest} title={`${translate("source.digest", {}, "appstudio")}: ${selectedFile.content_digest}`}>{selectedFile.content_digest}</small>
          </span> : null}
        </header>
        {!selectedFile ? <div className={styles.sourceContentState}>{translate("source.selectFile", {}, "appstudio")}</div> : null}
        {selectedFile?.deleted ? <div className={styles.sourceContentState}>{translate("source.deleted", {}, "appstudio")}</div> : null}
        {contentQuery.isLoading ? <div className={styles.sourceContentState}><LoaderCircle className="animate-spin" />{translate("source.loadingContent", {}, "appstudio")}</div> : null}
        {contentQuery.error ? <ListErrorState message={getLocalizedErrorMessage(contentQuery.error)} onRetry={() => void contentQuery.refetch()} /> : null}
        {contentQuery.data?.truncated ? <div className={styles.sourceNotice}>{translate("source.truncated", {}, "appstudio")}</div> : null}
        {contentQuery.data && isProbablyBinary(contentQuery.data.content) ? <div className={styles.sourceContentState}>{translate("source.binary", {}, "appstudio")}</div> : null}
        {selectedFile && contentQuery.data && !isProbablyBinary(contentQuery.data.content) ? (
          contentQuery.data.content
            ? <ReadOnlyCodeViewer key={selectedFile.path} className={styles.sourceCodeViewer} value={contentQuery.data.content} language={sourceLanguage(selectedFile.path)} label={selectedFile.path} height="100%" />
            : <div className={styles.sourceContentState}>{translate("source.emptyFile", {}, "appstudio")}</div>
        ) : null}
      </div>
    </section>
  );
}

function SourceTreeNodeRow({ node, style }: NodeRendererProps<SourceTreeNode>) {
  const deleted = Boolean(node.data.file?.deleted);
  const className = node.isSelected
    ? styles.sourceTreeNodeActive
    : deleted
      ? styles.sourceTreeNodeDisabled
      : styles.sourceTreeNode;

  return <div
    className={className}
    style={style}
    title={node.data.path}
    data-kind={node.isInternal ? "folder" : "file"}
    aria-disabled={deleted || undefined}
    onClick={() => node.isInternal ? node.toggle() : node.activate()}
  >
    {node.isInternal ? <>
      {node.isOpen ? <ChevronDown className={styles.sourceTreeChevron} /> : <ChevronRight className={styles.sourceTreeChevron} />}
      {node.isOpen ? <FolderOpen /> : <Folder />}
    </> : <><span className={styles.sourceTreeIndent} /><FileCode2 /></>}
    <span>{node.data.name}</span>
    {node.data.file?.protected ? <Shield aria-label={translate("source.protected", {}, "appstudio")} /> : null}
    {deleted ? <small>{translate("source.deleted", {}, "appstudio")}</small> : null}
  </div>;
}

async function listAllSourceFiles(applicationId: string, sourceRevision: number) {
  const pageSize = 100;
  const files: SourceFile[] = [];
  for (let pageNum = 0; ; pageNum += 1) {
    const page = await list_studio_source_files({
      studio_application_id: applicationId,
      page_num: pageNum,
      page_size: pageSize,
      source_revision: sourceRevision,
    });
    files.push(...page.items);
    if (files.length >= page.total || page.items.length === 0) return files;
  }
}

function buildSourceTree(files: SourceFile[]) {
  const root: SourceTreeNode = { name: "", path: "", children: [] };
  for (const file of files) {
    const segments = file.path.split("/").filter(Boolean);
    let parent = root;
    segments.forEach((segment, index) => {
      const path = segments.slice(0, index + 1).join("/");
      let child = parent.children?.find((candidate) => candidate.path === path);
      if (!child) {
        child = index === segments.length - 1
          ? { name: segment, path, file }
          : { name: segment, path, children: [] };
        parent.children?.push(child);
      }
      if (index === segments.length - 1) child.file = file;
      parent = child;
    });
  }
  sortSourceTree(root.children ?? []);
  return root.children ?? [];
}

function sortSourceTree(nodes: SourceTreeNode[]) {
  nodes.sort((left, right) => {
    if (Boolean(left.file) !== Boolean(right.file)) return left.file ? 1 : -1;
    return left.name.localeCompare(right.name);
  });
  nodes.forEach((node) => sortSourceTree(node.children ?? []));
}

function sourceLanguage(path: string): CodeViewerLanguage {
  const extension = path.split(".").pop()?.toLowerCase();
  if (extension === "css") return "css";
  if (extension === "html" || extension === "htm") return "html";
  if (extension === "js" || extension === "mjs" || extension === "cjs") return "javascript";
  if (extension === "jsx") return "jsx";
  if (extension === "json") return "json";
  if (extension === "md" || extension === "mdx") return "markdown";
  if (extension === "ts" || extension === "mts" || extension === "cts") return "typescript";
  if (extension === "tsx") return "tsx";
  return "text";
}

function useElementHeight(ref: React.RefObject<HTMLElement | null>, fallback: number) {
  const [height, setHeight] = useState(fallback);

  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const syncHeight = () => {
      const nextHeight = Math.floor(element.getBoundingClientRect().height);
      if (nextHeight > 0) setHeight(nextHeight);
    };
    syncHeight();
    const observer = new ResizeObserver(syncHeight);
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);

  return height;
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function isProbablyBinary(content: string) {
  return content.includes("\0") || /[\u0001-\u0008\u000B\u000C\u000E-\u001F]/.test(content.slice(0, 4096));
}
