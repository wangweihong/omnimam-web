import {
  createProvider,
  createProviderModel,
  deleteProvider,
  deleteProviderModel,
  getSystemLLMConfig,
  checkProviderModelHealth,
  listProviderModels,
  listProviders,
  listUserModelProviderTypes,
  putSystemLLMConfig,
  syncProviderModels,
  testProvider,
  updateProvider,
  updateProviderModel,
  type Provider,
  type ProviderModel,
  type SystemLLMConfig,
  type UserModelProviderType
} from "@omnimam/shared";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Bot,
  Box,
  Brain,
  CircleAlert,
  CircleCheck,
  CircleHelp,
  Eye,
  EyeOff,
  Globe2,
  Languages,
  ListFilter,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Wrench,
  Zap
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { StatusBadge } from "../components/StatusBadge";
import { useToast } from "../components/ToastViewport";
import { Button } from "../components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "../components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle
} from "../components/ui/dialog";
import { IconButton } from "../components/ui/icon-button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import {
  DataTable,
  ListEmptyState,
  ListPage,
  ListPagination,
  ListSearch,
  ListToolbar,
  type DataTableColumn,
  type PaginationState,
  type RowAction
} from "../components/ui/list-system";
import { Panel, PanelHeader, PanelMeta, PanelTitle } from "../components/ui/panel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";
import { Switch } from "../components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "../components/ui/tabs";
import { Textarea } from "../components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "../components/ui/tooltip";

import { translate as i18nText } from "@/i18n";
import { cn } from "@/lib/utils";
import styles from "./Providers.module.css";

const defaultPurposes = [
  {
    purpose: "assistant.default",
    titleKey: "defaults.assistant.title",
    icon: MessageSquare,
    descriptionKey: "defaults.assistant.description"
  },
  {
    purpose: "quick",
    titleKey: "defaults.quick.title",
    icon: Zap,
    descriptionKey: "defaults.quick.description"
  },
  {
    purpose: "translation",
    titleKey: "defaults.translation.title",
    icon: Languages,
    descriptionKey: "defaults.translation.description"
  }
];

const modelTypeOptions = [
  { key: "vision", labelKey: "modelTypes.vision", icon: Eye },
  { key: "web", labelKey: "modelTypes.web", icon: Globe2 },
  { key: "reasoning", labelKey: "modelTypes.reasoning", icon: Brain },
  { key: "tool", labelKey: "modelTypes.tool", icon: Wrench },
  { key: "rerank", labelKey: "modelTypes.rerank", icon: ListFilter },
  { key: "embedding", labelKey: "modelTypes.embedding", icon: Box }
];

interface ProviderDraft {
  name: string;
  type: string;
  base_url: string;
  auth_type: string;
  enabled: boolean;
  preset_key: string;
  config: Record<string, unknown>;
}

interface ModelDraft {
  name: string;
  group_name: string;
  model_types: string[];
  supports_stream: boolean;
}

interface AddModelDraft {
  model: string;
  name: string;
  group_name: string;
}

type ProviderRemarkState = {
  provider: Provider;
  value: string;
};

type ProviderEditState = {
  provider: Provider;
  name: string;
  type: string;
  error: unknown;
};

type AddProviderValues = {
  name: string;
  provider_type: string;
  api_base_url: string;
  auth_type: string;
  api_key_ref?: string;
};

type UserModelSection = "services" | "defaults";

function sectionLabel(section: UserModelSection) {
  return section === "services"
    ? i18nText("sections.providers", {}, "user-model")
    : i18nText("sections.defaults", {}, "user-model");
}

function modelDraftFrom(model: ProviderModel): ModelDraft {
  return {
    name: model.name || model.model,
    group_name: model.group_name || "",
    model_types: model.model_types || [],
    supports_stream: Boolean(model.default_params?.supports_stream)
  };
}

