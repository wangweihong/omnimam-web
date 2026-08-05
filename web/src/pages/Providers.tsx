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
  Filter,
  Globe2,
  Languages,
  ListFilter,
  MessageSquare,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Trash2,
  Wrench,
  X,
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
import { EmptyState } from "../components/ui/empty-state";
import { Card } from "../components/ui/card";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { ListSearchField, ListToolbar } from "../components/ui/list";
import { Panel } from "../components/ui/panel";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "../components/ui/select";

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

type ProviderContextMenuState = {
  provider: Provider;
  x: number;
  y: number;
};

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
  const [section, setSection] = useState<"services" | "defaults">("services");
  const [providers, setProviders] = useState<Provider[]>([]);
  const [providerTypes, setProviderTypes] = useState<UserModelProviderType[]>([]);
  const [models, setModels] = useState<Record<string, ProviderModel[]>>({});
  const [configs, setConfigs] = useState<SystemLLMConfig[]>([]);
  const [selectedProvider, setSelectedProvider] = useState("");
  const [search, setSearch] = useState("");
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
  const [pageError, setPageError] = useState<unknown>(null);
  const [contextMenu, setContextMenu] = useState<ProviderContextMenuState | null>(null);
  const [remarkState, setRemarkState] = useState<ProviderRemarkState | null>(null);
  const [providerEditState, setProviderEditState] = useState<ProviderEditState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Provider | null>(null);

  const selected = useMemo(() => providers.find((provider) => provider.id === selectedProvider), [providers, selectedProvider]);
  const providerModels = models[selectedProvider] || [];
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
      setPageError(err);``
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
    const keyword = search.trim().toLowerCase();
    if (!keyword) return providers;
    return providers.filter((provider) => `${provider.name} ${provider.type} ${provider.base_url}`.toLowerCase().includes(keyword));
  }, [providers, search]);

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

  function openProviderContextMenu(event: React.MouseEvent, provider: Provider) {
    event.preventDefault();
    const menuWidth = 180;
    const menuHeight = 150;
    const x = Math.min(event.clientX, window.innerWidth - menuWidth - 12);
    const y = Math.min(event.clientY, window.innerHeight - menuHeight - 12);
    setSelectedProvider(provider.id);
    setContextMenu({ provider, x: Math.max(12, x), y: Math.max(12, y) });
  }

  async function deleteProviderAction(provider: Provider) {
    setBusy("delete-provider");
    try {
      await deleteProvider(provider.id);
      setContextMenu(null);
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
    setContextMenu(null);
    setRemarkState({
      provider,
      value: String((provider.config as Record<string, unknown>)?.remark || "")
    });
  }

  function openEditProvider(provider: Provider) {
    setContextMenu(null);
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
    setContextMenu(null);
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

  const headerActions = useMemo(() => (
    <button className="button" type="button" onClick={() => void load()}>
      <RefreshCw size={16} />{i18nText("auto.825f7d8a17e7", {}, "user-model")}</button>
  ), []);

  return (
    <section className={styles.root} onClick={() => setContextMenu(null)}>
      <PageHeader
        title={i18nText("auto.a0995fc3200c", {}, "user-model")}
        actions={headerActions}
      />
      <ApiErrorView error={pageError} />
      <div className={styles.layout}>
        <Panel as="aside" className={styles.navigation}>
          <button className={cn(styles.navigationButton, section === "services" && styles.navigationButtonSelected)} type="button" onClick={() => setSection("services")}>
            <Bot size={18} />{i18nText("auto.d025764e41c6", {}, "user-model")}</button>
          <button className={cn(styles.navigationButton, section === "defaults" && styles.navigationButtonSelected)} type="button" onClick={() => setSection("defaults")}>
            <Box size={18} />{i18nText("auto.595971a4b12c", {}, "user-model")}</button>
        </Panel>

        {section === "services" ? (
          <>
            <Panel className={styles.listPanel}>
              <ListToolbar className={styles.providerToolbar} controlsClassName={styles.toolbarControls}>
                <ListSearchField
                  className={styles.providerSearch}
                  inputClassName={cn("h-9 rounded-none border-0 bg-transparent shadow-none focus-visible:border-0 focus-visible:ring-0", styles.providerSearchInput)}
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={i18nText("auto.f233a3964993", {}, "user-model")}
                />
                <Filter size={16} />
              </ListToolbar>
              <div className={styles.providerList}>
                {/* 每个云提供商渲染成一个button */}
                {filteredProviders.map((provider) => (
                  <Card
                    className={cn(
                      "gap-0 overflow-hidden rounded-lg border bg-card py-0 text-base ring-0",
                      selectedProvider === provider.id ? "border-primary" : "border-border",
                      styles.providerCard
                    )}
                    key={provider.id}
                  >
                    <button
                      className={styles.providerCardButton}
                      onClick={() => setSelectedProvider(provider.id)}
                      onContextMenu={(event) => openProviderContextMenu(event, provider)}
                      type="button"
                    >
                      <span>
                        <strong>{provider.name}</strong>
                      </span>
                      {provider.enabled ? <StatusBadge className="shrink-0" value="enabled" label="ON" /> : null}
                    </button>
                  </Card>
                ))}
              </div>
              {canWrite ? (
                <button
                  className={cn("button primary", styles.addButton)}
                  type="button"
                  onClick={() => {
                    setAddProviderError(null);
                    setAddProviderOpen(true);
                  }}
                >
                  <Plus size={16} />{i18nText("auto.a76024c1657a", {}, "user-model")}</button>
              ) : null}
              {contextMenu ? (
                <div className={styles.contextMenu} style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(event) => event.stopPropagation()}>
                  <button type="button" onClick={() => openEditProvider(contextMenu.provider)}><Pencil size={16} />{i18nText("auto.92bf3d8dead0", {}, "user-model")}</button>
                  <button type="button" onClick={() => openRemarkDialog(contextMenu.provider)}><StickyNote size={16} />{i18nText("auto.3ab3119a5841", {}, "user-model")}</button>
                  <button type="button" onClick={() => openDeleteProviderDialog(contextMenu.provider)} disabled={!canWrite || busy === "delete-provider"}><Trash2 size={16} />{i18nText("auto.65ccbdec5cdf", {}, "user-model")}</button>
                </div>
              ) : null}
            </Panel>

            <Panel className={styles.detailPanel}>
              {selected ? (
                <>
                  <div className={styles.detailHead}>
                    <div>
                      <h2>{selected.name}</h2>
                    </div>
                    <button
                      className={cn(styles.toggle, draft.enabled && styles.toggleOn)}
                      type="button"
                      disabled={!canWrite}
                      onClick={() => setDraft((current) => ({ ...current, enabled: !current.enabled }))}
                    >
                      {draft.enabled ? "ON" : ""}
                    </button>
                  </div>

                  <div className="settings-form legacy-native-controls">
                    <label>
                      <span>{i18nText("auto.98d0c31562f4", {}, "user-model")}</span>
                      <div className={styles.inlineInput}>
                        <input
                          type={showKey ? "text" : "password"}
                          value={apiKey}
                          disabled={!canWrite}
                          placeholder="API key"
                          onChange={(event) => setApiKey(event.target.value)}
                        />
                        <button className="icon-button button" type="button" onClick={() => setShowKey((value) => !value)}>
                          {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
                        </button>
                        <button className="button" type="button" disabled={!canTestProvider || busy === "test-provider"} onClick={() => void testCurrentProvider()}>{i18nText("auto.f533ae6595de", {}, "user-model")}</button>
                      </div>
                      <small>{i18nText("auto.92d078f94117", {}, "user-model")}</small>
                    </label>
                    <label>
                      <span>{i18nText("auto.965c2669173e", {}, "user-model")}</span>
                      <input
                        value={draft.base_url}
                        disabled={!canWrite}
                        placeholder="https://api.example.com"
                        onChange={(event) => setDraft((current) => ({ ...current, base_url: event.target.value }))}
                      />
                      <small>{i18nText("auto.af83ecb772ce", {}, "user-model")}{previewChatEndpoint(draft.base_url)}</small>
                    </label>
                    <div className="form-actions">
                      <button className="button primary" type="button" disabled={!canWrite || busy === "save-provider"} onClick={() => void saveProvider()}>
                        <Save size={16} />{i18nText("auto.467e7fc7e687", {}, "user-model")}</button>
                    </div>
                  </div>

                  <div className={styles.modelHead}>
                    <h2>{i18nText("auto.2c9e007deb50", {}, "user-model")}<span className="tag">{providerModels.length}</span></h2>
                    <div className={styles.modelHeadActions}>
                      <button className="button" type="button" disabled={!canWrite || busy === "sync-models"} onClick={() => void syncModels()}>
                        <RefreshCw size={16} />{i18nText("auto.6364367e8486", {}, "user-model")}</button>
                      {canWrite ? (
                        <button
                          className="button primary"
                          type="button"
                          disabled={busy === "add-model"}
                          onClick={() => {
                            setAddModelError(null);
                            setAddModelDraft({ model: "", name: "", group_name: "" });
                            setAddModelOpen(true);
                          }}
                        >
                          <Plus size={16} />{i18nText("auto.3c70361b71f4", {}, "user-model")}</button>
                      ) : null}
                    </div>
                  </div>
                  <div className={styles.modelList}>
                    {providerModels.map((model) => (
                      <Card className={cn("flex-row gap-2.5 overflow-hidden rounded-lg border border-border bg-card px-3 py-2.5 text-base ring-0", styles.modelCard)} key={model.id}>
                        <span>
                          <strong>
                            <ModelHealthIcon model={model} />
                            {model.name || model.model}
                          </strong>
                          <small>{model.model} · {model.group_name || i18nText("auto.edc6f39b341c", {}, "user-model")}</small>
                          <span className={styles.capabilityList}>
                            <ModelTypeIcons types={model.model_types || []} />
                            <ModelTypeIcons types={model.capabilities || []} />
                          </span>
                        </span>
                        <span className={styles.modelRowActions}>
                          <button
                            className="icon-button button"
                            type="button"
                            disabled={!canWrite || busy === `check-model-${model.id}`}
                            onClick={() => void checkModelHealth(model)}
                            title={i18nText("auto.fdbb1cb69126", {}, "user-model")}
                          >
                            <RefreshCw size={16} />
                          </button>
                          <button className="icon-button button" type="button" disabled={!canWrite} onClick={() => openModelEditor(model)} title={i18nText("auto.52c58a221c90", {}, "user-model")}>
                            <Pencil size={16} />
                          </button>
                          <button
                            className={cn("icon-button button", styles.modelDeleteButton)}
                            type="button"
                            disabled={!canWrite || busy === "delete-model"}
                            onClick={() => setDeleteModelTarget(model)}
                            title={i18nText("auto.d3ae4fca1475", {}, "user-model")}
                          >
                            <Trash2 size={16} />
                          </button>
                        </span>
                      </Card>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyState>{i18nText("auto.1124eb5f4c93", {}, "user-model")}</EmptyState>
              )}
            </Panel>
          </>
        ) : (
          <Panel className={styles.defaultPanel}>
            <div className={styles.defaultModelList}>
              {defaultPurposes.map((item) => {
                const Icon = item.icon;
                const current = configs.find((config) => config.purpose === item.purpose);
                return (
                  <Card className={cn("grid gap-3.5 rounded-lg border border-border bg-card p-4.5 text-base ring-0", styles.defaultModelCard)} key={item.purpose}>
                    <div className={styles.defaultModelTitle}>
                      <Icon size={18} />
                      <div>
                        <strong>{i18nText(item.titleKey, {}, "user-model")}</strong>
                        <small>{i18nText(item.descriptionKey, {}, "user-model")}</small>
                      </div>
                    </div>
                    <div className={styles.defaultModelControl}>
                      <select
                        value={current?.model_id || ""}
                        disabled={!canWrite || busy === item.purpose}
                        onChange={(event) => void selectDefaultModel(item.purpose, event.target.value)}
                      >
                        <option value="">{i18nText("auto.66153c6e4449", {}, "user-model")}</option>
                        {availableModels.map((model) => (
                          <option key={model.id} value={model.id}>
                            {(model.name || model.model)} | {providerByID[model.provider_id]?.name || model.provider_id}
                          </option>
                        ))}
                      </select>
                      <button className="icon-button button" type="button" title={i18nText("auto.23a3a837fb2a", {}, "user-model")}>
                        <SlidersHorizontal size={16} />
                      </button>
                    </div>
                  </Card>
                );
              })}
            </div>
          </Panel>
        )}
      </div>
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
        <div className={styles.remarkBackdrop}>
          <div className={styles.remarkDialog} onClick={(event) => event.stopPropagation()}>
            <h3>{i18nText("auto.150815ae2406", {}, "user-model")}{remarkState.provider.name}</h3>
            <textarea
              className={styles.remarkTextarea}
              placeholder={i18nText("auto.2c755f06d7b4", {}, "user-model")}
              value={remarkState.value}
              onChange={(event) => setRemarkState((current) => (current ? { ...current, value: event.target.value } : current))}
            />
            <div className={styles.remarkActions}>
              <button className="button" type="button" onClick={() => setRemarkState(null)}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</button>
              <button
                className="button primary"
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
                <Save size={16} />{i18nText("auto.6caca6f92ed7", {}, "user-model")}</button>
            </div>
          </div>
        </div>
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
        return (
          <span className={styles.modelTypeIcon} data-model-type={type} data-tooltip={option ? i18nText(option.labelKey, {}, "user-model") : type} key={type}>
            <Icon size={14} />
          </span>
        );
      })}
    </span>
  );
}

function ModelHealthIcon({ model }: { model: ProviderModel }) {
  const status = model.health_status || "unknown";
  const reason = model.health_reason || (status === "healthy" ? i18nText("auto.9181db657143", {}, "user-model") : i18nText("auto.9bc4dcc4d724", {}, "user-model"));
  if (status === "healthy") {
    return <span title={reason}><CircleCheck className={cn(styles.modelHealthIcon, styles.healthHealthy)} size={15} aria-label={i18nText("auto.7f23b05f665d", {}, "user-model")} /></span>;
  }
  if (status === "unhealthy") {
    return <span title={reason}><CircleAlert className={cn(styles.modelHealthIcon, styles.healthUnhealthy)} size={15} aria-label={i18nText("auto.6f64769eab8a", {}, "user-model")} /></span>;
  }
  return <span title={reason}><CircleHelp className={cn(styles.modelHealthIcon, styles.healthUnknown)} size={15} aria-label={i18nText("auto.af55d33df726", {}, "user-model")} /></span>;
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
    <div className="asset-modal-backdrop" role="presentation">
      <form className={cn("settings-dialog", styles.providerAddDialog)} role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} onSubmit={form.handleSubmit(onSubmit)}>
        <div className="dialog-head">
          <div>
            <h3>{i18nText("auto.210c6fa959d0", {}, "user-model")}</h3>
            <small>{i18nText("auto.f3e775c5852c", {}, "user-model")}</small>
          </div>
          <button className="icon-button button" type="button" onClick={onClose}><X size={16} /></button>
        </div>
        <div className={styles.providerAddAvatar}>P</div>
        <div className="settings-form">
          <div>
            <Label htmlFor="user-model-provider-name">{i18nText("auto.45566d126805", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Input id="user-model-provider-name" placeholder={i18nText("auto.bdc9a19f411a", {}, "user-model")} aria-invalid={Boolean(form.formState.errors.name)} {...form.register("name")} />
            {form.formState.errors.name ? <small className="field-error">{form.formState.errors.name.message}</small> : null}
          </div>
          <div>
            <Label>{i18nText("auto.6bd20b2c2f6c", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Select value={form.watch("provider_type")} onValueChange={selectProviderType}>
              <SelectTrigger className="w-full" aria-invalid={Boolean(form.formState.errors.provider_type)}><SelectValue /></SelectTrigger>
              <SelectContent>{providerTypes.map((type) => <SelectItem key={type.id} value={type.id}>{type.display_name}</SelectItem>)}</SelectContent>
            </Select>
            {form.formState.errors.provider_type ? <small className="field-error">{form.formState.errors.provider_type.message}</small> : null}
          </div>
          <div>
            <Label htmlFor="user-model-provider-url">{i18nText("auto.965c2669173e", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Input id="user-model-provider-url" placeholder="https://api.example.com" aria-invalid={Boolean(form.formState.errors.api_base_url)} {...form.register("api_base_url")} />
            {form.formState.errors.api_base_url ? <small className="field-error">{form.formState.errors.api_base_url.message}</small> : null}
          </div>
          <div>
            <Label>{i18nText("fields.authType", {}, "user-model")}<span className="required-mark" aria-hidden="true">*</span></Label>
            <Select value={form.watch("auth_type")} onValueChange={(value) => form.setValue("auth_type", value, { shouldValidate: true })}>
              <SelectTrigger className="w-full" aria-invalid={Boolean(form.formState.errors.auth_type)}><SelectValue /></SelectTrigger>
              <SelectContent>{(selectedProviderType?.authentication_types || []).map((type) => <SelectItem key={type} value={type}>{type}</SelectItem>)}</SelectContent>
            </Select>
            {form.formState.errors.auth_type ? <small className="field-error">{form.formState.errors.auth_type.message}</small> : null}
          </div>
          <div>
            <Label htmlFor="user-model-provider-key">{i18nText("auto.98d0c31562f4", {}, "user-model")}</Label>
            <Input id="user-model-provider-key" type="password" {...form.register("api_key_ref")} />
          </div>
        </div>
        <ApiErrorView error={error} />
        <div className="form-actions">
          <button className="button" type="button" onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</button>
          <button className="button primary" type="submit" disabled={busy || providerTypes.length === 0}>
            <Plus size={16} />{i18nText("auto.afb22b6b1679", {}, "user-model")}</button>
        </div>
      </form>
    </div>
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
    <div className="asset-modal-backdrop" role="presentation">
      <div className={cn("settings-dialog", styles.providerAddDialog)} role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <div>
            <h3>{i18nText("auto.acfbb7a7bfd4", {}, "user-model")}</h3>
            <small>{state.provider.id}</small>
          </div>
          <button className="icon-button button" type="button" disabled={busy} onClick={onClose}><X size={16} /></button>
        </div>
        <div className="settings-form legacy-native-controls">
          <label>
            <span>{i18nText("auto.d959a4255cef", {}, "user-model")}</span>
            <input
              value={state.name}
              disabled={!canWrite || busy}
              onChange={(event) => onChange({ ...state, name: event.target.value, error: null })}
            />
          </label>
          <label>
            <span>{i18nText("auto.3164bb6eb05f", {}, "user-model")}</span>
            <select
              value={state.type}
              disabled={!canWrite || busy}
              onChange={(event) => onChange({ ...state, type: event.target.value, error: null })}
            >
              {providerTypes.map((type) => <option key={type.id} value={type.id}>{type.display_name}</option>)}
            </select>
          </label>
        </div>
        <ApiErrorView error={state.error} />
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</button>
          <button className="button primary" type="button" disabled={!canWrite || busy} onClick={onSave}>
            <Save size={16} />{i18nText("auto.6caca6f92ed7", {}, "user-model")}</button>
        </div>
      </div>
    </div>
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
    <div className="asset-modal-backdrop" role="presentation">
      <form className={cn("settings-dialog", styles.providerAddDialog)} role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} onSubmit={onSubmit}>
        <div className="dialog-head">
          <div>
            <h3>{i18nText("auto.3c70361b71f4", {}, "user-model")}</h3>
            <small>{providerName}</small>
          </div>
          <button className="icon-button button" type="button" disabled={busy} onClick={onClose}><X size={16} /></button>
        </div>
        <div className="settings-form legacy-native-controls">
          <label>
            <span>{i18nText("auto.1b8652cf497a", {}, "user-model")}</span>
            <input
              value={draft.model}
              disabled={!canWrite || busy}
              required
              placeholder="deepseek-chat"
              onChange={(event) => onChange({ ...draft, model: event.target.value })}
            />
          </label>
          <label>
            <span>{i18nText("auto.103deedee6bf", {}, "user-model")}</span>
            <input
              value={draft.name}
              disabled={!canWrite || busy}
              placeholder={i18nText("auto.a49fa0ce9d0f", {}, "user-model")}
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
            />
          </label>
          <label>
            <span>{i18nText("auto.7fe38732a8a4", {}, "user-model")}</span>
            <input
              value={draft.group_name}
              disabled={!canWrite || busy}
              placeholder={i18nText("auto.a49fa0ce9d0f", {}, "user-model")}
              onChange={(event) => onChange({ ...draft, group_name: event.target.value })}
            />
          </label>
        </div>
        <ApiErrorView error={error} />
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</button>
          <button className="button primary" type="submit" disabled={!canWrite || busy}>
            <Plus size={16} />{i18nText("auto.afb22b6b1679", {}, "user-model")}</button>
        </div>
      </form>
    </div>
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
    <div className="asset-modal-backdrop" role="presentation">
      <div className="settings-dialog wide" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <div>
            <h3>{i18nText("auto.52c58a221c90", {}, "user-model")}</h3>
            <small>{model.model}</small>
          </div>
          <button className="icon-button button" type="button" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="settings-form legacy-native-controls two-column">
          <label>
            <span>{i18nText("auto.1b8652cf497a", {}, "user-model")}</span>
            <input value={model.model} disabled />
          </label>
          <label>
            <span>{i18nText("auto.103deedee6bf", {}, "user-model")}</span>
            <input value={draft.name} disabled={!canWrite} onChange={(event) => onChange({ ...draft, name: event.target.value })} />
          </label>
          <label>
            <span>{i18nText("auto.7fe38732a8a4", {}, "user-model")}</span>
            <input value={draft.group_name} disabled={!canWrite} onChange={(event) => onChange({ ...draft, group_name: event.target.value })} />
          </label>
          <div className={cn("span-two", styles.typePicker)}>
            <span>{i18nText("fields.featureLabels", {}, "user-model")}</span>
            <div>
              {modelTypeOptions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    className={draft.model_types.includes(item.key) ? styles.typeSelected : undefined}
                    data-model-type={item.key}
                    disabled={!canWrite}
                    key={item.key}
                    type="button"
                    onClick={() => toggleModelType(item.key)}
                  >
                    <Icon size={15} /> {i18nText(item.labelKey, {}, "user-model")}
                  </button>
                );
              })}
            </div>
          </div>
          <div className={cn("span-two", styles.typePicker)}>
            <span>{i18nText("fields.verifiedCapabilities", {}, "user-model")}</span>
            <ModelTypeIcons types={model.capabilities || []} />
          </div>
          <label>
            <span>{i18nText("auto.6d8c2dfb5ad0", {}, "user-model")}</span>
            <button
              className={cn(styles.toggle, styles.modelStreamToggle, draft.supports_stream && styles.toggleOn)}
              disabled
              type="button"
            >
              {draft.supports_stream ? "ON" : ""}
            </button>
          </label>
        </div>
        <div className="form-actions">
          <button className="button" type="button" onClick={onClose}>{i18nText("auto.87e6464dbb35", {}, "user-model")}</button>
          <button className="button primary" type="button" disabled={!canWrite || busy} onClick={onSave}>
            <Save size={16} />{i18nText("auto.3eb8a650c3f1", {}, "user-model")}</button>
        </div>
      </div>
    </div>
  );
}

function previewChatEndpoint(baseURL: string) {
  const base = baseURL.trim().replace(/\/+$/, "") || "https://api.example.com";
  if (base.endsWith("/v1")) {
    return `${base}/chat/completions`;
  }
  return `${base}/v1/chat/completions`;
}
