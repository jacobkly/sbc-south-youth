/*
 * Shapes for the choices in the portal's forms, so they look the same on
 * every screen. Each goes on a `Label` around its control.
 */

/** One of a few radio options, outlined and filled once it's picked. */
export const OPTION_TILE =
  "min-h-12 cursor-pointer items-center gap-3 rounded-lg border px-4 py-2.5 text-base font-normal leading-snug " +
  "has-[[aria-invalid=true]]:border-destructive has-[[data-state=checked]]:border-primary " +
  "has-[[data-state=checked]]:bg-muted";

/** One of several that can all be picked: a box, a name, and what it means, open on the page. */
export const CHECK_ROW = "min-h-12 cursor-pointer items-start gap-3.5 py-3 text-base font-normal leading-snug";

/** Something on or off: its name on the left and the switch on the right, open on the page. */
export const SWITCH_ROW =
  "min-h-12 cursor-pointer items-center justify-between gap-4 text-base font-normal leading-snug";
