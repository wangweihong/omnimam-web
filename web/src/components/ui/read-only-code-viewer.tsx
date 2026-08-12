import CodeMirror from "@uiw/react-codemirror";
import { css } from "@codemirror/lang-css";
import { html } from "@codemirror/lang-html";
import { javascript } from "@codemirror/lang-javascript";
import { json } from "@codemirror/lang-json";
import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import { useEffect, useMemo, useState } from "react";

import { useTheme } from "@/components/theme-provider";
import { cn } from "@/lib/utils";
import styles from "./read-only-code-viewer.module.css";

export function ReadOnlyCodeViewer({
  value,
  language = "json",
  className,
  label,
  height,
}: {
  value: unknown;
  language?: CodeViewerLanguage;
  className?: string;
  label: string;
  height?: string;
}) {
  const { theme } = useTheme();
  const [systemDark, setSystemDark] = useState(() => window.matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    if (theme !== "system") return undefined;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const updateSystemTheme = () => setSystemDark(media.matches);
    updateSystemTheme();
    media.addEventListener("change", updateSystemTheme);
    return () => media.removeEventListener("change", updateSystemTheme);
  }, [theme]);
  const resolvedTheme = theme === "system"
    ? (systemDark ? "dark" : "light")
    : theme;
  const text = typeof value === "string" ? value : JSON.stringify(value ?? {}, null, 2);
  const extensions = useMemo(() => languageExtension(language), [language]);
  return (
    <div className={cn(styles.root, className)} data-theme={resolvedTheme} aria-label={label}>
      <CodeMirror
        value={text}
        extensions={extensions}
        height={height}
        theme={resolvedTheme}
        readOnly
        editable={false}
        basicSetup={{
          lineNumbers: true,
          foldGutter: language !== "text",
          highlightActiveLine: false,
          highlightActiveLineGutter: false,
          autocompletion: false,
          bracketMatching: language !== "text",
        }}
      />
    </div>
  );
}

export type CodeViewerLanguage = "css" | "html" | "javascript" | "json" | "jsx" | "markdown" | "text" | "tsx" | "typescript";

function languageExtension(language: CodeViewerLanguage) {
  if (language === "css") return [css()];
  if (language === "html") return [html()];
  if (language === "javascript") return [javascript()];
  if (language === "jsx") return [javascript({ jsx: true })];
  if (language === "typescript") return [javascript({ typescript: true })];
  if (language === "tsx") return [javascript({ jsx: true, typescript: true })];
  if (language === "json") return [json()];
  if (language === "markdown") return [markdown({ base: markdownLanguage })];
  return [];
}
