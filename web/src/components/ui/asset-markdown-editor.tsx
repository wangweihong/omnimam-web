import { markdown, markdownLanguage } from "@codemirror/lang-markdown";
import CodeMirror from "@uiw/react-codemirror";
import { useMemo } from "react";

interface AssetMarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
}

export function AssetMarkdownEditor({ value, onChange }: AssetMarkdownEditorProps) {
  const extensions = useMemo(() => [markdown({ base: markdownLanguage })], []);

  return (
    <CodeMirror
      value={value}
      extensions={extensions}
      onChange={onChange}
      height="100%"
      basicSetup={{
        lineNumbers: true,
        foldGutter: true,
        highlightActiveLine: true,
        highlightActiveLineGutter: true,
        autocompletion: false,
        bracketMatching: true,
      }}
    />
  );
}
