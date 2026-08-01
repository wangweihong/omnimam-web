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
  "--radius-md": "14px",
  "--radius-lg": "20px",
  "--radius-xl": "28px",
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
  "--layout-sidebar-width-collapsed": "84px",
  "--layout-sidebar-width-expanded": "278px",
  "--layout-sidebar-width-compact": "236px",
  "--layout-sidebar-width-mobile": "276px",
  "--layout-sidebar-padding": "20px 16px",
  "--layout-main-padding": "18px 22px 32px",
  "--layout-main-padding-mobile": "14px",
  "--layout-topbar-height": "64px",
  "--layout-topbar-gap": "20px",
  "--layout-topbar-margin-bottom": "20px",
  "--layout-topbar-search-min-width": "280px",
  "--layout-topbar-search-max-width": "560px",
  "--layout-topbar-search-compact-min-width": "260px",
  "--layout-dialog-width-md": "768px",
  "--layout-dialog-width-lg": "1280px",
  "--brand-mark-size": "42px",
  "--brand-mark-radius": "14px",
  "--brand-mark-background": "#05070c",
  "--brand-mark-filter": "drop-shadow(0 8px 24px rgba(30, 111, 255, 0.22)) drop-shadow(0 0 0.5px rgba(99, 151, 255, 0.18))",
  "--brand-wordmark-max-width": "178px",
  "--brand-wordmark-height": "58px",
  "--brand-wordmark-gap": "5px",
  "--brand-wordmark-image-max-height": "36px",
  "--brand-wordmark-filter": "hue-rotate(260deg) saturate(0.78) brightness(1.08) contrast(1.04) drop-shadow(0 0 9px rgba(127, 226, 122, 0.24))",
  "--brand-studio-font-size": "10.5px",
  "--brand-studio-font-weight": "520",
  "--brand-studio-letter-spacing": "0.42px",
  "--brand-studio-line-height": "1.15",
  "--brand-studio-color": "rgba(220, 235, 216, 0.72)",
  "--brand-studio-text-shadow": "0 0 12px rgba(127, 226, 122, 0.09)",
  "--button-font-size": "var(--font-size-lg)",
  "--button-line-height": "normal",
  "--button-primary-height": "42px",
  "--button-primary-radius": "var(--radius-md)",
  "--button-primary-padding-inline": "var(--space-4)",
  "--button-ghost-height": "40px",
  "--button-ghost-radius": "12px",
  "--button-ghost-padding-inline": "14px",
  "--button-hover-lift": "2px",
  "--button-transition-duration": "180ms",
  "--button-transition-easing": "ease",
  "--button-focus-ring-width": "4px",
  "--button-disabled-opacity": "0.5",
  "--shadow-button-primary-hover": "0 10px 24px rgba(79, 185, 93, 0.18)",
  "--icon-button-size": "42px",
  "--icon-button-radius": "var(--radius-md)",
  "--icon-button-icon-size": "var(--font-size-lg)",
  "--icon-button-hover-lift": "2px",
  "--icon-button-transition-duration": "180ms",
  "--icon-button-transition-easing": "ease",
  "--icon-button-indicator-size": "7px",
  "--icon-button-indicator-inset": "9px",
  "--icon-button-indicator-ring-width": "3px",
  "--utility-toggle-height": "42px",
  "--utility-toggle-min-width": "68px",
  "--utility-toggle-compact-width": "42px",
  "--utility-toggle-padding-inline": "11px",
  "--utility-toggle-gap": "7px",
  "--utility-toggle-radius": "var(--radius-md)",
  "--utility-toggle-font-size": "var(--font-size-xs)",
  "--utility-toggle-font-weight": "var(--font-weight-bold)",
  "--utility-toggle-icon-size": "20px",
  "--utility-toggle-icon-radius": "7px",
  "--utility-toggle-icon-font-size": "12px",
  "--utility-toggle-hover-lift": "2px",
  "--utility-toggle-transition-duration": "180ms",
  "--utility-toggle-transition-easing": "ease",
  "--shadow-utility-toggle-hover": "0 10px 24px rgba(31, 35, 28, 0.08)",
  "--badge-min-width": "23px",
  "--badge-padding-block": "4px",
  "--badge-padding-inline": "7px",
  "--badge-radius": "var(--radius-full)",
  "--badge-font-size": "10px",
  "--badge-font-weight": "var(--font-weight-normal)",
  "--badge-line-height": "normal",
  "--badge-letter-spacing": "normal",
  "--badge-disabled-opacity": "0.5",
  "--badge-focus-outline": "3px auto currentColor",
  "--badge-transition": "opacity 160ms ease, max-width 240ms ease",
  "--status-pill-gap": "6px",
  "--status-pill-padding-block": "5px",
  "--status-pill-padding-inline": "8px",
  "--status-pill-radius": "var(--radius-full)",
  "--status-pill-font-size": "10px",
  "--status-pill-font-weight": "var(--font-weight-normal)",
  "--status-pill-line-height": "normal",
  "--status-pill-letter-spacing": "normal",
  "--status-pill-dot-size": "6px",
  "--status-pill-disabled-opacity": "0.5",
  "--status-pill-focus-outline": "3px auto currentColor",
  "--panel-radius": "var(--radius-lg)",
  "--panel-backdrop-blur": "15px",
  "--panel-disabled-opacity": "0.5",
  "--panel-focus-outline": "3px auto currentColor",
  "--shadow-panel-component": "0 12px 34px rgba(31, 35, 28, 0.05)",
  "--section-header-gap": "20px",
  "--section-header-margin-bottom": "14px",
  "--section-header-title-font-size": "20px",
  "--section-header-title-font-weight": "var(--font-weight-bold)",
  "--section-header-title-line-height": "normal",
  "--section-header-title-letter-spacing": "-0.4px",
  "--section-header-description-margin-top": "5px",
  "--section-header-description-font-size": "var(--font-size-sm)",
  "--section-header-description-font-weight": "var(--font-weight-normal)",
  "--section-header-description-line-height": "normal",
  "--section-header-description-letter-spacing": "normal",
  "--section-header-disabled-opacity": "0.5",
  "--section-header-focus-outline": "3px auto currentColor",
  "--modal-z-index": "120",
  "--modal-overlay-foreground": "#000000",
  "--modal-overlay-background": "rgba(2, 4, 9, 0.78)",
  "--modal-overlay-blur": "18px",
  "--modal-overlay-transition-duration": "220ms",
  "--modal-overlay-transition-easing": "ease",
  "--modal-width": "900px",
  "--modal-viewport-inline-gap": "40px",
  "--modal-viewport-block-gap": "48px",
  "--modal-viewport-inline-gap-mobile": "24px",
  "--modal-viewport-block-gap-mobile": "24px",
  "--radius-modal": "var(--radius-xl)",
  "--radius-modal-mobile": "22px",
  "--modal-base-font-size": "var(--font-size-lg)",
  "--modal-border": "rgba(115, 151, 226, 0.22)",
  "--modal-foreground": "#eef3ff",
  "--modal-background": "radial-gradient(circle at 78% 8%, rgba(42, 111, 255, 0.14), transparent 30%), #060914",
  "--shadow-modal": "0 32px 100px rgba(0, 0, 0, 0.55), 0 0 0 1px rgba(255, 255, 255, 0.025) inset",
  "--modal-content-transition-duration": "240ms",
  "--modal-content-transition-easing": "cubic-bezier(0.22, 0.8, 0.22, 1)",
  "--modal-content-enter-offset": "16px",
  "--modal-content-enter-scale": "0.985",
  "--modal-disabled-opacity": "0.5",
  "--modal-focus-outline": "3px auto currentColor",
  "--modal-focus-outline-offset": "2px",
  "--modal-header-min-height": "68px",
  "--modal-header-gap": "18px",
  "--modal-header-padding": "17px 20px 15px 24px",
  "--modal-header-padding-left-mobile": "18px",
  "--modal-header-border": "rgba(255, 255, 255, 0.075)",
  "--modal-title-font-size": "15px",
  "--modal-title-font-weight": "var(--font-weight-bold)",
  "--modal-title-line-height": "normal",
  "--modal-title-letter-spacing": "0.1px",
  "--modal-description-margin-top": "var(--space-1)",
  "--modal-description-foreground": "rgba(231, 238, 255, 0.48)",
  "--modal-description-font-size": "10px",
  "--modal-description-font-weight": "var(--font-weight-normal)",
  "--modal-description-line-height": "normal",
  "--modal-description-letter-spacing": "normal",
  "--modal-close-size": "38px",
  "--radius-modal-close": "13px",
  "--modal-close-padding": "1px 6px",
  "--modal-close-border": "rgba(255, 255, 255, 0.09)",
  "--modal-close-foreground": "rgba(238, 243, 255, 0.75)",
  "--modal-close-background": "rgba(255, 255, 255, 0.055)",
  "--modal-close-hover-foreground": "#ffffff",
  "--modal-close-hover-background": "rgba(255, 255, 255, 0.11)",
  "--modal-close-font-size": "20px",
  "--modal-close-line-height": "1",
  "--modal-close-hover-rotation": "4deg",
  "--modal-close-transition": "180ms ease",
  "--modal-visual-padding": "22px 22px 12px",
  "--modal-visual-padding-mobile": "14px 12px 10px",
  "--modal-visual-max-height": "min(69vh, 760px)",
  "--radius-modal-visual": "var(--radius-lg)",
  "--radius-modal-visual-mobile": "15px",
  "--modal-visual-background": "#03060d",
  "--shadow-modal-visual": "0 18px 60px rgba(0, 0, 0, 0.25)",
  "--modal-footer-padding": "4px 24px 23px",
  "--modal-footer-padding-bottom-mobile": "18px",
  "--modal-footer-foreground": "rgba(226, 234, 251, 0.38)",
  "--modal-footer-font-size": "10px",
  "--modal-footer-line-height": "normal",
  "--modal-footer-letter-spacing": "1.4px",
  "--module-card-min-height": "178px",
  "--module-card-padding": "18px",
  "--module-card-radius": "var(--radius-lg)",
  "--module-card-backdrop-blur": "14px",
  "--module-card-transition": "220ms ease",
  "--module-card-hover-offset": "-5px",
  "--module-card-disabled-opacity": "0.5",
  "--module-card-focus-outline": "3px auto currentColor",
  "--module-card-decoration-size": "120px",
  "--module-card-decoration-right": "-48px",
  "--module-card-decoration-bottom": "-50px",
  "--module-card-decoration-radius": "40px",
  "--module-card-decoration-transform": "rotate(22deg)",
  "--module-card-decoration-hover-transform": "rotate(10deg) scale(1.12)",
  "--module-card-decoration-transition": "300ms ease",
  "--module-card-icon-size": "44px",
  "--module-card-icon-radius": "15px",
  "--module-card-icon-font-size": "20px",
  "--module-card-arrow-font-size": "var(--font-size-base)",
  "--module-card-arrow-line-height": "normal",
  "--module-card-arrow-transition": "180ms ease",
  "--module-card-arrow-hover-transform": "translate(3px, -3px)",
  "--module-card-title-margin-top": "18px",
  "--module-card-title-margin-bottom": "6px",
  "--module-card-title-font-size": "var(--font-size-lg)",
  "--module-card-title-font-weight": "var(--font-weight-bold)",
  "--module-card-title-line-height": "normal",
  "--module-card-description-font-size": "var(--font-size-xs)",
  "--module-card-description-line-height": "1.55",
  "--module-card-description-max-width": "88%",
  "--module-card-meta-margin-top": "18px",
  "--module-card-meta-gap": "var(--space-2)",
  "--module-card-meta-font-size": "10px",
  "--module-card-meta-line-height": "normal",
  "--shadow-module-card": "0 12px 34px rgba(31, 35, 28, 0.055)",
  "--shadow-module-card-hover": "0 20px 42px rgba(31, 35, 28, 0.1)",
  "--shadow-module-card-icon": "0 10px 22px rgba(31, 35, 28, 0.1)",
  "--work-item-thumbnail-column": "48px",
  "--work-item-thumbnail-column-mobile": "42px",
  "--work-item-gap": "12px",
  "--work-item-padding-block": "13px",
  "--work-item-padding-inline": "18px",
  "--work-item-transition": "160ms ease",
  "--work-item-disabled-opacity": "0.5",
  "--work-item-focus-outline": "3px auto currentColor",
  "--work-item-thumbnail-size": "48px",
  "--work-item-thumbnail-radius": "var(--radius-md)",
  "--work-item-thumbnail-font-size": "var(--font-size-lg)",
  "--work-item-thumbnail-font-weight": "800",
  "--work-item-thumbnail-line-height": "normal",
  "--work-item-title-font-size": "var(--font-size-sm)",
  "--work-item-title-font-weight": "var(--font-weight-bold)",
  "--work-item-title-line-height": "normal",
  "--work-item-title-letter-spacing": "normal",
  "--work-item-meta-margin-top": "5px",
  "--work-item-meta-font-size": "10px",
  "--work-item-meta-font-weight": "var(--font-weight-normal)",
  "--work-item-meta-line-height": "normal",
  "--work-item-meta-letter-spacing": "normal",
  "--progress-min-width": "126px",
  "--progress-gap": "9px",
  "--progress-track-width": "76px",
  "--progress-track-height": "6px",
  "--progress-radius": "var(--radius-full)",
  "--progress-label-width": "28px",
  "--progress-label-font-size": "10px",
  "--progress-label-font-weight": "var(--font-weight-normal)",
  "--progress-label-line-height": "normal",
  "--progress-label-letter-spacing": "normal",
  "--progress-disabled-opacity": "0.5",
  "--progress-focus-outline": "3px auto currentColor",
  "--navigation-item-min-height": "44px",
  "--navigation-item-radius": "13px",
  "--navigation-item-padding-block": "9px",
  "--navigation-item-padding-inline": "11px",
  "--navigation-item-collapsed-padding-inline": "8px",
  "--navigation-item-icon-column-width": "32px",
  "--navigation-item-gap": "10px",
  "--navigation-item-icon-size": "30px",
  "--navigation-item-icon-radius": "10px",
  "--navigation-item-icon-font-size": "15px",
  "--navigation-item-svg-size": "15px",
  "--navigation-item-label-max-width": "190px",
  "--navigation-item-title-font-size": "var(--font-size-base)",
  "--navigation-item-title-font-weight": "650",
  "--navigation-item-title-line-height": "normal",
  "--navigation-item-description-font-size": "10px",
  "--navigation-item-description-line-height": "normal",
  "--navigation-item-description-margin-top": "2px",
  "--navigation-item-description-opacity": "0.52",
  "--navigation-item-child-indent": "24px",
  "--navigation-item-hover-offset": "2px",
  "--navigation-item-disabled-opacity": "0.5",
  "--navigation-item-focus-outline": "3px auto currentColor",
  "--navigation-item-transition": "180ms ease",
  "--navigation-item-label-transition": "max-width 240ms ease, opacity 160ms ease",
  "--navigation-item-tail-transition": "opacity 160ms ease, max-width 240ms ease, transform 200ms ease",
  "--shadow-navigation-item-active": "0 8px 22px rgba(127, 226, 122, 0.16)",
  "--search-input-height": "46px",
  "--search-input-radius": "16px",
  "--search-input-padding-left": "43px",
  "--search-input-padding-right": "96px",
  "--search-input-padding-right-mobile": "14px",
  "--search-input-font-size": "var(--font-size-lg)",
  "--search-input-font-weight": "var(--font-weight-normal)",
  "--search-input-line-height": "normal",
  "--search-input-icon-left": "15px",
  "--search-input-icon-font-size": "var(--font-size-lg)",
  "--search-input-shortcut-right": "10px",
  "--search-input-shortcut-padding-block": "4px",
  "--search-input-shortcut-padding-inline": "7px",
  "--search-input-shortcut-radius": "9px",
  "--search-input-shortcut-font-size": "10px",
  "--search-input-backdrop-blur": "18px",
  "--search-input-placeholder": "#757575",
  "--search-input-disabled-opacity": "0.5",
  "--shadow-search-input": "0 10px 30px rgba(31, 35, 28, 0.05)",
  "--shadow-search-input-focus": "0 0 0 4px rgba(127, 226, 122, 0.14)",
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
  "--panel": "--color-card",
  "--panel-soft": "--color-muted",
  "--border": "--color-border",
  "--muted-strong": "--color-muted-strong",
  "--good": "--color-success",
  "--bad": "--color-destructive",
  "--color-danger": "--color-destructive",
  "--color-danger-foreground": "--color-destructive-foreground",
  "--color-danger-soft": "--color-destructive-soft",
  "--color-danger-border": "--color-destructive-border",
  "--sidebar-collapsed": "--layout-sidebar-width-collapsed",
  "--sidebar-expanded": "--layout-sidebar-width-expanded",
  "--sidebar-collapsed-width": "--layout-sidebar-width-collapsed",
  "--sidebar-width": "--layout-sidebar-width-expanded",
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
assertSingleValue(
  tokenDefinitions,
  "--font-ui",
  'Inter, "Noto Sans SC", "PingFang SC", "Microsoft YaHei", system-ui, sans-serif',
);
assertSingleValue(tokenDefinitions, "--font-content", "var(--font-ui)");
assertSingleDefinition(tokenDefinitions, "--font-code");

