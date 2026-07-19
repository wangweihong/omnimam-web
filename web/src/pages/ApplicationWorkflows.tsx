import { useEffect, useId, useMemo, useState, type ReactNode } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Archive,
  ChevronLeft,
  FileUp,
  Eye,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Square,
  WandSparkles,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { useNavigate, useParams } from "react-router-dom";
import { z } from "zod";
import {
  archive_comfyui_workflow,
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
  list_comfyui_workflow_validations,
  list_comfyui_workflows,
  list_engine_instances,
  restore_comfyui_workflow,
  update_comfyui_workflow_metadata,
  validate_comfyui_workflow,
  type ComfyUITemplateParameterMapping,
  type ComfyUIWorkflow,
  type ComfyUIWorkflowConvertRequest,
  type ComfyUIWorkflowDetail,
  type ComfyUIWorkflowInputCandidate,
  type ComfyUIWorkflowTestRunDetail,
  type ComfyUIWorkflowLatestValidationStatus,
  type ComfyUIWorkflowLifecycleStatus,
  type ComfyUIWorkflowOutputCandidate,
  type ComfyUIWorkflowParseStatus,
  type ComfyUIWorkflowTemplateContract,
  type ComfyUIWorkflowValidation,
  type EngineInstanceSummary,
  type ErrorResponse,
} from "../shared/api/generated/application-platform-client";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import { Checkbox } from "../components/ui/checkbox";
import { EngineInstanceSelectorDialog } from "../components/ui/engine-instance-selector-dialog";
import {
  ComfyWorkflowGraph,
  detectComfyWorkflow,
  type ComfyWorkflowKind,
} from "../components/ui/comfy-workflow-graph";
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
import { parseAndSanitizeObjectInfo } from "../lib/comfy-object-info";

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

const importSchema = z.object({
  name: z.string().trim().min(1, "请输入工作流名称"),
  description: z.string(),
  source_engine_instance_id: z.string().min(1, "请选择来源实例"),
  workflow_file: z.custom<File>((value) => value instanceof File, {
    message: "请选择 Workflow 或 API JSON 文件",
  }),
});

const metadataSchema = z.object({
  name: z.string().trim().min(1, "请输入名称"),
  description: z.string(),
});
const validationSchema = z.object({
  engine_instance_id: z.string().min(1, "请选择目标实例"),
});
const convertSchema = z.object({
  name: z.string().trim().min(1, "请输入模板名称"),
  description: z.string(),
  capability_definition_id: z.string().min(1, "请选择能力定义"),
  workflow_validation_id: z.string().min(1, "请选择 compatible 校验记录"),
  allowed_regions: z.string(),
});