export function Providers({ canWrite }: { canWrite: boolean }) {
  const toast = useToast();
  const [section, setSection] = useState<UserModelSection>("services");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providerTypes, setProviderTypes] = useState<UserModelProviderType[]>([]);
  const [models, setModels] = useState<Record<string, ProviderModel[]>>({});
  const [configs, setConfigs] = useState<SystemLLMConfig[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [search, setSearch] = useState("");
  const [appliedSearch, setAppliedSearch] = useState("");
  const [providerPage, setProviderPage] = useState(0);
  const [providerPageSize, setProviderPageSize] = useState<PaginationState["pageSize"]>(20);
  const [modelPage, setModelPage] = useState(0);
  const [modelPageSize, setModelPageSize] = useState<PaginationState["pageSize"]>(20);
  const [showKey, setShowKey] = useState(false);
  const [apiKey, setApiKey] = useState("");
  const [draft, setDraft] = useState<ProviderDraft>({
    name: "",
    type: "openai-compatible",
    base_url: "",
    auth_type: "api_key",
    enabled: true,
    preset_key: "",
    config: {}
  });
  const [addProviderOpen, setAddProviderOpen] = useState(false);
  const [addProviderError, setAddProviderError] = useState<unknown>(null);
  const [addModelOpen, setAddModelOpen] = useState(false);
  const [addModelDraft, setAddModelDraft] = useState<AddModelDraft>({ model: "", name: "", group_name: "" });
  const [addModelError, setAddModelError] = useState<unknown>(null);
  const [editingModel, setEditingModel] = useState<ProviderModel | null>(null);
  const [modelDraft, setModelDraft] = useState<ModelDraft | null>(null);
  const [deleteModelTarget, setDeleteModelTarget] = useState<ProviderModel | null>(null);
  const [busy, setBusy] = useState("");
  const [loading, setLoading] = useState(false);
  const [pageError, setPageError] = useState<unknown>(null);
  const [remarkState, setRemarkState] = useState<ProviderRemarkState | null>(null);
  const [providerEditState, setProviderEditState] = useState<ProviderEditState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Provider | null>(null);

  const selected = useMemo(() => providers.find((provider) => provider.id === selectedProvider), [providers, selectedProvider]);
  const providerModels = models[selectedProvider] || [];
  const modelPageCount = Math.max(1, Math.ceil(providerModels.length / modelPageSize));
  const currentModelPage = Math.min(modelPage, modelPageCount - 1);
  const visibleProviderModels = providerModels.slice(
    currentModelPage * modelPageSize,
    currentModelPage * modelPageSize + modelPageSize
  );
  const providerByID = useMemo(() => Object.fromEntries(providers.map((provider) => [provider.id, provider])), [providers]);
  const canTestProvider = Boolean(selected && draft.base_url.trim() && apiKey.trim());
  const availableModels = useMemo(
    () => Object.values(models).flat().filter((model) => (
      providerByID[model.provider_id]?.enabled
      && model.enabled
      && model.health_status === "healthy"
      && model.executable === true
    )),
    [models, providerByID]
  );

  async function load() {
    setPageError(null);
    setLoading(true);
    try {
      const [providerResp, configResp, providerTypeResp] = await Promise.all([
        listProviders(),
        getSystemLLMConfig(),
        listUserModelProviderTypes()
      ]);
      const nextProviders = providerResp.providers || [];
      setProviders(nextProviders);
      setConfigs(configResp.configs || []);
      setProviderTypes(providerTypeResp.items || []);
      setSelectedProvider((current) => current || nextProviders[0]?.id || "");
      // const entries = await Promise.all(
      //   nextProviders.map(async (provider) => [provider.id, (await listProviderModels(provider.id)).models || []] as const)
      // );
      //setModels(Object.fromEntries(entries));
    } catch (err) {
      setPageError(err);
    } finally {
      setLoading(false);
    }
  }

  async function reloadProviderModels(providerID: string) {
    const resp = await listProviderModels(providerID);
    setModels((current) => ({ ...current, [providerID]: resp.models || [] }));
  }

  useEffect(() => {
    void load();
  }, []);

  useEffect(() => {
    if (!selectedProvider) return;
    setModelPage(0);
    let cancelled = false;
    listProviderModels(selectedProvider)
      .then((resp) => {
        if (cancelled) return;
        setModels((current) => ({ ...current, [selectedProvider]: resp.models || [] }));
      })
      .catch(() => {});
    return () => { cancelled = true; };
  }, [selectedProvider]);

  useEffect(() => {
    if (!selected) return;
    setDraft({
      name: selected.name || "",
      type: selected.type || "openai-compatible",
      base_url: selected.base_url || "",
      auth_type: selected.auth_type || "api_key",
      enabled: selected.enabled,
      preset_key: selected.preset_key || "",
      config: { ...(selected.config || {}) }
    });
    setApiKey(selected.credential_ref || "");
  }, [selected]);

  const filteredProviders = useMemo(() => {
    const keyword = appliedSearch.trim().toLowerCase();
    if (!keyword) return providers;
    return providers.filter((provider) => `${provider.name} ${provider.type} ${provider.base_url}`.toLowerCase().includes(keyword));
  }, [appliedSearch, providers]);
  const providerPageCount = Math.max(1, Math.ceil(filteredProviders.length / providerPageSize));
  const currentProviderPage = Math.min(providerPage, providerPageCount - 1);
  const visibleProviders = filteredProviders.slice(
    currentProviderPage * providerPageSize,
    currentProviderPage * providerPageSize + providerPageSize
  );

  function providerNameExists(name: string, exceptID = "") {
    const normalized = name.trim().toLowerCase();
    return providers.some((provider) => provider.id !== exceptID && provider.name.trim().toLowerCase() === normalized);
  }

  function findModelDuplicateMessage(providerID: string, name: string, model: string, exceptID = "") {
    const normalizedName = name.trim().toLowerCase();
    const normalizedModel = model.trim().toLowerCase();
    const duplicates = (models[providerID] || []).filter((item) => item.id !== exceptID);
    if (duplicates.some((item) => item.name.trim().toLowerCase() === normalizedName)) {
      return i18nText("auto.bafabca16117", {
        value0: name.trim()
      }, "user-model");
    }
    if (duplicates.some((item) => item.model.trim().toLowerCase() === normalizedModel)) {
      return i18nText("auto.a1a9c9a6d452", {
        value0: model.trim()
      }, "user-model");
    }
    return "";
  }

  async function addProvider(values: AddProviderValues) {
    const name = values.name.trim();
    setAddProviderError(null);
    if (providerNameExists(name)) {
      const err = new Error(i18nText("auto.ca871d609ede", {
        value0: name
      }, "user-model"));
      setAddProviderError(err);
      toast.error(i18nText("auto.c49856ce1947", {}, "user-model"), err);
      return;
    }
    setBusy("add-provider");
    try {
      await createProvider({
        name,
        type: values.provider_type,
        enabled: false,
        base_url: values.api_base_url,
        auth_type: values.auth_type,
        credential_ref: values.api_key_ref
      });
      setAddProviderOpen(false);
      setAddProviderError(null);
      toast.success(i18nText("auto.7aefc32f73f1", {}, "user-model"), name);
      await load();
    } catch (err) {
      setAddProviderError(err);
      toast.error(i18nText("auto.c49856ce1947", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function saveProvider() {
    if (!selected) return;
    const nextName = draft.name.trim();
    if (providerNameExists(nextName, selected.id)) {
      toast.error(i18nText("auto.350a1413caed", {}, "user-model"), new Error(i18nText("auto.ca871d609ede", {
        value0: nextName
      }, "user-model")));
      return;
    }
    setBusy("save-provider");
    try {
      const input: Record<string, unknown> = { ...draft };
      if (apiKey.trim()) {
        input.credential_ref = apiKey.trim();
      }
      await updateProvider(selected.id, input);
      toast.success(i18nText("auto.331f0e50df83", {}, "user-model"), nextName);
      await load();
    } catch (err) {
      toast.error(i18nText("auto.350a1413caed", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function testCurrentProvider() {
    if (!selected) return;
    if (!canTestProvider) {
      toast.error(i18nText("auto.e32bad79c1e9", {}, "user-model"), new Error(i18nText("auto.c2b2fd471471", {}, "user-model")));
      return;
    }
    setBusy("test-provider");
    try {
      const input: Record<string, unknown> = { ...draft };
      if (apiKey.trim()) {
        input.credential_ref = apiKey.trim();
      }
      const resp = await testProvider(selected.id, input);
      const detail = Number.isFinite(resp.latency_ms) ? i18nText("auto.3c14bf249158", {
        value0: resp.latency_ms
      }, "user-model") : undefined;
      toast.success(i18nText("auto.77fee1bcbc03", {}, "user-model"), detail);
    } catch (err) {
      toast.error(i18nText("auto.842bdb0726f5", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function syncModels() {
    if (!selected) return;
    setBusy("sync-models");
    try {
      const resp = await syncProviderModels(selected.id);
      setModels((current) => ({ ...current, [selected.id]: resp.models || [] }));
      const detail = i18nText("auto.e9ab9ff9dad5", {
        value0: resp.created,
        value1: resp.updated,
        value2: resp.skipped
      }, "user-model");
      toast.success(i18nText("auto.dea1cf8e4c8c", {}, "user-model"), detail);
    } catch (err) {
      toast.error(i18nText("auto.40a6250cb420", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function addModel(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedProvider) return;
    const model = addModelDraft.model.trim();
    const name = addModelDraft.name.trim() || model;
    const groupName = addModelDraft.group_name.trim() || model;
    setAddModelError(null);
    if (!model) {
      const err = new Error(i18nText("auto.defcda9e167c", {}, "user-model"));
      setAddModelError(err);
      toast.error(i18nText("auto.0e54bc16d7d5", {}, "user-model"), err);
      return;
    }
    const duplicateMessage = findModelDuplicateMessage(selectedProvider, name, model);
    if (duplicateMessage) {
      const err = new Error(duplicateMessage);
      setAddModelError(err);
      toast.error(i18nText("auto.0e54bc16d7d5", {}, "user-model"), err);
      return;
    }
    setBusy("add-model");
    try {
      await createProviderModel(selectedProvider, {
        name,
        model,
        group_name: groupName
      });
      setAddModelOpen(false);
      setAddModelDraft({ model: "", name: "", group_name: "" });
      setAddModelError(null);
      toast.success(i18nText("auto.0d277841ed7a", {}, "user-model"), name);
      await reloadProviderModels(selectedProvider);
    } catch (err) {
      setAddModelError(err);
      toast.error(i18nText("auto.0e54bc16d7d5", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function deleteModelAction(model: ProviderModel) {
    setBusy("delete-model");
    try {
      await deleteProviderModel(model.provider_id, model.id);
      setDeleteModelTarget(null);
      toast.success(i18nText("auto.75c9a215ae52", {}, "user-model"), model.name || model.model);
      await reloadProviderModels(model.provider_id);
    } catch (err) {
      toast.error(i18nText("auto.84a2d340ebb5", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function checkModelHealth(model: ProviderModel) {
    setBusy(`check-model-${model.id}`);
    try {
      const resp = await checkProviderModelHealth(model.provider_id, model.id);
      const nextModel = resp.model;
      setModels((current) => ({
        ...current,
        [model.provider_id]: (current[model.provider_id] || []).map((item) => item.id === nextModel.id ? nextModel : item)
      }));
      if (nextModel.health_status === "healthy") {
        toast.success(i18nText("auto.1bd5abb17ed8", {}, "user-model"), nextModel.name || nextModel.model);
      } else {
        toast.error(i18nText("auto.4ea9fd7574e8", {}, "user-model"), new Error(nextModel.health_reason || i18nText("auto.a3fed4f64eac", {}, "user-model")));
      }
    } catch (err) {
      toast.error(i18nText("auto.d66e969f5192", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  function openModelEditor(model: ProviderModel) {
    setEditingModel(model);
    setModelDraft(modelDraftFrom(model));
  }

  async function saveModelEditor() {
    if (!editingModel || !modelDraft) return;
    const duplicateMessage = findModelDuplicateMessage(
      editingModel.provider_id,
      modelDraft.name,
      editingModel.model,
      editingModel.id
    );
    if (duplicateMessage) {
      toast.error(i18nText("auto.185a62187497", {}, "user-model"), new Error(duplicateMessage));
      return;
    }
    setBusy("save-model");
    try {
      await updateProviderModel(editingModel.provider_id, editingModel.id, {
        name: modelDraft.name,
        group_name: modelDraft.group_name,
        feature_labels: modelDraft.model_types,
        disabled_capability_definition_ids: editingModel.disabled_capability_definition_ids || [],
        enabled: editingModel.enabled
      });
      setEditingModel(null);
      setModelDraft(null);
      toast.success(i18nText("auto.738042d20a4f", {}, "user-model"), modelDraft.name);
      await reloadProviderModels(editingModel.provider_id);
    } catch (err) {
      toast.error(i18nText("auto.185a62187497", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function selectDefaultModel(purpose: string, modelID: string) {
    const model = availableModels.find((item) => item.id === modelID);
    if (!model) return;
    setBusy(purpose);
    try {
      const next = configs.filter((item) => item.purpose !== purpose);
      next.push({
        purpose,
        provider_id: model.provider_id,
        model_id: model.id,
        model: model.model,
        enabled: true
      });
      const resp = await putSystemLLMConfig(next);
      setConfigs(resp.configs || next);
      toast.success(i18nText("auto.b874239a3819", {}, "user-model"), model.name || model.model);
    } catch (err) {
      toast.error(i18nText("auto.6c39a6543d9c", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  async function deleteProviderAction(provider: Provider) {
    setBusy("delete-provider");
    try {
      await deleteProvider(provider.id);
      setDeleteTarget(null);
      setRemarkState((current) => (current?.provider.id === provider.id ? null : current));
      if (selectedProvider === provider.id) {
        setSelectedProvider("");
      }
      toast.success(i18nText("auto.3df939e3a6dd", {}, "user-model"), provider.name);
      await load();
    } catch (err) {
      toast.error(i18nText("auto.0fbaf71cf244", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  function openRemarkDialog(provider: Provider) {
    setRemarkState({
      provider,
      value: String((provider.config as Record<string, unknown>)?.remark || "")
    });
  }

  function openEditProvider(provider: Provider) {
    setSection("services");
    setSelectedProvider(provider.id);
    setProviderEditState({
      provider,
      name: provider.name || "",
      type: provider.type || "openai-compatible",
      error: null
    });
  }

  function openDeleteProviderDialog(provider: Provider) {
    setDeleteTarget(provider);
  }

  async function saveProviderEditor() {
    if (!providerEditState) return;
    const nextName = providerEditState.name.trim();
    if (providerNameExists(nextName, providerEditState.provider.id)) {
      const err = new Error(i18nText("auto.ca871d609ede", {
        value0: nextName
      }, "user-model"));
      setProviderEditState((current) => current ? { ...current, error: err } : current);
      toast.error(i18nText("auto.350a1413caed", {}, "user-model"), err);
      return;
    }
    setBusy("edit-provider");
    setProviderEditState((current) => current ? { ...current, error: null } : current);
    try {
      await updateProvider(providerEditState.provider.id, {
        name: nextName,
        type: providerEditState.type
      });
      setProviderEditState(null);
      toast.success(i18nText("auto.331f0e50df83", {}, "user-model"), nextName);
      await load();
    } catch (err) {
      setProviderEditState((current) => current ? { ...current, error: err } : current);
      toast.error(i18nText("auto.350a1413caed", {}, "user-model"), err);
    } finally {
      setBusy("");
    }
  }

  const providerColumns: DataTableColumn<Provider>[] = [
    {
      id: "name",
      header: i18nText("fields.name", {}, "user-model"),
      width: "minmax(220px, 1.6fr)",
      render: (provider) => (
        <strong className={cn(styles.providerName, selectedProvider === provider.id && styles.providerNameSelected)}>
          {provider.name}
        </strong>
      )
    },
    {
      id: "type",
      header: i18nText("fields.type", {}, "user-model"),
      width: "minmax(180px, 1fr)",
      render: (provider) => providerTypes.find((item) => item.id === provider.type)?.display_name || provider.type
    },
    {
      id: "endpoint",
      header: i18nText("fields.apiAddress", {}, "user-model"),
      width: "minmax(260px, 1.8fr)",
      render: (provider) => <span className={styles.endpointCell}>{provider.base_url || "-"}</span>
    },
    {
      id: "status",
      header: i18nText("fields.status", {}, "user-model"),
      width: "minmax(120px, .7fr)",
      render: (provider) => <StatusBadge value={provider.enabled ? "enabled" : "disabled"} />
    }
  ];

  function providerRowActions(provider: Provider): RowAction<Provider>[] {
    if (!canWrite) return [];
    return [
      { id: "edit", label: i18nText("auto.92bf3d8dead0", {}, "user-model"), onSelect: openEditProvider },
      { id: "remark", label: i18nText("auto.3ab3119a5841", {}, "user-model"), onSelect: openRemarkDialog },
      { id: "delete", label: i18nText("auto.65ccbdec5cdf", {}, "user-model"), variant: "danger", disabled: busy === "delete-provider", onSelect: openDeleteProviderDialog }
    ];
  }

  const modelColumns: DataTableColumn<ProviderModel>[] = [
    {
      id: "name",
      header: i18nText("fields.modelName", {}, "user-model"),
      width: "minmax(220px, 1.5fr)",
      render: (model) => <strong>{model.name || model.model}</strong>
    },
    {
      id: "model",
      header: i18nText("fields.modelId", {}, "user-model"),
      width: "minmax(210px, 1.35fr)",
      render: (model) => <span className={styles.modelIdentifier}>{model.model}</span>
    },
    {
      id: "group",
      header: i18nText("fields.groupName", {}, "user-model"),
      width: "minmax(150px, .9fr)",
      render: (model) => model.group_name || i18nText("auto.edc6f39b341c", {}, "user-model")
    },
    {
      id: "capabilities",
      header: i18nText("fields.featureLabels", {}, "user-model"),
      width: "minmax(180px, 1fr)",
      render: (model) => <ModelTypeIcons types={[...new Set([...(model.model_types || []), ...(model.capabilities || [])])]} />
    },
    {
      id: "health",
      header: i18nText("fields.health", {}, "user-model"),
      width: "minmax(120px, .75fr)",
      render: (model) => <span className={styles.healthCell}><ModelHealthIcon model={model} />{modelHealthLabel(model)}</span>
    }
  ];

  function modelRowActions(model: ProviderModel): RowAction<ProviderModel>[] {
    if (!canWrite) return [];
    return [
      {
        id: "check",
        label: i18nText("auto.fdbb1cb69126", {}, "user-model"),
        disabled: busy === `check-model-${model.id}`,
        onSelect: (item) => void checkModelHealth(item)
      },
      { id: "edit", label: i18nText("auto.52c58a221c90", {}, "user-model"), onSelect: openModelEditor },
      {
        id: "delete",
        label: i18nText("auto.d3ae4fca1475", {}, "user-model"),
        variant: "danger",
        disabled: busy === "delete-model",
        onSelect: setDeleteModelTarget
      }
    ];
  }

  return (
    <section className={styles.root}>
      <PageHeader title={i18nText("pages.title", { section: sectionLabel(section) }, "user-model")} />
      <ApiErrorView error={pageError} />
      <Tabs value={section} onValueChange={(value) => setSection(value as UserModelSection)}>
        <TabsList variant="line" aria-label={i18nText("pages.rootTitle", {}, "user-model")}>
          <TabsTrigger value="services"><Bot />{sectionLabel("services")}</TabsTrigger>
          <TabsTrigger value="defaults"><Box />{sectionLabel("defaults")}</TabsTrigger>
        </TabsList>

        <TabsContent value="services" className={styles.tabContent}>
          <ListPage
            aria-label={sectionLabel("services")}
            toolbar={(
              <ListToolbar
                search={(
                  <ListSearch
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onSearch={() => {
                      setAppliedSearch(search);
                      setProviderPage(0);
                    }}
                    placeholder={i18nText("auto.f233a3964993", {}, "user-model")}
                    aria-label={i18nText("auto.f233a3964993", {}, "user-model")}
                  />
                )}
                utilityActions={(
                  <IconButton
                    size="table"
                    label={i18nText("auto.825f7d8a17e7", {}, "user-model")}
                    disabled={loading}
                    onClick={() => void load()}
                  >
                    <RefreshCw className={loading ? "animate-spin" : ""} />
                  </IconButton>
                )}
                primaryActions={canWrite ? (
                  <Button type="button" onClick={() => { setAddProviderError(null); setAddProviderOpen(true); }}>
                    <Plus />{i18nText("auto.a76024c1657a", {}, "user-model")}
                  </Button>
                ) : undefined}
              />
            )}
            pagination={(
              <ListPagination
                pagination={{ page: currentProviderPage, pageSize: providerPageSize, total: filteredProviders.length }}
                itemCount={visibleProviders.length}
                onPageChange={setProviderPage}
                onPageSizeChange={(pageSize) => { setProviderPageSize(pageSize); setProviderPage(0); }}
              />
            )}
          >
            <DataTable
              aria-label={sectionLabel("services")}
              rows={visibleProviders}
              columns={providerColumns}
              getRowId={(provider) => provider.id}
              getRowLabel={(provider) => provider.name}
              rowActions={canWrite ? providerRowActions : undefined}
              onRowClick={(provider) => setSelectedProvider(provider.id)}
              loading={loading && providers.length === 0}
              busy={loading}
              emptyState={<ListEmptyState title={i18nText("auto.1124eb5f4c93", {}, "user-model")} />}
              minWidth={900}
            />
          </ListPage>

          {selected ? (
            <div className={styles.detailWorkspace}>
              <Panel className={styles.providerSettings}>
                <PanelHeader>
                  <div>
                    <PanelTitle>{selected.name}</PanelTitle>
                    <PanelMeta>{providerTypes.find((item) => item.id === selected.type)?.display_name || selected.type}</PanelMeta>
                  </div>
                  <Switch
                    checked={draft.enabled}
                    disabled={!canWrite}
                    aria-label={i18nText("fields.status", {}, "user-model")}
                    onCheckedChange={(enabled) => setDraft((current) => ({ ...current, enabled }))}
                  />
                </PanelHeader>
                <div className={styles.providerForm}>
                  <div className={styles.field}>
                    <Label htmlFor="user-model-api-key">{i18nText("fields.apiKey", {}, "user-model")}</Label>
                    <div className={styles.inlineInput}>
                      <Input
                        id="user-model-api-key"
                        type={showKey ? "text" : "password"}
                        value={apiKey}
                        disabled={!canWrite}
                        placeholder="API key"
                        onChange={(event) => setApiKey(event.target.value)}
                      />
                      <IconButton
                        label={showKey ? i18nText("actions.hideKey", {}, "user-model") : i18nText("actions.showKey", {}, "user-model")}
                        onClick={() => setShowKey((value) => !value)}
                      >
                        {showKey ? <EyeOff /> : <Eye />}
                      </IconButton>
                    </div>
                    <small>{i18nText("auto.92d078f94117", {}, "user-model")}</small>
                  </div>
                  <div className={styles.field}>
                    <Label htmlFor="user-model-api-url">{i18nText("fields.apiAddress", {}, "user-model")}</Label>
                    <Input
                      id="user-model-api-url"
                      value={draft.base_url}
                      disabled={!canWrite}
                      placeholder="https://api.example.com"
                      onChange={(event) => setDraft((current) => ({ ...current, base_url: event.target.value }))}
                    />
                    <small>{i18nText("auto.af83ecb772ce", {}, "user-model")}{previewChatEndpoint(draft.base_url)}</small>
                  </div>
                  <div className={styles.providerActions}>
                    <Button variant="outline" type="button" disabled={!canTestProvider || busy === "test-provider"} onClick={() => void testCurrentProvider()}>
                      <RefreshCw />{i18nText("auto.f533ae6595de", {}, "user-model")}
                    </Button>
                    <Button type="button" disabled={!canWrite || busy === "save-provider"} onClick={() => void saveProvider()}>
                      <Save />{i18nText("auto.467e7fc7e687", {}, "user-model")}
                    </Button>
                  </div>
                </div>
              </Panel>

              <ListPage
                className={styles.modelListPage}
                aria-label={i18nText("sections.models", {}, "user-model")}
                toolbar={(
                  <ListToolbar
                    utilityActions={(
                      <IconButton
                        size="table"
                        label={i18nText("auto.6364367e8486", {}, "user-model")}
                        disabled={!canWrite || busy === "sync-models"}
                        onClick={() => void syncModels()}
                      >
                        <RefreshCw className={busy === "sync-models" ? "animate-spin" : ""} />
                      </IconButton>
                    )}
                    primaryActions={canWrite ? (
                      <Button
                        type="button"
                        disabled={busy === "add-model"}
                        onClick={() => {
                          setAddModelError(null);
                          setAddModelDraft({ model: "", name: "", group_name: "" });
                          setAddModelOpen(true);
                        }}
                      >
                        <Plus />{i18nText("auto.3c70361b71f4", {}, "user-model")}
                      </Button>
                    ) : undefined}
                  />
                )}
                pagination={(
                  <ListPagination
                    pagination={{ page: currentModelPage, pageSize: modelPageSize, total: providerModels.length }}
                    itemCount={visibleProviderModels.length}
                    onPageChange={setModelPage}
                    onPageSizeChange={(pageSize) => { setModelPageSize(pageSize); setModelPage(0); }}
                  />
                )}
              >
                <DataTable
                  aria-label={i18nText("sections.models", {}, "user-model")}
                  rows={visibleProviderModels}
                  columns={modelColumns}
                  getRowId={(model) => model.id}
                  getRowLabel={(model) => model.name || model.model}
                  rowActions={canWrite ? modelRowActions : undefined}
                  emptyState={<ListEmptyState title={i18nText("states.noModels", {}, "user-model")} />}
                  minWidth={940}
                />
              </ListPage>
            </div>
          ) : <ListEmptyState className={styles.providerSelectionEmpty} title={i18nText("auto.1124eb5f4c93", {}, "user-model")} />}
        </TabsContent>

        <TabsContent value="defaults" className={styles.tabContent}>
          <div className={styles.defaultModelList}>
            {defaultPurposes.map((item) => {
              const Icon = item.icon;
              const current = configs.find((config) => config.purpose === item.purpose);
              return (
                <Card className={styles.defaultModelCard} key={item.purpose}>
                  <CardHeader>
                    <div className={styles.defaultModelTitle}>
                      <Icon />
                      <div>
                        <CardTitle>{i18nText(item.titleKey, {}, "user-model")}</CardTitle>
                        <CardDescription>{i18nText(item.descriptionKey, {}, "user-model")}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <Select
                      value={current?.model_id || "none"}
                      disabled={!canWrite || busy === item.purpose}
                      onValueChange={(modelID) => modelID !== "none" && void selectDefaultModel(item.purpose, modelID)}
                    >
                      <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{i18nText("auto.66153c6e4449", {}, "user-model")}</SelectItem>
                        {availableModels.map((model) => (
                          <SelectItem key={model.id} value={model.id}>
                            {(model.name || model.model)} | {providerByID[model.provider_id]?.name || model.provider_id}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>
      </Tabs>
      {addProviderOpen ? (
        <AddProviderModal
          busy={busy === "add-provider"}
          error={addProviderError}
          providerTypes={providerTypes}
          onClose={() => {
            if (busy !== "add-provider") {
              setAddProviderOpen(false);
              setAddProviderError(null);
            }
          }}
          onSubmit={addProvider}
        />
      ) : null}
      {providerEditState ? (
        <ProviderEditModal
          canWrite={canWrite}
          busy={busy === "edit-provider"}
          state={providerEditState}
          providerTypes={providerTypes}
          onClose={() => {
            if (busy !== "edit-provider") {
              setProviderEditState(null);
            }
          }}
          onChange={setProviderEditState}
          onSave={() => void saveProviderEditor()}
        />
      ) : null}
      {addModelOpen ? (
        <AddModelModal
          busy={busy === "add-model"}
          error={addModelError}
          draft={addModelDraft}
          providerName={selected?.name || ""}
          canWrite={canWrite}
          onClose={() => {
            if (busy !== "add-model") {
              setAddModelOpen(false);
              setAddModelError(null);
            }
          }}
          onChange={setAddModelDraft}
          onSubmit={addModel}
        />
      ) : null}
      {editingModel && modelDraft ? (
        <ModelEditModal
          model={editingModel}
          draft={modelDraft}
          canWrite={canWrite}
          busy={busy === "save-model"}
          onClose={() => {
            setEditingModel(null);
            setModelDraft(null);
          }}
          onSave={() => void saveModelEditor()}
          onChange={setModelDraft}
        />
      ) : null}
      {remarkState ? (
        <Dialog open onOpenChange={(open) => !open && busy !== "save-provider" && setRemarkState(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{i18nText("auto.150815ae2406", {}, "user-model")}{remarkState.provider.name}</DialogTitle>
            </DialogHeader>
            <Textarea
              placeholder={i18nText("auto.2c755f06d7b4", {}, "user-model")}
              value={remarkState.value}
              disabled={!canWrite || busy === "save-provider"}
              onChange={(event) => setRemarkState((current) => (current ? { ...current, value: event.target.value } : current))}
            />
            <DialogFooter>
              <Button variant="outline" type="button" disabled={busy === "save-provider"} onClick={() => setRemarkState(null)}>
                {i18nText("auto.87e6464dbb35", {}, "user-model")}
              </Button>
              <Button
                type="button"
                disabled={!canWrite || busy === "save-provider"}
                onClick={async () => {
                  if (!remarkState) return;
                  const target = providers.find((p) => p.id === remarkState.provider.id);
                  if (!target) return;
                  setBusy("save-provider");
                  try {
                    await updateProvider(target.id, {
                      config: { ...(target.config || {}), remark: remarkState.value }
                    });
                    setRemarkState(null);
                    toast.success(i18nText("auto.dc59ec4d1c1a", {}, "user-model"), target.name);
                    await load();
                  } catch (err) {
                    toast.error(i18nText("auto.1a213874b733", {}, "user-model"), err);
                  } finally {
                    setBusy("");
                  }
                }}
              >
                <Save />{i18nText("auto.6caca6f92ed7", {}, "user-model")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
      {deleteTarget ? (
        <ConfirmDialog
          title={i18nText("auto.a496e14cfd58", {
            value0: deleteTarget.name
          }, "user-model")}
          description={i18nText("auto.f2b143e39d50", {}, "user-model")}
          confirmLabel={i18nText("auto.16c0e8916ffd", {}, "user-model")}
          busy={busy === "delete-provider"}
          closeOnBackdrop={false}
          tone="danger"
          onCancel={() => {
            if (busy !== "delete-provider") {
              setDeleteTarget(null);
            }
          }}
          onConfirm={() => void deleteProviderAction(deleteTarget)}
        />
      ) : null}
      {deleteModelTarget ? (
        <ConfirmDialog
          title={i18nText("auto.9762cd0912d0", {
            value0: deleteModelTarget.name || deleteModelTarget.model
          }, "user-model")}
          description={i18nText("auto.dd1e2ce5fd72", {}, "user-model")}
          confirmLabel={i18nText("auto.16c0e8916ffd", {}, "user-model")}
          busy={busy === "delete-model"}
          closeOnBackdrop={false}
          tone="danger"
          onCancel={() => {
            if (busy !== "delete-model") {
              setDeleteModelTarget(null);
            }
          }}
          onConfirm={() => void deleteModelAction(deleteModelTarget)}
        />
      ) : null}
    </section>
  );
}

function ModelTypeIcons({ types }: { types: string[] }) {
  if (types.length === 0) {
    return <span className={styles.modelTypeMuted}>{i18nText("auto.fddbc2248d7d", {}, "user-model")}</span>;
  }
  return (
    <span className={styles.modelTypeIcons}>
      {types.map((type) => {
        const option = modelTypeOptions.find((item) => item.key === type);
        const Icon = option?.icon || Sparkles;
        const label = option ? i18nText(option.labelKey, {}, "user-model") : type;
        return (
          <Tooltip key={type}>
            <TooltipTrigger asChild>
              <span className={styles.modelTypeIcon} data-model-type={type} tabIndex={0} aria-label={label}>
                <Icon size={14} />
              </span>
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        );
      })}
    </span>
  );
}

function ModelHealthIcon({ model }: { model: ProviderModel }) {
  const status = model.health_status || "unknown";
  const reason = model.health_reason || (status === "healthy" ? i18nText("auto.9181db657143", {}, "user-model") : i18nText("auto.9bc4dcc4d724", {}, "user-model"));
  let icon: React.ReactNode;
  if (status === "healthy") {
    icon = <CircleCheck className={styles.healthHealthy} size={15} aria-hidden="true" />;
  } else if (status === "unhealthy") {
    icon = <CircleAlert className={styles.healthUnhealthy} size={15} aria-hidden="true" />;
  } else {
    icon = <CircleHelp className={styles.healthUnknown} size={15} aria-hidden="true" />;
  }
  return (
    <Tooltip>
      <TooltipTrigger asChild><span className={styles.healthIcon} tabIndex={0} aria-label={reason}>{icon}</span></TooltipTrigger>
      <TooltipContent>{reason}</TooltipContent>
    </Tooltip>
  );
}

function modelHealthLabel(model: ProviderModel) {
  if (model.health_status === "healthy") return i18nText("auto.7f23b05f665d", {}, "user-model");
  if (model.health_status === "unhealthy") return i18nText("auto.6f64769eab8a", {}, "user-model");
  return i18nText("auto.af55d33df726", {}, "user-model");
}

function AddProviderModal({
  busy,
  error,
  providerTypes,
  onClose,
  onSubmit
}: {
  busy: boolean;
  error: unknown;
  providerTypes: UserModelProviderType[];
  onClose: () => void;
  onSubmit: (values: AddProviderValues) => void;
}) {
  const schema = useMemo(() => z.object({
    name: z.string().trim().min(1, i18nText("validation.required", {}, "user-model")),
    provider_type: z.string().min(1, i18nText("validation.required", {}, "user-model")),
    api_base_url: z.string().trim().url(i18nText("validation.url", {}, "user-model")),
    auth_type: z.string().min(1, i18nText("validation.required", {}, "user-model")),
    api_key_ref: z.string().trim().optional()
  }), []);
  const defaultProviderType = providerTypes[0];
  const form = useForm<AddProviderValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      provider_type: defaultProviderType?.id || "",
      api_base_url: "",
      auth_type: defaultProviderType?.authentication_types[0] || "",
      api_key_ref: ""
    }
  });
  const selectedProviderType = providerTypes.find((item) => item.id === form.watch("provider_type"));

  function selectProviderType(providerType: string) {
    const next = providerTypes.find((item) => item.id === providerType);
    form.setValue("provider_type", providerType, { shouldValidate: true });
    form.setValue("auth_type", next?.authentication_types[0] || "", { shouldValidate: true });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className={styles.providerAddDialog}>
        <form className={styles.dialogForm} onSubmit={form.handleSubmit(onSubmit)}>
          <DialogHeader>
            <DialogTitle>{i18nText("auto.210c6fa959d0", {}, "user-model")}</DialogTitle>
            <DialogDescription>{i18nText("auto.f3e775c5852c", {}, "user-model")}</DialogDescription>
          </DialogHeader>
          <div className={styles.providerAddAvatar}>P</div>
          <div className={styles.formFields}>
            <div className={styles.field}>
            <Label htmlFor="user-model-provider-name">{i18nText("fields.providerName", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Input id="user-model-provider-name" placeholder={i18nText("auto.bdc9a19f411a", {}, "user-model")} aria-invalid={Boolean(form.formState.errors.name)} {...form.register("name")} />
            {form.formState.errors.name ? <small className="field-error">{form.formState.errors.name.message}</small> : null}
          </div>
          <div className={styles.field}>
            <Label>{i18nText("fields.providerType", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Select value={form.watch("provider_type")} onValueChange={selectProviderType}>
              <SelectTrigger className="w-full" aria-invalid={Boolean(form.formState.errors.provider_type)}><SelectValue /></SelectTrigger>
              <SelectContent>{providerTypes.map((type) => <SelectItem key={type.id} value={type.id}>{type.display_name}</SelectItem>)}</SelectContent>
            </Select>
            {form.formState.errors.provider_type ? <small className="field-error">{form.formState.errors.provider_type.message}</small> : null}
          </div>
          <div className={styles.field}>
            <Label htmlFor="user-model-provider-url">{i18nText("fields.apiAddress", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Input id="user-model-provider-url" placeholder="https://api.example.com" aria-invalid={Boolean(form.formState.errors.api_base_url)} {...form.register("api_base_url")} />
            {form.formState.errors.api_base_url ? <small className="field-error">{form.formState.errors.api_base_url.message}</small> : null}
          </div>
          <div className={styles.field}>
            <Label>{i18nText("fields.authType", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Select value={form.watch("auth_type")} onValueChange={(value) => form.setValue("auth_type", value, { shouldValidate: true })}>
              <SelectTrigger className="w-full" aria-invalid={Boolean(form.formState.errors.auth_type)}><SelectValue /></SelectTrigger>
              <SelectContent>{(selectedProviderType?.authentication_types || []).map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
            </Select>
            {form.formState.errors.auth_type ? <small className="field-error">{form.formState.errors.auth_type.message}</small> : null}
          </div>
          <div className={styles.field}>
            <Label htmlFor="user-model-provider-key">{i18nText("fields.apiKey", {}, "user-model")}</Label>
            <Input id="user-model-provider-key" type="password" {...form.register("api_key_ref")} />
          </div>
          </div>
          <ApiErrorView error={error} />
          <DialogFooter>
            <Button variant="outline" type="button" disabled={busy} onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</Button>
            <Button type="submit" disabled={busy || providerTypes.length === 0}>
              <Plus />{i18nText("auto.afb22b6b1679", {}, "user-model")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ProviderEditModal({
  state,
  providerTypes,
  canWrite,
  busy,
  onClose,
  onChange,
  onSave
}: {
  state: ProviderEditState;
  providerTypes: UserModelProviderType[];
  canWrite: boolean;
  busy: boolean;
  onClose: () => void;
  onChange: (state: ProviderEditState) => void;
  onSave: () => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className={styles.providerAddDialog}>
        <DialogHeader>
          <DialogTitle>{i18nText("auto.acfbb7a7bfd4", {}, "user-model")}</DialogTitle>
        </DialogHeader>
        <div className={styles.formFields}>
          <div className={styles.field}>
            <Label htmlFor="user-model-provider-edit-name">{i18nText("fields.name", {}, "user-model")}</Label>
            <Input
              id="user-model-provider-edit-name"
              value={state.name}
              disabled={!canWrite || busy}
              onChange={(event) => onChange({ ...state, name: event.target.value, error: null })}
            />
          </div>
          <div className={styles.field}>
            <Label>{i18nText("fields.type", {}, "user-model")}</Label>
            <Select value={state.type} disabled={!canWrite || busy} onValueChange={(type) => onChange({ ...state, type, error: null })}>
              <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
              <SelectContent>{providerTypes.map((type) => <SelectItem key={type.id} value={type.id}>{type.display_name}</SelectItem>)}</SelectContent>
            </Select>
          </div>
        </div>
        <ApiErrorView error={state.error} />
        <DialogFooter>
          <Button variant="outline" type="button" disabled={busy} onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</Button>
          <Button type="button" disabled={!canWrite || busy} onClick={onSave}>
            <Save />{i18nText("auto.6caca6f92ed7", {}, "user-model")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function AddModelModal({
  draft,
  providerName,
  canWrite,
  busy,
  error,
  onClose,
  onSubmit,
  onChange
}: {
  draft: AddModelDraft;
  providerName: string;
  canWrite: boolean;
  busy: boolean;
  error: unknown;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onChange: (draft: AddModelDraft) => void;
}) {
  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent className={styles.providerAddDialog}>
        <form className={styles.dialogForm} onSubmit={onSubmit}>
          <DialogHeader>
            <DialogTitle>{i18nText("auto.3c70361b71f4", {}, "user-model")}</DialogTitle>
            <DialogDescription>{providerName}</DialogDescription>
          </DialogHeader>
          <div className={styles.formFields}>
            <div className={styles.field}>
            <Label htmlFor="user-model-add-model-id">{i18nText("fields.modelId", {}, "user-model")}</Label>
            <Input
              id="user-model-add-model-id"
              value={draft.model}
              disabled={!canWrite || busy}
              required
              placeholder="deepseek-chat"
              onChange={(event) => onChange({ ...draft, model: event.target.value })}
            />
          </div>
          <div className={styles.field}>
            <Label htmlFor="user-model-add-model-name">{i18nText("fields.modelName", {}, "user-model")}</Label>
            <Input
              id="user-model-add-model-name"
              value={draft.name}
              disabled={!canWrite || busy}
              placeholder={i18nText("auto.a49fa0ce9d0f", {}, "user-model")}
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
            />
          </div>
          <div className={styles.field}>
            <Label htmlFor="user-model-add-model-group">{i18nText("fields.groupName", {}, "user-model")}</Label>
            <Input
              id="user-model-add-model-group"
              value={draft.group_name}
              disabled={!canWrite || busy}
              placeholder={i18nText("auto.a49fa0ce9d0f", {}, "user-model")}
              onChange={(event) => onChange({ ...draft, group_name: event.target.value })}
            />
          </div>
          </div>
          <ApiErrorView error={error} />
          <DialogFooter>
            <Button variant="outline" type="button" disabled={busy} onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</Button>
            <Button type="submit" disabled={!canWrite || busy}>
              <Plus />{i18nText("auto.afb22b6b1679", {}, "user-model")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ModelEditModal({
  model,
  draft,
  canWrite,
  busy,
  onClose,
  onSave,
  onChange
}: {
  model: ProviderModel;
  draft: ModelDraft;
  canWrite: boolean;
  busy: boolean;
  onClose: () => void;
  onSave: () => void;
  onChange: (draft: ModelDraft) => void;
}) {
  function toggleModelType(type: string) {
    const exists = draft.model_types.includes(type);
    onChange({
      ...draft,
      model_types: exists ? draft.model_types.filter((item) => item !== type) : [...draft.model_types, type]
    });
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !busy && onClose()}>
      <DialogContent variant="panel">
        <DialogHeader>
          <DialogTitle>{i18nText("auto.52c58a221c90", {}, "user-model")}</DialogTitle>
          <DialogDescription>{model.model}</DialogDescription>
        </DialogHeader>
        <div className={styles.modelEditGrid}>
          <div className={styles.field}>
            <Label htmlFor="user-model-edit-model-id">{i18nText("fields.modelId", {}, "user-model")}</Label>
            <Input id="user-model-edit-model-id" value={model.model} disabled />
          </div>
          <div className={styles.field}>
            <Label htmlFor="user-model-edit-model-name">{i18nText("fields.modelName", {}, "user-model")}</Label>
            <Input id="user-model-edit-model-name" value={draft.name} disabled={!canWrite} onChange={(event) => onChange({ ...draft, name: event.target.value })} />
          </div>
          <div className={styles.field}>
            <Label htmlFor="user-model-edit-model-group">{i18nText("fields.groupName", {}, "user-model")}</Label>
            <Input id="user-model-edit-model-group" value={draft.group_name} disabled={!canWrite} onChange={(event) => onChange({ ...draft, group_name: event.target.value })} />
          </div>
          <div className={cn(styles.field, styles.fieldFull, styles.typePicker)}>
            <Label>{i18nText("fields.featureLabels", {}, "user-model")}</Label>
            <div>
              {modelTypeOptions.map((item) => {
                const Icon = item.icon;
                return (
                  <Button
                    className={draft.model_types.includes(item.key) ? styles.typeSelected : undefined}
                    data-model-type={item.key}
                    data-selected={draft.model_types.includes(item.key)}
                    disabled={!canWrite}
                    key={item.key}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => toggleModelType(item.key)}
                  >
                    <Icon size={15} /> {i18nText(item.labelKey, {}, "user-model")}
                  </Button>
                );
              })}
            </div>
          </div>
          <div className={cn(styles.field, styles.fieldFull, styles.typePicker)}>
            <Label>{i18nText("fields.verifiedCapabilities", {}, "user-model")}</Label>
            <ModelTypeIcons types={model.capabilities || []} />
          </div>
          <div className={styles.switchField}>
            <Label htmlFor="user-model-stream-support">{i18nText("auto.6d8c2dfb5ad0", {}, "user-model")}</Label>
            <Switch id="user-model-stream-support" checked={draft.supports_stream} disabled />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" type="button" disabled={busy} onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</Button>
          <Button type="button" disabled={!canWrite || busy} onClick={onSave}>
            <Save />{i18nText("auto.3eb8a650c3f1", {}, "user-model")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function previewChatEndpoint(baseURL: string) {
  const base = baseURL.trim().replace(/\/+$/, "") || "https://api.example.com";
  if (base.endsWith("/v1")) {
    return `${base}/chat/completions`;
  }
  return `${base}/v1/chat/completions`;
}
