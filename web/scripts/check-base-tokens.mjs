import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const stylesRoot = join(webRoot, "src/styles");
const tokensPath = join(stylesRoot, "tokens.css");
const themePath = join(stylesRoot, "theme.css");
const tokensCss = readFileSync(tokensPath, "utf8");
const themeCss = readFileSync(themePath, "utf8");
const tokenDefinitions = collectDefinitions(tokensCss);

const canonical = {
  "--space-0": "0",
  "--space-0-5": "2px",
  "--space-1": "4px",
  "--space-2": "8px",
  "--space-3": "12px",
  "--space-4": "16px",
  "--space-5": "20px",
  "--space-6": "24px",
  "--space-8": "32px",
  "--space-10": "40px",
  "--space-12": "48px",
  "--space-16": "64px",
  "--font-size-xs": "11px",
  "--font-size-sm": "12px",
  "--font-size-base": "13px",
  "--font-size-md": "14px",
  "--font-size-lg": "16px",
  "--font-size-xl": "18px",
  "--font-size-2xl": "22px",
  "--font-size-3xl": "26px",
  "--font-weight-normal": "400",
  "--font-weight-medium": "500",
  "--font-weight-semibold": "600",
  "--font-weight-bold": "700",
  "--line-height-none": "1",
  "--line-height-tight": "1.25",
  "--line-height-snug": "1.375",
  "--line-height-normal": "1.5",
  "--line-height-relaxed": "1.625",
  "--line-height-loose": "2",
  "--radius-2xs": "2px",
  "--radius-xs": "4px",
  "--radius-sm": "6px",
  "--radius-md": "8px",
  "--radius-lg": "10px",
  "--radius-xl": "14px",
  "--radius-full": "999px",
  "--shadow-xs": "0 1px 2px color-mix(in oklab, var(--ui-shadow-color) 8%, transparent)",
  "--shadow-sm": "0 1px 3px color-mix(in oklab, var(--ui-shadow-color) 10%, transparent)",
  "--shadow-md": "0 8px 24px color-mix(in oklab, var(--ui-shadow-color) 12%, transparent)",
  "--shadow-lg": "0 18px 48px color-mix(in oklab, var(--ui-shadow-color) 16%, transparent)",
  "--color-neutral-0": "oklch(1 0 0)",
  "--color-neutral-50": "oklch(0.985 0 0)",
  "--color-neutral-100": "oklch(0.97 0 0)",
  "--color-neutral-200": "oklch(0.922 0 0)",
  "--color-neutral-300": "oklch(0.87 0 0)",
  "--color-neutral-400": "oklch(0.708 0 0)",
  "--color-neutral-500": "oklch(0.556 0 0)",
  "--color-neutral-600": "oklch(0.439 0 0)",
  "--color-neutral-700": "oklch(0.371 0 0)",
  "--color-neutral-800": "oklch(0.269 0 0)",
  "--color-neutral-900": "oklch(0.205 0 0)",
  "--color-neutral-950": "oklch(0.145 0 0)",
  "--color-neutral-1000": "oklch(0 0 0)",
  "--color-neutral-alpha-12": "oklch(1 0 0 / 12%)",
  "--color-neutral-alpha-16": "oklch(1 0 0 / 16%)",
  "--z-index-base": "0",
  "--z-index-raised": "1",
  "--z-index-sticky": "10",
  "--z-index-navigation": "20",
  "--z-index-control": "30",
  "--z-index-flyout": "40",
  "--z-index-popover": "50",
  "--z-index-overlay": "80",
  "--z-index-modal": "100",
  "--z-index-toast": "120",
  "--z-index-floating": "140",
  "--z-index-topmost": "1000",
  "--layout-viewport-min-width": "320px",
  "--layout-sidebar-width-collapsed": "80px",
  "--layout-sidebar-width-expanded": "220px",
  "--layout-dialog-width-md": "768px",
  "--layout-dialog-width-lg": "1280px",
};

