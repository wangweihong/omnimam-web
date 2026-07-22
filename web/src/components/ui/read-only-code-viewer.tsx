import CodeMirror from "@uiw/react-codemirror";
import { json } from "@codemirror/lang-json";

import { cn } from "@/lib/utils";

export function ReadOnlyCodeViewer({
  value,
  language = "json",
  className,
  label,
}: {
  value: unknown;
  language?: "json" | "text";
  className?: string;
  label: string;
}) {
  const text = typeof value === "string" ? value : JSON.stringify(value ?? {}, null, 2);
  return (
    <div className={cn("read-only-code-viewer", className)} aria-label={label}>
      <CodeMirror
        value={text}
        extensions={language === "json" ? [json()] : []}
        readOnly
        editable={false}
        basicSetup={{
          lineNumbers: true,
          foldGutter: language === "json",
          highlightActiveLine: false,
          highlightActiveLineGutter: false,
          autocompletion: false,
          bracketMatching: language === "json",
        }}
      />
    </div>
  );
}
