import i18n from "i18next";
import LanguageDetector from "i18next-browser-languagedetector";
import { initReactI18next } from "react-i18next";
import zhCommon from "./locales/zh-CN/common.json";
import enCommon from "./locales/en-US/common.json";
import zhCanvas from "./locales/zh-CN/canvas.json";
import enCanvas from "./locales/en-US/canvas.json";
import zhApplicationPlatform from "./locales/zh-CN/application-platform.json";
import enApplicationPlatform from "./locales/en-US/application-platform.json";
import zhTaskCenter from "./locales/zh-CN/task-center.json";
import enTaskCenter from "./locales/en-US/task-center.json";
import zhAssetLibrary from "./locales/zh-CN/asset-library.json";
import enAssetLibrary from "./locales/en-US/asset-library.json";
import zhAIChat from "./locales/zh-CN/ai-chat.json";
import enAIChat from "./locales/en-US/ai-chat.json";
import zhUserModel from "./locales/zh-CN/user-model.json";
import enUserModel from "./locales/en-US/user-model.json";
import zhNotificationCenter from "./locales/zh-CN/notification-center.json";
import enNotificationCenter from "./locales/en-US/notification-center.json";
import zhIdentity from "./locales/zh-CN/identity.json";
import enIdentity from "./locales/en-US/identity.json";
import zhPlatformManagement from "./locales/zh-CN/platform-management.json";
import enPlatformManagement from "./locales/en-US/platform-management.json";
import zhGitLab from "./locales/zh-CN/gitlab.json";
import enGitLab from "./locales/en-US/gitlab.json";
import zhAgent from "./locales/zh-CN/agent.json";
import enAgent from "./locales/en-US/agent.json";
import zhAppStudio from "./locales/zh-CN/appstudio.json";
import enAppStudio from "./locales/en-US/appstudio.json";
import zhInfrastructure from "./locales/zh-CN/infrastructure.json";
import enInfrastructure from "./locales/en-US/infrastructure.json";
import type { LanguagePreference, SupportedLocale, TranslationNamespace } from "./types";
import { isSupportedLocale } from "./types";

export const languageStorageKey = "omnimam-language";
const legacyLanguageStorageKey = "omnimam-ui-language";

const resources = {
  "zh-CN": { common: zhCommon, canvas: zhCanvas, "application-platform": zhApplicationPlatform, "task-center": zhTaskCenter, "asset-library": zhAssetLibrary, "ai-chat": zhAIChat, "user-model": zhUserModel, "notification-center": zhNotificationCenter, identity: zhIdentity, "platform-management": zhPlatformManagement, gitlab: zhGitLab, agent: zhAgent, appstudio: zhAppStudio, infrastructure: zhInfrastructure },
  "en-US": { common: enCommon, canvas: enCanvas, "application-platform": enApplicationPlatform, "task-center": enTaskCenter, "asset-library": enAssetLibrary, "ai-chat": enAIChat, "user-model": enUserModel, "notification-center": enNotificationCenter, identity: enIdentity, "platform-management": enPlatformManagement, gitlab: enGitLab, agent: enAgent, appstudio: enAppStudio, infrastructure: enInfrastructure }
} as const;

export function resolveBrowserLocale(language?: string | null): SupportedLocale {
  return language?.toLowerCase().startsWith("en") ? "en-US" : "zh-CN";
}

export function detectBrowserLocale(): SupportedLocale {
  if (typeof navigator === "undefined") return "zh-CN";
  return resolveBrowserLocale(navigator.languages?.[0] || navigator.language);
}

function readPreference(): LanguagePreference {
  if (typeof window === "undefined") return "system";
  const stored = window.localStorage.getItem(languageStorageKey);
  if (stored === "zh-CN" || stored === "en-US" || stored === "system") return stored;
  const legacy = window.localStorage.getItem(legacyLanguageStorageKey);
  if (legacy === "zh-CN" || legacy === "en-US" || legacy === "system") {
    window.localStorage.setItem(languageStorageKey, legacy);
    return legacy;
  }
  return "system";
}

const initialPreference = readPreference();
const initialLocale = initialPreference === "system" ? detectBrowserLocale() : initialPreference;

