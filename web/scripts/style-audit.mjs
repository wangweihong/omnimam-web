#!/usr/bin/env node

import { readFile, readdir } from "node:fs/promises";
import { dirname, extname, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import valueParser from "postcss-value-parser";
import ts from "typescript";

const scriptPath = fileURLToPath(import.meta.url);
const defaultRoot = resolve(dirname(scriptPath), "..");
const defaultBaseline = resolve(dirname(scriptPath), "style-audit-baseline.json");
const categoryOrder = ["legacy", "vendor", "fonts", "tokens", "base", "business"];
const excludedDirectories = new Set([
  ".git",
  ".turbo",
  ".vite",
  "build",
  "coverage",
  "dist",
  "generated",
  "node_modules",
]);
const generatedFilename = /(?:^|[._-])(?:generated|gen)(?:[._-]|$)/i;
const generatedHeader = /(?:@generated|code generated|do not edit)/i;
const semanticFont = /^var\(--font-(?:ui|content|code)\)$/;
const cssWideValue = /^(?:inherit|initial|revert|revert-layer|unset)$/;
const supportedExtensions = new Set([".css", ".jsx", ".tsx"]);

export async function auditProject(projectRoot = defaultRoot) {
  const root = resolve(projectRoot);
  const sourceFiles = await collectSourceFiles(root);
  const cssFiles = sourceFiles.filter((file) => file.extension === ".css");
  const jsxFiles = sourceFiles.filter((file) => file.extension === ".jsx" || file.extension === ".tsx");
  const categories = Object.fromEntries(categoryOrder.map((category) => [category, createMetrics()]));
  const fontFaceFiles = new Map();
  const fontResourceUrlFiles = new Map();

  for (const file of cssFiles) {
    const category = classifyCss(file.relativePath);
    const metrics = categories[category];
    metrics.cssFiles += 1;
    metrics.cssLines += countLines(file.source);

    let rootNode;
    try {
      rootNode = postcss.parse(file.source, { from: file.relativePath });
    } catch (error) {
      throw new Error(`Cannot parse ${file.relativePath}: ${error.message}`, { cause: error });
    }

    rootNode.walkAtRules(/^font-face$/i, () => {
      metrics.fontFaceCount += 1;
      incrementFileCount(fontFaceFiles, file.relativePath);
    });

    rootNode.walkDecls((declaration) => {
      const property = declaration.prop.toLowerCase();
      const value = declaration.value.trim();
      const parsedValue = valueParser(value);
      const valueCounts = inspectValue(parsedValue.nodes);
      const fontNames = countConcreteFontNames(literalValueText(parsedValue.nodes));

      if (declaration.important) metrics.important += 1;
      metrics.hexColors += valueCounts.hexColors;
      for (const functionName of ["rgb", "rgba", "hsl", "hsla"]) {
        metrics.colorFunctions[functionName] += valueCounts.colorFunctions[functionName];
      }
      for (const [name, count] of Object.entries(fontNames)) metrics.fontNames[name] += count;

      if (isRadiusProperty(property) && isHardcodedVisualValue(value, "--radius-")) {
        metrics.hardcodedBorderRadius += 1;
      }
      if (property === "box-shadow" && isHardcodedVisualValue(value, "--shadow-", true)) {
        metrics.hardcodedBoxShadow += 1;
      }
      if (property === "font-size") metrics.fontSizeDeclarations += 1;
      if (property === "line-height") metrics.lineHeightDeclarations += 1;

      if (property === "font-family") {
        const normalizedValue = value.replace(/\s+/g, " ");
        const isSemantic = semanticFont.test(normalizedValue);
        const isInherited = cssWideValue.test(normalizedValue);
        if (!isSemantic && !isInherited) metrics.hardcodedFontFamily += 1;
        if (category === "business" && !isSemantic && !isInherited) {
          metrics.nonSemanticFontFamily += 1;
        }
      }

      if (isInsideFontFace(declaration)) {
        const urlCount = countFunctions(parsedValue.nodes, "url");
        metrics.fontResourceUrlCount += urlCount;
        if (urlCount > 0) incrementFileCount(fontResourceUrlFiles, file.relativePath, urlCount);
      }
    });

    rootNode.walkRules((rule) => {
      try {
        selectorParser((selectors) => {
          selectors.each((selector) => {
            if (countCompounds(selector) > 2) metrics.deepSelectors += 1;
            if (!file.relativePath.endsWith(".module.css")) {
              selector.walkAttributes((attribute) => {
                if (attribute.attribute?.toLowerCase() === "data-slot") metrics.globalDataSlot += 1;
              });
            }
          });
        }).processSync(rule.selector);
      } catch (error) {
        throw new Error(`Cannot parse selector in ${file.relativePath}: ${rule.selector}`, { cause: error });
      }
    });
  }

  const inlineStyleFiles = [];
  let inlineStyles = 0;
  for (const file of jsxFiles) {
    const count = countInlineStyles(file.source, file.extension);
    inlineStyles += count;
    if (count > 0) inlineStyleFiles.push({ file: file.relativePath, count });
  }

  for (const metrics of Object.values(categories)) updateDerivedMetrics(metrics);
  const summary = summarize(categories);
  summary.legacyCssLines = categories.legacy.cssLines;
  summary.inlineStyles = inlineStyles;
  summary.jsxFiles = jsxFiles.length;
  summary.businessFontNames = { ...categories.business.fontNames };
  summary.nonSemanticBusinessFontFamily = categories.business.nonSemanticFontFamily;

  return {
    schemaVersion: 1,
    root: ".",
    exclusions: ["node_modules", "dist", "build", "coverage", "generated files"],
    definitions: {
      categories: {
        legacy: "src/styles/legacy/**",
        vendor: "src/styles/vendor.css and *.vendor.css",
        fonts: "src/styles/fonts.css",
        tokens: "src/styles/tokens.css and src/styles/theme.css",
        base: "src/styles/base.css and src/styles/index.css",
        business: "all other authored CSS",
      },
      deepSelector: "one selector containing more than two compound levels",
      globalDataSlot: "[data-slot] occurrences in non-CSS-Module selectors",
      inlineStyle: "explicit JSX/TSX style attributes; informational only",
      nonSemanticFontFamily: "business font-family declarations not using --font-ui, --font-content, or --font-code",
    },
    summary,
    categories,
    fontFaceFiles: mapToFileCounts(fontFaceFiles),
    fontResourceUrlFiles: mapToFileCounts(fontResourceUrlFiles),
    inlineStyleFiles,
  };
}

export async function compareWithBaseline(report, baselinePath = defaultBaseline) {
  const absoluteBaseline = resolve(baselinePath);
  const baseline = JSON.parse(await readFile(absoluteBaseline, "utf8"));
  if (baseline.schemaVersion !== 1 || !baseline.budgets || typeof baseline.budgets !== "object") {
    throw new Error(`Invalid style audit baseline: ${absoluteBaseline}`);
  }

  const increases = [];
  for (const [metric, budget] of Object.entries(baseline.budgets)) {
    const current = readMetric(report, metric);
    if (typeof budget !== "number" || typeof current !== "number") {
      throw new Error(`Baseline metric must resolve to a number: ${metric}`);
    }
    if (current > budget) increases.push({ metric, baseline: budget, current, increase: current - budget });
  }

  return {
    baseline: relative(defaultRoot, absoluteBaseline).split(sep).join("/"),
    passed: increases.length === 0,
    increases,
  };
}

function createMetrics() {
  return {
    cssFiles: 0,
    cssLines: 0,
    important: 0,
    hexColors: 0,
    colorFunctions: { rgb: 0, rgba: 0, hsl: 0, hsla: 0, total: 0 },
    hardcodedBorderRadius: 0,
    hardcodedBoxShadow: 0,
    deepSelectors: 0,
    globalDataSlot: 0,
    hardcodedFontFamily: 0,
    nonSemanticFontFamily: 0,
    fontNames: {
      inter: 0,
      notoSansSC: 0,
      arial: 0,
      helvetica: 0,
      pingFangSC: 0,
      microsoftYaHei: 0,
      fallbackTotal: 0,
    },
    fontFaceCount: 0,
    fontResourceUrlCount: 0,
    fontSizeDeclarations: 0,
    lineHeightDeclarations: 0,
  };
}

function summarize(categories) {
  const summary = createMetrics();
  for (const metrics of Object.values(categories)) addMetrics(summary, metrics);
  return summary;
}

function addMetrics(target, source) {
  for (const key of [
    "cssFiles",
    "cssLines",
    "important",
    "hexColors",
    "hardcodedBorderRadius",
    "hardcodedBoxShadow",
    "deepSelectors",
    "globalDataSlot",
    "hardcodedFontFamily",
    "nonSemanticFontFamily",
    "fontFaceCount",
    "fontResourceUrlCount",
    "fontSizeDeclarations",
    "lineHeightDeclarations",
  ]) target[key] += source[key];
  for (const key of ["rgb", "rgba", "hsl", "hsla"]) target.colorFunctions[key] += source.colorFunctions[key];
  for (const key of Object.keys(target.fontNames)) target.fontNames[key] += source.fontNames[key];
  updateDerivedMetrics(target);
}

function updateDerivedMetrics(metrics) {
  metrics.colorFunctions.total = ["rgb", "rgba", "hsl", "hsla"]
    .reduce((total, key) => total + metrics.colorFunctions[key], 0);
}

async function collectSourceFiles(root) {
  const files = [];

  async function visit(directory) {
    const entries = (await readdir(directory, { withFileTypes: true }))
      .sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) {
        if (!excludedDirectories.has(entry.name)) await visit(resolve(directory, entry.name));
        continue;
      }
      if (!entry.isFile()) continue;
      const extension = extname(entry.name).toLowerCase();
      if (!supportedExtensions.has(extension)) continue;
      if (generatedFilename.test(entry.name)) continue;

      const absolutePath = resolve(directory, entry.name);
      const source = await readFile(absolutePath, "utf8");
      if (generatedHeader.test(source.slice(0, 512))) continue;
      files.push({
        absolutePath,
        extension,
        relativePath: relative(root, absolutePath).split(sep).join("/"),
        source,
      });
    }
  }

  await visit(root);
  return files;
}

