// Shared class strings, built only from theme tokens.
// Panel controls are 44px on touch layouts and tighten to Figma-like 32px rows from lg (pointer) up.
// Font sizes on form controls need `!`: globals.css sets an unlayered `font: inherit` on button/input/select, which
// beats layered utilities.

export const focusRing = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-foreground";

export const secondaryButton = "border border-border bg-transparent text-foreground hover:bg-muted";

export const label = "text-xs font-medium uppercase tracking-wide text-muted-foreground";

/** A right-panel section: title row, then its controls; sections are divided by rules, not cards. */
export const panelSection = "space-y-3 border-b border-border px-4 py-4";
export const sectionTitle = "text-xs font-semibold text-foreground";

/** Compact sizing for panel buttons and fields from lg up. */
export const dense = "lg:min-h-8 lg:text-xs!";
export const panelButton = `${secondaryButton} ${dense} lg:px-3`;

export const select = "min-h-11 w-full cursor-pointer appearance-none rounded-lg border border-border bg-card pl-3 pr-10 text-base text-foreground disabled:opacity-50 sm:text-sm! lg:min-h-8 lg:rounded-md lg:text-xs!";
