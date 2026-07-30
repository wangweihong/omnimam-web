import assert from "node:assert/strict";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import stylelint from "stylelint";

const webRoot = join(dirname(fileURLToPath(import.meta.url)), "..");
const configFile = join(webRoot, "stylelint.config.mjs");
const moduleProbe = "src/components/ui/stylelint-probe.module.css";

assert.deepEqual(
  await lint(
    `@layer components {
      .camelCaseClass {
        color: var(--text-primary);
        font-family: var(--font-ui);
      }
    }`,
    moduleProbe,
  ),
  [],
  "CSS Modules must accept camelCase classes and semantic font roles",
);

assert.deepEqual(
  await lint(
    `@theme inline {
      --color-probe: var(--ui-primary);
    }

    @custom-variant probe (&:is(.probe *));`,
    "src/styles/stylelint-tailwind-probe.css",
  ),
  [],
  "Tailwind CSS v4 directives must be accepted",
);

const rejectedRules = [
  [".probe { color: red !important; }", "declaration-no-important"],
  [
    ".probe { font-family: Arial, sans-serif; }",
    "declaration-property-value-disallowed-list",
  ],
  [
    ".one .two .three .four { color: red; }",
    "selector-max-compound-selectors",
  ],
  [".one.two.three.four { color: red; }", "selector-max-specificity"],
  [".probe { colr: red; }", "property-no-unknown"],
  [
    ".probe { color: red; color: blue; }",
    "declaration-block-no-duplicate-properties",
  ],
  [".probe { color: #xyz; }", "color-no-invalid-hex"],
];

for (const [css, expectedRule] of rejectedRules) {
  assert(
    (await lint(css, moduleProbe)).includes(expectedRule),
    `${expectedRule} must reject invalid new CSS`,
  );
}

for (const filename of [
  "src/styles/legacy/stylelint-probe.css",
  "src/styles/vendor.css",
]) {
  const rules = await lint(
    ".one .two .three .four { color: red !important; font-family: Arial, sans-serif; }",
    filename,
  );

  for (const allowedRule of [
    "declaration-no-important",
    "selector-max-compound-selectors",
    "selector-max-specificity",
    "declaration-property-value-disallowed-list",
  ]) {
    assert(!rules.includes(allowedRule), `${filename} must retain its ${allowedRule} override`);
  }
}

console.log("Stylelint configuration check passed: valid syntax accepted and 7 strict rules enforced.");

async function lint(css, filename) {
  const result = await stylelint.lint({
    code: css,
    codeFilename: join(webRoot, filename),
    configFile,
    cwd: webRoot,
  });

  return result.results.flatMap((file) => file.warnings.map((warning) => warning.rule));
}