function classifyCss(path) {
  if (path.startsWith("src/styles/legacy/")) return "legacy";
  if (path === "src/styles/vendor.css" || path.endsWith(".vendor.css")) return "vendor";
  if (path === "src/styles/fonts.css") return "fonts";
  if (path === "src/styles/tokens.css" || path === "src/styles/theme.css") return "tokens";
  if (path === "src/styles/base.css" || path === "src/styles/index.css") return "base";
  return "business";
}

function countLines(source) {
  return source.match(/\n/g)?.length ?? 0;
}

function inspectValue(nodes) {
  const result = {
    hexColors: 0,
    colorFunctions: { rgb: 0, rgba: 0, hsl: 0, hsla: 0 },
  };

  for (const node of nodes) {
    if (node.type === "word" && /^#(?:[\da-f]{3}|[\da-f]{4}|[\da-f]{6}|[\da-f]{8})$/i.test(node.value)) {
      result.hexColors += 1;
    }
    if (node.type !== "function") continue;
    const name = node.value.toLowerCase();
    if (Object.hasOwn(result.colorFunctions, name)) result.colorFunctions[name] += 1;
    if (name !== "url") {
      const nested = inspectValue(node.nodes);
      result.hexColors += nested.hexColors;
      for (const colorName of Object.keys(result.colorFunctions)) {
        result.colorFunctions[colorName] += nested.colorFunctions[colorName];
      }
    }
  }

  return result;
}