const deprecatedAliases = {
  "--text-xs": "--font-size-xs",
  "--text-sm": "--font-size-sm",
  "--text-base": "--font-size-base",
  "--text-md": "--font-size-md",
  "--text-lg": "--font-size-lg",
  "--text-xl": "--font-size-xl",
  "--text-2xl": "--font-size-2xl",
  "--text-3xl": "--font-size-3xl",
  "--leading-none": "--line-height-none",
  "--leading-tight": "--line-height-tight",
  "--leading-snug": "--line-height-snug",
  "--leading-normal": "--line-height-normal",
  "--leading-relaxed": "--line-height-relaxed",
  "--leading-loose": "--line-height-loose",
  "--ui-space-half": "--space-1",
  "--ui-space": "--space-2",
  "--ui-radius": "--radius-md",
  "--radius": "--radius-md",
  "--shadow": "--shadow-md",
  "--bg": "--color-background",
  "--panel": "--color-card",
  "--panel-soft": "--color-muted",
  "--border": "--color-border",
  "--text": "--color-foreground",
  "--muted": "--color-muted-foreground",
  "--muted-strong": "--color-muted-strong",
  "--accent": "--color-primary",
  "--accent-soft": "--color-accent",
  "--good": "--color-success",
  "--bad": "--color-destructive",
  "--color-danger": "--color-destructive",
  "--color-danger-foreground": "--color-destructive-foreground",
  "--color-danger-soft": "--color-destructive-soft",
  "--color-danger-border": "--color-destructive-border",
  "--sidebar-collapsed": "--layout-sidebar-width-collapsed",
  "--sidebar-expanded": "--layout-sidebar-width-expanded",
  "--dialog-width": "--layout-dialog-width-md",
  "--dialog-wide": "--layout-dialog-width-lg",
};

for (const [name, value] of Object.entries(canonical)) {
  assertSingleValue(tokenDefinitions, name, value);
}

for (const [alias, target] of Object.entries(deprecatedAliases)) {
  assertSingleValue(tokenDefinitions, alias, `var(${target})`);
  const marker = new RegExp(
    String.raw`@deprecated(?: for authored CSS\.)? Use ${escapeRegExp(target)}\.\s*\*/\s*${escapeRegExp(alias)}:\s*var\(${escapeRegExp(target)}\);`,
  );
  assert(marker.test(tokensCss), `${alias} must be immediately marked @deprecated in favor of ${target}`);
}

assertSingleValue(tokenDefinitions, "--spacing", "var(--space-1)");
assertSingleValue(tokenDefinitions, "--font-sans", "var(--font-ui)");
assertSingleValue(tokenDefinitions, "--font-mono", "var(--font-code)");
assertSingleDefinition(tokenDefinitions, "--font-ui");
assertSingleValue(tokenDefinitions, "--font-content", "var(--font-ui)");
assertSingleDefinition(tokenDefinitions, "--font-code");

const lightTheme = collectDefinitions(extractBlock(themeCss, ":root"));
const darkTheme = collectDefinitions(extractBlock(themeCss, ".dark"));
const neutralThemeMappings = {
  "--ui-background": ["--color-neutral-50", "--color-neutral-950"],
  "--ui-foreground": ["--color-neutral-950", "--color-neutral-50"],
  "--ui-card": ["--color-neutral-0", "--color-neutral-900"],
  "--ui-card-foreground": ["--color-neutral-950", "--color-neutral-50"],
  "--ui-popover": ["--color-neutral-0", "--color-neutral-900"],
  "--ui-popover-foreground": ["--color-neutral-950", "--color-neutral-50"],
  "--ui-primary": ["--color-neutral-900", "--color-neutral-200"],
  "--ui-primary-foreground": ["--color-neutral-50", "--color-neutral-900"],
  "--ui-secondary": ["--color-neutral-100", "--color-neutral-800"],
  "--ui-secondary-foreground": ["--color-neutral-900", "--color-neutral-50"],
  "--ui-muted": ["--color-neutral-100", "--color-neutral-800"],
  "--ui-muted-foreground": ["--color-neutral-500", "--color-neutral-400"],
  "--ui-accent": ["--color-neutral-100", "--color-neutral-800"],
  "--ui-accent-foreground": ["--color-neutral-900", "--color-neutral-50"],
  "--ui-border": ["--color-neutral-200", "--color-neutral-alpha-12"],
  "--ui-input": ["--color-neutral-200", "--color-neutral-alpha-16"],
  "--ui-ring": ["--color-neutral-400", "--color-neutral-500"],
  "--ui-sidebar": ["--color-neutral-50", "--color-neutral-900"],
  "--ui-sidebar-foreground": ["--color-neutral-950", "--color-neutral-50"],
  "--ui-sidebar-primary": ["--color-neutral-900", "--color-neutral-200"],
  "--ui-sidebar-primary-foreground": ["--color-neutral-50", "--color-neutral-900"],
  "--ui-sidebar-accent": ["--color-neutral-100", "--color-neutral-800"],
  "--ui-sidebar-accent-foreground": ["--color-neutral-900", "--color-neutral-50"],
  "--ui-sidebar-border": ["--color-neutral-200", "--color-neutral-alpha-12"],
  "--ui-sidebar-ring": ["--color-neutral-400", "--color-neutral-500"],
  "--ui-shadow-color": ["--color-neutral-950", "--color-neutral-1000"],
};

