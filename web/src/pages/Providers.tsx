import {
  createProvider,
  createProviderModel,
  deleteProvider,
  deleteProviderModel,
  getSystemLLMConfig,
  checkProviderModelHealth,
  listProviderModels,
  listProviders,
  putSystemLLMConfig,
  syncProviderModels,
  testProvider,
  updateProvider,
  updateProviderModel,
  type Provider,
  type ProviderModel,
  type SystemLLMConfig
} from "@omnimam/shared";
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
  Search,
  SlidersHorizontal,
  Sparkles,
  StickyNote,
  Trash2,
  Wrench,
  X,
  Zap
} from "lucide-react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import { ApiErrorView } from "../components/ApiErrorView";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { PageHeader } from "../components/PageHeader";
import { useToast } from "../components/ToastViewport";

const defaultPurposes = [
  {
    purpose: "assistant.default",
    title: "默认助手模型",
    icon: MessageSquare,
    description: "创建新助手时使用的模型，如果助手未设置模型，则使用此模型。"
  },
  {
    purpose: "quick",
    title: "快速模型",
    icon: Zap,
    description: "执行话题命名、搜索关键词提炼等简单任务时使用的模型。"
  },
  {
    purpose: "translation",
    title: "翻译模型",
    icon: Languages,
    description: "翻译服务使用的模型。"
  }
];

const modelTypeOptions = [
  { key: "vision", label: "视觉", icon: Eye },
  { key: "web", label: "联网", icon: Globe2 },
  { key: "reasoning", label: "推理", icon: Brain },
  { key: "tool", label: "工具调用", icon: Wrench },
  { key: "rerank", label: "重排", icon: ListFilter },
  { key: "embedding", label: "嵌入", icon: Box }
];

const providerTypeOptions = ["deepseek", "openai-compatible"];

