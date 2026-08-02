import { readdirSync, readFileSync } from "node:fs";
import { dirname, extname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";
import selectorParser from "postcss-selector-parser";
import ts from "typescript";

const forbiddenSourceClasses = new Set(["table", "table-row"]);
const ownedClasses = new Set(["omni-table", "omni-table-row"]);
const nativeTableDisplays = new Set(["inline-table", "table", "table-row"]);

export function checkSourceClassNames(files) {
  const violations = [];

  for (const file of files) {
    const scriptKind = extname(file.path) === ".jsx" ? ts.ScriptKind.JSX : ts.ScriptKind.TSX;
    const sourceFile = ts.createSourceFile(file.path, file.source, ts.ScriptTarget.Latest, true, scriptKind);

    function visit(node) {
      if (ts.isJsxAttribute(node) && node.name.text === "className" && node.initializer) {
        const values = [];
        collectStaticClassValues(node.initializer, values);
        for (const value of values) {
          for (const token of value.split(/\s+/).filter(Boolean)) {
            if (forbiddenSourceClasses.has(token)) {
              const { line } = sourceFile.getLineAndCharacterOfPosition(node.getStart(sourceFile));
              violations.push(`${file.path}:${line + 1} uses collision-prone class \"${token}\"`);
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    }

    visit(sourceFile);
  }

  assert(
    violations.length === 0,
    `Shared list classes must use omni-table / omni-table-row:\n${violations.join("\n")}`,
  );
}

export function checkBuiltCss(files) {
  const selectorsFound = new Set();
  const displayDeclarations = new Map([...ownedClasses].map((className) => [className, []]));

  for (const file of files) {
    const root = postcss.parse(file.source, { from: file.path });
    root.walkRules((rule) => {
      const classesBySelector = [];
      selectorParser((selectors) => {
        selectors.each((selector) => {
          const classes = new Set();
          selector.walkClasses((node) => classes.add(node.value));
          classesBySelector.push(classes);
        });
      }).processSync(rule.selector);

      for (const classes of classesBySelector) {
        for (const className of ownedClasses) {
          if (!classes.has(className)) continue;
          selectorsFound.add(className);
          rule.walkDecls("display", (declaration) => {
            displayDeclarations.get(className).push({
              file: file.path,
              selector: rule.selector,
              value: declaration.value.trim().toLowerCase(),
            });
          });
        }
      }
    });
  }

  for (const className of ownedClasses) {
    assert(selectorsFound.has(className), `Built CSS is missing .${className}`);
    const invalid = displayDeclarations.get(className).filter(({ value }) => nativeTableDisplays.has(value));
    assert(
      invalid.length === 0,
      `Built CSS remaps .${className} to native table display:\n${formatDeclarations(invalid)}`,
    );
  }

  const rowDisplays = displayDeclarations.get("omni-table-row");
  assert(
    rowDisplays.some(({ value }) => value === "grid"),
    "Built CSS must declare display: grid for .omni-table-row",
  );
}

function collectStaticClassValues(node, values) {
  if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) values.push(node.text);
  if (ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) values.push(node.text);
  ts.forEachChild(node, (child) => collectStaticClassValues(child, values));
}

function readFiles(directory, extensions) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return readFiles(path, extensions);
    if (!entry.isFile() || !extensions.has(extname(entry.name))) return [];
    return [{ path, source: readFileSync(path, "utf8") }];
  });
}

function formatDeclarations(declarations) {
  return declarations
    .map(({ file, selector, value }) => `${file}: ${selector} { display: ${value} }`)
    .join("\n");
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

const scriptPath = fileURLToPath(import.meta.url);
if (process.argv[1] && resolve(process.argv[1]) === scriptPath) {
  const webRoot = resolve(dirname(scriptPath), "..");
  const sourceFiles = readFiles(join(webRoot, "src"), new Set([".jsx", ".tsx"]));
  const builtCssFiles = readFiles(join(webRoot, "dist", "assets"), new Set([".css"]));

  assert(builtCssFiles.length > 0, "No built CSS found in dist/assets; run vite build first");
  checkSourceClassNames(sourceFiles.map((file) => ({ ...file, path: relative(webRoot, file.path) })));
  checkBuiltCss(builtCssFiles.map((file) => ({ ...file, path: relative(webRoot, file.path) })));
  console.log(
    `List table contract check passed: ${sourceFiles.length} source files and ${builtCssFiles.length} built CSS file(s).`,
  );
}
