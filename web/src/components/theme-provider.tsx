import { createContext, type ReactNode, useContext, useEffect, useMemo, useState } from "react";

export type Theme = "light" | "dark" | "system";

interface ThemeProviderProps {
  children: ReactNode;
  defaultTheme?: Theme;
  storageKey?: string;
  legacyStorageKey?: string;
}

interface ThemeProviderValue {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeProviderValue | undefined>(undefined);

export function ThemeProvider({
  children,
  defaultTheme = "light",
  storageKey = "omnimam-theme",
  legacyStorageKey = "omnimam-ui-theme"
}: ThemeProviderProps) {
  const [theme, setThemeState] = useState<Theme>(() => readStoredTheme(storageKey, legacyStorageKey) ?? defaultTheme);

  useEffect(() => {
    const root = window.document.documentElement;
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    function applyTheme() {
      const resolvedTheme = theme === "system" ? (media.matches ? "dark" : "light") : theme;
      root.classList.remove("light", "dark");
      root.classList.add(resolvedTheme);
      root.dataset.theme = resolvedTheme;
    }

    applyTheme();
    if (theme !== "system") return undefined;

    media.addEventListener("change", applyTheme);
    return () => media.removeEventListener("change", applyTheme);
  }, [theme]);

  const value = useMemo<ThemeProviderValue>(() => ({
    theme,
    setTheme(nextTheme) {
      window.localStorage.setItem(storageKey, nextTheme);
      setThemeState(nextTheme);
    }
  }), [storageKey, theme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return context;
}

function readStoredTheme(storageKey: string, legacyStorageKey?: string): Theme | null {
  const storedTheme = window.localStorage.getItem(storageKey);
  if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") return storedTheme;
  if (!legacyStorageKey) return null;
  const legacyTheme = window.localStorage.getItem(legacyStorageKey);
  if (legacyTheme === "light" || legacyTheme === "dark" || legacyTheme === "system") {
    window.localStorage.setItem(storageKey, legacyTheme);
    return legacyTheme;
  }
  return null;
}