const lightTheme = collectDefinitions(extractBlock(themeCss, ":root"));
const darkTheme = collectDefinitions(extractBlock(themeCss, ".dark"));
const demoLightSources = {
  "--bg": "#f3f1eb",
  "--surface": "rgba(255, 255, 255, 0.82)",
  "--surface-strong": "#ffffff",
  "--surface-soft": "#ece9e1",
  "--sidebar": "#171914",
  "--sidebar-soft": "#22251e",
  "--text": "#191b17",
  "--muted": "#74766f",
  "--line": "rgba(25, 27, 23, 0.1)",
  "--accent": "#7fe27a",
  "--accent-strong": "#4fb95d",
  "--accent-soft": "rgba(127, 226, 122, 0.16)",
  "--warning": "#f5b94c",
  "--danger": "#f16d6d",
  "--blue": "#6da7ff",
  "--purple": "#a48bff",
  "--shadow": "0 18px 50px rgba(31, 35, 28, 0.09)",
};

const demoDarkSources = {
  "--bg": "#10120f",
  "--surface": "rgba(28, 31, 26, 0.88)",
  "--surface-strong": "#242820",
  "--surface-soft": "#191c17",
  "--text": "#f0f3eb",
  "--muted": "#969c92",
  "--line": "rgba(255, 255, 255, 0.09)",
  "--accent-soft": "rgba(127, 226, 122, 0.13)",
  "--shadow": "0 18px 55px rgba(0, 0, 0, 0.28)",
};

