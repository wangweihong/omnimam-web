# OmniMAM CSS ownership

`index.css` is the only global CSS entry imported by application code. Its
cascade contract is:

```text
theme < base < vendor < legacy < layout < components < pages < utilities
```

Normative development rules live in `web/AGENTS.md`. This file is the
directory-level routing summary.

Ownership:

- `fonts.css`: font resource declarations only, such as future `@font-face`
  work. It does not own semantic fallback stacks.
- `tokens.css`: `--font-ui`, `--font-content`, and `--font-code`, their
  Tailwind/shadcn compatibility aliases, and the remaining semantic spacing,
  typography, color, radius, shadow, border, motion, and layout tokens.
  Tailwind v4 is configured CSS-first: `font-sans` resolves directly to
  `var(--font-ui)` and `font-mono` resolves directly to `var(--font-code)`
  through `@theme inline`, without a second fallback stack. Consumers use the
  semantic font roles; concrete fallback stacks do not belong in components or
  pages.
- `theme.css`: light and dark semantic color source values only. It never owns
  font-family declarations.
- `base.css`: document defaults, reset rules, and inherited typography.
- `vendor.css`: the sole third-party CSS wrapper. Library defaults enter the
  `vendor` layer; Tailwind compiler directives remain top-level as required by
  Tailwind CSS v4. video.js and react-zoom-pan-pinch also inject six runtime
  selector rules that cannot be wrapped without modifying or copying dependency
  internals; they remain documented vendor-owned exceptions.
- `layout/`: application shell, navigation, workspace, and reusable layout
  composition.
- `legacy/`: unmigrated global component, domain, and page rules. New rules do
  not belong here. Migrate one component or domain at a time and remove the
  replaced Legacy rule in the same change. Its total line count may only
  decrease.
- `components`: shadcn primitives use Tailwind/CVA; business component CSS
  Modules declare their local rules in `@layer components`.
- `pages`: page-owned CSS Modules declare their local rules in `@layer pages`.
- `utilities`: Tailwind utilities and approved utility rules. It remains last
  so local component utilities can override lower ownership layers.

Only `*.module.css` may be imported directly by its owning component or page.
Add every global or third-party stylesheet through `index.css` or its owned
wrapper, and do not add unlayered OmniMAM selector rules. New selectors are
limited to two levels; global business `[data-slot]` overrides and new
`!important` declarations are forbidden. Inline styles are reserved for
runtime coordinates, progress, and dimensions, never fixed visual values.

Foundation token naming is singular and category-first:

```text
--space-*
--font-size-*
--font-weight-*
--line-height-*
--radius-*
--shadow-*
--color-neutral-*
--z-index-*
--layout-*
```

The spacing scale uses 8px as its primary grid without forcing every value to
be an 8px multiple. The 2px, 4px, 12px, and 20px values are intentional
precision or half-step values. Existing `--text-*`, `--leading-*`,
`--ui-space*`, `--ui-radius`, short color, radius/shadow, sidebar, and dialog
names remain only as `@deprecated` compatibility aliases in `tokens.css`. Do
not use those aliases in new authored CSS, and do not remove one until all
references have been searched and migrated.

Only `tokens.css` may define foundation tokens. `theme.css` maps light and dark
semantic `--ui-*` colors to the neutral primitives and owns the non-neutral
status source values. `.dark` must not redefine spacing, typography, radius,
shadow, neutral, z-index, layout, or font-role tokens.

Business components consume the single Step 11 semantic visual contract:

```text
surfaces: --surface-app / panel / card / control / hover / selected
text:     --text-primary / secondary / muted / disabled
borders:  --border-default / subtle / selected
status:   --status-success / warning / error / running
radii:    --radius-control / card / panel
shadows:  --shadow-panel / overlay
```

Each role is documented beside its definition in `tokens.css`. Theme-related
roles resolve through the existing shadcn-compatible `--ui-*` sources, while
radii and shadows resolve through the canonical foundation scale. Do not add a
second `--color-surface-*` or equivalent alias family. Tailwind consumers can
reference these CSS variables directly; shadcn mappings remain unchanged.

Style enforcement:

- `npm run stylelint` checks all authored CSS; `npm run stylelint:fix` applies
  only Stylelint-safe fixes.
- `npm run style:governance` verifies the Stylelint contract, Token ownership,
  font-role mappings, Cascade Layer ownership, and parser-audit behavior.
- `npm run style:audit` prints the parser-backed terminal report and fails only
  when a guarded metric exceeds `scripts/style-audit-baseline.json`.
- `npm run style:audit:json` emits the same audit data as JSON without applying
  the increase gate. Pass `-- --fail-on-increase` when a machine consumer also
  needs the committed budget comparison.
- `npm run lint` is the aggregate local and CI gate. The frontend Docker build
  runs it before the production build.
- The audit classifies CSS as `legacy`, `vendor`, `fonts`, `tokens`, `base`, or
  `business`. It uses PostCSS for CSS, dedicated value and selector parsers,
  and the TypeScript AST for explicit JSX/TSX `style` attributes.
- Inline `style`, `font-size`, `line-height`, CSS file/line totals,
  `@font-face`, and font resource URL counts are informational and do not fail
  the default increase gate.
- CSS Modules support camelCase local classes, `composes`, and the standard
  `:global` / `:local` syntax. Their explicit `font-family` declarations must
  use `--font-ui`, `--font-content`, or `--font-code`.
- `legacy/**` and `vendor.css` temporarily allow their existing important,
  selector, and concrete-font debt. These exceptions do not permit Legacy
  growth; the style ownership audit retains the committed budgets.
