import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import {
  ChevronLeft,
  ExternalLink,
  FileUp,
  Eye,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Square,
  WandSparkles,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import {
  convert_comfyui_workflow_to_api,
  cancel_comfyui_workflow_test_run,
  create_comfyui_workflow_test_run,
  convert_comfyui_workflow_to_application_template,
  get_comfyui_workflow,
  get_comfyui_workflow_test_run,
  import_comfyui_workflow,
  list_application_engine_types,
  list_comfyui_workflow_test_runs,
  list_comfyui_workflow_input_candidates,
  list_comfyui_workflow_output_candidates,
  list_comfyui_workflow_validations,
  list_comfyui_workflows,
  list_engine_instances,
  update_comfyui_workflow_metadata,
  type ComfyUITemplateParameterMapping,
  type ComfyUIWorkflow,
  type ComfyUIWorkflowConvertRequest,
  type ComfyUIWorkflowDetail,
  type ComfyUIWorkflowInputCandidate,
  type ComfyUIWorkflowTestOutput,
  type ComfyUIWorkflowTestRunDetail,
  type ComfyUIWorkflowOutputCandidate,
  type ComfyUIWorkflowTemplateContract,
  type ComfyUIWorkflowValidation,
  type EngineInstanceSummary,
  type ErrorResponse,
} from "../shared/api/generated/application-platform-client";
import {
  get_dag_task_group,
  list_dag_task_group_tasks,
} from "../shared/api/generated/task-center-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { EngineInstanceSelectorDialog } from "../components/ui/engine-instance-selector-dialog";
import {
  ComfyWorkflowGraph,
  detectComfyWorkflow,
  type ComfyWorkflowGraphHandle,
  type ComfyWorkflowKind,
} from "../components/ui/comfy-workflow-graph";
import { DAGExecutionStepList } from "../components/ui/dag-run-workbench";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../components/ui/dialog";
import {
  FormGrid,
  FormGridItem,
  FormSection,
  MoreSettings,
} from "../components/ui/form-layout";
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
import { Switch } from "../components/ui/switch";
import { Textarea } from "../components/ui/textarea";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../components/ui/tooltip";

import { formatDateTime, getAssetMediaTypeLabel, getLocalizedErrorMessage, getStatusLabel, translate as i18nText } from "@/i18n";
import { queryKeys } from "@/shared/query-keys";

const pageSizes = [10, 20, 50, 100];
const conversionTypes = [
  "DIRECT",
  "FIXED_VALUE",
  "ENUM_MAP",
  "MULTI_TARGET_MAP",
  "ASPECT_RATIO_TO_SIZE",
  "BOOLEAN_SWITCH",
  "CONDITIONAL",
  "RANGE_SCALE",
  "CONCAT",
  "TEMPLATE_STRING",
] as const;
const mediaTypes = ["image", "video", "audio", "text", "pdf", "other"] as const;

interface WorkflowPermissions {
  canRead: boolean;
  canManage: boolean;
  canValidate: boolean;
  canConvert: boolean;
  canTest: boolean;
}

function importSchema() { return z.object({
  name: z.string().trim().min(1, i18nText("validation.workflowNameRequired", {}, "application-platform")),
  description: z.string(),
  workflow_file: z.custom<File>((value) => value instanceof File, {
    message: i18nText("validation.workflowFileRequired", {}, "application-platform"),
  }),
}); }

function metadataSchema() { return z.object({
  name: z.string().trim().min(1, i18nText("validation.nameRequired", {}, "application-platform")),
  description: z.string(),
}); }
function convertSchema() { return z.object({
  name: z.string().trim().min(1, i18nText("validation.templateNameRequired", {}, "application-platform")),
  description: z.string(),
  capability_definition_id: z.string().min(1, i18nText("validation.capabilityRequired", {}, "application-platform")),
  workflow_validation_id: z.string().min(1, i18nText("validation.compatibleValidationRequired", {}, "application-platform")),
  allowed_regions: z.string(),
}); }

type ImportValues = z.infer<ReturnType<typeof importSchema>>;
type MetadataValues = z.infer<ReturnType<typeof metadataSchema>>;
type ConvertValues = z.infer<ReturnType<typeof convertSchema>>;

export function ApplicationWorkflows({
  permissions,
}: {
  permissions: WorkflowPermissions;
}) {
  const navigate = useNavigate();
  const toast = useToast();
  const [workflows, setWorkflows] = useState<ComfyUIWorkflow[]>([]);
  const [total, setTotal] = useState(0);
  const [pageNum, setPageNum] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [keyword, setKeyword] = useState("");
  const [converted, setConverted] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [showImport, setShowImport] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load(nextPage = pageNum) {
    if (!permissions.canRead) return;
    setLoading(true);
    setError(null);
    try {
      const workflowResponse = await list_comfyui_workflows({
        page_num: nextPage,
        page_size: pageSize,
        keyword: keyword || undefined,
        converted: converted === "" ? undefined : converted === "true",
        sort_field: "created_at",
        sort_order: "desc",
      });
      setWorkflows(workflowResponse.items || []);
      setTotal(workflowResponse.total || 0);
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [
    pageNum,
    pageSize,
    converted,
    permissions.canRead,
  ]);

  async function submitImport(values: ImportValues) {
    setBusy(true);
    try {
      const result = unwrap(await import_comfyui_workflow(values));
      setShowImport(false);
      toast.success(i18nText("auto.e85851447e25", {}, "application-platform"), result.workflow.name);
      if (result.duplicate_content)
        toast.warning(
          i18nText("auto.645b1d670e5b", {}, "application-platform"),
          i18nText("auto.98abdeeb4c44", {
            value0: result.duplicate_workflow_ids.length
          }, "application-platform"),
        );
      setPageNum(0);
      await load(0);
    } catch (nextError) {
      toast.error(i18nText("auto.de50bfb381c2", {}, "application-platform"), nextError);
    } finally {
      setBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section className="application-platform-page workflow-page">
      <PageHeader title={i18nText("auto.95b828a5fe53", {}, "application-platform")} />
      {!permissions.canRead ? (
        <ApiErrorView
          error={new Error(i18nText("auto.dee2084423eb", {}, "application-platform"))}
          title={i18nText("auto.38ee66f7dcd4", {}, "application-platform")}
        />
      ) : null}
      <ApiErrorView error={error} title={i18nText("auto.1a17e9681be8", {}, "application-platform")} />
      {permissions.canRead ? (
        <ListShell className="application-platform-shell">
          <ListToolbar leading={<strong>{i18nText("auto.9ae395a609c7", {}, "application-platform")}</strong>}>
            <ListSearchField
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter")
                  pageNum === 0 ? void load(0) : setPageNum(0);
              }}
              placeholder={i18nText("auto.ac4430d7ef3e", {}, "application-platform")}
              aria-label={i18nText("auto.b5e96095a2ed", {}, "application-platform")}
            />
            <ListSelectFilter
              label={i18nText("auto.649535135368", {}, "application-platform")}
              value={converted || "__all"}
              onValueChange={(value) => {
                setConverted(value === "__all" ? "" : value);
                setPageNum(0);
              }}
              options={[
                ["__all", i18nText("auto.e38923aaa49a", {}, "application-platform")],
                ["false", i18nText("auto.a2c0ee29e742", {}, "application-platform")],
                ["true", i18nText("auto.44b11ebf44a2", {}, "application-platform")],
              ]}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label={i18nText("auto.067bad7870a2", {}, "application-platform")}
                  disabled={loading}
                  onClick={() => void load(pageNum)}
                >
                  <RefreshCw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{i18nText("auto.067bad7870a2", {}, "application-platform")}</TooltipContent>
            </Tooltip>
            {permissions.canManage ? (
              <Button
                onClick={() => setShowImport(true)}
              >
                <Plus />{i18nText("auto.84b32aa35a9f", {}, "application-platform")}</Button>
            ) : null}
          </ListToolbar>
          <ListTableViewport>
            <div className="table application-platform-table workflow-table">
              <div className="table-head workflow-row">
                <span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span>
                <span>{i18nText("auto.b7bfb65958b1", {}, "application-platform")}</span>
                <span>{i18nText("auto.0849562a58c2", {}, "application-platform")}</span>
                <span>{i18nText("auto.2e3451dc607a", {}, "application-platform")}</span>
                <span>{i18nText("auto.649535135368", {}, "application-platform")}</span>
                <span>{i18nText("auto.6014e6470ec8", {}, "application-platform")}</span>
              </div>
              {workflows.map((workflow, index) => (
                <div
                  className="table-row workflow-row clickable"
                  key={workflow.id}
                  role="button"
                  tabIndex={0}
                  onClick={() =>
                    navigate(
                      `/applications/workflows/${encodeURIComponent(workflow.id)}`,
                    )
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter")
                      navigate(
                        `/applications/workflows/${encodeURIComponent(workflow.id)}`,
                      );
                  }}
                >
                  <span>{index + 1}</span>
                  <span>
                    <strong>{workflow.name}</strong>
                    <small>{workflow.source_checksum}</small>
                  </span>
                  <span><StatusBadge value={workflow.source_type} /></span>
                  <span><StatusBadge value={workflow.api_conversion_status} /></span>
                  <span>
                    <StatusBadge value={workflow.converted ? "converted" : "not_converted"} />
                  </span>
                  <span>{formatTime(workflow.updated_at)}</span>
                </div>
              ))}
              {!loading && workflows.length === 0 ? (
                <div className="table-row task-empty-row">{i18nText("auto.340051daa4f1", {}, "application-platform")}</div>
              ) : null}
            </div>
          </ListTableViewport>
          <ListPagination
            total={total}
            itemCount={workflows.length}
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
      ) : null}
      {showImport ? (
        <ImportDialog
          busy={busy}
          onCancel={() => setShowImport(false)}
          onSubmit={submitImport}
        />
      ) : null}
    </section>
  );
}

