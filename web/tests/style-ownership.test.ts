import { readFileSync, readdirSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { describe, expect, it } from "vitest"

const stylesRoot = join(dirname(fileURLToPath(import.meta.url)), "../src/styles")
const legacyBudgets = {
  "components.css": 8464,
  "ai-chat.css": 1496,
} as const

describe("style ownership", () => {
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
