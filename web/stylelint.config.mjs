export default {
  extends: ["stylelint-config-recommended", "stylelint-config-tailwindcss"],
  ignoreFiles: ["dist/**", "node_modules/**"],
  rules: {
    "color-no-invalid-hex": true,
    "declaration-block-no-duplicate-properties": true,
    "declaration-no-important": true,
    "declaration-property-value-keyword-no-deprecated": null,
    "no-descending-specificity": null,
    "no-duplicate-selectors": null,
    "property-no-unknown": true,
    "selector-max-compound-selectors": 3,
    "selector-max-specificity": "0,3,0",
  },
  overrides: [
    {
      files: ["src/**/*.module.css"],
      rules: {
        "declaration-property-value-disallowed-list": {
          "font-family": [
            /^(?!var\(--font-(?:ui|content|code)\)$).+/,
          ],
        },
        "property-no-unknown": [true, { ignoreProperties: ["composes"] }],
        "selector-class-pattern": null,
        "selector-pseudo-class-no-unknown": [
          true,
          { ignorePseudoClasses: ["export", "global", "import", "local"] },
        ],
      },
    },
    {
      files: [
        "src/styles/fonts.css",
        "src/styles/tokens.css",
        "src/styles/base.css",
      ],
      rules: {
        "declaration-property-value-disallowed-list": null,
      },
    },
    {
      files: ["src/styles/legacy/**/*.css", "src/styles/vendor.css"],
      rules: {
        "declaration-no-important": null,
        "declaration-property-value-disallowed-list": null,
        "selector-max-compound-selectors": null,
        "selector-max-specificity": null,
      },
    },
  ],
};