export function ApplicationWorkflowDetail({
  permissions,
}: {
  permissions: WorkflowPermissions;
}) {
  const { workflowId = "" } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [workflow, setWorkflow] = useState<ComfyUIWorkflowDetail | null>(null);
  const [validations, setValidations] = useState<ComfyUIWorkflowValidation[]>(
    [],
  );
  const [engines, setEngines] = useState<EngineInstanceSummary[]>([]);
  const [capabilityDefinitions, setCapabilityDefinitions] = useState<string[]>(
    [],
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [auxiliaryError, setAuxiliaryError] = useState<unknown>(null);
  const [dialog, setDialog] = useState<"edit" | "convert" | null>(
    null,
  );
  const [showApiConversion, setShowApiConversion] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>(null);

  async function load() {
    if (!workflowId || !permissions.canRead) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const detailResponse = await get_comfyui_workflow({ workflow_id: workflowId });
      setWorkflow(unwrap(detailResponse));
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }

    setAuxiliaryError(null);
    try {
      const [validationResponse, engineResponse, engineTypeResponse] = await Promise.all([
        list_comfyui_workflow_validations({
          workflow_id: workflowId,
          page_num: 0,
          page_size: 100,
          sort_field: "validated_at",
          sort_order: "desc",
        }),
        list_engine_instances({
          page_num: 0,
          page_size: 100,
          application_engine_type_id: "comfyui",
          sort_field: "name",
          sort_order: "asc",
        }),
        list_application_engine_types({
          page_num: 0,
          page_size: 100,
          keyword: "comfyui",
        }),
      ]);
      setValidations(unwrap(validationResponse).items || []);
      setEngines(engineResponse.items || []);
      setCapabilityDefinitions(
        engineTypeResponse.items.find((item) => item.id === "comfyui")
          ?.capability_definition_ids || [],
      );
    } catch (nextError) {
      setAuxiliaryError(nextError);
    }
  }

  useEffect(() => {
    void load();
  }, [workflowId, permissions.canRead]);

  async function updateMetadata(values: MetadataValues) {
    if (!workflow) return;
    await runDialogAction(i18nText("auto.34e7a6f61ba3", {}, "application-platform"), async () => {
      await update_comfyui_workflow_metadata(
        { workflow_id: workflow.id },
        {
          ...values,
          name: values.name.trim(),
          description: values.description.trim() || undefined,
          resource_version: workflow.resource_version,
        },
      );
      toast.success(i18nText("auto.b2fe09278d97", {}, "application-platform"), values.name);
      setDialog(null);
      await load();
    });
  }

  async function convert(body: ComfyUIWorkflowConvertRequest) {
    if (!workflow) return;
    await runDialogAction(i18nText("auto.f5addb4882d2", {}, "application-platform"), async () => {
      const result = unwrap(
        await convert_comfyui_workflow_to_application_template(
          { workflow_id: workflow.id },
          body,
        ),
      );
      toast.success(i18nText("auto.ec170305a0d2", {}, "application-platform"), result.application_template.name);
      setDialog(null);
      await load();
      navigate(
        `/applications/templates/${encodeURIComponent(result.application_template.id)}`,
      );
    });
  }

  async function convertToApiWorkflow(engineInstanceID: string) {
    if (!workflow) return;
    await runDialogAction(i18nText("auto.79fc72ddfb24", {}, "application-platform"), async () => {
      await convert_comfyui_workflow_to_api(
        { workflow_id: workflow.id },
        { engine_instance_id: engineInstanceID, resource_version: workflow.resource_version },
      );
      toast.success(i18nText("auto.126dc99d7153", {}, "application-platform"), workflow.name);
      setShowApiConversion(false);
      await load();
    });
  }

  async function runDialogAction(title: string, action: () => Promise<void>) {
    setBusy(true);
    setDialogError(null);
    try {
      await action();
    } catch (nextError) {
      setDialogError(nextError);
      toast.error(title, nextError);
    } finally {
      setBusy(false);
    }
  }

  const compatibleValidations = validations.filter(
    (item) => item.status === "compatible",
  );
  const convertible =
    workflow?.api_conversion_status === "ready" &&
    !workflow.converted &&
    compatibleValidations.length > 0;

  return (
    <section className="application-platform-page workflow-detail-page">
      <div className="task-detail-nav">
        <div className="task-detail-breadcrumb">
          <button
            className="task-detail-back"
            type="button"
            onClick={() => navigate("/applications/workflows")}
          >
            <ChevronLeft size={17} />{i18nText("auto.8a9713abd064", {}, "application-platform")}</button>
          <span>/</span>
          <span>{i18nText("auto.95b828a5fe53", {}, "application-platform")}</span>
          <span>/</span>
          <strong>{workflow?.name || workflowId}</strong>
        </div>
      </div>
      <PageHeader
        title={i18nText("auto.fb7011df9067", {
          value0: workflow?.name || workflowId
        }, "application-platform")}
      />
      <ApiErrorView error={error} title={i18nText("auto.b75118f0b67a", {}, "application-platform")} />
      {workflow ? (
        <div className="workflow-detail-layout">
          <aside className="workflow-detail-sidebar">
            <Detail label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} value={workflow.name} />
            <Detail
              label={i18nText("auto.0b2805e3f373", {}, "application-platform")}
              value={<StatusBadge value={workflow.source_type} />}
            />
            <Detail
              label={i18nText("auto.2e3451dc607a", {}, "application-platform")}
              value={<StatusBadge value={workflow.api_conversion_status} />}
            />
            <Detail label={i18nText("auto.33c1eb1c3de3", {}, "application-platform")} value={<StatusBadge value={workflow.converted ? "converted" : "not_converted"} />} />
            <Detail label="Checksum" value={workflow.source_checksum} />
            <Detail label={i18nText("auto.044c61d5106c", {}, "application-platform")} value={formatTime(workflow.created_at)} />
            <Detail label={i18nText("auto.6014e6470ec8", {}, "application-platform")} value={formatTime(workflow.updated_at)} />
            <div className="workflow-detail-actions">
              {permissions.canManage ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogError(null);
                    setDialog("edit");
                  }}
                >
                  <Pencil />{i18nText("auto.5ff046592e1e", {}, "application-platform")}</Button>
              ) : null}
              {permissions.canConvert && convertible ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogError(null);
                    setDialog("convert");
                  }}
                >
                  <WandSparkles />{i18nText("auto.a767d22b8729", {}, "application-platform")}</Button>
              ) : null}
            </div>
          </aside>
          <main className="workflow-detail-main">
            <WorkflowCanvasDetail
              workflow={workflow}
              engines={engines}
              canTest={permissions.canTest}
              canConvert={permissions.canConvert}
              converting={busy}
              onConvert={() => {
                setDialogError(null);
                setShowApiConversion(true);
              }}
            />
            {auxiliaryError ? <ApiErrorView error={auxiliaryError} title={i18nText("auto.d387f7fdf77e", {}, "application-platform")} /> : null}
          </main>
        </div>
      ) : loading ? (
        <div className="empty-state">{i18nText("auto.73e590bac328", {}, "application-platform")}</div>
      ) : null}
      {dialog === "edit" && workflow ? (
        <MetadataDialog
          workflow={workflow}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog(null)}
          onSubmit={updateMetadata}
        />
      ) : null}
      {dialog === "convert" && workflow ? (
        <ConvertDialog
          workflow={workflow}
          validations={compatibleValidations}
          engines={engines}
          capabilityDefinitions={capabilityDefinitions}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog(null)}
          onSubmit={convert}
        />
      ) : null}
      {showApiConversion && workflow ? (
        <VisualWorkflowConversionDialog
          workflow={workflow}
          busy={busy}
          error={dialogError}
          onCancel={() => setShowApiConversion(false)}
          onSubmit={(engineID) => void convertToApiWorkflow(engineID)}
        />
      ) : null}
    </section>
  );
}