const providerAddOptions = [
  { key: "openai", label: "OpenAI", type: "openai-compatible" },
  { key: "openai-response", label: "OpenAI-Response", type: "openai-compatible" },
  { key: "gemini", label: "Gemini", type: "openai-compatible" },
  { key: "anthropic", label: "Anthropic", type: "openai-compatible" },
  { key: "azure-openai", label: "Azure OpenAI", type: "openai-compatible" },
  { key: "new-api", label: "New API", type: "openai-compatible" },
  { key: "cherryin", label: "CherryIN", type: "openai-compatible" },
  { key: "ollama", label: "Ollama", type: "openai-compatible" }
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
    () => Object.values(models).flat().filter((model) => providerByID[model.provider_id]?.enabled),
    [models, providerByID]
  );

  async function load() {
    setPageError(null);
    try {
      const [providerResp, configResp] = await Promise.all([
        listProviders(),
        getSystemLLMConfig()
      ]);
      const nextProviders = providerResp.providers || [];
      setProviders(nextProviders);
      setConfigs(configResp.configs || []);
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
      return `模型名称「${name.trim()}」已存在`;
    }
    if (duplicates.some((item) => item.model.trim().toLowerCase() === normalizedModel)) {
      return `模型标识「${model.trim()}」已存在`;
    }
    return "";
  }

  async function addProvider(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const providerKind = String(form.get("provider_kind") || providerAddOptions[0].key);
    const option = providerAddOptions.find((item) => item.key === providerKind) || providerAddOptions[0];
    const name = String(form.get("name") || "").trim() || option.label;
    setAddProviderError(null);
    if (providerNameExists(name)) {
      const err = new Error(`模型提供商名称「${name}」已存在`);
      setAddProviderError(err);
      toast.error("模型提供商添加失败", err);
      return;
    }
    setBusy("add-provider");
    try {
      await createProvider({
        name,
        type: option.type,
        enabled: false,
        base_url: form.get("base_url"),
        auth_type: "api_key",
        credential_ref: form.get("credential_ref"),
        config: { provider_kind: providerKind }
      });
      formElement.reset();
      setAddProviderOpen(false);
      setAddProviderError(null);
      toast.success("模型提供商已添加", name);
      await load();
    } catch (err) {
      setAddProviderError(err);
      toast.error("模型提供商添加失败", err);
    } finally {
      setBusy("");
    }
  }

  async function saveProvider() {
    if (!selected) return;
    const nextName = draft.name.trim();
    if (providerNameExists(nextName, selected.id)) {
      toast.error("模型提供商保存失败", new Error(`模型提供商名称「${nextName}」已存在`));
      return;
    }
    setBusy("save-provider");
    try {
      const input: Record<string, unknown> = { ...draft };
      if (apiKey.trim()) {
        input.credential_ref = apiKey.trim();
      }
      await updateProvider(selected.id, input);
      toast.success("模型提供商已保存", nextName);
      await load();
    } catch (err) {
      toast.error("模型提供商保存失败", err);
    } finally {
      setBusy("");
    }
  }

  async function testCurrentProvider() {
    if (!selected) return;
    if (!canTestProvider) {
      toast.error("连接检测不可用", new Error("请先填写 API 地址和 API 密钥"));
      return;
    }
    setBusy("test-provider");
    try {
      const input: Record<string, unknown> = { ...draft };
      if (apiKey.trim()) {
        input.credential_ref = apiKey.trim();
      }
      const resp = await testProvider(selected.id, input);
      const detail = Number.isFinite(resp.latency_ms) ? `响应 ${resp.latency_ms} ms` : undefined;
      toast.success("连接成功", detail);
    } catch (err) {
      toast.error("连接检测失败", err);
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
      const detail = `新增 ${resp.created}，更新 ${resp.updated}，跳过 ${resp.skipped}`;
      toast.success("模型列表已同步", detail);
    } catch (err) {
      toast.error("模型列表同步失败", err);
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
      const err = new Error("模型 ID 不能为空");
      setAddModelError(err);
      toast.error("模型添加失败", err);
      return;
    }
    const duplicateMessage = findModelDuplicateMessage(selectedProvider, name, model);
    if (duplicateMessage) {
      const err = new Error(duplicateMessage);
      setAddModelError(err);
      toast.error("模型添加失败", err);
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
      toast.success("模型已添加", name);
      await reloadProviderModels(selectedProvider);
    } catch (err) {
      setAddModelError(err);
      toast.error("模型添加失败", err);
    } finally {
      setBusy("");
    }
  }

  async function deleteModelAction(model: ProviderModel) {
    setBusy("delete-model");
    try {
      await deleteProviderModel(model.provider_id, model.id);
      setDeleteModelTarget(null);
      toast.success("模型已删除", model.name || model.model);
      await reloadProviderModels(model.provider_id);
    } catch (err) {
      toast.error("模型删除失败", err);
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
        toast.success("模型连接正常", nextModel.name || nextModel.model);
      } else {
        toast.error("模型连接异常", new Error(nextModel.health_reason || "模型不可用"));
      }
    } catch (err) {
      toast.error("模型检测失败", err);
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
      toast.error("模型配置保存失败", new Error(duplicateMessage));
      return;
    }
    setBusy("save-model");
    try {
      await updateProviderModel(editingModel.provider_id, editingModel.id, {
        name: modelDraft.name,
        group_name: modelDraft.group_name,
        model_types: modelDraft.model_types,
        endpoint_type: "",
        capabilities: [],
        default_params: { ...(editingModel.default_params || {}), supports_stream: modelDraft.supports_stream },
        pricing: {}
      });
      setEditingModel(null);
      setModelDraft(null);
      toast.success("模型配置已保存", modelDraft.name);
      await reloadProviderModels(editingModel.provider_id);
    } catch (err) {
      toast.error("模型配置保存失败", err);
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
      toast.success("默认模型已保存", model.name || model.model);
    } catch (err) {
      toast.error("默认模型保存失败", err);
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
      toast.success("模型提供商已删除", provider.name);
      await load();
    } catch (err) {
      toast.error("模型提供商删除失败", err);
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
      const err = new Error(`模型提供商名称「${nextName}」已存在`);
      setProviderEditState((current) => current ? { ...current, error: err } : current);
      toast.error("模型提供商保存失败", err);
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
      toast.success("模型提供商已保存", nextName);
      await load();
    } catch (err) {
      setProviderEditState((current) => current ? { ...current, error: err } : current);
      toast.error("模型提供商保存失败", err);
    } finally {
      setBusy("");
    }
  }

  const headerActions = useMemo(() => (
    <button className="button" type="button" onClick={() => void load()}>
      <RefreshCw size={16} /> 刷新
    </button>
  ), []);

  return (
    <section onClick={() => setContextMenu(null)}>
      <PageHeader
        title="模型管理"
        description="管理模型提供商、API 地址、模型能力标签和系统默认模型。"
        actions={headerActions}
      />
      <ApiErrorView error={pageError} />

      <div className="settings-layout">
        <aside className="settings-nav panel">
          <button className={section === "services" ? "selected" : ""} type="button" onClick={() => setSection("services")}>
            <Bot size={18} /> 模型提供商
          </button>
          <button className={section === "defaults" ? "selected" : ""} type="button" onClick={() => setSection("defaults")}>
            <Box size={18} /> 默认模型
          </button>
        </aside>

        {section === "services" ? (
          <>
            <div className="panel provider-list-panel">
              <div className="provider-search">
                <Search size={16} />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索模型提供商..." />
                <Filter size={16} />
              </div>
              <div className="list">
                {/* 每个云提供商渲染成一个button */}
                {filteredProviders.map((provider) => (
                  <button
                    className={`list-row ${selectedProvider === provider.id ? "selected" : ""}`}
                    key={provider.id}
                    onClick={() => setSelectedProvider(provider.id)}
                    onContextMenu={(event) => openProviderContextMenu(event, provider)}
                    type="button"
                  >
                    <span>
                      <strong>{provider.name}</strong>
                    </span>
                    {provider.enabled ? <span className="status good">ON</span> : null}
                  </button>
                ))}
              </div>
              {canWrite ? (
                <button
                  className="button primary add-provider-button"
                  type="button"
                  onClick={() => {
                    setAddProviderError(null);
                    setAddProviderOpen(true);
                  }}
                >
                  <Plus size={16} /> 添加提供商
                </button>
              ) : null}
              {contextMenu ? (
                <div className="provider-context-menu" style={{ left: contextMenu.x, top: contextMenu.y }} onClick={(event) => event.stopPropagation()}>
                  <button type="button" onClick={() => openEditProvider(contextMenu.provider)}><Pencil size={16} /> 编辑</button>
                  <button type="button" onClick={() => openRemarkDialog(contextMenu.provider)}><StickyNote size={16} /> 备注</button>
                  <button type="button" onClick={() => openDeleteProviderDialog(contextMenu.provider)} disabled={!canWrite || busy === "delete-provider"}><Trash2 size={16} /> 删除</button>
                </div>
              ) : null}
            </div>

            <div className="panel provider-detail-panel">
              {selected ? (
                <>
                  <div className="provider-detail-head">
                    <div>
                      <h2>{selected.name}</h2>
                    </div>
                    <button
                      className={`toggle ${draft.enabled ? "on" : ""}`}
                      type="button"
                      disabled={!canWrite}
                      onClick={() => setDraft((current) => ({ ...current, enabled: !current.enabled }))}
                    >
                      {draft.enabled ? "ON" : ""}
                    </button>
                  </div>

                  <div className="settings-form">
                    <label>
                      <span>API 密钥</span>
                      <div className="inline-input">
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
                        <button className="button" type="button" disabled={!canTestProvider || busy === "test-provider"} onClick={() => void testCurrentProvider()}>
                          检测
                        </button>
                      </div>
                      <small>多个密钥使用逗号分隔；检测可使用当前输入值，不会保存。</small>
                    </label>
                    <label>
                      <span>API 地址</span>
                      <input
                        value={draft.base_url}
                        disabled={!canWrite}
                        placeholder="https://api.example.com"
                        onChange={(event) => setDraft((current) => ({ ...current, base_url: event.target.value }))}
                      />
                      <small>预览：{previewChatEndpoint(draft.base_url)}</small>
                    </label>
                    <div className="form-actions">
                      <button className="button primary" type="button" disabled={!canWrite || busy === "save-provider"} onClick={() => void saveProvider()}>
                        <Save size={16} /> 保存服务
                      </button>
                    </div>
                  </div>

                  <div className="provider-model-head">
                    <h2>模型 <span className="tag">{providerModels.length}</span></h2>
                    <div className="model-head-actions">
                      <button className="button" type="button" disabled={!canWrite || busy === "sync-models"} onClick={() => void syncModels()}>
                        <RefreshCw size={16} /> 获取模型列表
                      </button>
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
                          <Plus size={16} /> 添加模型
                        </button>
                      ) : null}
                    </div>
                  </div>
                  <div className="list model-list">
                    {providerModels.map((model) => (
                      <div className="list-row model-row" key={model.id}>
                        <span>
                          <strong>
                            <ModelHealthIcon model={model} />
                            {model.name || model.model}
                          </strong>
                          <small>{model.model} · {model.group_name || "未分组"}</small>
                          <span className="capability-list">
                            <ModelTypeIcons types={model.model_types || []} />
                          </span>
                        </span>
                        <span className="model-row-actions">
                          <button
                            className="icon-button button"
                            type="button"
                            disabled={!canWrite || busy === `check-model-${model.id}`}
                            onClick={() => void checkModelHealth(model)}
                            title="检测模型连接"
                          >
                            <RefreshCw size={16} />
                          </button>
                          <button className="icon-button button" type="button" disabled={!canWrite} onClick={() => openModelEditor(model)} title="编辑模型">
                            <Pencil size={16} />
                          </button>
                          <button
                            className="icon-button button model-delete-button"
                            type="button"
                            disabled={!canWrite || busy === "delete-model"}
                            onClick={() => setDeleteModelTarget(model)}
                            title="删除模型"
                          >
                            <Trash2 size={16} />
                          </button>
                        </span>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="empty-state">请选择或添加一个模型提供商。</div>
              )}
            </div>
          </>
        ) : (
          <div className="panel default-model-panel">
            <div className="default-model-list">
              {defaultPurposes.map((item) => {
                const Icon = item.icon;
                const current = configs.find((config) => config.purpose === item.purpose);
                return (
                  <div className="default-model-card" key={item.purpose}>
                    <div className="default-model-title">
                      <Icon size={18} />
                      <div>
                        <strong>{item.title}</strong>
                        <small>{item.description}</small>
                      </div>
                    </div>
                    <div className="default-model-control">
                      <select
                        value={current?.model_id || ""}
                        disabled={!canWrite || busy === item.purpose}
                        onChange={(event) => void selectDefaultModel(item.purpose, event.target.value)}
                      >
                        <option value="">请选择模型</option>
                        {availableModels.map((model) => (
                          <option key={model.id} value={model.id}>
                            {(model.name || model.model)} | {providerByID[model.provider_id]?.name || model.provider_id}
                          </option>
                        ))}
                      </select>
                      <button className="icon-button button" type="button" title="参数设置">
                        <SlidersHorizontal size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {addProviderOpen ? (
        <AddProviderModal
          busy={busy === "add-provider"}
          error={addProviderError}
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
        <div className="provider-remark-backdrop">
          <div className="provider-remark-dialog" onClick={(event) => event.stopPropagation()}>
            <h3>备注 - {remarkState.provider.name}</h3>
            <textarea
              className="provider-remark-textarea"
              placeholder="输入备注内容..."
              value={remarkState.value}
              onChange={(event) => setRemarkState((current) => (current ? { ...current, value: event.target.value } : current))}
            />
            <div className="provider-remark-actions">
              <button className="button" type="button" onClick={() => setRemarkState(null)}>取消</button>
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
                    toast.success("备注已保存", target.name);
                    await load();
                  } catch (err) {
                    toast.error("备注保存失败", err);
                  } finally {
                    setBusy("");
                  }
                }}
              >
                <Save size={16} /> 保存
              </button>
            </div>
          </div>
        </div>
      ) : null}
      {deleteTarget ? (
        <ConfirmDialog
          title={`删除模型提供商「${deleteTarget.name}」`}
          description="删除后会同时清理该提供商下的模型和相关默认模型绑定，此操作不可撤销。"
          confirmLabel="确认删除"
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
          title={`删除模型「${deleteModelTarget.name || deleteModelTarget.model}」`}
          description="删除后会清理引用该模型的默认模型绑定，此操作不可撤销。"
          confirmLabel="确认删除"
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
    return <span className="model-type-muted">未标记类型</span>;
  }
  return (
    <span className="model-type-icons">
      {types.map((type) => {
        const option = modelTypeOptions.find((item) => item.key === type);
        const Icon = option?.icon || Sparkles;
        return (
          <span className="model-type-icon" data-model-type={type} data-tooltip={option?.label || type} key={type}>
            <Icon size={14} />
          </span>
        );
      })}
    </span>
  );
}

function ModelHealthIcon({ model }: { model: ProviderModel }) {
  const status = model.health_status || "unknown";
  const reason = model.health_reason || (status === "healthy" ? "连接正常" : "尚未检测");
  if (status === "healthy") {
    return <span className="model-health-wrap" title={reason}><CircleCheck className="model-health-icon healthy" size={15} aria-label="健康" /></span>;
  }
  if (status === "unhealthy") {
    return <span className="model-health-wrap" title={reason}><CircleAlert className="model-health-icon unhealthy" size={15} aria-label="不健康" /></span>;
  }
  return <span className="model-health-wrap" title={reason}><CircleHelp className="model-health-icon unknown" size={15} aria-label="未检测" /></span>;
}

function AddProviderModal({
  busy,
  error,
  onClose,
  onSubmit
}: {
  busy: boolean;
  error: unknown;
  onClose: () => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
}) {
  return (
    <div className="asset-modal-backdrop" role="presentation">
      <form className="settings-dialog provider-add-dialog" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} onSubmit={onSubmit}>
        <div className="dialog-head">
          <div>
            <h3>添加模型提供商</h3>
            <small>添加后可继续配置 API 地址、密钥和模型列表。</small>
          </div>
          <button className="icon-button button" type="button" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="provider-add-avatar">P</div>
        <div className="settings-form">
          <label>
            <span>模型提供商名称</span>
            <input name="name" placeholder="例如 OpenAI" />
          </label>
          <label>
            <span>提供商类型</span>
            <select name="provider_kind" defaultValue={providerAddOptions[0].key}>
              {providerAddOptions.map((option) => (
                <option key={option.key} value={option.key}>{option.label}</option>
              ))}
            </select>
          </label>
        </div>
        <ApiErrorView error={error} />
        <div className="form-actions">
          <button className="button" type="button" onClick={onClose}>取消</button>
          <button className="button primary" type="submit" disabled={busy}>
            <Plus size={16} /> 添加
          </button>
        </div>
      </form>
    </div>
  );
}

function ProviderEditModal({
  state,
  canWrite,
  busy,
  onClose,
  onChange,
  onSave
}: {
  state: ProviderEditState;
  canWrite: boolean;
  busy: boolean;
  onClose: () => void;
  onChange: (state: ProviderEditState) => void;
  onSave: () => void;
}) {
  return (
    <div className="asset-modal-backdrop" role="presentation">
      <div className="settings-dialog provider-add-dialog" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()}>
        <div className="dialog-head">
          <div>
            <h3>编辑模型提供商</h3>
            <small>{state.provider.id}</small>
          </div>
          <button className="icon-button button" type="button" disabled={busy} onClick={onClose}><X size={16} /></button>
        </div>
        <div className="settings-form">
          <label>
            <span>名称</span>
            <input
              value={state.name}
              disabled={!canWrite || busy}
              onChange={(event) => onChange({ ...state, name: event.target.value, error: null })}
            />
          </label>
          <label>
            <span>类型</span>
            <select
              value={state.type}
              disabled={!canWrite || busy}
              onChange={(event) => onChange({ ...state, type: event.target.value, error: null })}
            >
              {providerTypeOptions.map((type) => <option key={type} value={type}>{type}</option>)}
            </select>
          </label>
        </div>
        <ApiErrorView error={state.error} />
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onClose}>取消</button>
          <button className="button primary" type="button" disabled={!canWrite || busy} onClick={onSave}>
            <Save size={16} /> 保存
          </button>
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
      <form className="settings-dialog provider-add-dialog" role="dialog" aria-modal="true" onClick={(event) => event.stopPropagation()} onSubmit={onSubmit}>
        <div className="dialog-head">
          <div>
            <h3>添加模型</h3>
            <small>{providerName}</small>
          </div>
          <button className="icon-button button" type="button" disabled={busy} onClick={onClose}><X size={16} /></button>
        </div>
        <div className="settings-form">
          <label>
            <span>模型 ID</span>
            <input
              value={draft.model}
              disabled={!canWrite || busy}
              required
              placeholder="deepseek-chat"
              onChange={(event) => onChange({ ...draft, model: event.target.value })}
            />
          </label>
          <label>
            <span>模型名称</span>
            <input
              value={draft.name}
              disabled={!canWrite || busy}
              placeholder="默认使用模型 ID"
              onChange={(event) => onChange({ ...draft, name: event.target.value })}
            />
          </label>
          <label>
            <span>分组名称</span>
            <input
              value={draft.group_name}
              disabled={!canWrite || busy}
              placeholder="默认使用模型 ID"
              onChange={(event) => onChange({ ...draft, group_name: event.target.value })}
            />
          </label>
        </div>
        <ApiErrorView error={error} />
        <div className="form-actions">
          <button className="button" type="button" disabled={busy} onClick={onClose}>取消</button>
          <button className="button primary" type="submit" disabled={!canWrite || busy}>
            <Plus size={16} /> 添加
          </button>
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
            <h3>编辑模型</h3>
            <small>{model.model}</small>
          </div>
          <button className="icon-button button" type="button" onClick={onClose}><X size={16} /></button>
        </div>
        <div className="settings-form two-column">
          <label>
            <span>模型 ID</span>
            <input value={model.model} disabled />
          </label>
          <label>
            <span>模型名称</span>
            <input value={draft.name} disabled={!canWrite} onChange={(event) => onChange({ ...draft, name: event.target.value })} />
          </label>
          <label>
            <span>分组名称</span>
            <input value={draft.group_name} disabled={!canWrite} onChange={(event) => onChange({ ...draft, group_name: event.target.value })} />
          </label>
          <div className="span-two model-type-picker">
            <span>模型类型</span>
            <div>
              {modelTypeOptions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    className={draft.model_types.includes(item.key) ? "selected" : ""}
                    data-model-type={item.key}
                    disabled={!canWrite}
                    key={item.key}
                    type="button"
                    onClick={() => toggleModelType(item.key)}
                  >
                    <Icon size={15} /> {item.label}
                  </button>
                );
              })}
            </div>
          </div>
          <label>
            <span>支持增量文本输出</span>
            <button
              className={`toggle model-stream-toggle ${draft.supports_stream ? "on" : ""}`}
              disabled={!canWrite}
              type="button"
              onClick={() => onChange({ ...draft, supports_stream: !draft.supports_stream })}
            >
              {draft.supports_stream ? "ON" : ""}
            </button>
          </label>
        </div>
        <div className="form-actions">
          <button className="button" type="button" onClick={onClose}>取消</button>
          <button className="button primary" type="button" disabled={!canWrite || busy} onClick={onSave}>
            <Save size={16} /> 保存模型
          </button>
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