const buttonLightSources = {
  "--button-primary-background": "var(--accent)",
  "--button-primary-hover-background": "#94ee8e",
  "--button-primary-foreground": "#10120f",
  "--button-ghost-background": "rgba(255, 255, 255, 0.62)",
  "--button-ghost-hover-background": "#ffffff",
  "--button-ghost-foreground": "var(--text)",
  "--button-focus-ring": "rgba(127, 226, 122, 0.28)",
};

const buttonDarkSources = {
  "--button-ghost-background": "rgba(35, 39, 32, 0.82)",
  "--button-ghost-hover-background": "#2b3027",
};

const iconButtonLightSources = {
  "--icon-button-background": "rgba(255, 255, 255, 0.7)",
  "--icon-button-hover-background": "#ffffff",
  "--icon-button-foreground": "var(--text)",
  "--icon-button-indicator-ring-color": "#ffffff",
};

const iconButtonDarkSources = {
  "--icon-button-background": "rgba(35, 39, 32, 0.82)",
  "--icon-button-hover-background": "#2b3027",
  "--icon-button-indicator-ring-color": "#242820",
};

const utilityToggleLightSources = {
  "--utility-toggle-background": "rgba(255, 255, 255, 0.7)",
  "--utility-toggle-hover-background": "var(--surface-strong)",
  "--utility-toggle-foreground": "var(--text)",
  "--utility-toggle-border": "var(--line)",
  "--utility-toggle-icon-background": "var(--surface-soft)",
};

