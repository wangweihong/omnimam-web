import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { File, FolderOpen, LoaderCircle, Shield } from "lucide-react";

import {
  get_studio_file_content,
  list_studio_source_files,
  type SourceFile,
} from "@/shared/api/generated/appstudio-client";
import { getLocalizedErrorMessage, translate } from "@/i18n";
import { queryKeys } from "@/shared/query-keys";
import { Button } from "./button";
import { ListErrorState } from "./list-system";
import styles from "./studio-domains.module.css";

interface SourceTreeNode {
  name: string;
  path: string;
  children: SourceTreeNode[];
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
        {tree.length ? <ul className={styles.sourceTree} role="tree">{tree.map((node) => <SourceTreeItem key={node.path} node={node} selectedPath={selectedPath} onSelect={onSelectedPathChange} depth={0} />)}</ul> : null}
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
        {contentQuery.data && !isProbablyBinary(contentQuery.data.content) ? (
          contentQuery.data.content
            ? <pre className={styles.sourceCode} tabIndex={0}>{contentQuery.data.content}</pre>
            : <div className={styles.sourceContentState}>{translate("source.emptyFile", {}, "appstudio")}</div>
        ) : null}
      </div>
    </section>
  );
}

function SourceTreeItem({ node, selectedPath, onSelect, depth }: { node: SourceTreeNode; selectedPath: string | null; onSelect: (path: string) => void; depth: number }) {
  if (!node.file) {
    return <li role="treeitem" aria-expanded="true">
      <span className={styles.sourceFolder} style={{ paddingInlineStart: `${8 + depth * 14}px` }}><FolderOpen />{node.name}</span>
      <ul role="group">{node.children.map((child) => <SourceTreeItem key={child.path} node={child} selectedPath={selectedPath} onSelect={onSelect} depth={depth + 1} />)}</ul>
    </li>;
  }

  return <li role="treeitem" aria-selected={selectedPath === node.path}>
    <Button
      className={selectedPath === node.path ? styles.sourceFileActive : styles.sourceFile}
      variant="ghost"
      type="button"
      title={node.path}
      disabled={node.file.deleted}
      onClick={() => onSelect(node.path)}
      style={{ paddingInlineStart: `${8 + depth * 14}px` }}
    >
      <File />
      <span>{node.name}</span>
      {node.file.protected ? <Shield aria-label={translate("source.protected", {}, "appstudio")} /> : null}
      {node.file.deleted ? <small>{translate("source.deleted", {}, "appstudio")}</small> : null}
    </Button>
  </li>;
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
      let child = parent.children.find((candidate) => candidate.path === path);
      if (!child) {
        child = { name: segment, path, children: [] };
        parent.children.push(child);
      }
      if (index === segments.length - 1) child.file = file;
      parent = child;
    });
  }
  sortSourceTree(root.children);
  return root.children;
}

function sortSourceTree(nodes: SourceTreeNode[]) {
  nodes.sort((left, right) => {
    if (Boolean(left.file) !== Boolean(right.file)) return left.file ? 1 : -1;
    return left.name.localeCompare(right.name);
  });
  nodes.forEach((node) => sortSourceTree(node.children));
}

function formatBytes(size: number) {
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}

function isProbablyBinary(content: string) {
  return content.includes("\0") || /[\u0001-\u0008\u000B\u000C\u000E-\u001F]/.test(content.slice(0, 4096));
}