type ImportValues = z.infer<typeof importSchema>;
type MetadataValues = z.infer<typeof metadataSchema>;
type ValidationValues = z.infer<typeof validationSchema>;
type ConvertValues = z.infer<typeof convertSchema>;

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
  const [lifecycle, setLifecycle] = useState<
    ComfyUIWorkflowLifecycleStatus | ""
  >("");
  const [parseStatus, setParseStatus] = useState<
    ComfyUIWorkflowParseStatus | ""
  >("");
  const [validationStatus, setValidationStatus] = useState<
    ComfyUIWorkflowLatestValidationStatus | ""
  >("");
  const [converted, setConverted] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);
  const [showImport, setShowImport] = useState(false);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>(null);

  async function load(nextPage = pageNum) {
    if (!permissions.canRead) return;
    setLoading(true);
    setError(null);
    try {
      const workflowResponse = await list_comfyui_workflows({
        page_num: nextPage,
        page_size: pageSize,
        keyword: keyword || undefined,
        lifecycle_status: lifecycle || undefined,
        parse_status: parseStatus || undefined,
        latest_validation_status: validationStatus || undefined,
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
    lifecycle,
    parseStatus,
    validationStatus,
    converted,
    permissions.canRead,
  ]);

  async function submitImport(values: ImportValues) {
    setBusy(true);
    setDialogError(null);
    try {
      const result = unwrap(await import_comfyui_workflow(values));
      setShowImport(false);
      toast.success("已导入 ComfyUI 工作流", result.workflow.name);
      if (result.duplicate_content)
        toast.warning(
          "检测到重复工作流内容",
          `已有 ${result.duplicate_workflow_ids.length} 条相同内容记录`,
        );
      setPageNum(0);
      await load(0);
    } catch (nextError) {
      setDialogError(nextError);
      toast.error("导入工作流失败", nextError);
    } finally {
      setBusy(false);
    }
  }

  const pageCount = Math.max(1, Math.ceil(total / pageSize));
  return (
    <section className="application-platform-page workflow-page">
      <PageHeader title="应用平台 / 工作流" />
      {!permissions.canRead ? (
        <ApiErrorView
          error={new Error("当前账号没有工作流读取权限")}
          title="无法查看工作流"
        />
      ) : null}
      <ApiErrorView error={error} title="无法加载 ComfyUI 工作流" />
      {permissions.canRead ? (
        <ListShell className="application-platform-shell">
          <ListToolbar leading={<strong>工作流列表</strong>}>
            <ListSearchField
              value={keyword}
              onChange={(event) => setKeyword(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter")
                  pageNum === 0 ? void load(0) : setPageNum(0);
              }}
              placeholder="搜索名称..."
              aria-label="搜索工作流"
            />
            <ListSelectFilter
              label="生命周期"
              value={lifecycle || "__all"}
              onValueChange={(value) => {
                setLifecycle(
                  value === "__all"
                    ? ""
                    : (value as ComfyUIWorkflowLifecycleStatus),
                );
                setPageNum(0);
              }}
              options={[
                ["__all", "全部"],
                ["active", "active"],
                ["archived", "archived"],
              ]}
            />
            <ListSelectFilter
              label="解析"
              value={parseStatus || "__all"}
              onValueChange={(value) => {
                setParseStatus(
                  value === "__all"
                    ? ""
                    : (value as ComfyUIWorkflowParseStatus),
                );
                setPageNum(0);
              }}
              options={[
                ["__all", "全部"],
                ["fully_supported", "fully_supported"],
                ["partially_supported", "partially_supported"],
                [
                  "manual_configuration_required",
                  "manual_configuration_required",
                ],
                ["unsupported", "unsupported"],
              ]}
            />
            <ListSelectFilter
              label="校验"
              value={validationStatus || "__all"}
              onValueChange={(value) => {
                setValidationStatus(
                  value === "__all"
                    ? ""
                    : (value as ComfyUIWorkflowLatestValidationStatus),
                );
                setPageNum(0);
              }}
              options={[
                ["__all", "全部"],
                ["not_validated", "not_validated"],
                ["compatible", "compatible"],
                ["incompatible", "incompatible"],
                ["failed", "failed"],
              ]}
            />
            <ListSelectFilter
              label="转换"
              value={converted || "__all"}
              onValueChange={(value) => {
                setConverted(value === "__all" ? "" : value);
                setPageNum(0);
              }}
              options={[
                ["__all", "全部"],
                ["false", "未转换"],
                ["true", "已转换"],
              ]}
            />
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  size="icon"
                  aria-label="刷新工作流列表"
                  disabled={loading}
                  onClick={() => void load(pageNum)}
                >
                  <RefreshCw />
                </Button>
              </TooltipTrigger>
              <TooltipContent>刷新工作流列表</TooltipContent>
            </Tooltip>
            {permissions.canManage ? (
              <Button
                onClick={() => {
                  setDialogError(null);
                  setShowImport(true);
                }}
              >
                <Plus />
                导入工作流
              </Button>
            ) : null}
          </ListToolbar>
          <ListTableViewport>
            <div className="table application-platform-table workflow-table">
              <div className="table-head workflow-row">
                <span>序号</span>
                <span>名称</span>
                <span>生命周期</span>
                <span>解析</span>
                <span>最新校验</span>
                <span>转换</span>
                <span>更新时间</span>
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
                  <span>
                    <StatusBadge value={workflow.lifecycle_status} />
                  </span>
                  <span>
                    <StatusBadge value={workflow.parse_status} />
                  </span>
                  <span>
                    <StatusBadge value={workflow.latest_validation_status} />
                  </span>
                  <span>
                    {workflow.api_conversion_status === "ready"
                      ? "API 就绪"
                      : "待转换"}
                  </span>
                  <span>{formatTime(workflow.updated_at)}</span>
                </div>
              ))}
              {!loading && workflows.length === 0 ? (
                <div className="table-row task-empty-row">
                  暂无符合条件的工作流
                </div>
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
          error={dialogError}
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
  const [dialog, setDialog] = useState<"edit" | "validate" | "convert" | null>(
    null,
  );
  const [confirm, setConfirm] = useState<"archive" | "restore" | null>(null);
  const [busy, setBusy] = useState(false);
  const [dialogError, setDialogError] = useState<unknown>(null);

  async function load() {
    if (!workflowId || !permissions.canRead) return;
    setLoading(true);
    setError(null);
    try {
      const [
        detailResponse,
        validationResponse,
        engineResponse,
        engineTypeResponse,
      ] = await Promise.all([
        get_comfyui_workflow({ workflow_id: workflowId }),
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
      setWorkflow(unwrap(detailResponse));
      setValidations(unwrap(validationResponse).items || []);
      setEngines(engineResponse.items || []);
      setCapabilityDefinitions(
        engineTypeResponse.items.find((item) => item.id === "comfyui")
          ?.capability_definition_ids || [],
      );
    } catch (nextError) {
      setError(nextError);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [workflowId, permissions.canRead]);

  async function updateMetadata(values: MetadataValues) {
    if (!workflow) return;
    await runDialogAction("更新工作流失败", async () => {
      await update_comfyui_workflow_metadata(
        { workflow_id: workflow.id },
        {
          ...values,
          name: values.name.trim(),
          description: values.description.trim() || undefined,
          resource_version: workflow.resource_version,
        },
      );
      toast.success("已更新工作流", values.name);
      setDialog(null);
      await load();
    });
  }

  async function createValidation(values: ValidationValues) {
    if (!workflow) return;
    await runDialogAction("兼容性校验失败", async () => {
      const result = unwrap(
        await validate_comfyui_workflow({ workflow_id: workflow.id }, values),
      );
      toast.success("兼容性校验已完成", result.status);
      setDialog(null);
      await load();
    });
  }

  async function convert(body: ComfyUIWorkflowConvertRequest) {
    if (!workflow) return;
    await runDialogAction("转换应用模板失败", async () => {
      const result = unwrap(
        await convert_comfyui_workflow_to_application_template(
          { workflow_id: workflow.id },
          body,
        ),
      );
      toast.success("已转换为应用模板", result.application_template.name);
      setDialog(null);
      await load();
      navigate(
        `/applications/templates/${encodeURIComponent(result.application_template.id)}`,
      );
    });
  }

  async function convertToApiWorkflow() {
    if (!workflow) return;
    await runDialogAction("转换 API Workflow 失败", async () => {
      await convert_comfyui_workflow_to_api(
        { workflow_id: workflow.id },
        { resource_version: workflow.resource_version },
      );
      toast.success("已生成 API Workflow", workflow.name);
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

  async function changeLifecycle() {
    if (!workflow || !confirm) return;
    setBusy(true);
    try {
      if (confirm === "archive")
        await archive_comfyui_workflow(
          { workflow_id: workflow.id },
          { resource_version: workflow.resource_version },
        );
      else
        await restore_comfyui_workflow(
          { workflow_id: workflow.id },
          { resource_version: workflow.resource_version },
        );
      toast.success(
        confirm === "archive" ? "已归档工作流" : "已恢复工作流",
        workflow.name,
      );
      setConfirm(null);
      await load();
    } catch (nextError) {
      toast.error(confirm === "archive" ? "归档失败" : "恢复失败", nextError);
    } finally {
      setBusy(false);
    }
  }

  const compatibleValidations = validations.filter(
    (item) => item.status === "compatible",
  );
  const convertible =
    workflow?.lifecycle_status === "active" &&
    workflow.parse_status !== "unsupported" &&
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
            <ChevronLeft size={17} />
            返回工作流列表
          </button>
          <span>/</span>
          <span>应用平台 / 工作流</span>
          <span>/</span>
          <strong>{workflow?.name || workflowId}</strong>
        </div>
      </div>
      <PageHeader
        title={`应用平台 / 工作流 / ${workflow?.name || workflowId}`}
      />
      <ApiErrorView error={error} title="无法加载工作流详情" />
      {workflow ? (
        <div className="workflow-detail-layout">
          <aside className="workflow-detail-sidebar">
            <Detail label="名称" value={workflow.name} />
            <Detail
              label="来源类型"
              value={<StatusBadge value={workflow.source_type} />}
            />
            <Detail
              label="API 状态"
              value={<StatusBadge value={workflow.api_conversion_status} />}
            />
            <Detail
              label="生命周期"
              value={<StatusBadge value={workflow.lifecycle_status} />}
            />
            <Detail
              label="解析状态"
              value={<StatusBadge value={workflow.parse_status} />}
            />
            <Detail
              label="最新校验"
              value={<StatusBadge value={workflow.latest_validation_status} />}
            />
            <Detail
              label="来源实例"
              value={engineName(engines, workflow.source_engine_instance_id)}
            />
            <Detail label="Checksum" value={workflow.source_checksum} />
            <Detail label="创建时间" value={formatTime(workflow.created_at)} />
            <Detail label="更新时间" value={formatTime(workflow.updated_at)} />
            <div className="workflow-detail-actions">
              {permissions.canManage ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogError(null);
                    setDialog("edit");
                  }}
                >
                  <Pencil />
                  编辑
                </Button>
              ) : null}
              {permissions.canValidate &&
              workflow.lifecycle_status === "active" ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogError(null);
                    setDialog("validate");
                  }}
                >
                  <ShieldCheck />
                  兼容性校验
                </Button>
              ) : null}
              {permissions.canConvert && convertible ? (
                <Button
                  variant="outline"
                  onClick={() => {
                    setDialogError(null);
                    setDialog("convert");
                  }}
                >
                  <WandSparkles />
                  转换为应用模板
                </Button>
              ) : null}
              {permissions.canManage ? (
                workflow.lifecycle_status === "active" ? (
                  <Button
                    variant="outline"
                    onClick={() => setConfirm("archive")}
                  >
                    <Archive />
                    归档
                  </Button>
                ) : (
                  <Button
                    variant="outline"
                    onClick={() => setConfirm("restore")}
                  >
                    <RotateCcw />
                    恢复
                  </Button>
                )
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
              onConvert={() => void convertToApiWorkflow()}
            />
            <FormSection title="解析摘要">
              <div className="workflow-summary-grid">
                <Summary
                  label="节点"
                  value={workflow.parse_summary.total_nodes}
                />
                <Summary
                  label="支持"
                  value={workflow.parse_summary.supported_nodes}
                />
                <Summary
                  label="警告"
                  value={workflow.parse_summary.warning_nodes}
                />
                <Summary
                  label="不支持"
                  value={workflow.parse_summary.unsupported_nodes}
                />
              </div>
            </FormSection>
            <DataSection title="兼容性校验历史" empty="尚未进行兼容性校验">
              <div className="workflow-data-table workflow-validation-row header">
                <span>时间</span>
                <span>实例</span>
                <span>状态</span>
                <span>版本</span>
                <span>诊断</span>
              </div>
              {validations.map((item) => (
                <div
                  className="workflow-data-table workflow-validation-row"
                  key={item.id}
                >
                  <span>{formatTime(item.validated_at)}</span>
                  <span>{engineName(engines, item.engine_instance_id)}</span>
                  <span>
                    <StatusBadge value={item.status} />
                  </span>
                  <span>{item.comfyui_version || "-"}</span>
                  <span>
                    {item.errors.length} 错误 / {item.warnings.length} 警告
                  </span>
                </div>
              ))}
            </DataSection>
          </main>
        </div>
      ) : loading ? (
        <div className="empty-state">正在加载...</div>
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
      {dialog === "validate" ? (
        <ValidationDialog
          engines={engines}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog(null)}
          onSubmit={createValidation}
        />
      ) : null}
      {dialog === "convert" && workflow ? (
        <ConvertDialog
          workflow={workflow}
          inputs={[]}
          outputs={[]}
          validations={compatibleValidations}
          engines={engines}
          capabilityDefinitions={capabilityDefinitions}
          busy={busy}
          error={dialogError}
          onCancel={() => setDialog(null)}
          onSubmit={convert}
        />
      ) : null}
      {confirm ? (
        <ConfirmDialog
          title={confirm === "archive" ? "归档工作流" : "恢复工作流"}
          description={
            confirm === "archive"
              ? "归档后不能创建新校验或转换模板，历史内容仍可查看。"
              : "恢复后可继续校验或转换工作流。"
          }
          confirmLabel={confirm === "archive" ? "归档" : "恢复"}
          tone={confirm === "archive" ? "danger" : "default"}
          busy={busy}
          onCancel={() => setConfirm(null)}
          onConfirm={changeLifecycle}
        />
      ) : null}
    </section>
  );
}

function ImportDialog({
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  busy: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (values: ImportValues) => void;
}) {
  const {
    register,
    handleSubmit,
    resetField,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ImportValues>({
    resolver: zodResolver(importSchema),
    defaultValues: { name: "", description: "", source_engine_instance_id: "" },
  });
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [kind, setKind] = useState<ComfyWorkflowKind | null>(null);
  const [fileError, setFileError] = useState("");
  const [selectedEngine, setSelectedEngine] =
    useState<EngineInstanceSummary | null>(null);
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const nameErrorId = useId();
  const sourceErrorId = useId();
  const sourceEngineID = watch("source_engine_instance_id");
  const showPreview = Boolean(sourceEngineID && preview && kind);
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
          <DialogTitle>导入 ComfyUI 工作流</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div
            className={`workflow-import-body${showPreview ? " has-preview" : ""}`}
          >
            <div className="workflow-import-form">
              <ApiErrorView error={error} title="导入失败" />
              <FormSection title="基本信息">
                <FormGrid>
                  <FormGridItem fullWidth>
                    <Field
                      label="名称"
                      required
                      error={errors.name?.message}
                      errorId={nameErrorId}
                    >
                      <Input {...register("name")} />
                    </Field>
                  </FormGridItem>
                  <FormGridItem fullWidth>
                    <Field
                      label="来源 ComfyUI 实例"
                      required
                      error={errors.source_engine_instance_id?.message}
                      errorId={sourceErrorId}
                    >
                      <Button
                        className="workflow-engine-selector-trigger"
                        type="button"
                        variant="outline"
                        aria-invalid={Boolean(
                          errors.source_engine_instance_id,
                        )}
                        aria-describedby={
                          errors.source_engine_instance_id
                            ? sourceErrorId
                            : undefined
                        }
                        onClick={() => setShowEngineSelector(true)}
                      >
                        {selectedEngine ? (
                          <>
                            <span>{selectedEngine.name}</span>
                            <StatusBadge value={selectedEngine.health_status} />
                          </>
                        ) : (
                          <span className="workflow-engine-selector-placeholder">
                            选择来源 ComfyUI 实例
                          </span>
                        )}
                      </Button>
                    </Field>
                  </FormGridItem>
                </FormGrid>
              </FormSection>
              <FormSection title="工作流文件">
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
                        ? "Visual Workflow，可在详情中转换为 API"
                        : "API Workflow，可直接配置并试运行"}
                    </span>
                  </div>
                ) : null}
              </FormSection>
              <FormSection title="可选信息">
                <Field label="描述">
                  <Textarea {...register("description")} rows={2} />
                </Field>
              </FormSection>
            </div>
            {sourceEngineID && preview && kind ? (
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
            >
              取消
            </Button>
            <Button type="submit" disabled={busy || !preview}>
              <FileUp />
              {busy ? "检测并导入中..." : "导入"}
            </Button>
          </DialogFooter>
        </form>
        {showEngineSelector ? (
          <EngineInstanceSelectorDialog
            engineTypeID="comfyui"
            title="选择来源 ComfyUI 实例"
            selectedIDs={sourceEngineID ? [sourceEngineID] : []}
            onCancel={() => setShowEngineSelector(false)}
            onConfirm={(_, selectedEngines) => {
              const engine = selectedEngines[0];
              if (!engine) return;
              setSelectedEngine(engine);
              setValue("source_engine_instance_id", engine.id, {
                shouldDirty: true,
                shouldValidate: true,
              });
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
      if (!silent) toast.error("加载试运行记录失败", nextError);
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
      toast.success("已提交取消请求", run.name);
      await loadRuns(true);
    } catch (nextError) {
      toast.error("取消试运行失败", nextError);
    }
  }
  const runPageCount = Math.ceil(runTotal / runPageSize);
  return (
    <>
      <FormSection title="工作流画布">
        <div className="workflow-canvas-toolbar">
          {workflow.source_type === "visual_workflow" ? (
            <>
              <Button
                size="sm"
                variant={view === "source" ? "default" : "outline"}
                onClick={() => setView("source")}
              >
                原始 Workflow
              </Button>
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
              disabled={converting || workflow.lifecycle_status !== "active"}
              onClick={onConvert}
            >
              <WandSparkles />
              转换为 API JSON
            </Button>
          ) : null}
          {view === "api" && api && canTest ? (
            <Button
              className="workflow-canvas-action"
              size="sm"
              onClick={() => {
                setRunPreset(null);
                setShowRunDialog(true);
              }}
            >
              <Play />
              试运行
            </Button>
          ) : null}
        </div>
        {value ? (
          <ComfyWorkflowGraph
            value={value}
            kind={view === "source" ? "visual_workflow" : "api_workflow"}
            className="workflow-detail-canvas"
          />
        ) : (
          <div className="empty-state">尚未生成 API Workflow</div>
        )}
      </FormSection>
      {api && canTest ? (
        <ListShell className="workflow-run-list">
          <ListToolbar leading={<strong>试运行记录</strong>}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button variant="ghost" size="icon" aria-label="刷新试运行记录" disabled={runsLoading} onClick={() => void loadRuns()}>
                  <RefreshCw className={runsLoading ? "spin" : ""} />
                </Button>
              </TooltipTrigger>
              <TooltipContent>刷新试运行记录</TooltipContent>
            </Tooltip>
          </ListToolbar>
          <ListTableViewport>
            <div className="workflow-run-row header"><span>序号</span><span>创建时间</span><span>运行实例</span><span>参数配置</span><span>状态</span><span>进度</span><span>操作</span></div>
            {runs.map((run, index) => {
              const stale = !isTestRunTerminal(run.status) && Date.now() - new Date(run.updated_at).getTime() >= 10 * 60 * 1000;
              return <div className="workflow-run-row" key={run.id}>
                <span>{index + 1}</span><span>{formatTime(run.created_at)}</span><span>{run.engine_instance_snapshot.name}</span>
                <span>{run.parameter_override_count > 0 ? `${run.parameter_override_count} 项覆盖` : "使用默认参数"}</span>
                <span><StatusBadge value={run.status} />{stale ? <small>状态长时间未更新</small> : null}</span><span>{formatRunProgress(run.progress)}</span>
                <span className="workflow-run-row-actions">
                  <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label="查看试运行详情" onClick={() => setSelectedRun(run)}><Eye /></Button></TooltipTrigger><TooltipContent>查看试运行详情</TooltipContent></Tooltip>
                  {!isTestRunTerminal(run.status) ? <Tooltip><TooltipTrigger asChild><Button variant="ghost" size="icon" aria-label="取消试运行" onClick={() => void cancelRun(run)}><Square /></Button></TooltipTrigger><TooltipContent>取消试运行</TooltipContent></Tooltip> : null}
                </span>
              </div>;
            })}
            {!runsLoading && runs.length === 0 ? <div className="empty-state">暂无试运行记录</div> : null}
          </ListTableViewport>
          <ListPagination total={runTotal} itemCount={runs.length} pageIndex={runPage} pageSize={runPageSize} pageCount={runPageCount} loading={runsLoading} pageSizeOptions={pageSizes} onPageChange={setRunPage} onPageSizeChange={(size) => { setRunPageSize(size); setRunPage(0); }} />
        </ListShell>
      ) : null}
      {showRunDialog && api ? <WorkflowTestRunDialog workflow={workflow} api={api} engines={engines} preset={runPreset} onCancel={() => setShowRunDialog(false)} onCreated={async () => { setShowRunDialog(false); setRunPreset(null); setRunPage(0); await loadRuns(); }} /> : null}
      {selectedRun ? <WorkflowTestRunDetailDialog run={selectedRun} onCancel={() => setSelectedRun(null)} onReuse={(run) => { setSelectedRun(null); setRunPreset(run); setShowRunDialog(true); }} /> : null}
    </>
  );
}

const workflowTestRunSchema = z.object({
  engineID: z.string().min(1, "请选择运行实例"),
});

function WorkflowTestRunDialog({
  workflow,
  api,
  engines,
  preset,
  onCancel,
  onCreated,
}: {
  workflow: ComfyUIWorkflowDetail;
  api: Record<string, unknown>;
  engines: EngineInstanceSummary[];
  preset: ComfyUIWorkflowTestRunDetail | null;
  onCancel: () => void;
  onCreated: () => Promise<void>;
}) {
  const [inputs, setInputs] = useState<ComfyUIWorkflowInputCandidate[]>([]);
  const [selected, setSelected] = useState<Set<string>>(
    () => new Set((preset?.parameter_snapshot || []).map(inputID)),
  );
  const [values, setValues] = useState<Record<string, unknown>>(() =>
    Object.fromEntries((preset?.parameter_snapshot || []).map((item) => [inputID(item), item.value])),
  );
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const [selectedEngineOverride, setSelectedEngineOverride] = useState<EngineInstanceSummary | null>(null);
  const toast = useToast();
  const form = useForm<z.infer<typeof workflowTestRunSchema>>({
    resolver: zodResolver(workflowTestRunSchema),
    defaultValues: {
      engineID: preset && engines.some((engine) => engine.id === preset.engine_instance_snapshot.id && engine.enabled && engine.health_status === "online")
        ? preset.engine_instance_snapshot.id
        : "",
    },
  });
  const engineID = form.watch("engineID");
  const selectedEngine = selectedEngineOverride || engines.find((engine) => engine.id === engineID);
  const sanitizedObjectInfo = useMemo(
    () =>
      parseAndSanitizeObjectInfo(
        workflow.object_info_snapshot,
        () => undefined,
      ),
    [workflow.object_info_snapshot],
  );
  useEffect(() => {
    let active = true;
    setLoading(true);
    list_comfyui_workflow_input_candidates({ workflow_id: workflow.id })
      .then((response) => {
        if (active) setInputs(unwrap(response).items || []);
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
  }, [workflow.id]);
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
            const apiNode = api[item.node_id];
            const classType =
              apiNode &&
              typeof apiNode === "object" &&
              "class_type" in apiNode
                ? String(apiNode.class_type)
                : "";
            return (
              Object.keys(sanitizedObjectInfo).length === 0 ||
              Boolean(sanitizedObjectInfo[classType])
            );
          })
          .map(inputID),
      ),
    [api, inputs, sanitizedObjectInfo],
  );
  const selectedParameters = inputs.filter(
    (item) => editableKeys.has(inputID(item)) && selected.has(inputID(item)),
  );
  const missingPresetParameters = (preset?.parameter_snapshot || []).filter(
    (item) => selected.has(inputID(item)) && !editableKeys.has(inputID(item)),
  );
  const invalidParameterMessages = new Map<string, string>();
  for (const candidate of selectedParameters) {
    try {
      validateRunParameter(candidate, values[inputID(candidate)] ?? candidate.current_value);
    } catch (nextError) {
      invalidParameterMessages.set(inputID(candidate), nextError instanceof Error ? nextError.message : "参数值无效");
    }
  }
  const hasInvalidPreset = missingPresetParameters.length > 0 || invalidParameterMessages.size > 0;
  const presetEngineAvailable = !preset || engineID !== preset.engine_instance_snapshot.id || engines.some(
    (engine) => engine.id === preset.engine_instance_snapshot.id && engine.enabled && engine.health_status === "online",
  );

  async function submit(valuesFromForm: z.infer<typeof workflowTestRunSchema>) {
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
          idempotency_key: crypto.randomUUID(),
        },
      );
      toast.success("已创建试运行", workflow.name);
      await onCreated();
    } catch (nextError) {
      setError(nextError);
      toast.error("创建试运行失败", nextError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onCancel()}>
      <DialogContent className="workflow-test-dialog">
        <DialogHeader>
          <DialogTitle>试运行 / {workflow.name}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(submit)}>
          <div className="workflow-test-dialog-body">
            <section className="workflow-test-canvas-section">
              <div className="workflow-test-section-title">
                <strong>运行参数</strong>
                <span>在节点中勾选本次需要覆盖的参数</span>
              </div>
              {loading ? (
                <div className="empty-state">正在加载可配置参数...</div>
              ) : (
                <ComfyWorkflowGraph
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
                  }}
                />
              )}
            </section>
            <section className="workflow-test-config-section">
              <div className="workflow-test-section-title">
                <strong>已选参数</strong>
                <span>{selectedParameters.length} 项</span>
              </div>
              {selectedParameters.length ? (
                <div className="workflow-run-parameters">
                  {selectedParameters.map((item) => {
                    const id = inputID(item);
                    return (
                      <div className="workflow-run-parameter" key={id}>
                        <div className="workflow-run-parameter-label">
                          <strong>{item.input_name}</strong>
                          <span>节点 {item.node_id}</span>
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
                <div className="empty-state compact">未覆盖参数，将使用工作流默认值</div>
              )}
              {missingPresetParameters.map((item) => <div className="workflow-run-invalid-parameter" key={inputID(item)}>
                <div><strong>{item.input_name}</strong><span>节点 {item.node_id}</span><small>该参数当前不存在或已不可编辑，请移除后再运行。</small></div>
                <Button type="button" variant="outline" onClick={() => toggleSet(selected, setSelected, inputID(item))}>移除</Button>
              </div>)}
            </section>
            <section className="workflow-test-config-section">
              <div className="workflow-test-section-title">
                <Label>
                  运行实例<span className="required-mark" aria-hidden="true">*</span>
                </Label>
                <span>仅已启用且在线的实例可选</span>
              </div>
              <Button className="workflow-engine-selector-trigger" type="button" variant="outline" disabled={busy} onClick={() => setShowEngineSelector(true)}>
                {selectedEngine ? <><span>{selectedEngine.name}</span><StatusBadge value={selectedEngine.health_status} /></> : <span className="workflow-engine-selector-placeholder">选择运行实例</span>}
              </Button>
              {preset && !presetEngineAvailable ? <div className="workflow-run-preset-warning">历史实例“{preset.engine_instance_snapshot.name}”当前不可用，请重新选择运行实例。</div> : null}
              {form.formState.errors.engineID ? <span className="field-error">{form.formState.errors.engineID.message}</span> : null}
            </section>
            {error ? <ApiErrorView error={error} title="试运行配置不可用" /> : null}
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>取消</Button>
            <Button type="submit" disabled={busy || loading || hasInvalidPreset}>
              <Play />{busy ? "创建中..." : "开始试运行"}
            </Button>
          </DialogFooter>
        </form>
        {showEngineSelector ? <EngineInstanceSelectorDialog
          engineTypeID="comfyui"
          title="选择试运行实例"
          selectedIDs={engineID ? [engineID] : []}
          getDisabledReason={(engine) => !engine.enabled ? "实例已停用" : engine.health_status !== "online" ? engine.unhealthy_reason || "实例当前不在线" : undefined}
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
  const [run, setRun] = useState(initialRun);
  const [error, setError] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    get_comfyui_workflow_test_run({ test_run_id: initialRun.id })
      .then((response) => setRun(unwrap(response)))
      .catch(setError)
      .finally(() => setLoading(false));
  }, [initialRun.id]);
  const parameters = run.parameter_snapshot || [];
  const steps = run.steps || [];
  const outputs = run.outputs || [];
  const renderableOutputs = outputs.filter((output) =>
    output.kind === "image" ? Boolean(output.content_url) : Boolean(output.text?.trim()),
  );
  const hasPreview = renderableOutputs.length > 0;
  return (
    <Dialog open onOpenChange={(open) => !open && onCancel()}>
      <DialogContent className={`workflow-run-detail-dialog${hasPreview ? " has-preview" : ""}`}>
        <DialogHeader><DialogTitle>试运行详情</DialogTitle></DialogHeader>
        <div className="workflow-run-detail-body">
          <div className="workflow-run-detail-main">
            <div className="workflow-run-detail-summary"><StatusBadge value={run.status} /><strong>{run.current_step || "等待调度"}</strong><span>{formatRunProgress(run.progress)}</span></div>
            <div className="workflow-run-snapshot-grid">
              <div><span>运行实例</span><strong>{run.engine_instance_snapshot.name}</strong></div>
              <div><span>实例 ID</span><strong>{run.engine_instance_snapshot.id}</strong></div>
              <div><span>区域</span><strong>{run.engine_instance_snapshot.region || "-"}</strong></div>
              <div><span>参数配置</span><strong>{run.parameter_override_count > 0 ? `${run.parameter_override_count} 项覆盖` : "使用默认参数"}</strong></div>
            </div>
            <section className="workflow-run-detail-section">
              <div className="workflow-test-section-title"><strong>参数覆盖项</strong><span>{parameters.length} 项</span></div>
              {parameters.length ? <><p className="workflow-run-default-note">除以下覆盖项外，其余参数使用工作流默认值。</p><div className="workflow-run-parameter-snapshot">
                {parameters.map((parameter, index) => <div key={`${inputID(parameter)}:${index}`}><span>{index + 1}</span><strong>{parameter.input_name}</strong><small>节点 {parameter.node_id}</small><code>{formatSnapshotValue(parameter.value)}</code></div>)}
              </div></> : <div className="empty-state compact">本次运行使用工作流默认参数</div>}
            </section>
            {run.failure_summary ? <div className="field-error">{run.failure_summary}</div> : null}
            <section className="workflow-run-detail-section"><div className="workflow-test-section-title"><strong>任务步骤</strong><span>{steps.length} 项</span></div><div className="workflow-run-steps">
              {steps.map((step, index) => <div key={step.key}><span>{index + 1}</span><strong>{step.label}</strong><StatusBadge value={step.status} /><span>{formatRunProgress(step.progress)}</span><small>{step.queue_position == null ? "" : `队列 #${step.queue_position}`}</small><small>{step.error || step.provider_state || ""}</small></div>)}
            </div></section>
            {loading ? <div className="empty-state compact">正在加载完整运行详情...</div> : null}
            {error ? <ApiErrorView error={error} title="无法刷新试运行详情" /> : null}
          </div>
          {hasPreview ? <aside className="workflow-run-preview-panel" aria-label="临时制品预览">
            <div className="workflow-test-section-title"><strong>临时制品预览</strong><span>{renderableOutputs.length} 项</span></div>
            <div className="workflow-run-outputs">{renderableOutputs.map((output) => output.kind === "image" ? <img key={output.id} src={output.content_url || undefined} alt={output.filename || "ComfyUI 试运行结果"} /> : <pre key={output.id}>{output.text}</pre>)}</div>
          </aside> : null}
        </div>
        <DialogFooter><Button type="button" variant="outline" onClick={onCancel}>关闭</Button><Button type="button" disabled={loading || Boolean(error)} onClick={() => onReuse(run)}><RotateCcw />使用此配置再次运行</Button></DialogFooter>
      </DialogContent>
    </Dialog>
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
    resolver: zodResolver(metadataSchema),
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
          <DialogTitle>编辑工作流</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ApiErrorView error={error} title="保存失败" />
          <FormSection title="基本信息">
            <FormGrid>
              <FormGridItem fullWidth>
                <Field label="名称" required error={errors.name?.message}>
                  <Input {...register("name")} />
                </Field>
              </FormGridItem>
              <FormGridItem fullWidth>
                <Field label="描述">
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
            >
              取消
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "保存中..." : "保存"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ValidationDialog({
  engines,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  engines: EngineInstanceSummary[];
  busy: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (values: ValidationValues) => void;
}) {
  const {
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
  } = useForm<ValidationValues>({
    resolver: zodResolver(validationSchema),
    defaultValues: { engine_instance_id: "" },
  });
  const [showEngineSelector, setShowEngineSelector] = useState(false);
  const [selectedEngineOverride, setSelectedEngineOverride] = useState<EngineInstanceSummary | null>(null);
  const engineID = watch("engine_instance_id");
  const selectedEngine = selectedEngineOverride || engines.find((engine) => engine.id === engineID);
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>创建兼容性校验</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)}>
          <ApiErrorView error={error} title="校验失败" />
          <FormSection title="目标实例">
            <FormGrid>
              <FormGridItem fullWidth>
                <Field
                  label="ComfyUI 实例"
                  required
                  error={errors.engine_instance_id?.message}
                >
                  <Button className="workflow-engine-selector-trigger" type="button" variant="outline" disabled={busy} onClick={() => setShowEngineSelector(true)}>
                    {selectedEngine ? <><span>{selectedEngine.name}</span><StatusBadge value={selectedEngine.health_status} /></> : <span className="workflow-engine-selector-placeholder">选择目标实例</span>}
                  </Button>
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
            >
              取消
            </Button>
            <Button type="submit" disabled={busy}>
              <ShieldCheck />
              {busy ? "校验中..." : "开始校验"}
            </Button>
          </DialogFooter>
        </form>
        {showEngineSelector ? <EngineInstanceSelectorDialog
          engineTypeID="comfyui"
          title="选择兼容性校验实例"
          selectedIDs={engineID ? [engineID] : []}
          onCancel={() => setShowEngineSelector(false)}
          onConfirm={(_, selectedEngines) => {
            const engine = selectedEngines[0];
            if (!engine) return;
            setValue("engine_instance_id", engine.id, { shouldDirty: true, shouldValidate: true });
            setSelectedEngineOverride(engine);
            setShowEngineSelector(false);
          }}
        /> : null}
      </DialogContent>
    </Dialog>
  );
}

function ConvertDialog({
  workflow,
  inputs,
  outputs,
  validations,
  engines,
  capabilityDefinitions,
  busy,
  error,
  onCancel,
  onSubmit,
}: {
  workflow: ComfyUIWorkflow;
  inputs: ComfyUIWorkflowInputCandidate[];
  outputs: ComfyUIWorkflowOutputCandidate[];
  validations: ComfyUIWorkflowValidation[];
  engines: EngineInstanceSummary[];
  capabilityDefinitions: string[];
  busy: boolean;
  error: unknown;
  onCancel: () => void;
  onSubmit: (body: ComfyUIWorkflowConvertRequest) => void;
}) {
  const exposable = inputs.filter(
    (item) => item.classification === "exposable",
  );
  const fixedCandidates = inputs.filter(
    (item) =>
      item.classification === "fixed_only" ||
      item.classification === "exposable",
  );
  const extractableOutputs = outputs.filter((item) => item.extractable);
  const [selectedInputs, setSelectedInputs] = useState(
    () => new Set(exposable.map(inputID)),
  );
  const [selectedFixed, setSelectedFixed] = useState<Set<string>>(new Set());
  const [selectedOutputs, setSelectedOutputs] = useState(
    () => new Set(extractableOutputs.map(outputID)),
  );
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
    resolver: zodResolver(convertSchema),
    defaultValues: {
      name: workflow.name,
      description: workflow.description || "",
      capability_definition_id: capabilityDefinitions[0] || "",
      workflow_validation_id: validations[0]?.id || "",
      allowed_regions: "",
    },
  });

  function submit(values: ConvertValues) {
    setContractError("");
    if (selectedOutputs.size === 0) {
      setContractError("至少选择一个可提取输出");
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
                    `${item.input_name} 映射配置`,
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
          <DialogTitle>转换为应用模板</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit(submit)}>
          <ApiErrorView
            error={error || (contractError ? new Error(contractError) : null)}
            title="无法转换"
          />
          <FormSection title="模板信息">
            <FormGrid>
              <Field label="模板名称" required error={errors.name?.message}>
                <Input {...register("name")} />
              </Field>
              <Field
                label="能力定义"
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
                    <SelectValue placeholder="选择能力定义" />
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
                  label="兼容校验"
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
                      <SelectValue placeholder="选择 compatible 校验" />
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
          <FormSection title="暴露输入与参数映射">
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
                      aria-label={`${item.input_name} 映射配置`}
                      placeholder="可选 config JSON"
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
          <FormSection title="固定参数">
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
          <FormSection title="输出提取">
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
                  <span>{item.output_name || "未命名"}</span>
                  <span>{item.data_type}</span>
                  <span>{normalizeMediaType(item.media_type)}</span>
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
                <Field label="允许的引擎实例">
                  <Button className="workflow-engine-selector-trigger" type="button" variant="outline" disabled={busy} onClick={() => setShowEngineSelector(true)}>
                    <span>{allowedEngines.size ? `已选择 ${allowedEngines.size} 个引擎实例` : "不限制引擎实例"}</span>
                  </Button>
                </Field>
              </FormGridItem>
              <FormGridItem fullWidth>
                <Field label="允许区域">
                  <Input
                    {...register("allowed_regions")}
                    placeholder="多个区域使用逗号分隔"
                  />
                </Field>
              </FormGridItem>
              <Field label="要求实例启用">
                <Switch
                  checked={requireEnabled}
                  onCheckedChange={setRequireEnabled}
                />
              </Field>
              <Field label="健康要求">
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
                    <SelectItem value="online">online</SelectItem>
                    <SelectItem value="degraded">degraded</SelectItem>
                  </SelectContent>
                </Select>
              </Field>
              <FormGridItem fullWidth>
                <Field label="描述">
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
            >
              取消
            </Button>
            <Button type="submit" disabled={busy}>
              {busy ? "转换中..." : "转换并创建模板"}
            </Button>
          </DialogFooter>
        </form>
        {showEngineSelector ? <EngineInstanceSelectorDialog
          engineTypeID="comfyui"
          title="选择允许的引擎实例"
          selectionMode="multiple"
          selectedIDs={[...allowedEngines]}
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
        <div className="empty-state">没有可用候选项</div>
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
        <span>{name || "选择 JSON 文件"}</span>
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
function Summary({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function unwrap<T>(value: T | ErrorResponse): T {
  if (value && typeof value === "object" && "code" in value)
    throw new Error(
      (value as ErrorResponse).detail || (value as ErrorResponse).message,
    );
  return value as T;
}
function formatTime(value?: string | null) {
  return value ? new Date(value).toLocaleString() : "-";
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
function outputID(item: ComfyUIWorkflowOutputCandidate) {
  return `${item.node_id}:${item.output_index}`;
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
    throw new Error(`${label} 必须是 JSON object`);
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
    let numberSchema = z.number({ error: `${candidate.input_name} 必须是数字` });
    if (candidate.minimum != null) numberSchema = numberSchema.min(candidate.minimum);
    if (candidate.maximum != null) numberSchema = numberSchema.max(candidate.maximum);
    schema = numberSchema;
  } else if (typeof candidate.current_value === "boolean" || candidate.data_type === "BOOLEAN") {
    schema = z.boolean({ error: `${candidate.input_name} 必须是布尔值` });
  } else if (typeof candidate.current_value === "string") {
    schema = z.string({ error: `${candidate.input_name} 必须是文本` });
  }
  if (candidate.options?.length) {
    schema = schema.refine(
      (next) => candidate.options?.some((option) => String(option) === String(next)),
      `${candidate.input_name} 的值不在允许范围内`,
    );
  }
  const result = schema.safeParse(value);
  if (!result.success) throw new Error(result.error.issues[0]?.message || `${candidate.input_name} 参数无效`);
  return result.data;
}
function RunParameterControl({ candidate, disabled, value, onChange }: { candidate: ComfyUIWorkflowInputCandidate; disabled: boolean; value: unknown; onChange: (value: unknown) => void }) {
  if (typeof candidate.current_value === "boolean" || candidate.data_type === "BOOLEAN") return <Switch disabled={disabled} checked={Boolean(value)} onCheckedChange={onChange} />;
  if (candidate.options?.length) return <Select disabled={disabled} value={String(value ?? "")} onValueChange={(next) => onChange(candidate.options?.find((option) => String(option) === next) ?? next)}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{candidate.options.map((option) => <SelectItem key={String(option)} value={String(option)}>{String(option)}</SelectItem>)}</SelectContent></Select>;
  if (candidate.data_type === "STRING" && typeof candidate.current_value === "string" && candidate.current_value.includes("\n")) return <Textarea disabled={disabled} value={String(value ?? "")} onChange={(event) => onChange(event.target.value)} rows={3} />;
  return <Input disabled={disabled} type={typeof candidate.current_value === "number" ? "number" : "text"} min={candidate.minimum} max={candidate.maximum} step={candidate.step} value={String(value ?? "")} onChange={(event) => onChange(coerceParameter(event.target.value, candidate.current_value))} />;
}
