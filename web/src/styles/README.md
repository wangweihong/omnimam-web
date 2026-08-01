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
- `theme.css`: exact light and dark visual source values from
  `demo/new-laytou.html`, plus the semantic `--ui-*` mappings that reference
  those sources. It never owns font-family declarations.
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
  replaced Legacy rule in the same change. Both files are explicitly marked
  `@deprecated` and inventoried in `legacy/README.md`; their total line count
  may only decrease.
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

The Demo's theme-aware source names remain canonical because the Demo is the
visual SSOT:

```text
--bg / --surface / --surface-strong / --surface-soft
--sidebar / --sidebar-soft
--text / --muted / --line
--accent / --accent-strong / --accent-soft
--warning / --danger / --blue / --purple
--shadow
```

The spacing scale uses 8px as its primary grid without forcing every value to
be an 8px multiple. The 2px, 4px, 12px, and 20px values are intentional
precision or half-step values. Existing `--text-*`, `--leading-*`,
`--ui-space*`, `--ui-radius`, non-Demo short aliases, sidebar aliases, and
dialog names remain only as `@deprecated` compatibility aliases in
`tokens.css`. Do not use those aliases in new authored CSS, and do not remove
one until all references have been searched and migrated.

Only `tokens.css` may define non-theme foundation tokens. `theme.css` owns the
Demo source values and maps `--ui-*` roles to them. `.dark` and
`html[data-theme="dark"]` override only the Demo's documented theme-dependent
sources and existing theme-specific editor values; spacing, typography,
radius, neutral, z-index, layout, and font-role tokens remain theme-invariant.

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

The shared `Button` primitive consumes the Demo's dedicated primary and ghost
roles. Geometry, typography, motion, focus width, disabled opacity, and the
primary hover shadow live in `tokens.css`; light/dark color source values live
in `theme.css`. Standard primary and ghost buttons retain their Demo dimensions
at narrow widths, while containers own wrapping or visibility. Compact and icon
sizes remain explicit compatibility variants and do not redefine the standard
Button measurements.

The shared `IconButton` composes `Button` and the project Tooltip instead of
duplicating either primitive. Its 42px square, 14px radius, 16px icon, border,
motion, and 7px notification indicator geometry are fixed Demo roles in
`tokens.css`; its light/dark surface, foreground, hover, and indicator-ring
colors remain distinct theme sources in `theme.css`. The standard control keeps
the same dimensions at responsive breakpoints; its container decides visibility
or placement. Every instance requires an accessible `label`; Tooltip rendering
is the default and may be disabled only when an owning composed trigger already
provides the same hover/focus Tooltip.

The shared `Badge` primitive owns the Demo sidebar badge's 23px minimum width,
4px/7px padding, pill radius, 10px/400 typography, default and active surfaces,
focus-visible outline, and disabled opacity. Its visual values do not change
between light and dark themes because the Demo keeps the sidebar palette fixed.
Badge geometry remains invariant at narrow widths; `NavigationItemBadge`
composes the primitive and exclusively owns hiding/overflow behavior when the
desktop sidebar is collapsed at 921px and above.

The shared `StatusPill` primitive owns the Demo module status's 6px gap,
5px/8px padding, pill radius, 10px/400 typography, 6px status dot, theme-aware
muted foreground and light/dark surfaces. Hover and active keep the Demo
surface unchanged; focus-visible and disabled behavior apply only when an
owning control makes the otherwise informational pill focusable. Its geometry
is responsive-invariant. `StatusBadge` composes `StatusPill` and retains the
existing status-to-tone and localized-label behavior; tone dots consume only
the Demo palette's muted, accent-strong, and danger sources.

The shared `Panel` primitive owns the Demo dashboard panel's zero padding,
20px radius, clipped overflow, 15px backdrop blur, and fixed
`0 12px 34px rgba(31, 35, 28, 0.05)` shadow. Its background follows the Demo
surface source while its light `.10` and dark `.08` border alphas remain
separate theme values. Hover and active intentionally preserve the static Demo
surface; focus-visible and disabled behavior apply only when an owner makes the
panel focusable or unavailable. Panel geometry remains invariant at responsive
breakpoints, and content spacing belongs to the owning composition.

The shared `SectionHeader` primitive owns the Demo section heading's flex-end
alignment, space-between distribution, 20px gap, 14px bottom margin, fixed
20px/700/-0.4px title typography, and 5px-spaced 12px/400 description. The
title and description retain separate theme-aware foreground roles. Hover and
controlled active preserve the static Demo appearance; focus-visible adds only
the accessibility outline, and disabled uses the established 0.5 opacity.
SectionHeader keeps the same flex geometry at narrow widths, where the title
and description wrap naturally exactly as in the Demo.

The shared `Modal` composition owns the Demo About Modal's overlay, cinematic
surface, header, close control, visual region, footer, and motion while reusing
the existing Radix Dialog focus trap and dismissal semantics. It preserves the
900px desktop width, 28px radius, 18px overlay blur, 220ms fade, 240ms
`translateY(16px) scale(.985)` motion, fixed title/description typography, and
the exact 640px responsive rules. The close control explicitly covers default,
hover, active, focus-visible, and disabled states; a disabled Modal blocks all
dismissal paths. The Demo intentionally keeps the Modal's dark cinematic
palette identical in light and dark themes, and the composition restores focus
to the element that opened it after closing.

The shared `ModuleCard` primitive owns the Demo dashboard module card's 178px
minimum height, 18px padding, 20px radius, 14px backdrop blur, fixed shadows,
decorative tint block, 44px icon tile, title/description/meta typography, and
the exact 220ms hover lift. Its eight accent/tint pairs remain distinct instead
of being collapsed into one generic brand role. Light and dark surfaces and
border alphas follow the Demo's separate values; controlled active mirrors the
Demo hover treatment, focus-visible adds only the shared accessibility outline,
and disabled suppresses active elevation. The card remains geometry-invariant
at responsive breakpoints because the owning grid controls column count.

The shared `WorkItem` primitive owns the Demo work list row's desktop
`48px / minmax(0, 1fr) / auto` grid, 12px gap, 13px/18px padding, separator,
160ms hover surface, 48px thumbnail, and title/meta typography. Its neutral,
blue, purple, green, orange, and lavender thumbnail fills remain separate
because the Demo uses distinct source values. At 640px and below the root uses
the Demo's `42px / minmax(0, 1fr)` grid and moves the trailing slot to column
two on the next row. Controlled active mirrors hover, focus-visible adds only
the accessibility outline, and disabled suppresses active. The trailing slot
deliberately does not style progress tracks; those belong to the next isolated
`Progress` migration.

The shared `Progress` primitive owns the Demo work row's 126px minimum width,
9px gap, 76px by 6px pill track, 28px right-aligned label, 10px label
typography, and `--accent-strong` fill. The runtime percentage is the only
inline-owned value. Light and dark tracks retain their distinct `.08` and
`.09` source alphas. Hover and active preserve the static Demo appearance;
focus-visible adds only the shared accessibility outline, and disabled uses
the established 0.5 opacity. Progress has no component-level breakpoint:
`WorkItem` owns the 640px grid placement while Progress fills that slot.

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
