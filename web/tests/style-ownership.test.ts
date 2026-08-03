import { readFileSync, readdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"
import { checkBuiltCss, checkSourceClassNames } from "../scripts/check-list-table-contract.mjs"

const stylesRoot = join(dirname(fileURLToPath(import.meta.url)), "../src/styles")
const legacyBudgets = {
  "components.css": 6300,
  "ai-chat.css": 699,
} as const

describe("style ownership", () => {
  it("registers the global Cascade Layer order before page modules", () => {
    const mainEntry = readFileSync(join(stylesRoot, "../main.tsx"), "utf8")

    expect(mainEntry.trimStart().startsWith('import "./styles/index.css";')).toBe(true)
  })

  it("keeps migrated shadcn business differences out of global CSS", () => {
    const targetSlot =
      /\[data-slot=["'](?:button|card(?:-[^"']+)?|input|textarea|select-trigger|dialog(?:-[^"']+)?|dropdown-menu(?:-[^"']+)?|tooltip(?:-[^"']+)?)["']\]/

    for (const file of readCssFiles(stylesRoot)) {
      expect(readFileSync(file, "utf8"), file).not.toMatch(targetSlot)
    }
  })

  it("prevents the committed Legacy and important budgets from growing", () => {
    for (const [file, budget] of Object.entries(legacyBudgets)) {
      const css = readFileSync(join(stylesRoot, "legacy", file), "utf8")
      expect(lineCount(css), file).toBeLessThanOrEqual(budget)
    }

    const importantCount = readCssFiles(stylesRoot)
      .map((file) => readFileSync(file, "utf8").match(/!important/g)?.length ?? 0)
      .reduce((total, count) => total + count, 0)
    expect(importantCount).toBeLessThanOrEqual(32)
  })

  it("keeps migrated shared EmptyState selectors out of Legacy", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")

    expect(legacy).not.toMatch(/\.task-empty-row\b/)
    expect(legacy).not.toMatch(/\.task-loading-row\b/)
    expect(legacy).not.toMatch(/\.empty-state\.compact\b/)
    expect(legacy).not.toMatch(/\.error-box\b/)
    expect(legacy).not.toMatch(/\.status(?=[.{,:\s])/)
    expect(legacy).not.toMatch(/\.status-pill\b/)
    expect(legacy).not.toMatch(/\.asset-browser-item\b/)
    expect(legacy).not.toMatch(/\.asset-tile-preview\b/)
    expect(legacy).not.toMatch(/\.asset-media-hover-card\b/)
    expect(legacy).not.toMatch(/\.asset-browser-virtual\b/)
    expect(legacy).not.toMatch(/\.asset-virtual-(?:spacer|row)\b/)
    expect(legacy).not.toMatch(/\.asset-(?:browser-footer|load-retry|list-header|sort-button|sort-indicator|list-columns|selection-marquee)\b/)
    expect(legacy).not.toMatch(/\.collection-(?:asset-list-columns|grid-sort-header|grid-select-all)\b/)
  })

  it("keeps the error toast surface theme-aware", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")

    expect(legacy).toMatch(/\.app-toast\.error\s*\{[^}]*border-color:\s*var\(--color-destructive-border\)/s)
    expect(legacy).toMatch(/\.app-toast\.error\s*\{[^}]*background:\s*var\(--color-destructive-soft\)/s)
  })

  it("uses project-owned class names for the shared legacy list contract", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")

    expect(legacy).toMatch(/\.omni-table\s*\{/)
    expect(legacy).toMatch(/\.omni-table-row\s*\{/)
    expect(legacy).not.toMatch(/\.table\s*\{/)
    expect(legacy).not.toMatch(/\.table-row(?=[.{,:\s])/)
  })

  it("accepts project-owned list classes and grid rows", () => {
    expect(() => checkSourceClassNames([
      { path: "List.tsx", source: '<div className="omni-table"><div className="omni-table-row" /></div>' },
    ])).not.toThrow()
    expect(() => checkBuiltCss([
      { path: "app.css", source: ".omni-table{width:100%}.table-head,.omni-table-row{display:grid}" },
    ])).not.toThrow()
  })

  it("rejects collision-prone source classes", () => {
    expect(() => checkSourceClassNames([
      { path: "List.tsx", source: '<div className={`table ${active ? "table-row" : ""}`} />' },
    ])).toThrow(/collision-prone class/)
  })

  it("rejects native table display values in built CSS", () => {
    expect(() => checkBuiltCss([
      { path: "app.css", source: ".omni-table{display:table}.omni-table-row{display:table-row}" },
    ])).toThrow(/native table display/)
  })

  it("keeps migrated Asset editor workspace selectors out of Legacy", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")

    expect(legacy).not.toMatch(/\.asset-editor-(?:workspace|topbar|primary-actions|history-actions|meta|toolrail|tool-category|canvas|image|video|document|audio|media-empty|unavailable-note|subtools|subtool-button)\b/)
  })

  it("keeps migrated Providers selectors out of global styles", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")
    const layout = readFileSync(join(stylesRoot, "layout", "index.css"), "utf8")
    const migratedProvidersSelectors = /\.(?:provider-(?:list-panel|search|section-title|context-menu|remark-(?:backdrop|dialog|textarea|actions)|detail-head|model-head|add-avatar)|add-provider-button|model-(?:list|row|row-actions|delete-button|type-icon|type-icons|type-picker|health-icon|type-muted|stream-toggle)|capability-list|default-model-(?:list|card|title|control)|settings-(?:layout|nav)|inline-input|toggle)(?=[.{,\s:>])/

    expect(legacy).not.toMatch(migratedProvidersSelectors)
    expect(layout).not.toMatch(migratedProvidersSelectors)
    expect(legacy).not.toMatch(/\.list(?=[.{,\s:>])|\.list-row\b/)
  })

  it("keeps migrated Applications selectors out of Legacy", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")

    expect(legacy).not.toMatch(/\.application-platform-app-row\b/)
    expect(legacy).not.toMatch(/\.application-run-row\b/)
    expect(legacy).not.toMatch(/\.application-detail-grid\b/)
  })

  it("keeps migrated Canvas editor selectors out of Legacy", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "components.css"), "utf8")
    const vendor = readFileSync(join(stylesRoot, "vendor.css"), "utf8")
    const componentRoot = join(stylesRoot, "../components/ui")
    const nodeSource = readFileSync(join(componentRoot, "workflow-canvas.tsx"), "utf8")
    const nodeStyles = readFileSync(join(componentRoot, "workflow-canvas.module.css"), "utf8")

    expect(legacy).not.toMatch(/\.workflow-(?:canvas-(?:page|stage|conflict|error|empty-state|loading)|studio-|node-card|node-kind-icon|node-port-row|node-config-summary|node-empty|node-preview|inspector-(?:tabs|content|title|section|actions)|palette-|panel-head|drawer-|port-detail|output-item|active-run|validation-list|connection-error)\b/)
    expect(legacy).not.toMatch(/\.shell-canvas\b/)
    expect(vendor).toMatch(/\.omnimam-canvas-flow\b/)
    expect(vendor).toMatch(/\.omnimam-canvas-edge\.selected\b/)
    expect(nodeSource).toMatch(/data-status=/)
    expect(nodeSource).toMatch(/data-selected=/)
    expect(nodeStyles).toMatch(/\.nodeCard\[data-status=/)
    expect(nodeStyles).toMatch(/\.nodeCard\[data-selected=/)
  })

  it("keeps migrated AI Chat component selectors out of Legacy", () => {
    const legacy = readFileSync(join(stylesRoot, "legacy", "ai-chat.css"), "utf8")
    const aiChatSource = readFileSync(join(stylesRoot, "../pages/AIChat.tsx"), "utf8")
    const migratedSelectors = /\.s0-(?:chat-(?:page|shell|topbar)|topbar-|assistant-trigger|model-(?:trigger|dialog|list)|capability-(?:mini|filter)|topic-(?:title|list|row|rename|menu)|message-(?:flow|row|meta|edit|actions)|bubble|translation-|version|empty-chat|composer|input-wrap|attachment-|send|command-pill|tool|guide|slash-menu|history-)/

    expect(legacy).not.toMatch(migratedSelectors)
    expect(aiChatSource).toMatch(/data-status=\{message\.status\}/)
    expect(aiChatSource).toMatch(/data-has-attachments=/)
    expect(aiChatSource).toMatch(/<AttachmentPreview\b/)
    expect(aiChatSource).toMatch(/<ModelSelector\b/)
    expect(aiChatSource).toMatch(/<ChatSidebar\b/)
  })
})

function readCssFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return readCssFiles(path)
    return entry.isFile() && entry.name.endsWith(".css") ? [path] : []
  })
}

function lineCount(source: string): number {
  return source.split("\n").length - 1
}