const utilityToggleDarkSources = {
  "--utility-toggle-background": "rgba(35, 39, 32, 0.82)",
  "--utility-toggle-hover-background": "#2b3027",
};

const searchInputLightSources = {
  "--search-input-background": "rgba(255, 255, 255, 0.72)",
  "--search-input-shortcut-background": "rgba(255, 255, 255, 0.8)",
  "--search-input-foreground": "var(--text)",
  "--search-input-muted-foreground": "var(--muted)",
  "--search-input-border": "var(--line)",
  "--search-input-focus-border": "rgba(79, 185, 93, 0.45)",
};

const searchInputDarkSources = {
  "--search-input-background": "rgba(35, 39, 32, 0.82)",
  "--search-input-shortcut-background": "rgba(35, 39, 32, 0.95)",
};

const navigationItemLightSources = {
  "--navigation-item-foreground": "rgba(242, 244, 236, 0.68)",
  "--navigation-item-hover-foreground": "#ffffff",
  "--navigation-item-hover-background": "rgba(255, 255, 255, 0.07)",
  "--navigation-item-active-foreground": "#11130f",
  "--navigation-item-active-background": "var(--accent)",
  "--navigation-item-icon-background": "rgba(255, 255, 255, 0.07)",
  "--navigation-item-active-icon-background": "rgba(17, 19, 15, 0.09)",
};

