import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  getActiveLocale,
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
  });

  it("selects localized API errors with the documented fallback order", async () => {
    const error = { messages: { "zh-CN": "中文错误", "en-US": "English error" }, detail: "detail", code: "E_TEST" };
    expect(getLocalizedErrorMessage(error)).toBe("English error");
    await setLanguagePreference("zh-CN");
    expect(getLocalizedErrorMessage(error)).toBe("中文错误");
    expect(getLocalizedErrorMessage({ messages: { "zh-CN": "中文回退" }, detail: "detail" })).toBe("中文回退");
    expect(getLocalizedErrorMessage({ detail: "detail", code: "E_TEST" })).toBe("detail");
    expect(getLocalizedErrorMessage({ code: "E_TEST" })).toBe("E_TEST");
  });

  it("translates only exact known system task identifiers", async () => {
    expect(getTaskDisplayName({ name: "Application execute", functionRef: "application.execute", systemGenerated: true })).toBe("Run application");
    expect(getTaskDisplayName({ name: "Custom task", functionRef: "application.execute", systemGenerated: false })).toBe("Custom task");
    expect(getTaskDisplayName({ name: "Historical task", functionRef: "unknown.function", systemGenerated: true })).toBe("Historical task");
    await setLanguagePreference("zh-CN");
    expect(getTaskDisplayName({ name: "Engine health", systemKey: "application-platform.engine-health", systemGenerated: true })).toBe("引擎健康巡检");
  });
});
