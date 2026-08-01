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
const lightTheme = collectDefinitions(extractBlock(themeCss, ":root"));
const darkThemeOverrides = collectDefinitions(extractBlock(themeCss, ".dark"));
const darkTheme = mergeDefinitions(lightTheme, darkThemeOverrides);

const semanticTokens = {
  "--surface-app": "var(--ui-background)",
  "--surface-panel": "var(--ui-popover)",
  "--surface-card": "var(--ui-card)",
  "--surface-control": "var(--ui-background)",
  "--surface-hover": "var(--ui-accent)",
  "--surface-selected": "var(--ui-secondary)",
  "--surface-control-on-media": "color-mix(in oklab, var(--color-neutral-0) 8%, transparent)",
  "--text-primary": "var(--ui-foreground)",
  "--text-secondary": "var(--color-muted-strong)",
  "--text-muted": "var(--ui-muted-foreground)",
  "--text-disabled": "var(--ui-disabled-foreground)",
  "--text-on-media": "var(--color-neutral-0)",
  "--border-default": "var(--ui-border)",
  "--border-subtle": "var(--ui-border-subtle)",
  "--border-selected": "var(--ui-ring)",
  "--border-control-on-media": "color-mix(in oklab, var(--color-neutral-0) 18%, transparent)",
  "--status-success": "var(--ui-success)",
  "--status-warning": "var(--ui-warning)",
  "--status-error": "var(--ui-destructive)",
  "--status-running": "var(--ui-primary)",
  "--radius-control": "var(--radius-md)",
  "--radius-card": "var(--radius-lg)",
  "--radius-panel": "var(--radius-xl)",
  "--shadow-panel": "var(--shadow)",
  "--shadow-overlay": "var(--shadow-lg)",
};

const addedThemeSources = {
  "--ui-disabled-foreground": "color-mix(in oklab, var(--muted) 68%, var(--bg))",
  "--ui-border-subtle": "color-mix(in oklab, var(--line) 72%, transparent)",
};

for (const [name, value] of Object.entries(semanticTokens)) {
  assertSingleValue(tokenDefinitions, name, value);
  assertHasImmediatePurposeComment(tokensCss, name);
}

for (const [name, value] of Object.entries(addedThemeSources)) {
  assertSingleValue(lightTheme, name, value);
}

const themeVaryingTokens = [
  "--surface-app",
  "--surface-panel",
  "--surface-card",
  "--surface-control",
  "--surface-hover",
  "--surface-selected",
  "--text-primary",
  "--text-secondary",
  "--text-muted",
  "--text-disabled",
  "--border-default",
  "--border-subtle",
  "--shadow-panel",
  "--shadow-overlay",
];
for (const name of themeVaryingTokens) {
  const light = resolveToken(name, tokenDefinitions, lightTheme);
  const dark = resolveToken(name, tokenDefinitions, darkTheme);
  assert(light !== dark, `${name} must resolve differently between light and dark themes`);
}

for (const name of darkThemeOverrides.keys()) {
  assert(!semanticTokens[name], `${name} must be defined once in tokens.css, not overridden in .dark`);
  assert(
    !/^--(?:font|space|radius|line-height|z-index|layout)-/.test(name),
    `${name} is not theme-related and must not be overridden in .dark`,
  );
}

const shadcnCompatibility = {
  "--color-background": "var(--ui-background)",
  "--color-foreground": "var(--ui-foreground)",
  "--color-card": "var(--ui-card)",
  "--color-card-foreground": "var(--ui-card-foreground)",
  "--color-border": "var(--ui-border)",
  "--color-ring": "var(--ui-ring)",
  "--color-destructive": "var(--ui-destructive)",
  "--color-success": "var(--ui-success)",
  "--color-warning": "var(--ui-warning)",
};
for (const [name, value] of Object.entries(shadcnCompatibility)) {
  assertSingleValue(tokenDefinitions, name, value);
}

for (const file of readCssFiles(stylesRoot)) {
  const definitions = collectDefinitions(readFileSync(file, "utf8"));
  for (const name of Object.keys(semanticTokens)) {
    const count = definitions.get(name)?.length ?? 0;
    const expected = file === tokensPath ? 1 : 0;
    assert(
      count === expected,
      `${name} must be owned only by tokens.css; found ${count} definition(s) in ${relative(stylesRoot, file)}`,
    );
  }
}

console.log(
  `Semantic visual token check passed: ${Object.keys(semanticTokens).length} documented roles, ` +
    `${Object.keys(addedThemeSources).length} derived theme mappings, shadcn mappings preserved.`,
);

function mergeDefinitions(base, overrides) {
  const merged = new Map(base);
  for (const [name, values] of overrides) merged.set(name, values);
  return merged;
}

function collectDefinitions(css) {
  const definitions = new Map();
  for (const match of css.matchAll(/(--[a-z0-9-]+)\s*:\s*([^;{}]+);/gi)) {
    const values = definitions.get(match[1]) ?? [];
    values.push(match[2].trim());
    definitions.set(match[1], values);
  }
  return definitions;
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

function assertHasImmediatePurposeComment(css, name) {
  const declarationIndex = css.indexOf(`${name}:`);
  assert(declarationIndex >= 0, `Missing ${name}`);
  const before = css.slice(0, declarationIndex).trimEnd();
  const comment = before.match(/\/\*\s*([^*]+?)\s*\*\/$/s);
  assert(comment && !comment[1].includes("@deprecated"), `${name} must have an immediate purpose comment`);
}

function resolveToken(name, tokens, theme, stack = []) {
  assert(!stack.includes(name), `Circular token reference: ${[...stack, name].join(" -> ")}`);
  const values = theme.get(name) ?? tokens.get(name) ?? [];
  assert(values.length === 1, `Cannot resolve ${name}; found ${JSON.stringify(values)}`);
  return values[0].replace(/var\((--[a-z0-9-]+)\)/gi, (_match, reference) =>
    resolveToken(reference, tokens, theme, [...stack, name]),
  );
}

function readCssFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return readCssFiles(path);
    return entry.isFile() && entry.name.endsWith(".css") ? [path] : [];
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}