export const i18nReady = i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    resources,
    lng: initialLocale,
    fallbackLng: "zh-CN",
    supportedLngs: ["zh-CN", "en-US"],
    defaultNS: "common",
    ns: ["common", "canvas", "application-platform", "task-center", "asset-library", "ai-chat", "user-model", "notification-center", "identity", "platform-management", "gitlab", "agent", "appstudio", "infrastructure"],
    initAsync: false,
    interpolation: { escapeValue: false },
    detection: { order: ["navigator"], caches: [] }
  });

export { i18n };
export { supportedLocales, isSupportedLocale } from "./types";
export type { LanguagePreference, SupportedLocale, TranslationNamespace } from "./types";

export function translate(key: string, options?: Record<string, unknown>, namespace: TranslationNamespace = "common") {
  return i18n.t(key, { ns: namespace, ...options });
}

export function getLanguagePreference(): LanguagePreference {
  return readPreference();
}

export function getActiveLocale(): SupportedLocale {
  return isSupportedLocale(i18n.resolvedLanguage) ? i18n.resolvedLanguage : "zh-CN";
}

export async function setLanguagePreference(preference: LanguagePreference) {
  if (typeof window !== "undefined") window.localStorage.setItem(languageStorageKey, preference);
  await i18n.changeLanguage(preference === "system" ? detectBrowserLocale() : preference);
  if (typeof document !== "undefined") document.documentElement.lang = getActiveLocale();
}

export function syncDocumentLanguage() {
  if (typeof document !== "undefined") document.documentElement.lang = getActiveLocale();
}

i18n.on("languageChanged", syncDocumentLanguage);
syncDocumentLanguage();

export function formatDateTime(value: string | number | Date | null | undefined, locale = getActiveLocale()) {
  if (value === null || value === undefined || value === "") return "-";
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function formatNumber(value: number | null | undefined, locale = getActiveLocale()) {
  return value === null || value === undefined ? "-" : new Intl.NumberFormat(locale).format(value);
}

export function getStatusLabel(value: string | boolean | null | undefined) {
  const raw = typeof value === "boolean" ? (value ? "enabled" : "disabled") : String(value ?? "unknown");
  const key = `status.${raw.toLowerCase()}`;
  return i18n.exists(key, { ns: "common" }) ? translate(key) : raw;
}

function getNamespacedEnumLabel(namespace: TranslationNamespace, group: string, value: string | null | undefined) {
  const raw = String(value ?? "unknown");
  const key = `${group}.${raw.toLowerCase()}`;
  return i18n.exists(key, { ns: namespace }) ? translate(key, undefined, namespace) : raw;
}

export function getAssetMediaTypeLabel(value: string | null | undefined) {
  return getNamespacedEnumLabel("asset-library", "mediaTypes", value);
}

export function getAssetSourceTypeLabel(value: string | null | undefined) {
  return getNamespacedEnumLabel("asset-library", "sourceTypes", value);
}

export function getAssetVersionSourceTypeLabel(value: string | null | undefined) {
  return getNamespacedEnumLabel("asset-library", "versionSourceTypes", value);
}

export function getArtifactProducerTypeLabel(value: string | null | undefined) {
  return getNamespacedEnumLabel("asset-library", "producerTypes", value);
}

export function getAssetRepresentationTypeLabel(value: string | null | undefined) {
  return getNamespacedEnumLabel("asset-library", "representationTypes", value);
}

interface ErrorLike {
  message?: string;
  detail?: string;
  code?: string | number;
  status?: number;
  messages?: Record<string, unknown>;
}

export function getLocalizedErrorMessage(error: unknown, fallbackKey = "errors.requestFailed") {
  const value = error as ErrorLike | null;
  if (value && typeof value === "object") {
    const messages = value.messages;
    const locale = getActiveLocale();
    const messageKeys = locale === "zh-CN" ? ["zh-CN", "cn", "zh"] : ["en-US", "en"];
    const localized = messageKeys.map((key) => messages?.[key]).find((message): message is string => typeof message === "string" && Boolean(message.trim()));
    if (localized) return localized;
    if (value.detail) return value.detail;
    if (value.message) return value.message;
    if (value.code !== undefined) return String(value.code);
  }
  return translate(fallbackKey);
}

interface TaskDisplayIdentity {
  name?: string | null;
  nameI18n?: Record<string, unknown> | null;
}

export function getTaskDisplayName(identity: TaskDisplayIdentity) {
  const localized = identity.nameI18n?.[getActiveLocale()];
  return typeof localized === "string" && localized.trim() ? localized : identity.name || "-";
}