function isRadiusProperty(property) {
  return property === "border-radius" || /^border-(?:start|end|top|bottom)-(?:start|end|left|right)-radius$/.test(property);
}

function isHardcodedVisualValue(value, tokenPrefix, allowNone = false) {
  const normalized = value.trim().toLowerCase();
  if (cssWideValue.test(normalized)) return false;
  if (allowNone && normalized === "none") return false;
  const escapedPrefix = tokenPrefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const semanticTokens = new RegExp(`var\\(\\s*${escapedPrefix}[\\w-]+\\s*\\)`, "gi");
  return normalized.replace(semanticTokens, "").replace(/[\s/,]+/g, "").length > 0;
}

function isInsideFontFace(node) {
  for (let parent = node.parent; parent; parent = parent.parent) {
    if (parent.type === "atrule" && parent.name.toLowerCase() === "font-face") return true;
  }
  return false;
}

function countFunctions(nodes, functionName) {
  let count = 0;
  for (const node of nodes) {
    if (node.type !== "function") continue;
    if (node.value.toLowerCase() === functionName) count += 1;
    count += countFunctions(node.nodes, functionName);
  }
  return count;
}

function literalValueText(nodes) {
  return nodes
    .map((node) => {
      if (node.type === "function") return " ";
      if (node.type === "div") return ` ${node.value} `;
      return node.value ?? " ";
    })
    .join(" ");
}

