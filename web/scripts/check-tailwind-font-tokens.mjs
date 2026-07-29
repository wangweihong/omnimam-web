import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const webRoot = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const stylesRoot = join(webRoot, "src/styles");
const tokensPath = join(stylesRoot, "tokens.css");
const tokensCss = readFileSync(tokensPath, "utf8");
const themeBlock = tokensCss.match(/@theme\s+inline\s*\{([\s\S]*?)\}/)?.[1];

assert(themeBlock, "tokens.css must contain an @theme inline block");
assert(
  /--font-sans:\s*var\(--font-ui\);/.test(themeBlock),
  "font-sans must map to var(--font-ui) inside @theme inline",
);
assert(
  /--font-mono:\s*var\(--font-code\);/.test(themeBlock),
  "font-mono must map to var(--font-code) inside @theme inline",
);

const definitions = readCssFiles(stylesRoot).flatMap((file) => {
  const content = readFileSync(file, "utf8");
  return [...content.matchAll(/--font-(sans|mono)\s*:\s*([^;]+);/g)].map((match) => ({
    file: relative(stylesRoot, file),
    name: match[1],
    value: match[2].trim(),
  }));
});

assert(
  JSON.stringify(definitions) === JSON.stringify([
    { file: "tokens.css", name: "sans", value: "var(--font-ui)" },
    { file: "tokens.css", name: "mono", value: "var(--font-code)" },
  ]),
  `Tailwind font entries must be defined once in tokens.css; found ${JSON.stringify(definitions)}`,
);

console.log("Tailwind font token check passed: font-sans → --font-ui, font-mono → --font-code.");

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