const badgeLightSources = {
  "--badge-foreground": "rgba(242, 244, 236, 0.62)",
  "--badge-background": "rgba(255, 255, 255, 0.07)",
  "--badge-active-foreground": "#11130f",
  "--badge-active-background": "rgba(17, 19, 15, 0.1)",
};

const statusPillLightSources = {
  "--status-pill-foreground": "var(--muted)",
  "--status-pill-background": "rgba(25, 27, 23, 0.045)",
  "--status-pill-dot-muted": "var(--muted)",
  "--status-pill-dot-good": "var(--accent-strong)",
  "--status-pill-dot-bad": "var(--danger)",
};

const statusPillDarkSources = {
  "--status-pill-foreground": "var(--muted)",
  "--status-pill-background": "rgba(255, 255, 255, 0.055)",
  "--status-pill-dot-muted": "var(--muted)",
};

const panelLightSources = {
  "--panel-background": "var(--surface)",
  "--panel-border": "var(--line)",
};

const panelDarkSources = {
  "--panel-background": "var(--surface)",
  "--panel-border": "rgba(255, 255, 255, 0.08)",
};

const sectionHeaderLightSources = {
  "--section-header-foreground": "var(--text)",
  "--section-header-description-foreground": "var(--muted)",
};

const sectionHeaderDarkSources = {
  "--section-header-foreground": "var(--text)",
  "--section-header-description-foreground": "var(--muted)",
};