function countConcreteFontNames(value) {
  const counts = {
    inter: countMatches(value, /\bInter\b/gi),
    notoSansSC: countMatches(value, /\bNoto\s+Sans\s+SC\b/gi),
    arial: countMatches(value, /\bArial\b/gi),
    helvetica: countMatches(value, /\bHelvetica\b/gi),
    pingFangSC: countMatches(value, /\bPingFang\s+SC\b/gi),
    microsoftYaHei: countMatches(value, /\bMicrosoft\s+YaHei\b/gi),
    fallbackTotal: 0,
  };
  counts.fallbackTotal = counts.arial + counts.helvetica + counts.pingFangSC + counts.microsoftYaHei;
  return counts;
}

function countMatches(value, pattern) {
  return [...value.matchAll(pattern)].length;
}

function countCompounds(selector) {
  if (selector.nodes.length === 0) return 0;
  return selector.nodes.reduce((count, node) => count + (node.type === "combinator" ? 1 : 0), 1);
}

function countInlineStyles(source, extension) {
  const scriptKind = extension === ".jsx" ? ts.ScriptKind.JSX : ts.ScriptKind.TSX;
  const sourceFile = ts.createSourceFile(`audit${extension}`, source, ts.ScriptTarget.Latest, true, scriptKind);
  let count = 0;

  function visit(node) {
    if (ts.isJsxAttribute(node) && node.name.text === "style") count += 1;
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  return count;
}

function incrementFileCount(map, file, count = 1) {
  map.set(file, (map.get(file) ?? 0) + count);
}

function mapToFileCounts(map) {
  return [...map.entries()].sort(([left], [right]) => left.localeCompare(right))
    .map(([file, count]) => ({ file, count }));
}

function readMetric(report, metric) {
  return metric.split(".").reduce((value, key) => value?.[key], report);
}

function renderTerminal(report) {
  const rows = categoryOrder.map((category) => {
    const metrics = report.categories[category];
    return [
      category,
      metrics.cssFiles,
      metrics.cssLines,
      metrics.important,
      metrics.hexColors,
      metrics.colorFunctions.total,
      metrics.hardcodedBorderRadius,
      metrics.hardcodedBoxShadow,
      metrics.deepSelectors,
      metrics.globalDataSlot,
      metrics.hardcodedFontFamily,
    ];
  });
  const headers = ["category", "files", "lines", "!important", "hex", "color-fn", "radius", "shadow", "deep", "[data-slot]", "font-family"];
  const widths = headers.map((header, index) => Math.max(header.length, ...rows.map((row) => String(row[index]).length)));
  const formatRow = (row) => row.map((cell, index) => String(cell).padEnd(widths[index])).join("  ");
  const businessFonts = report.summary.businessFontNames;

  console.log("OmniMAM style audit");
  console.log(formatRow(headers));
  console.log(formatRow(widths.map((width) => "-".repeat(width))));
  for (const row of rows) console.log(formatRow(row));
  console.log("");
  console.log(`CSS: ${report.summary.cssFiles} files, ${report.summary.cssLines} lines`);
  console.log(`Legacy CSS: ${report.summary.legacyCssLines} lines`);
  console.log(`JSX/TSX inline style: ${report.summary.inlineStyles} across ${report.summary.jsxFiles} files scanned (informational)`);
  console.log(`Color functions: rgb=${report.summary.colorFunctions.rgb}, rgba=${report.summary.colorFunctions.rgba}, hsl=${report.summary.colorFunctions.hsl}, hsla=${report.summary.colorFunctions.hsla}`);
  console.log(`Business fonts: Inter=${businessFonts.inter}, Noto Sans SC=${businessFonts.notoSansSC}, Arial=${businessFonts.arial}, Helvetica=${businessFonts.helvetica}, PingFang SC=${businessFonts.pingFangSC}, Microsoft YaHei=${businessFonts.microsoftYaHei}`);
  console.log(`Non-semantic business font-family: ${report.summary.nonSemanticBusinessFontFamily}`);
  console.log(`@font-face: ${report.summary.fontFaceCount} in ${formatFileCounts(report.fontFaceFiles)}`);
  console.log(`Font resource URLs: ${report.summary.fontResourceUrlCount} in ${formatFileCounts(report.fontResourceUrlFiles)}`);
  console.log(`font-size declarations: ${report.summary.fontSizeDeclarations} (informational)`);
  console.log(`line-height declarations: ${report.summary.lineHeightDeclarations} (informational)`);

  if (report.baselineComparison) {
    if (report.baselineComparison.passed) {
      console.log(`Increase check: passed (${report.baselineComparison.baseline})`);
    } else {
      console.error(`Increase check: failed (${report.baselineComparison.baseline})`);
      for (const increase of report.baselineComparison.increases) {
        console.error(`  ${increase.metric}: ${increase.baseline} -> ${increase.current} (+${increase.increase})`);
      }
    }
  }
}

function formatFileCounts(files) {
  return files.length === 0 ? "no files" : files.map(({ file, count }) => `${file} (${count})`).join(", ");
}

function parseArguments(arguments_) {
  const options = {
    baseline: defaultBaseline,
    failOnIncrease: false,
    json: false,
    root: defaultRoot,
  };

  for (let index = 0; index < arguments_.length; index += 1) {
    const argument = arguments_[index];
    if (argument === "--json") options.json = true;
    else if (argument === "--fail-on-increase") options.failOnIncrease = true;
    else if (argument === "--root") options.root = requireArgument(arguments_, ++index, argument);
    else if (argument === "--baseline") options.baseline = requireArgument(arguments_, ++index, argument);
    else if (argument === "--help" || argument === "-h") options.help = true;
    else throw new Error(`Unknown argument: ${argument}`);
  }

  return options;
}

function requireArgument(arguments_, index, flag) {
  const value = arguments_[index];
  if (!value || value.startsWith("--")) throw new Error(`${flag} requires a value`);
  return value;
}

function printHelp() {
  console.log(`Usage: node scripts/style-audit.mjs [options]

Options:
  --json                 Print machine-readable JSON
  --fail-on-increase     Compare guarded metrics with the committed baseline
  --baseline <path>      Use a different baseline file
  --root <path>          Audit a different project root
  -h, --help             Show this help`);
}

async function main() {
  const options = parseArguments(process.argv.slice(2));
  if (options.help) {
    printHelp();
    return;
  }

  const report = await auditProject(options.root);
  if (options.failOnIncrease) {
    report.baselineComparison = await compareWithBaseline(report, options.baseline);
  }

  if (options.json) console.log(JSON.stringify(report, null, 2));
  else renderTerminal(report);
  if (report.baselineComparison && !report.baselineComparison.passed) process.exitCode = 1;
}

if (resolve(process.argv[1] ?? "") === scriptPath) {
  main().catch((error) => {
    console.error(`Style audit failed: ${error.message}`);
    process.exitCode = 1;
  });
}
