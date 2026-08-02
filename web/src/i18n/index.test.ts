import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getActiveLocale,
  getArtifactProducerTypeLabel,
  getAssetMediaTypeLabel,
  getAssetRepresentationTypeLabel,
  getAssetSourceTypeLabel,
  getAssetVersionSourceTypeLabel,
  getLocalizedErrorMessage,
  getStatusLabel,
  getTaskDisplayName,
  i18nReady,
  languageStorageKey,
  resolveBrowserLocale,
  setLanguagePreference
} from ".";

describe("i18n runtime", () => {
  beforeEach(async () => {
    await i18nReady;
    window.localStorage.clear();
    await setLanguagePreference("en-US");
  });

  afterEach(async () => {
    window.localStorage.clear();
    await setLanguagePreference("en-US");
  });

  it("uses English only when the preferred browser language is English", () => {
    expect(resolveBrowserLocale("en-GB")).toBe("en-US");
    expect(resolveBrowserLocale("zh-CN")).toBe("zh-CN");
    expect(resolveBrowserLocale("ja-JP")).toBe("zh-CN");
    expect(resolveBrowserLocale(undefined)).toBe("zh-CN");
  });

  it.each(["system", "zh-CN", "en-US"] as const)("persists the %s preference", async (preference) => {
    await setLanguagePreference(preference);
    expect(window.localStorage.getItem(languageStorageKey)).toBe(preference);
    expect(document.documentElement.lang).toBe(getActiveLocale());
  });

  it("localizes statuses while preserving unknown values", async () => {
    expect(getStatusLabel("processing")).toBe("Processing");
    expect(getStatusLabel("future_state")).toBe("future_state");
    await setLanguagePreference("zh-CN");
    expect(getStatusLabel("processing")).toBe("处理中");
    expect(getStatusLabel("CANCEL_REQUESTED")).toBe("已请求取消");
  });

  it("localizes asset contract enums while preserving unknown values", async () => {
    expect(getAssetMediaTypeLabel("image")).toBe("Image");
    expect(getAssetSourceTypeLabel("canvas_output")).toBe("Canvas output");
    expect(getAssetVersionSourceTypeLabel("artifact")).toBe("Task artifact");
    expect(getArtifactProducerTypeLabel("atomic_task")).toBe("Atomic task");
    expect(getAssetRepresentationTypeLabel("thumbnail")).toBe("Thumbnail");
    expect(getAssetMediaTypeLabel("future_type")).toBe("future_type");
    await setLanguagePreference("zh-CN");
    expect(getAssetMediaTypeLabel("image")).toBe("图片");
    expect(getAssetSourceTypeLabel("canvas_output")).toBe("画布输出");
    expect(getAssetVersionSourceTypeLabel("artifact")).toBe("任务制品");
    expect(getArtifactProducerTypeLabel("atomic_task")).toBe("原子任务");
    expect(getAssetRepresentationTypeLabel("thumbnail")).toBe("缩略图");
  });

  it("selects localized API errors with the documented fallback order", async () => {
    const error = { messages: { "zh-CN": "中文错误", "en-US": "English error" }, detail: "detail", code: "E_TEST" };
    expect(getLocalizedErrorMessage(error)).toBe("English error");
    await setLanguagePreference("zh-CN");
    expect(getLocalizedErrorMessage(error)).toBe("中文错误");
    expect(getLocalizedErrorMessage({ messages: { "zh-CN": "中文回退" }, detail: "detail" })).toBe("中文回退");
    expect(getLocalizedErrorMessage({ messages: { cn: "中文别名", en: "English alias" }, detail: "detail" })).toBe("中文别名");
    expect(getLocalizedErrorMessage({ detail: "detail", code: "E_TEST" })).toBe("detail");
    expect(getLocalizedErrorMessage({ code: "E_TEST" })).toBe("E_TEST");
  });

  it("uses server-projected task names without guessing from system identifiers", async () => {
    const nameI18n = { "zh-CN": "执行应用", "en-US": "Run application" };
    expect(getTaskDisplayName({ name: "Application execute", nameI18n })).toBe("Run application");
    expect(getTaskDisplayName({ name: "Custom task" })).toBe("Custom task");
    expect(getTaskDisplayName({ name: "Historical task" })).toBe("Historical task");
    expect(getTaskDisplayName({ name: "Known identifier without projection" })).toBe("Known identifier without projection");
    expect(getTaskDisplayName({ name: "Fallback task", nameI18n: { "en-US": " " } })).toBe("Fallback task");
    expect(getTaskDisplayName({ name: "", nameI18n: { "zh-CN": "仅中文" } })).toBe("-");
    await setLanguagePreference("zh-CN");
    expect(getTaskDisplayName({ name: "Application execute", nameI18n })).toBe("执行应用");
    expect(getTaskDisplayName({ name: "Custom task" })).toBe("Custom task");
  });
});