const moduleCardLightSources = {
  "--module-card-background": "var(--surface)",
  "--module-card-foreground": "var(--text)",
  "--module-card-muted-foreground": "var(--muted)",
  "--module-card-border": "rgba(25, 27, 23, 0.08)",
  "--module-card-hover-border": "rgba(79, 185, 93, 0.24)",
  "--module-card-icon-foreground": "#171914",
  "--module-card-accent-green": "#7fe27a",
  "--module-card-tint-green": "rgba(127, 226, 122, 0.22)",
  "--module-card-accent-blue": "#6da7ff",
  "--module-card-tint-blue": "rgba(109, 167, 255, 0.2)",
  "--module-card-accent-purple": "#a48bff",
  "--module-card-tint-purple": "rgba(164, 139, 255, 0.2)",
  "--module-card-accent-amber": "#f5b94c",
  "--module-card-tint-amber": "rgba(245, 185, 76, 0.22)",
  "--module-card-accent-teal": "#76dcc4",
  "--module-card-tint-teal": "rgba(118, 220, 196, 0.22)",
  "--module-card-accent-orange": "#ff9b76",
  "--module-card-tint-orange": "rgba(255, 155, 118, 0.2)",
  "--module-card-accent-pink": "#ef84b7",
  "--module-card-tint-pink": "rgba(239, 132, 183, 0.2)",
  "--module-card-accent-gray": "#aeb4bc",
  "--module-card-tint-gray": "rgba(174, 180, 188, 0.2)",
};

