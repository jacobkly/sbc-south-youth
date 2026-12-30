/**
 * Search engines stay out until `SITE_INDEXED=true` is set where the site
 * is built, so people with the link can use it before it shows up in a
 * search. It's read at build time.
 */
export function isIndexable(env: Record<string, string | undefined>): boolean {
  return env.SITE_INDEXED === "true";
}
