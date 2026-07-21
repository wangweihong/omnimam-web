import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { getActiveLocale, getLanguagePreference, i18n, setLanguagePreference, type LanguagePreference, type SupportedLocale } from ".";

interface LanguageContextValue {
  locale: SupportedLocale;
  preference: LanguagePreference;
  setPreference: (preference: LanguagePreference) => Promise<void>;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [locale, setLocale] = useState<SupportedLocale>(getActiveLocale());
  const [preference, setPreferenceState] = useState<LanguagePreference>(getLanguagePreference());

  useEffect(() => {
    const onLanguageChanged = () => setLocale(getActiveLocale());
    const onSystemLanguageChanged = () => {
      if (preference === "system") void setLanguagePreference("system");
    };
    i18n.on("languageChanged", onLanguageChanged);
    window.addEventListener("languagechange", onSystemLanguageChanged);
    return () => {
      i18n.off("languageChanged", onLanguageChanged);
      window.removeEventListener("languagechange", onSystemLanguageChanged);
    };
  }, [preference]);

  const value = useMemo<LanguageContextValue>(() => ({
    locale,
    preference,
    setPreference: async (next) => {
      setPreferenceState(next);
      await setLanguagePreference(next);
    }
  }), [locale, preference]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const value = useContext(LanguageContext);
  if (!value) throw new Error("useLanguage must be used within LanguageProvider");
  return value;
}