for (const [name, [light, dark]] of Object.entries(neutralThemeMappings)) {
  assertSingleValue(lightTheme, name, `var(${light})`);
  assertSingleValue(darkTheme, name, `var(${dark})`);
}

const forbiddenDarkPrefix = /^--(?:space|font-size|font-weight|line-height|radius|shadow|color-neutral|z-index|layout|font-(?:ui|content|code))/;
for (const name of darkTheme.keys()) {
  assert(!forbiddenDarkPrefix.test(name), `${name} must not be redefined in .dark`);
}

const cssFiles = readCssFiles(stylesRoot);
const foundationPrefix = /^--(?:space|font-size|font-weight|line-height|radius|shadow|color-neutral|z-index|layout)-/;
for (const file of cssFiles) {
  if (file === tokensPath) continue;
  for (const { name } of collectDefinitionEntries(readFileSync(file, "utf8"))) {
    assert(
      !tokenDefinitions.has(name) && !foundationPrefix.test(name),
      `${name} is owned by tokens.css and must not be redefined in ${relative(stylesRoot, file)}`,
    );
  }
}

const allDefinitions = cssFiles.flatMap((file) => collectDefinitionEntries(readFileSync(file, "utf8")));
const legacyDefinitions = cssFiles
  .filter((file) => relative(stylesRoot, file).startsWith("legacy/"))
  .flatMap((file) => collectDefinitionEntries(readFileSync(file, "utf8")));

console.log(
  `Base token check passed: ${Object.keys(canonical).length} canonical tokens, ` +
    `${Object.keys(deprecatedAliases).length} deprecated aliases, ` +
    `${allDefinitions.length} declarations/${new Set(allDefinitions.map(({ name }) => name)).size} unique, ` +
    `${legacyDefinitions.length} Legacy-local declarations.`,
);

function collectDefinitions(css) {
  const definitions = new Map();
  for (const { name, value } of collectDefinitionEntries(css)) {
    const values = definitions.get(name) ?? [];
    values.push(value);
    definitions.set(name, values);
  }
  return definitions;
}

function collectDefinitionEntries(css) {
  return [...css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;{}]+);/gi)].map((match) => ({
    name: match[1],
    value: match[2].trim(),
  }));
}

function extractBlock(css, selector) {
  const start = css.indexOf(selector);
  assert(start >= 0, `Missing ${selector} block`);
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let index = open; index < css.length; index += 1) {
    if (css[index] === "{") depth += 1;
    if (css[index] === "}") depth -= 1;
    if (depth === 0) return css.slice(open + 1, index);
  }
  throw new Error(`Unclosed ${selector} block`);
}

function assertSingleValue(definitions, name, expected) {
  const values = definitions.get(name) ?? [];
  assert(
    values.length === 1 && values[0] === expected,
    `${name} must be defined once as ${expected}; found ${JSON.stringify(values)}`,
  );
}

function assertSingleDefinition(definitions, name) {
  const values = definitions.get(name) ?? [];
  assert(values.length === 1, `${name} must be defined exactly once; found ${JSON.stringify(values)}`);
}

function readCssFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return readCssFiles(path);
    return entry.isFile() && entry.name.endsWith(".css") ? [path] : [];
  });
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