function ImportDialog({
  busy,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  onCancel: () => void;
  onSubmit: (values: ImportValues) => void;
}) {
  const {
    register,
    handleSubmit,
    resetField,
    setValue,
    formState: { errors },
  } = useForm<ImportValues>({
    resolver: zodResolver(importSchema()),
    defaultValues: { name: "", description: "" },
  });
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [kind, setKind] = useState<ComfyWorkflowKind | null>(null);
  const [fileError, setFileError] = useState("");
  const nameErrorId = useId();
  const showPreview = Boolean(preview && kind);
  async function choose(file?: File) {
    setPreview(null);
    setKind(null);
    setFileError("");
    if (!file) {
      resetField("workflow_file");
      return;
    }
    try {
      const value = JSON.parse(await file.text()) as Record<string, unknown>;
      const detected = detectComfyWorkflow(value);
      setValue("workflow_file", file, { shouldValidate: true });
      setPreview(value);
      setKind(detected);
    } catch (nextError) {
      resetField("workflow_file");
      setFileError((nextError as Error).message);
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent
        className={`workflow-import-dialog${showPreview ? " has-preview" : ""}`}
      >
        <DialogHeader>
          <DialogTitle>{i18nText("auto.4c51302eb654", {}, "application-platform")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div
            className={`workflow-import-body${showPreview ? " has-preview" : ""}`}
          >
            <div className="workflow-import-form">
              <FormSection title={i18nText("auto.506ae9c58813", {}, "application-platform")}>
                <FormGrid>
                  <FormGridItem fullWidth>
                    <Field
                      label={i18nText("auto.b7bfb65958b1", {}, "application-platform")}
                      required
                      error={errors.name?.message}
                      errorId={nameErrorId}
                    >
                      <Input {...register("name")} />
                    </Field>
                  </FormGridItem>
                </FormGrid>
              </FormSection>
              <FormSection title={i18nText("auto.4d415882a82f", {}, "application-platform")}>
                <FileField
                  label="Workflow / API JSON"
                  required
                  error={fileError || errors.workflow_file?.message}
                  onChange={(file) => void choose(file)}
                />
                {kind ? (
                  <div className="workflow-detection">
                    <StatusBadge value={kind} />
                    <span>
                      {kind === "visual_workflow"
                        ? i18nText("auto.a31b03d1efcc", {}, "application-platform")
                        : i18nText("auto.fc77ea81f8be", {}, "application-platform")}
                    </span>
                  </div>
                ) : null}
              </FormSection>
              <FormSection title={i18nText("auto.2958d6ac9d58", {}, "application-platform")}>
                <Field label={i18nText("auto.6a2221395e50", {}, "application-platform")}>
                  <Textarea {...register("description")} rows={2} />
                </Field>
              </FormSection>
            </div>
            {preview && kind ? (
              <div className="workflow-import-preview">
                <ComfyWorkflowGraph value={preview} kind={kind} />
              </div>
            ) : null}
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={onCancel}
              disabled={busy}
            >{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
            <Button type="submit" disabled={busy || !preview}>
              <FileUp />
              {busy ? i18nText("auto.87adafd18b62", {}, "application-platform") : i18nText("auto.323c6061ccf5", {}, "application-platform")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function VisualWorkflowConversionDialog({
  workflow,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  workflow: ComfyUIWorkflow;
  busy: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (engineInstanceID: string) => void;
}) {
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const [selectedEngine, setSelectedEngine] = useState<EngineInstanceSummary | null>(null);
  const [selectionError, setSelectionError] = useState("");

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onCancel()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18nText("auto.79fc72ddfb24", {}, "application-platform")} · {workflow.name}</DialogTitle>
        </DialogHeader>
        <div className="form-section-stack">
          <Field label={i18nText("auto.d486d9858c8f", {}, "application-platform")} required error={selectionError}>
            <Button
              type="button"
              variant="outline"
              className="workflow-engine-selector-trigger"
              aria-invalid={Boolean(selectionError)}
              onClick={() => setShowEngineSelector(true)}
            >
              {selectedEngine ? (
                <>
                  <span>{selectedEngine.name}</span>
                  <StatusBadge value={selectedEngine.health_status} />
                </>
              ) : (
                <span className="workflow-engine-selector-placeholder">{i18nText("auto.d486d9858c8f", {}, "application-platform")}</span>
              )}
            </Button>
          </Field>
          <ApiErrorView error={error} title={i18nText("auto.79fc72ddfb24", {}, "application-platform")} />
        </div>
        <DialogFooter>
          <Button variant="outline" type="button" onClick={onCancel} disabled={busy}>{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
          <Button
            type="button"
            disabled={busy || !selectedEngine}
            onClick={() => {
              if (!selectedEngine) {
                setSelectionError(i18nText("validation.runEngineRequired", {}, "application-platform"));
                return;
              }
              onSubmit(selectedEngine.id);
            }}
          >
            <WandSparkles />{busy ? i18nText("auto.87adafd18b62", {}, "application-platform") : i18nText("auto.148fd0515ce7", {}, "application-platform")}
          </Button>
        </DialogFooter>
        {showEngineSelector ? (
          <EngineInstanceSelectorDialog
            engineTypeID="comfyui"
            title={i18nText("auto.d486d9858c8f", {}, "application-platform")}
            selectedIDs={selectedEngine ? [selectedEngine.id] : []}
            getDisabledReason={getComfyEngineDisabledReason}
            onCancel={() => setShowEngineSelector(false)}
            onConfirm={(_, selectedEngines) => {
              const engine = selectedEngines[0];
              if (!engine) return;
              setSelectedEngine(engine);
              setSelectionError("");
              setShowEngineSelector(false);
            }}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function WorkflowCanvasDetail({
  workflow,
  engines,
  canTest,
  canConvert,
  converting,
  onConvert,
}: {
  workflow: ComfyUIWorkflowDetail;
  engines: EngineInstanceSummary[];
  canTest: boolean;
  canConvert: boolean;
  converting: boolean;
  onConvert: () => void;
}) {
  const [view, setView] = useState<"source" | "api">(
    workflow.source_type === "visual_workflow" ? "source" : "api",
  );
  const [showRunDialog, setShowRunDialog] = useState(false);
  const [showRunEngineSelector, setShowRunEngineSelector] = useState(false);
  const [selectedRunEngine, setSelectedRunEngine] = useState<EngineInstanceSummary | null>(null);
  const [runPreset, setRunPreset] = useState<ComfyUIWorkflowTestRunDetail | null>(null);
  const [runs, setRuns] = useState<ComfyUIWorkflowTestRunDetail[]>([]);
  const [selectedRun, setSelectedRun] =
    useState<ComfyUIWorkflowTestRunDetail | null>(null);
  const [runPage, setRunPage] = useState(0);
  const [runPageSize, setRunPageSize] = useState(20);
  const [runTotal, setRunTotal] = useState(0);
  const [runsLoading, setRunsLoading] = useState(false);
  const toast = useToast();
  const source = workflow.visual_workflow as
    | Record<string, unknown>
    | null
    | undefined;
  const api = workflow.api_workflow as
    | Record<string, unknown>
    | null
    | undefined;
  const value = view === "source" ? source : api;
  async function loadRuns(silent = false) {
    if (!api || !canTest) return;
    if (!silent) setRunsLoading(true);
    try {
      const response = await list_comfyui_workflow_test_runs({
        workflow_id: workflow.id,
        page_num: runPage,
        page_size: runPageSize,
        detail: false,
      });
      setRuns(response.items || []);
      setRunTotal(response.total || 0);
      setSelectedRun((current) =>
        current
          ? response.items.find((item) => item.id === current.id) || current
          : null,
      );
    } catch (nextError) {
      if (!silent) toast.error(i18nText("auto.ebc1e2108a57", {}, "application-platform"), nextError);
    } finally {
      if (!silent) setRunsLoading(false);
    }
  }
  useEffect(() => {
    void loadRuns();
  }, [workflow.id, Boolean(api), canTest, runPage, runPageSize]);
  const shouldPoll = runs.some(
    (run) =>
      !isTestRunTerminal(run.status) &&
      Date.now() - new Date(run.updated_at).getTime() < 10 * 60 * 1000,
  );
  useEffect(() => {
    if (!shouldPoll) return;
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") void loadRuns(true);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [shouldPoll, workflow.id, runPage, runPageSize]);
  async function cancelRun(run: ComfyUIWorkflowTestRunDetail) {
    try {
      await cancel_comfyui_workflow_test_run({ test_run_id: run.id });
      toast.success(i18nText("auto.6bfae84e87e1", {}, "application-platform"), run.name);
      await loadRuns(true);
    } catch (nextError) {
      toast.error(i18nText("auto.e79bb7874322", {}, "application-platform"), nextError);
    }
  }
  const runPageCount = Math.ceil(runTotal / runPageSize);
  return (
    <>
      <FormSection title={i18nText("auto.6f40ecb11ac4", {}, "application-platform")}>
        <div className="workflow-canvas-toolbar">
          {workflow.source_type === "visual_workflow" ? (
            <>
              <Button
                size="sm"
                variant={view === "source" ? "default" : "outline"}
                onClick={() => setView("source")}
              >{i18nText("auto.5ebd816377f9", {}, "application-platform")}</Button>
              <Button
                size="sm"
                variant={view === "api" ? "default" : "outline"}
                disabled={!api}
                onClick={() => setView("api")}
              >
                API Workflow
              </Button>
            </>
          ) : (
            <StatusBadge value="api_workflow" />
          )}
          {view === "source" &&
          canConvert &&
          workflow.source_type === "visual_workflow" &&
          workflow.api_conversion_status !== "ready" ? (
            <Button
              className="workflow-canvas-action"
              size="sm"
              disabled={converting}
              onClick={onConvert}
            >
              <WandSparkles />{i18nText("auto.148fd0515ce7", {}, "application-platform")}</Button>
          ) : null}
          {view === "api" && api && canTest ? (
            <Button
              className="workflow-canvas-action"
              size="sm"
              onClick={() => {
                setRunPreset(null);
                setSelectedRunEngine(null);
                setShowRunEngineSelector(true);
              }}
            >
              <Play />{i18nText("auto.96e8fea181ac", {}, "application-platform")}</Button>
          ) : null}
        </div>
        {value ? (
          <ComfyWorkflowGraph
            value={value}
            kind={view === "source" ? "visual_workflow" : "api_workflow"}
            className="workflow-detail-canvas"
          />
        ) : (
          <div className="empty-state">{i18nText("auto.a441a62bdeb9", {}, "application-platform")}</div>
        )}
      </FormSection>
      {api && canTest ? (
        <ListShell className="workflow-run-list">
          <ListToolbar leading={<strong>{i18nText("auto.67b2dfeebd8b", {}, "application-platform")}</strong>}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" aria-label={i18nText("auto.66a2e53940dc", {}, "application-platform")} disabled={runsLoading} onClick={() => void loadRuns()}>
                  <RefreshCw className={runsLoading ? "spin" : ""} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>{i18nText("auto.66a2e53940dc", {}, "application-platform")}</TooltipContent>
            </Tooltip>
          </ListToolbar>
          <ListTableViewport>
            <div className="workflow-run-row header"><span>{i18nText("auto.f23c46416c0c", {}, "application-platform")}</span><span>{i18nText("auto.044c61d5106c", {}, "application-platform")}</span><span>{i18nText("auto.4ce847c9d699", {}, "application-platform")}</span><span>{i18nText("auto.0ae74bb07f79", {}, "application-platform")}</span><span>{i18nText("auto.39cbe62d4fe5", {}, "application-platform")}</span><span>{i18nText("auto.9a1aa57dd235", {}, "application-platform")}</span><span>{i18nText("auto.147d833e89ae", {}, "application-platform")}</span></div>
            {runs.map((run, index) => {
              const stale = !isTestRunTerminal(run.status) && Date.now() - new Date(run.updated_at).getTime() >= 10 * 60 * 1000;
              return (
                <div className="workflow-run-row" key={run.id}>
                  <span>{index + 1}</span><span>{formatTime(run.created_at)}</span><span>{run.engine_instance_snapshot.name}</span>
                  <span>{run.parameter_override_count > 0 ? i18nText("auto.09eb49da3092", {
                    value0: run.parameter_override_count
                  }, "application-platform") : i18nText("auto.6246ba6014c6", {}, "application-platform")}</span>
                  <span><StatusBadge value={run.status} />{stale ? <small>{i18nText("auto.cece3a228dd4", {}, "application-platform")}</small> : null}</span><span>{formatRunProgress(run.progress)}</span>
                  <span className="workflow-run-row-actions">
                    <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={i18nText("auto.815a778210b1", {}, "application-platform")} onClick={() => setSelectedRun(run)}><Eye /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.815a778210b1", {}, "application-platform")}</TooltipContent></Tooltip>
                    {!isTestRunTerminal(run.status) ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label={i18nText("auto.fd22a1f831e2", {}, "application-platform")} onClick={() => void cancelRun(run)}><Square /></Button></TooltipTrigger><TooltipContent>{i18nText("auto.fd22a1f831e2", {}, "application-platform")}</TooltipContent></Tooltip> : null}
                  </span>
                </div>
              );
            })}
            {!runsLoading && runs.length === 0 ? <div className="empty-state">{i18nText("auto.a463a5728684", {}, "application-platform")}</div> : null}
          </ListTableViewport>
          <ListPagination total={runTotal} itemCount={runs.length} pageIndex={runPage} pageSize={runPageSize} pageCount={runPageCount} loading={runsLoading} pageSizeOptions={pageSizes} onPageChange={setRunPage} onPageSizeChange={(size) => { setRunPageSize(size); setRunPage(0); }} />
        </ListShell>
      ) : null}
      {showRunEngineSelector ? (
        <EngineInstanceSelectorDialog
          engineTypeID="comfyui"
          title={i18nText("auto.36b9bdd1fc3d", {}, "application-platform")}
          selectedIDs={selectedRunEngine ? [selectedRunEngine.id] : []}
          getDisabledReason={getComfyEngineDisabledReason}
          onCancel={() => setShowRunEngineSelector(false)}
          onConfirm={(_, selectedEngines) => {
            const engine = selectedEngines[0];
            if (!engine) return;
            setSelectedRunEngine(engine);
            setShowRunEngineSelector(false);
            setShowRunDialog(true);
          }}
        />
      ) : null}
      {showRunDialog && api ? <WorkflowTestRunDialog workflow={workflow} api={api} engines={engines} initialEngineID={selectedRunEngine?.id} preset={runPreset} onCancel={() => setShowRunDialog(false)} onCreated={async () => { setShowRunDialog(false); setRunPreset(null); setRunPage(0); await loadRuns(); }} /> : null}
      {selectedRun ? <WorkflowTestRunDetailDialog run={selectedRun} onCancel={() => setSelectedRun(null)} onReuse={(run) => { setSelectedRun(null); setRunPreset(run); setShowRunDialog(true); }} /> : null}
    </>
  );
}

function workflowTestRunSchema() { return z.object({
  engineID: z.string().min(1, i18nText("validation.runEngineRequired", {}, "application-platform")),
}); }

function WorkflowTestRunDialog({
  workflow,
  api,
  engines,
  initialEngineID,
  preset,
  onCancel,
  onCreated,
}: {
  workflow: ComfyUIWorkflowDetail;
  api: Record<string, unknown>;
  engines: EngineInstanceSummary[];
  initialEngineID?: string;
  preset: ComfyUIWorkflowTestRunDetail | null;
  onCancel: () => void;
  onCreated: () => Promise<void>;
}) {
  const [inputs, setInputs] = useState<ComfyUIWorkflowInputCandidate[]>([]);
  const [outputs, setOutputs] = useState<ComfyUIWorkflowOutputCandidate[]>([]);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set((preset?.parameter_snapshot || []).map(inputID)),
  );
  const [selectedOutputs, setSelectedOutputs] = useState<Set<string>>(
    () => new Set((preset?.output_snapshot || []).map(outputID)),
  );
  const graphRef = useRef<ComfyWorkflowGraphHandle>(null);
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries((preset?.parameter_snapshot || []).map((item) => [inputID(item), item.value])),
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const [selectedEngineOverride, setSelectedEngineOverride] = useState<EngineInstanceSummary | null>(null);
  const toast = useToast();
  const form = useForm<z.infer<ReturnType<typeof workflowTestRunSchema>>>({
    resolver: zodResolver(workflowTestRunSchema()),
    defaultValues: {
      engineID: initialEngineID || (preset && engines.some((engine) => engine.id === preset.engine_instance_snapshot.id && !getComfyEngineDisabledReason(engine))
        ? preset.engine_instance_snapshot.id
        : engines.find((engine) => !getComfyEngineDisabledReason(engine))?.id || ""),
    },
  });
  const engineID = form.watch("engineID");
  const selectedEngine = selectedEngineOverride || engines.find((engine) => engine.id === engineID);
  useEffect(() => {
    if (engineID) return;
    const defaultEngine = engines.find((engine) => !getComfyEngineDisabledReason(engine));
    if (defaultEngine) {
      form.setValue("engineID", defaultEngine.id, { shouldValidate: true });
    }
  }, [engines, engineID, form]);
  useEffect(() => {
    let active = true;
    setError(null);
    if (!engineID) {
      setInputs([]);
      setOutputs([]);
      setLoading(false);
      return () => { active = false; };
    }
    setLoading(true);
    Promise.all([
      list_comfyui_workflow_input_candidates({ workflow_id: workflow.id, engine_instance_id: engineID }),
      list_comfyui_workflow_output_candidates({ workflow_id: workflow.id, engine_instance_id: engineID }),
    ])
      .then(([inputResponse, outputResponse]) => {
        if (!active) return;
        setInputs(unwrap(inputResponse).items || []);
        const nextOutputs = (unwrap(outputResponse).items || []).filter(
          (item) => item.extractable && (item.media_type === "image" || item.media_type === "text"),
        );
        setOutputs(nextOutputs);
        const presetOutputs = new Set((preset?.output_snapshot || []).map(outputID));
        setSelectedOutputs(presetOutputs.size ? presetOutputs : new Set(nextOutputs.map(outputID)));
      })
      .catch((nextError) => {
        if (active) setError(nextError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [workflow.id, engineID]);
  const editableKeys = useMemo(
    () =>
      new Set(
        inputs
          .filter((item) => {
            if (
              item.classification !== "exposable" &&
              item.classification !== "fixed_only"
            )
              return false;
            return true;
          })
          .map(inputID),
      ),
    [inputs],
  );
  const selectedParameters = inputs.filter(
    (item) => editableKeys.has(inputID(item)) && selected.has(inputID(item)),
  );
  const missingPresetParameters = (preset?.parameter_snapshot || []).filter(
    (item) => selected.has(inputID(item)) && !editableKeys.has(inputID(item)),
  );
  const outputOptions = useMemo(
    () => new Map(outputs.map((item) => [outputID(item), outputCandidateLabel(item)])),
    [outputs],
  );
  const selectedOutputCandidates = outputs.filter((item) =>
    selectedOutputs.has(outputID(item)),
  );
  const missingPresetOutputs = (preset?.output_snapshot || []).filter(
    (item) => selectedOutputs.has(outputID(item)) && !outputOptions.has(outputID(item)),
  );
  const invalidParameterMessages = new Map<string, string>();
  for (const candidate of selectedParameters) {
    try {
      validateRunParameter(candidate, values[inputID(candidate)] ?? candidate.current_value);
    } catch (nextError) {
      invalidParameterMessages.set(inputID(candidate), nextError instanceof Error ? nextError.message : i18nText("auto.c01f55fd4b74", {}, "application-platform"));
    }
  }
  const hasInvalidPreset =
    missingPresetParameters.length > 0 ||
    missingPresetOutputs.length > 0 ||
    invalidParameterMessages.size > 0 ||
    selectedOutputCandidates.length === 0;
  const presetEngineAvailable = !preset || engineID !== preset.engine_instance_snapshot.id || engines.some(
    (engine) => engine.id === preset.engine_instance_snapshot.id && !getComfyEngineDisabledReason(engine),
  );

  async function submit(valuesFromForm: z.infer<ReturnType<typeof workflowTestRunSchema>>) {
    setBusy(true);
    setError(null);
    try {
      const parameters = selectedParameters.map((candidate) => ({
        node_id: candidate.node_id,
        input_name: candidate.input_name,
        value: validateRunParameter(
          candidate,
          values[inputID(candidate)] ?? candidate.current_value,
        ) as never,
      }));
      await create_comfyui_workflow_test_run(
        { workflow_id: workflow.id },
        {
          engine_instance_id: valuesFromForm.engineID,
          parameters,
          outputs: selectedOutputCandidates.map((candidate) => ({
            node_id: candidate.node_id,
            output_index: candidate.output_index,
          })),
          idempotency_key: crypto.randomUUID(),
        },
      );
      toast.success(i18nText("auto.003b9be54fb8", {}, "application-platform"), workflow.name);
      await onCreated();
    } catch (nextError) {
      setError(nextError);
      toast.error(i18nText("auto.c8719a58172d", {}, "application-platform"), nextError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onCancel()}>
      <DialogContent className="workflow-test-dialog">
        <DialogHeader>
          <DialogTitle>{i18nText("auto.1dadb879c981", {}, "application-platform")}{workflow.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(submit)}>
          <div className="workflow-test-dialog-body">
            <section className="workflow-test-canvas-section">
              <div className="workflow-test-section-title">
                <strong>{i18nText("auto.0a204d71672f", {}, "application-platform")}</strong>
                <span>{i18nText("auto.944ee6ab9428", {}, "application-platform")}</span>
              </div>
              {!engineID ? (
                <div className="empty-state">{i18nText("auto.f38635ae792d", {}, "application-platform")}</div>
              ) : loading ? (
                <div className="empty-state">{i18nText("auto.0cd924ff1ccf", {}, "application-platform")}</div>
              ) : (
                <ComfyWorkflowGraph
                  ref={graphRef}
                  value={api}
                  kind="api_workflow"
                  className="workflow-test-canvas"
                  configuration={{
                    editableKeys,
                    selectedKeys: selected,
                    onToggle: (nodeID, inputName) =>
                      toggleSet(
                        selected,
                        setSelected,
                        `${nodeID}:${inputName}`,
                      ),
                    outputOptions,
                    selectedOutputKeys: selectedOutputs,
                    onToggleOutput: (nodeID, outputIndex) =>
                      toggleSet(
                        selectedOutputs,
                        setSelectedOutputs,
                        `${nodeID}:${outputIndex}`,
                      ),
                  }}
                />
              )}
            </section>
            <section className="workflow-test-config-section">
              <div className="workflow-test-section-title">
                <strong>{i18nText("workflowTest.outputParameters", {}, "application-platform")}</strong>
                <span>{selectedOutputCandidates.length}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span>
              </div>
              {selectedOutputCandidates.length ? (
                <div className="workflow-run-output-selections">
                  {selectedOutputCandidates.map((item) => (
                    <div
                      key={outputID(item)}
                      tabIndex={0}
                      onClick={() => graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "output", key: outputID(item) })}
                      onKeyDown={(event) => {
                        if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
                          event.preventDefault();
                          graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "output", key: outputID(item) });
                        }
                      }}
                    >
                      <strong>{outputCandidateLabel(item)}</strong>
                      <span>{i18nText("workflowTest.outputLocation", {
                        nodeId: item.node_id,
                        outputIndex: item.output_index,
                      }, "application-platform")}</span>
                      <small>{item.data_type}{item.media_type ? ` · ${item.media_type}` : ""}</small>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="field-error">{i18nText("workflowTest.outputRequired", {}, "application-platform")}</div>
              )}
              {missingPresetOutputs.map((item) => (
                <div className="workflow-run-invalid-parameter" key={outputID(item)}>
                  <div>
                    <strong>{i18nText("workflowTest.outputIndex", { index: item.output_index }, "application-platform")}</strong>
                    <span>{i18nText("workflowTest.node", { nodeId: item.node_id }, "application-platform")}</span>
                    <small>{i18nText("workflowTest.outputUnavailable", {}, "application-platform")}</small>
                  </div>
                  <Button type="button" variant="outline" onClick={() => toggleSet(selectedOutputs, setSelectedOutputs, outputID(item))}>{i18nText("auto.ec3103311e6b", {}, "application-platform")}</Button>
                </div>
              ))}
            </section>
            <section className="workflow-test-config-section">
              <div className="workflow-test-section-title">
                <strong>{i18nText("workflowTest.inputParameters", {}, "application-platform")}</strong>
                <span>{selectedParameters.length}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span>
              </div>
              {selectedParameters.length ? (
                <div className="workflow-run-parameters">
                  {selectedParameters.map((item) => {
                    const id = inputID(item);
                    return (
                      <div
                        className="workflow-run-parameter"
                        key={id}
                        tabIndex={0}
                        onClick={() => graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "input", key: id })}
                        onKeyDown={(event) => {
                          if ((event.key === "Enter" || event.key === " ") && event.target === event.currentTarget) {
                            event.preventDefault();
                            graphRef.current?.toggleHighlightedNode({ id: item.node_id, kind: "input", key: id });
                          }
                        }}
                      >
                        <div className="workflow-run-parameter-label">
                          <strong>{item.input_name}</strong>
                          <span>{i18nText("auto.6df12c76f5a0", {}, "application-platform")}{item.node_id}</span>
                        </div>
                        <RunParameterControl
                          candidate={item}
                          disabled={busy}
                          value={values[id] ?? item.current_value}
                          onChange={(next) =>
                            setValues((current) => ({
                              ...current,
                              [id]: next,
                            }))
                          }
                        />
                        {invalidParameterMessages.get(id) ? <span className="field-error workflow-run-parameter-error">{invalidParameterMessages.get(id)}</span> : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="empty-state compact">{i18nText("auto.2007cbfde0cd", {}, "application-platform")}</div>
              )}
              {missingPresetParameters.map((item) => <div className="workflow-run-invalid-parameter" key={inputID(item)}>
                <div><strong>{item.input_name}</strong><span>{i18nText("auto.6df12c76f5a0", {}, "application-platform")}{item.node_id}</span><small>{i18nText("auto.c0022827de3e", {}, "application-platform")}</small></div>
                <Button type="button" variant="outline" onClick={() => toggleSet(selected, setSelected, inputID(item))}>{i18nText("auto.ec3103311e6b", {}, "application-platform")}</Button>
              </div>)}
            </section>
            <section className="workflow-test-config-section">
              <div className="workflow-test-section-title">
                <Label>{i18nText("auto.4ce847c9d699", {}, "application-platform")}<span className="required-mark" aria-hidden="true">*</span>
                </Label>
                <span>{i18nText("auto.573b024338de", {}, "application-platform")}</span>
              </div>
              <Button className="workflow-engine-selector-trigger" type="button" variant="outline" disabled={busy} onClick={() => setShowEngineSelector(true)}>
                {selectedEngine ? <><span>{selectedEngine.name}</span><StatusBadge value={selectedEngine.health_status} /></> : <span className="workflow-engine-selector-placeholder">{i18nText("auto.f38635ae792d", {}, "application-platform")}</span>}
              </Button>
              {preset && !presetEngineAvailable ? <div className="workflow-run-preset-warning">{i18nText("auto.5596fac1b34f", {}, "application-platform")}{preset.engine_instance_snapshot.name}{i18nText("auto.8219d490dc33", {}, "application-platform")}</div> : null}
              {form.formState.errors.engineID ? <span className="field-error">{form.formState.errors.engineID.message}</span> : null}
            </section>
            {error ? <ApiErrorView error={error} title={i18nText("auto.f31a2960c2d9", {}, "application-platform")} /> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
            <Button type="submit" disabled={busy || loading || hasInvalidPreset}>
              <Play />{busy ? i18nText("auto.2944672f6b82", {}, "application-platform") : i18nText("auto.d8838443c79c", {}, "application-platform")}
            </Button>
          </DialogFooter>
        </form>
        {showEngineSelector ? <EngineInstanceSelectorDialog
          engineTypeID="comfyui"
          title={i18nText("auto.36b9bdd1fc3d", {}, "application-platform")}
          selectedIDs={engineID ? [engineID] : []}
          getDisabledReason={getComfyEngineDisabledReason}
          onCancel={() => setShowEngineSelector(false)}
          onConfirm={(_, selectedEngines) => {
            const engine = selectedEngines[0];
            if (!engine) return;
            form.setValue("engineID", engine.id, { shouldDirty: true, shouldValidate: true });
            setSelectedEngineOverride(engine);
            setShowEngineSelector(false);
          }}
        /> : null}
      </DialogContent>
    </Dialog>
  );
}

function WorkflowTestRunDetailDialog({
  run: initialRun,
  onCancel,
  onReuse,
}: {
  run: ComfyUIWorkflowTestRunDetail;
  onCancel: () => void;
  onReuse: (run: ComfyUIWorkflowTestRunDetail) => void;
}) {
  const navigate = useNavigate();
  const [previewOutput, setPreviewOutput] = useState<ComfyUIWorkflowTestOutput | null>(null);
  const runQuery = useQuery({
    queryKey: queryKeys.workflowTestRuns.detail(initialRun.id),
    queryFn: async () => unwrap(await get_comfyui_workflow_test_run({ test_run_id: initialRun.id })),
    placeholderData: initialRun,
  });
  const run = runQuery.data ?? initialRun;
  const dagID = run.dag_task_group_id || "";
  const dagQuery = useQuery({
    queryKey: queryKeys.tasks.dag(dagID),
    queryFn: () => get_dag_task_group({ dag_task_group_id: dagID }),
    enabled: Boolean(dagID),
  });
  const dagTasksQuery = useQuery({
    queryKey: queryKeys.tasks.dagTasks(dagID, { scope: "workflow-test-detail" }),
    queryFn: async () => (await list_dag_task_group_tasks({ dag_task_group_id: dagID, page_num: 0, page_size: 200 })).items,
    enabled: Boolean(dagID),
  });
  const parameters = run.parameter_snapshot || [];
  const outputSelections = run.output_snapshot || [];
  const steps = run.steps || [];
  const outputs = run.outputs || [];
  const renderableOutputs = outputs.filter((output) =>
    output.kind === "image" ? Boolean(output.content_url) : Boolean(output.text?.trim()),
  );
  const hasPreview = renderableOutputs.length > 0;
  const dag = dagQuery.data;
  const dagTasks = dagTasksQuery.data ?? [];
  const activeNode = dag?.execution_nodes.find((node) => ["RUNNING", "RETRYING", "CANCEL_REQUESTED", "READY"].includes(node.status));
  const displayStatus = dag?.status || run.status;
  const displayProgress = dag?.progress ?? run.progress;
  const displayStep = activeNode?.primary_atomic_task?.name || run.current_step || getStatusLabel(displayStatus);
  const canonicalFailure = dag?.execution_nodes.find((node) => node.latest_error)?.latest_error;
  const failureSummary = canonicalFailure?.message || canonicalFailure?.detail || run.failure_summary;
  const previewOutputLabel = previewOutput ? i18nText(
    previewOutput.kind === "image" ? "workflowTest.imagePreview" : "workflowTest.textPreview",
    { nodeId: previewOutput.node_id },
    "application-platform",
  ) : "";
  return (
    <>
      <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className="workflow-run-detail-dialog">
        <DialogHeader><DialogTitle>{i18nText("auto.e3c59bf531b7", {}, "application-platform")}</DialogTitle></DialogHeader>
        <div className="workflow-run-detail-body">
          <div className="workflow-run-detail-main">
            <div className="workflow-run-detail-summary"><StatusBadge value={displayStatus} /><strong>{displayStep}</strong><span>{formatRunProgress(displayProgress)}</span></div>
            <div className="workflow-run-snapshot-grid">
              <div><span>{i18nText("auto.4ce847c9d699", {}, "application-platform")}</span><strong>{run.engine_instance_snapshot.name}</strong></div>
              <div><span>{i18nText("auto.0ae74bb07f79", {}, "application-platform")}</span><strong>{run.parameter_override_count > 0 ? i18nText("auto.09eb49da3092", {
                value0: run.parameter_override_count
              }, "application-platform") : i18nText("auto.6246ba6014c6", {}, "application-platform")}</strong></div>
              <div><span>{i18nText("workflowTest.dagGroup", {}, "application-platform")}</span>{run.dag_task_group_id ? <Button variant="link" size="xs" type="button" onClick={() => navigate(`/task-center/dags/${encodeURIComponent(run.dag_task_group_id || "")}`)}><ExternalLink />{i18nText("workflowTest.viewDagGroup", {}, "application-platform")}</Button> : <strong>-</strong>}</div>
            </div>
            <section className="workflow-run-detail-section">
              <div className="workflow-test-section-title"><strong>{i18nText("auto.d6cb669f91aa", {}, "application-platform")}</strong><span>{parameters.length}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span></div>
              {parameters.length ? <><p className="workflow-run-default-note">{i18nText("auto.9e51ec86751b", {}, "application-platform")}</p><div className="workflow-run-parameter-snapshot">
                {parameters.map((parameter, index) => <div key={`${inputID(parameter)}:${index}`}><span>{index + 1}</span><strong>{parameter.input_name}</strong><small>{i18nText("auto.6df12c76f5a0", {}, "application-platform")}{parameter.node_id}</small><code>{formatSnapshotValue(parameter.value)}</code></div>)}
              </div></> : <div className="empty-state compact">{i18nText("auto.1070642fdb5c", {}, "application-platform")}</div>}
            </section>
            <section className="workflow-run-detail-section">
              <div className="workflow-test-section-title"><strong>{i18nText("workflowTest.outputParameters", {}, "application-platform")}</strong><span>{outputSelections.length}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span></div>
              {outputSelections.length ? <div className="workflow-run-output-selections">
                {outputSelections.map((output) => <div key={outputID(output)}><strong>{i18nText("workflowTest.outputIndex", { index: output.output_index }, "application-platform")}</strong><span>{i18nText("workflowTest.node", { nodeId: output.node_id }, "application-platform")}</span></div>)}
              </div> : <div className="empty-state compact">{i18nText("workflowTest.legacyOutputs", {}, "application-platform")}</div>}
            </section>
            {hasPreview ? <section className="workflow-run-detail-section">
              <div className="workflow-test-section-title"><strong>{i18nText("auto.adc73e72eda8", {}, "application-platform")}</strong><span>{renderableOutputs.length}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span></div>
              <div className="workflow-run-preview-actions">
                {renderableOutputs.map((output) => <Button key={output.id} type="button" variant="outline" onClick={() => setPreviewOutput(output)}><Eye />{i18nText(
                  output.kind === "image" ? "workflowTest.imagePreview" : "workflowTest.textPreview",
                  { nodeId: output.node_id },
                  "application-platform",
                )}</Button>)}
              </div>
            </section> : null}
            {failureSummary ? <div className="field-error">{failureSummary}</div> : null}
            <section className="workflow-run-detail-section"><div className="workflow-test-section-title"><strong>{i18nText("auto.a42040220b80", {}, "application-platform")}</strong><span>{dag?.execution_nodes.length ?? steps.length}{i18nText("auto.b358dab41b28", {}, "application-platform")}</span></div>
              {dag ? <DAGExecutionStepList dag={dag} tasks={dagTasks} /> : dagQuery.isFetching ? <div className="empty-state compact">{i18nText("dagWorkbench.loading", {}, "task-center")}</div> : <div className="workflow-run-steps">
                {steps.map((step, index) => <div key={step.key}><span>{index + 1}</span><strong>{step.label}</strong><StatusBadge value={step.status} /><span>{formatRunProgress(step.progress)}</span><small>{step.queue_position == null ? "" : i18nText("auto.45dcfc737ab2", {
                  value0: step.queue_position
                }, "application-platform")}</small><small>{step.error || step.provider_state || ""}</small></div>)}
              </div>}
            </section>
            {runQuery.isFetching ? <div className="empty-state compact">{i18nText("auto.acfd21b35bbf", {}, "application-platform")}</div> : null}
            {runQuery.error ? <ApiErrorView error={runQuery.error} title={i18nText("auto.ac89fc61d58e", {}, "application-platform")} /> : null}
          </div>
        </div>
        <DialogFooter><Button type="button" variant="outline" onClick={onCancel}>{i18nText("auto.316a0182da9a", {}, "application-platform")}</Button><Button type="button" disabled={runQuery.isFetching || Boolean(runQuery.error)} onClick={() => onReuse(run)}><RotateCcw />{i18nText("auto.e75b3c5a6a11", {}, "application-platform")}</Button></DialogFooter>
      </DialogContent>
      </Dialog>
      <Dialog open={Boolean(previewOutput)} onOpenChange={(open) => !open && setPreviewOutput(null)}>
        <DialogContent className="workflow-output-preview-dialog">
          <DialogHeader><DialogTitle>{previewOutputLabel}</DialogTitle></DialogHeader>
          {previewOutput ? <div className="workflow-run-outputs">
            {previewOutput.kind === "image" ? <img src={previewOutput.content_url || undefined} alt={previewOutput.filename || previewOutputLabel} /> : <pre>{previewOutput.text}</pre>}
          </div> : null}
          <DialogFooter><Button type="button" variant="outline" onClick={() => setPreviewOutput(null)}>{i18nText("auto.316a0182da9a", {}, "application-platform")}</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

function MetadataDialog({
  workflow,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  workflow: ComfyUIWorkflow;
  busy: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (values: MetadataValues) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<MetadataValues>({
    resolver: zodResolver(metadataSchema()),
    defaultValues: {
      name: workflow.name,
      description: workflow.description || "",
    },
  });
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{i18nText("auto.9890d06caec1", {}, "application-platform")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ApiErrorView error={error} title={i18nText("auto.fafb78cdf371", {}, "application-platform")} />
          <FormSection title={i18nText("auto.506ae9c58813", {}, "application-platform")}>
            <FormGrid>
              <FormGridItem fullWidth>
                <Field label={i18nText("auto.b7bfb65958b1", {}, "application-platform")} required error={errors.name?.message}>
                  <Input {...register("name")} />
                </Field>
              </FormGridItem>
              <FormGridItem fullWidth>
                <Field label={i18nText("auto.6a2221395e50", {}, "application-platform")}>
                  <Textarea {...register("description")} rows={3} />
                </Field>
              </FormGridItem>
            </FormGrid>
          </FormSection>
          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={onCancel}
              disabled={busy}
            >{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
            <Button type="submit" disabled={busy}>
              {busy ? i18nText("auto.c3e9d0332996", {}, "application-platform") : i18nText("auto.37dce1be2d04", {}, "application-platform")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ConvertDialog({
  workflow,
  validations,
  engines,
  capabilityDefinitions,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  workflow: ComfyUIWorkflow;
  validations: ComfyUIWorkflowValidation[];
  engines: EngineInstanceSummary[];
  capabilityDefinitions: string[];
  busy: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (body: ComfyUIWorkflowConvertRequest) => void;
}) {
  const [inputs, setInputs] = useState<ComfyUIWorkflowInputCandidate[]>([]);
  const [outputs, setOutputs] = useState<ComfyUIWorkflowOutputCandidate[]>([]);
  const [candidatesLoading, setCandidatesLoading] = useState(true);
  const [candidatesError, setCandidatesError] = useState<unknown>(null);
  const exposable = inputs.filter(
    (item) => item.classification === "exposable",
  );
  const fixedCandidates = inputs.filter(
    (item) =>
      item.classification === "fixed_only" ||
      item.classification === "exposable",
  );
  const extractableOutputs = outputs.filter((item) => item.extractable);
  const [selectedInputs, setSelectedInputs] = useState<Set<string>>(new Set());
  const [selectedFixed, setSelectedFixed] = useState<Set<string>>(new Set());
  const [selectedOutputs, setSelectedOutputs] = useState<Set<string>>(new Set());
  const [allowedEngines, setAllowedEngines] = useState<Set<string>>(new Set());
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const [mappingTypes, setMappingTypes] = useState<
    Record<string, (typeof conversionTypes)[number]>
  >({});
  const [mappingConfigs, setMappingConfigs] = useState<Record<string, string>>(
    {},
  );
  const [requireEnabled, setRequireEnabled] = useState(true);
  const [healthStatus, setHealthStatus] = useState<"online" | "degraded">(
    "online",
  );
  const [contractError, setContractError] = useState("");
  const idempotencyKey = useMemo(() => crypto.randomUUID(), []);
  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ConvertValues>({
    resolver: zodResolver(convertSchema()),
    defaultValues: {
      name: workflow.name,
      description: workflow.description || "",
      capability_definition_id: capabilityDefinitions[0] || "",
      workflow_validation_id: validations[0]?.id || "",
      allowed_regions: "",
    },
  });
  const validationID = watch("workflow_validation_id");

  useEffect(() => {
    const validation = validations.find((item) => item.id === validationID);
    let active = true;
    setInputs([]);
    setOutputs([]);
    setSelectedInputs(new Set());
    setSelectedFixed(new Set());
    setSelectedOutputs(new Set());
    setCandidatesError(null);
    if (!validation) {
      setCandidatesLoading(false);
      return () => { active = false; };
    }
    setCandidatesLoading(true);
    Promise.all([
      list_comfyui_workflow_input_candidates({
        workflow_id: workflow.id,
        engine_instance_id: validation.engine_instance_id,
      }),
      list_comfyui_workflow_output_candidates({
        workflow_id: workflow.id,
        engine_instance_id: validation.engine_instance_id,
      }),
    ])
      .then(([inputResponse, outputResponse]) => {
        if (!active) return;
        const nextInputs = unwrap(inputResponse).items || [];
        const nextOutputs = unwrap(outputResponse).items || [];
        setInputs(nextInputs);
        setOutputs(nextOutputs);
        setSelectedInputs(new Set(nextInputs.filter((item) => item.classification === "exposable").map(inputID)));
        setSelectedOutputs(new Set(nextOutputs.filter((item) => item.extractable).map(outputID)));
      })
      .catch((nextError) => {
        if (active) setCandidatesError(nextError);
      })
      .finally(() => {
        if (active) setCandidatesLoading(false);
      });
    return () => { active = false; };
  }, [workflow.id, validationID, validations]);

  function submit(values: ConvertValues) {
    setContractError("");
    if (selectedOutputs.size === 0) {
      setContractError(i18nText("auto.5ed96ac01539", {}, "application-platform"));
      return;
    }
    try {
      const templateInputs = exposable
        .filter((item) => selectedInputs.has(inputID(item)))
        .map((item) => ({
          key: candidateKey(item),
          label: item.input_name,
          data_type: item.data_type,
          required: item.required ?? false,
          connectable: item.classification === "connection",
          default_value: item.current_value,
        }));
      const parameterMappings: ComfyUITemplateParameterMapping[] = exposable
        .filter((item) => selectedInputs.has(inputID(item)))
        .map((item) => {
          const id = inputID(item);
          const conversion_type = mappingTypes[id] || "DIRECT";
          const configText = mappingConfigs[id]?.trim();
          return {
            input_key: candidateKey(item),
            conversion_type,
            targets: [{ node_id: item.node_id, input_name: item.input_name }],
            ...(configText
              ? {
                  config: parseObject(
                    configText,
                    i18nText("auto.f01782391d3f", {
                      value0: item.input_name
                    }, "application-platform"),
                  ),
                }
              : {}),
          };
        });
      const templateContract: ComfyUIWorkflowTemplateContract = {
        inputs: templateInputs,
        fixed_parameters: fixedCandidates
          .filter((item) => selectedFixed.has(inputID(item)))
          .map((item) => ({
            node_id: item.node_id,
            input_name: item.input_name,
            value: item.current_value,
          })),
        parameter_mappings: parameterMappings,
        outputs: extractableOutputs
          .filter((item) => selectedOutputs.has(outputID(item)))
          .map((item, index) => ({
            key: item.output_name || `output_${index + 1}`,
            label: item.output_name,
            node_id: item.node_id,
            output_index: item.output_index,
            data_type: item.data_type,
            media_type: normalizeMediaType(item.media_type),
          })),
        engine_restrictions: {
          allowed_engine_instance_ids: [...allowedEngines].join(","),
          allowed_regions: values.allowed_regions.trim(),
          require_enabled: requireEnabled,
          required_health_status: healthStatus,
        },
      };
      onSubmit({
        name: values.name.trim(),
        description: values.description.trim() || undefined,
        capability_definition_id: values.capability_definition_id,
        workflow_validation_id: values.workflow_validation_id,
        template_contract: templateContract,
        idempotency_key: idempotencyKey,
      });
    } catch (nextError) {
      setContractError((nextError as Error).message);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent className="workflow-dialog workflow-convert-dialog">
        <DialogHeader>
          <DialogTitle>{i18nText("auto.a767d22b8729", {}, "application-platform")}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)}>
          <ApiErrorView
            error={error || candidatesError || (contractError ? new Error(contractError) : null)}
            title={i18nText("auto.45244ea43a8d", {}, "application-platform")}
          />
          <FormSection title={i18nText("auto.78d559c0048d", {}, "application-platform")}>
            <FormGrid>
              <Field label={i18nText("auto.8b323496884c", {}, "application-platform")} required error={errors.name?.message}>
                <Input {...register("name")} />
              </Field>
              <Field
                label={i18nText("auto.20619a44e7f7", {}, "application-platform")}
                required
                error={errors.capability_definition_id?.message}
              >
                <Select
                  value={watch("capability_definition_id")}
                  onValueChange={(value) =>
                    setValue("capability_definition_id", value, {
                      shouldValidate: true,
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder={i18nText("auto.c850b9c8961b", {}, "application-platform")} />
                  </SelectTrigger>
                  <SelectContent>
                    {capabilityDefinitions.map((id) => (
                      <SelectItem key={id} value={id}>
                        {id}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </Field>
              <FormGridItem fullWidth>
                <Field
                  label={i18nText("auto.83bd126f0205", {}, "application-platform")}
                  required
                  error={errors.workflow_validation_id?.message}
                >
                  <Select
                    value={watch("workflow_validation_id")}
                    onValueChange={(value) =>
                      setValue("workflow_validation_id", value, {
                        shouldValidate: true,
                      })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={i18nText("auto.e62fcab76e63", {}, "application-platform")} />
                    </SelectTrigger>
                    <SelectContent>
                      {validations.map((item) => (
                        <SelectItem key={item.id} value={item.id}>
                          {engineName(engines, item.engine_instance_id)} /{" "}
                          {formatTime(item.validated_at)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </Field>
              </FormGridItem>
            </FormGrid>
          </FormSection>
          <FormSection title={i18nText("auto.e9812a4656c3", {}, "application-platform")}>
            {candidatesLoading ? <div className="empty-state">{i18nText("auto.c96f662c2358", {}, "application-platform")}</div> : null}
            <CandidateList
              items={exposable}
              selected={selectedInputs}
              onToggle={(id) =>
                toggleSet(selectedInputs, setSelectedInputs, id)
              }
              render={(item) => {
                const id = inputID(item);
                return (
                  <>
                    <span>
                      {item.node_id} / {item.input_name}
                    </span>
                    <span>{item.data_type}</span>
                    <Select
                      value={mappingTypes[id] || "DIRECT"}
                      onValueChange={(value) =>
                        setMappingTypes((current) => ({
                          ...current,
                          [id]: value as (typeof conversionTypes)[number],
                        }))
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {conversionTypes.map((type) => (
                          <SelectItem value={type} key={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Input
                      aria-label={i18nText("auto.f01782391d3f", {
                        value0: item.input_name
                      }, "application-platform")}
                      placeholder={i18nText("auto.a810b697f5c5", {}, "application-platform")}
                      value={mappingConfigs[id] || ""}
                      onChange={(event) =>
                        setMappingConfigs((current) => ({
                          ...current,
                          [id]: event.target.value,
                        }))
                      }
                    />
                  </>
                );
              }}
            />
          </FormSection>
          <FormSection title={i18nText("auto.ba02ec3edd48", {}, "application-platform")}>
            <CandidateList
              items={fixedCandidates}
              selected={selectedFixed}
              onToggle={(id) => toggleSet(selectedFixed, setSelectedFixed, id)}
              render={(item) => (
                <>
                  <span>
                    {item.node_id} / {item.input_name}
                  </span>
                  <span>{item.data_type}</span>
                  <span>{jsonPreview(item.current_value)}</span>
                </>
              )}
            />
          </FormSection>
          <FormSection title={i18nText("auto.6c2485c26745", {}, "application-platform")}>
            <CandidateList
              output
              items={extractableOutputs}
              selected={selectedOutputs}
              onToggle={(id) =>
                toggleSet(selectedOutputs, setSelectedOutputs, id)
              }
              render={(item) => (
                <>
                  <span>
                    {item.node_id} / {item.output_index}
                  </span>
                  <span>{item.output_name || i18nText("auto.84faed77e300", {}, "application-platform")}</span>
                  <span>{item.data_type}</span>
                  <span>{getAssetMediaTypeLabel(normalizeMediaType(item.media_type))}</span>
                </>
              )}
            />
          </FormSection>
          <MoreSettings
            configuredCount={
              allowedEngines.size + (watch("allowed_regions") ? 1 : 0)
            }
          >
            <FormGrid>
              <FormGridItem fullWidth>
                <Field label={i18nText("auto.7f73c1c14541", {}, "application-platform")}>
                  <Button className="workflow-engine-selector-trigger" type="button" variant="outline" disabled={busy} onClick={() => setShowEngineSelector(true)}>
                    <span>{allowedEngines.size ? i18nText("auto.c10fdfff8794", {
                      value0: allowedEngines.size
                    }, "application-platform") : i18nText("auto.6e1ba67ffd47", {}, "application-platform")}</span>
                  </Button>
                </Field>
              </FormGridItem>
              <FormGridItem fullWidth>
                <Field label={i18nText("auto.80154bf6ee90", {}, "application-platform")}>
                  <Input
                    {...register("allowed_regions")}
                    placeholder={i18nText("auto.7955e12c808c", {}, "application-platform")}
                  />
                </Field>
              </FormGridItem>
              <Field label={i18nText("auto.2a340ab4d6de", {}, "application-platform")}>
                <Switch
                  checked={requireEnabled}
                  onCheckedChange={setRequireEnabled}
                />
              </Field>
              <Field label={i18nText("auto.8fb1b5b1344b", {}, "application-platform")}>
                <Select
                  value={healthStatus}
                  onValueChange={(value) =>
                    setHealthStatus(value as typeof healthStatus)
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="online">{getStatusLabel("online")}</SelectItem>
                    <SelectItem value="degraded">{getStatusLabel("degraded")}</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <FormGridItem fullWidth>
                <Field label={i18nText("auto.6a2221395e50", {}, "application-platform")}>
                  <Textarea {...register("description")} rows={2} />
                </Field>
              </FormGridItem>
            </FormGrid>
          </MoreSettings>
          <DialogFooter>
            <Button
              variant="outline"
              type="button"
              onClick={onCancel}
              disabled={busy}
            >{i18nText("auto.a146a428139a", {}, "application-platform")}</Button>
            <Button type="submit" disabled={busy || candidatesLoading || Boolean(candidatesError)}>
              {busy ? i18nText("auto.a835a714532b", {}, "application-platform") : i18nText("auto.d199ac4ef443", {}, "application-platform")}
            </Button>
          </DialogFooter>
        </form>
        {showEngineSelector ? <EngineInstanceSelectorDialog
          engineTypeID="comfyui"
          title={i18nText("auto.07795abd94e4", {}, "application-platform")}
          selectionMode="multiple"
          selectedIDs={[...allowedEngines]}
          getDisabledReason={getComfyEngineDisabledReason}
          onCancel={() => setShowEngineSelector(false)}
          onConfirm={(ids) => {
            setAllowedEngines(new Set(ids));
            setShowEngineSelector(false);
          }}
        /> : null}
      </DialogContent>
    </Dialog>
  );
}

function CandidateList<
  T extends ComfyUIWorkflowInputCandidate | ComfyUIWorkflowOutputCandidate,
>({
  items,
  selected,
  onToggle,
  render,
  output = false,
}: {
  items: T[];
  selected: Set<string>;
  onToggle: (id: string) => void;
  render: (item: T) => ReactNode;
  output?: boolean;
}) {
  return (
    <div className="workflow-candidate-list">
      {items.map((item) => {
        const id = output
          ? outputID(item as ComfyUIWorkflowOutputCandidate)
          : inputID(item as ComfyUIWorkflowInputCandidate);
        return (
          <div className="workflow-candidate-row" key={id}>
            <Checkbox
              checked={selected.has(id)}
              onCheckedChange={() => onToggle(id)}
            />
            {render(item)}
          </div>
        );
      })}
      {items.length === 0 ? (
        <div className="empty-state">{i18nText("auto.dc367dffd868", {}, "application-platform")}</div>
      ) : null}
    </div>
  );
}

function Field({
  label,
  required,
  error,
  errorId,
  children,
}: {
  label: string;
  required?: boolean;
  error?: string;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div className="field">
      <Label>
        {label}
        {required ? (
          <span className="required-mark" aria-hidden="true">
            *
          </span>
        ) : null}
      </Label>
      {children}
      {error ? (
        <small className="field-error" id={errorId}>
          {error}
        </small>
      ) : null}
    </div>
  );
}
function FileField({
  label,
  required,
  error,
  onChange,
}: {
  label: string;
  required?: boolean;
  error?: string;
  onChange: (file: File | undefined) => void;
}) {
  const [name, setName] = useState("");
  const errorId = useId();
  return (
    <Field label={label} required={required} error={error} errorId={errorId}>
      <label className="workflow-file-picker">
        <FileUp />
        <span>{name || i18nText("auto.37050c87118a", {}, "application-platform")}</span>
        <input
          hidden
          type="file"
          accept="application/json,.json"
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => {
            const file = event.target.files?.[0];
            setName(file?.name || "");
            onChange(file);
          }}
        />
      </label>
    </Field>
  );
}
function DataSection({
  title,
  empty,
  children,
}: {
  title: string;
  empty: string;
  children: ReactNode;
}) {
  const values = Array.isArray(children) ? children : [children];
  return (
    <FormSection title={title}>
      <div className="workflow-section-table">
        {children}
        {values.length <= 1 ? <div className="empty-state">{empty}</div> : null}
      </div>
    </FormSection>
  );
}
function Detail({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="workflow-detail-field">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}
function unwrap<T>(value: T | ErrorResponse): T {
  if (value && typeof value === "object" && "code" in value)
    throw new Error(getLocalizedErrorMessage(value));
  return value as T;
}
function formatTime(value?: string | null) {
  return formatDateTime(value);
}
function inputID(item: { node_id: string; input_name: string }) {
  return `${item.node_id}:${item.input_name}`;
}
function formatSnapshotValue(value: unknown) {
  if (typeof value === "string") return value;
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
function outputID(item: { node_id: string; output_index: number }) {
  return `${item.node_id}:${item.output_index}`;
}
function outputCandidateLabel(item: ComfyUIWorkflowOutputCandidate) {
  return item.output_name || i18nText("workflowTest.outputIndex", { index: item.output_index }, "application-platform");
}
function candidateKey(item: ComfyUIWorkflowInputCandidate) {
  return `${item.node_id}_${item.input_name}`.replace(/[^a-zA-Z0-9_]/g, "_");
}
function jsonPreview(value: unknown) {
  const text = JSON.stringify(value);
  return text && text.length > 80 ? `${text.slice(0, 77)}...` : text || "null";
}
function parseObject(value: string, label: string) {
  try {
    const parsed = JSON.parse(value);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      throw new Error();
    return parsed as Record<string, unknown>;
  } catch {
    throw new Error(i18nText("auto.8bc003210461", {
      value0: label
    }, "application-platform"));
  }
}
function normalizeMediaType(value?: string) {
  return mediaTypes.includes(value as (typeof mediaTypes)[number])
    ? (value as (typeof mediaTypes)[number])
    : "other";
}
function engineName(engines: EngineInstanceSummary[], id: string) {
  const engine = engines.find((item) => item.id === id);
  return engine ? `${engine.name} / ${id}` : id;
}

function getComfyEngineDisabledReason(engine: EngineInstanceSummary) {
  if (!engine.enabled) return i18nText("auto.44a117ec221e", {}, "application-platform");
  if (engine.health_status !== "online") return engine.unhealthy_reason || i18nText("auto.0d049824c119", {}, "application-platform");
  if (!engine.object_info_available) return i18nText("auto.eb5c6e4a067a", {}, "application-platform");
  if (engine.object_info_stale) return i18nText("auto.3e1903e6d7d4", {}, "application-platform");
  return undefined;
}
function toggleSet(
  value: Set<string>,
  setter: (value: Set<string>) => void,
  id: string,
) {
  const next = new Set(value);
  next.has(id) ? next.delete(id) : next.add(id);
  setter(next);
}
function coerceParameter(value: string, current: unknown): unknown {
  if (typeof current === "number") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : current;
  }
  if (typeof current === "boolean") return value === "true";
  return value;
}
function isTestRunTerminal(status: string) {
  return ["completed", "failed", "cancelled", "timed_out", "SUCCESS", "FAILED", "CANCELED", "TIMEOUT"].includes(status);
}
function formatRunProgress(progress: number) {
  const normalized = progress <= 1 ? progress * 100 : progress;
  return `${Math.max(0, Math.min(100, Math.round(normalized)))}%`;
}
function validateRunParameter(candidate: ComfyUIWorkflowInputCandidate, value: unknown) {
  let schema: z.ZodType = z.unknown();
  if (typeof candidate.current_value === "number") {
    let numberSchema = z.number({ error: i18nText("auto.29449d3836b3", {
      value0: candidate.input_name
    }, "application-platform") });
    if (candidate.minimum != null) numberSchema = numberSchema.min(candidate.minimum);
    if (candidate.maximum != null) numberSchema = numberSchema.max(candidate.maximum);
    schema = numberSchema;
  } else if (typeof candidate.current_value === "boolean" || candidate.data_type === "BOOLEAN") {
    schema = z.boolean({ error: i18nText("auto.9dbe751bb4c3", {
      value0: candidate.input_name
    }, "application-platform") });
  } else if (typeof candidate.current_value === "string") {
    schema = z.string({ error: i18nText("auto.3c50b1211c35", {
      value0: candidate.input_name
    }, "application-platform") });
  }
  if (candidate.options?.length) {
    schema = schema.refine(
      (next) => candidate.options?.some((option) => String(option) === String(next)),
      i18nText("auto.c8f79900acf4", {
        value0: candidate.input_name
      }, "application-platform"),
    );
  }
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(result.error.issues[0]?.message || i18nText("auto.b86fdf4abc05", {
    value0: candidate.input_name
  }, "application-platform"));
  return result.data;
}
function RunParameterControl({ candidate, disabled, value, onChange }: { candidate: ComfyUIWorkflowInputCandidate; disabled: boolean; value: unknown; onChange: (value: unknown) => void }) {
  if (typeof candidate.current_value === "boolean" || candidate.data_type === "BOOLEAN") return <Switch disabled={disabled} checked={Boolean(value)} onCheckedChange={onChange} />;
  if (candidate.options?.length) return <Select disabled={disabled} value={String(value ?? "")} onValueChange={(next) => onChange(candidate.options?.find((option) => String(option) === next) ?? next)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{candidate.options.map((option) => <SelectItem key={String(option)} value={String(option)}>{String(option)}</SelectItem>)}</SelectContent></Select>;
  if (candidate.data_type === "STRING" && typeof candidate.current_value === "string" && candidate.current_value.includes("\n")) return <Textarea disabled={disabled} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)} rows={3} />;
  return <Input disabled={disabled} type={typeof candidate.current_value === "number" ? "number" : "text"} min={candidate.minimum} max={candidate.maximum} step={candidate.step} value={String(value ?? "")} onChange={(event) => onChange(coerceParameter(event.target.value, candidate.current_value))} />;
}