const moduleCardDarkSources = {
  "--module-card-background": "var(--surface)",
  "--module-card-foreground": "var(--text)",
  "--module-card-muted-foreground": "var(--muted)",
  "--module-card-border": "rgba(255, 255, 255, 0.08)",
  "--module-card-hover-border": "rgba(127, 226, 122, 0.28)",
};

const workItemLightSources = {
  "--work-item-foreground": "var(--text)",
  "--work-item-muted-foreground": "var(--muted)",
  "--work-item-border": "var(--line)",
  "--work-item-hover-background": "rgba(255, 255, 255, 0.65)",
  "--work-item-thumbnail-foreground": "rgba(25, 27, 23, 0.72)",
  "--work-item-thumbnail-gradient": "linear-gradient(145deg, rgba(255, 255, 255, 0.55), transparent)",
  "--work-item-thumbnail-neutral": "#dfe8d9",
  "--work-item-thumbnail-blue": "#d6e9ff",
  "--work-item-thumbnail-purple": "#eadfff",
  "--work-item-thumbnail-green": "#def0d8",
  "--work-item-thumbnail-orange": "#ffe2c6",
  "--work-item-thumbnail-lavender": "#e1d8ff",
};

const workItemDarkSources = {
  "--work-item-foreground": "var(--text)",
  "--work-item-muted-foreground": "var(--muted)",
  "--work-item-border": "var(--line)",
  "--work-item-hover-background": "rgba(255, 255, 255, 0.055)",
  "--work-item-thumbnail-gradient": "linear-gradient(145deg, rgba(255, 255, 255, 0.14), transparent)",
  "--work-item-thumbnail-neutral": "#344035",
};

const progressLightSources = {
  "--progress-foreground": "var(--text)",
  "--progress-label-foreground": "var(--muted)",
  "--progress-track-background": "rgba(25, 27, 23, 0.08)",
  "--progress-indicator-background": "var(--accent-strong)",
};

const progressDarkSources = {
  "--progress-foreground": "var(--text)",
  "--progress-label-foreground": "var(--muted)",
  "--progress-track-background": "rgba(255, 255, 255, 0.09)",
};

const themeMappings = {
  "--ui-background": "--bg",
  "--ui-foreground": "--text",
  "--ui-card": "--surface",
  "--ui-card-foreground": "--text",
  "--ui-popover": "--surface-strong",
  "--ui-popover-foreground": "--text",
  "--ui-primary": "--accent",
  "--ui-primary-foreground": "--sidebar",
  "--ui-secondary": "--surface-soft",
  "--ui-secondary-foreground": "--text",
  "--ui-muted": "--surface-soft",
  "--ui-muted-foreground": "--muted",
  "--ui-accent": "--accent-soft",
  "--ui-accent-foreground": "--text",
  "--ui-destructive": "--danger",
  "--ui-success": "--accent-strong",
  "--ui-warning": "--warning",
  "--ui-border": "--line",
  "--ui-input": "--line",
  "--ui-ring": "--accent-strong",
  "--ui-sidebar": "--sidebar",
  "--ui-sidebar-primary": "--accent",
  "--ui-sidebar-primary-foreground": "--sidebar",
  "--ui-sidebar-accent": "--sidebar-soft",
  "--ui-sidebar-ring": "--accent",
  "--ui-shadow-color": "--text",
};

for (const [name, value] of Object.entries(demoLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(demoDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(buttonLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(buttonDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(iconButtonLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(iconButtonDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(utilityToggleLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(utilityToggleDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(searchInputLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(searchInputDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(navigationItemLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(badgeLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(statusPillLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(statusPillDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(panelLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(panelDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(sectionHeaderLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(sectionHeaderDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(moduleCardLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(moduleCardDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(workItemLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(workItemDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, value] of Object.entries(progressLightSources)) {
  assertSingleValue(lightTheme, name, value);
}
for (const [name, value] of Object.entries(progressDarkSources)) {
  assertSingleValue(darkTheme, name, value);
}
for (const [name, source] of Object.entries(themeMappings)) {
  assertSingleValue(lightTheme, name, `var(${source})`);
}

const forbiddenDarkPrefix = /^--(?:space-|font-size-|font-weight-|line-height-|radius-|shadow-|color-neutral-|z-index-|layout-|font-(?:ui|content|code))/;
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
