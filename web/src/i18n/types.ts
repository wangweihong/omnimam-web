export const supportedLocales = ["zh-CN", "en-US"] as const;

export type SupportedLocale = (typeof supportedLocales)[number];
export type LanguagePreference = "system" | SupportedLocale;
export type TranslationNamespace =
  | "common"
  | "application-platform"
  | "task-center"
  | "asset-library"
  | "ai-chat"
  | "canvas"
  | "user-model"
  | "notification-center"
  | "identity"
  | "platform-management"
  | "gitlab"
  | "agent"
  | "appstudio"
  | "infrastructure";

export function isSupportedLocale(value: string | undefined): value is SupportedLocale {
  return value === "zh-CN" || value === "en-US";
}
