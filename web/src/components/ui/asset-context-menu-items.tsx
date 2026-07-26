import { ArchiveRestore, Download, Eye, Pencil, Save, Trash2 } from "lucide-react";
import type { UserAsset } from "../../shared/api/generated/asset-library-client";
import { translate as i18nText } from "@/i18n";
import { ContextMenuItem, ContextMenuSeparator } from "./context-menu";

export function AssetContextMenuItems({
  asset,
  canUpdate,
  canDelete,
  onOpen,
  onRename,
  onArchive,
  onDelete,
  runAfterClose = (action) => action()
}: {
  asset: UserAsset;
  canUpdate: boolean;
  canDelete: boolean;
  onOpen: (asset: UserAsset) => void;
  onRename: (asset: UserAsset) => void;
  onArchive: (asset: UserAsset) => void | Promise<void>;
  onDelete: (asset: UserAsset) => void;
  runAfterClose?: (action: () => void) => void;
}) {
  return (
    <>
      <ContextMenuItem onSelect={() => runAfterClose(() => onOpen(asset))}><Eye />{i18nText("workspace.openAsset", {}, "asset-library")}</ContextMenuItem>
      <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Download />{i18nText("workspace.download", {}, "asset-library")}</ContextMenuItem>
      <ContextMenuItem disabled title={i18nText("workspace.serverCapabilityPending", {}, "asset-library")}><Save />{i18nText("workspace.backup", {}, "asset-library")}</ContextMenuItem>
      {canUpdate && asset.status === "active" ? <ContextMenuItem onSelect={() => runAfterClose(() => onRename(asset))}><Pencil />{i18nText("workspace.renameAsset", {}, "asset-library")}</ContextMenuItem> : null}
      {canUpdate && asset.status === "active" ? <ContextMenuItem onSelect={() => void onArchive(asset)}><ArchiveRestore />{i18nText("auto.fbd3f74cc826", {}, "asset-library")}</ContextMenuItem> : null}
      {canDelete ? <><ContextMenuSeparator /><ContextMenuItem variant="destructive" onSelect={() => runAfterClose(() => onDelete(asset))}><Trash2 />{i18nText("auto.a55aeedc116e", {}, "asset-library")}</ContextMenuItem></> : null}
    </>
  );
}
