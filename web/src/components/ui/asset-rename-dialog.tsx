import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import type { BusinessError, UserAsset } from "../../shared/api/generated/asset-library-client";
import { update_asset } from "../../shared/api/generated/asset-library-client";
import { getLocalizedErrorMessage, translate as i18nText } from "@/i18n";
import { ApiErrorView } from "../ApiErrorView";
import { Button } from "./button";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "./dialog";
import { FormGrid, FormGridItem, FormSection } from "./form-layout";
import { Input } from "./input";
import { Label } from "./label";

const schema = z.object({
  display_name: z.string().trim().min(1, i18nText("validation.nameRequired", {}, "asset-library")).max(255, i18nText("workspace.nameTooLong", {}, "asset-library"))
});

type Values = z.infer<typeof schema>;

export function AssetRenameDialog({ asset, onClose, onSaved }: { asset: UserAsset; onClose: () => void; onSaved: (asset: UserAsset) => void | Promise<void> }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const form = useForm<Values>({ resolver: zodResolver(schema), defaultValues: { display_name: asset.display_name } });

  async function submit(values: Values) {
    setBusy(true);
    setError(undefined);
    try {
      await onSaved(unwrap(await update_asset({ asset_id: asset.id }, { display_name: values.display_name, resource_version: asset.resource_version })));
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => { if (!open && !busy) onClose(); }}>
      <DialogContent variant="panel" className="overflow-auto">
        <DialogHeader><DialogTitle>{i18nText("workspace.renameAsset", {}, "asset-library")}</DialogTitle></DialogHeader>
        <form className="asset-dialog-form" onSubmit={form.handleSubmit((values) => void submit(values))}>
          <FormSection>
            <FormGrid>
              <FormGridItem span="full">
                <div className="form-field">
                  <Label htmlFor="asset-rename-name">{i18nText("workspace.assetName", {}, "asset-library")}<span className="required-mark" aria-hidden="true">*</span></Label>
                  <Input id="asset-rename-name" autoFocus maxLength={255} {...form.register("display_name")} />
                  {form.formState.errors.display_name?.message ? <small className="field-error">{form.formState.errors.display_name.message}</small> : null}
                </div>
              </FormGridItem>
            </FormGrid>
          </FormSection>
          {error ? <ApiErrorView error={error} title={i18nText("workspace.renameFailed", {}, "asset-library")} /> : null}
          <DialogFooter>
            <Button variant="outline" type="button" onClick={onClose} disabled={busy}>{i18nText("auto.62646b84b53b", {}, "asset-library")}</Button>
            <Button type="submit" disabled={busy || !form.formState.isDirty}>{i18nText("auto.7fda6fb4084b", {}, "asset-library")}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function unwrap<T>(value: T | BusinessError): T {
  if (value && typeof value === "object" && "code" in value) throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
