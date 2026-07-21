import fs from "node:fs";
import path from "node:path";

const root = process.cwd();
const localeRoot = path.join(root, "src/i18n/locales");
const locales = ["zh-CN", "en-US"];
const failures = [];

function flatten(value, prefix = "", output = new Map()) {
  for (const [key, item] of Object.entries(value)) {
    const next = prefix ? `${prefix}.${key}` : key;
    if (item && typeof item === "object" && !Array.isArray(item)) flatten(item, next, output);
    else output.set(next, item);
  }
  return output;
}

function interpolationNames(value) {
  return [...String(value).matchAll(/{{\s*-?\s*([^,}\s]+).*?}}/g)].map((match) => match[1]).sort();
}

const localeFiles = fs.readdirSync(path.join(localeRoot, locales[0])).filter((file) => file.endsWith(".json")).sort();
for (const locale of locales) {
  const files = fs.readdirSync(path.join(localeRoot, locale)).filter((file) => file.endsWith(".json")).sort();
  if (files.join("\n") !== localeFiles.join("\n")) failures.push(`${locale}: catalog file set differs from ${locales[0]}`);
}

for (const file of localeFiles) {
  const catalogs = Object.fromEntries(locales.map((locale) => {
    const filePath = path.join(localeRoot, locale, file);
    return [locale, flatten(JSON.parse(fs.readFileSync(filePath, "utf8")))];
  }));
  const referenceKeys = [...catalogs[locales[0]].keys()].sort();

  for (const locale of locales) {
    const keys = [...catalogs[locale].keys()].sort();
    const missing = referenceKeys.filter((key) => !catalogs[locale].has(key));
    const extra = keys.filter((key) => !catalogs[locales[0]].has(key));
    if (missing.length) failures.push(`${locale}/${file}: missing keys: ${missing.join(", ")}`);
    if (extra.length) failures.push(`${locale}/${file}: extra keys: ${extra.join(", ")}`);

    for (const [key, value] of catalogs[locale]) {
      if (typeof value !== "string" || !value.trim()) failures.push(`${locale}/${file}:${key}: value must be a non-empty string`);
    }
  }

  for (const key of referenceKeys) {
    const zhArgs = interpolationNames(catalogs["zh-CN"].get(key));
    const enArgs = interpolationNames(catalogs["en-US"].get(key));
    if (zhArgs.join("|") !== enArgs.join("|")) failures.push(`${file}:${key}: interpolation mismatch (${zhArgs.join(", ")} vs ${enArgs.join(", ")})`);
  }

  const invalidEnglish = /[一-龥]|\b(?:Buat|Masukkan|Nomessage)\b|<g\s+id=/;
  for (const [key, value] of catalogs["en-US"]) {
    if (invalidEnglish.test(value)) failures.push(`en-US/${file}:${key}: English value contains untranslated or migration text`);
  }
}

function sourceFiles(directory) {
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const filePath = path.join(directory, entry.name);
    if (entry.isDirectory()) return entry.name === "generated" || entry.name === "test" ? [] : sourceFiles(filePath);
    return /\.(?:ts|tsx)$/.test(entry.name) && !/\.(?:test|spec)\.(?:ts|tsx)$/.test(entry.name) ? [filePath] : [];
  });
}

for (const filePath of sourceFiles(path.join(root, "src"))) {
  const source = fs.readFileSync(filePath, "utf8")
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "");
  if (/[一-龥]/.test(source)) failures.push(`${path.relative(root, filePath)}: contains hard-coded Chinese text`);
}

if (failures.length) {
  console.error(`i18n check failed with ${failures.length} issue(s):`);
  failures.forEach((failure) => console.error(`- ${failure}`));
  process.exitCode = 1;
} else {
  console.log(`i18n check passed for ${localeFiles.length} namespaces and ${locales.length} locales.`);
}
