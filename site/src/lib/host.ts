import { site } from "../content/site";
import { securityHeaders, type HeaderMode } from "./security-headers";

/**
 * The leader portal is part of this app but lives on its own host. Its
 * pages sit under a real `/portal` folder, and these rewrites serve that
 * folder at the root of the portal host and hide it everywhere else.
 *
 * It's all `next.config` rewrites and headers, decided at build time and
 * matched before any app code runs. The proxy, which keeps the portal's
 * sign-in fresh, matches the portal host too, so the public host never
 * runs portal code, touches Supabase, or sets a cookie.
 */

/**
 * A host whose first label is `portal`, or starts with `portal-` for
 * another environment: `portal.sbcsouthyouth.com`, `portal.localhost`.
 * Next drops the port, lowercases the host, and matches the whole of it.
 */
export const PORTAL_HOST = String.raw`portal(?:-[a-z0-9-]+)?\..+`;

export const ON_PORTAL_HOST = [{ type: "host" as const, value: PORTAL_HOST }];

/**
 * The public site that goes with a portal address: the same host without
 * its portal label, so a local portal links to the local site and the
 * staging portal to staging. Anything else gets the real site.
 */
export function publicSiteUrl(portalUrl: string): string {
  try {
    const url = new URL(portalUrl);
    const host = /^portal(?:-([a-z0-9-]+))?\.(.+)$/.exec(url.host);
    if (!host) return site.url;
    const [, environment, rest] = host;
    return `${url.protocol}//${environment ? `${environment}.` : ""}${rest}`;
  } catch {
    return site.url;
  }
}

/**
 * Every path except the root, Next's own files, and anything with a file
 * extension (icons, the share image, robots.txt, calendar files).
 */
export const PAGE_PATH = String.raw`/:path((?!_next/)(?!.*\.[^/]+$).+)`;

/**
 * Where a rewrite sends a path that shouldn't exist. Folders starting with
 * an underscore are private in the App Router, so no page can claim it and
 * Next answers with its 404.
 */
export const NO_PAGE_PATH = "/_no-page";

/**
 * The portal's draft preview, on the portal host. It renders a draft with
 * the public site's own components and styles, so the editors show it in a
 * frame, and it's the one page a frame may show.
 */
export const PREVIEW_PATH = "/preview";

type HostCondition = (typeof ON_PORTAL_HOST)[number];
type Rewrite = { source: string; destination: string; has?: HostCondition[]; missing?: HostCondition[] };

/**
 * `beforeFiles` rewrites that put the portal on its host and nowhere else.
 * Next runs every one in order on the path the one before left, so the
 * order matters.
 */
export function portalRewrites(): Rewrite[] {
  return [
    // No host reaches the folder by its real path. On the portal host, the
    // page rule below then sends this to the portal's 404.
    { source: "/portal/:path*", destination: NO_PAGE_PATH },
    // Search engines stay out of the portal, which has nothing to list.
    { source: "/robots.txt", has: ON_PORTAL_HOST, destination: "/portal/robots.txt" },
    { source: "/sitemap.xml", has: ON_PORTAL_HOST, destination: NO_PAGE_PATH },
    // Its own home screen app and icons. The icons keep the names the root
    // layout links to, so the same tags give each host its own.
    { source: "/manifest.webmanifest", has: ON_PORTAL_HOST, destination: "/portal/manifest.webmanifest" },
    {
      source: String.raw`/:file(icon\.svg|icon\.png|apple-icon\.png|icon-512\.png)`,
      has: ON_PORTAL_HOST,
      destination: "/portal/icons/:file",
    },
    // Browsers read what the file holds, not its name, so a PNG works here.
    { source: "/favicon.ico", has: ON_PORTAL_HOST, destination: "/portal/icons/icon.png" },
    { source: PAGE_PATH, has: ON_PORTAL_HOST, destination: "/portal/:path" },
    // Last, so no rule here sees the path it makes.
    { source: "/", has: ON_PORTAL_HOST, destination: "/portal" },
  ];
}

/**
 * The portal's old addresses, so a link in an email or a saved bookmark
 * still lands somewhere. Not permanent, so a browser never holds on to one.
 */
export function portalRedirects() {
  return [
    { source: "/posts/:path*", destination: "/events" },
    { source: "/photos", destination: "/events" },
    { source: "/calendar", destination: "/events" },
    ...["/forms", "/sign-ups"].flatMap((old) => [
      { source: old, destination: "/events" },
      { source: `${old}/person/:path*`, destination: "/events/sign-up/:path*" },
      { source: `${old}/:id/:path*`, destination: "/events/:id/sign-ups/:path*" },
    ]),
    { source: "/email", destination: "/system/email" },
  ].map((redirect) => ({ ...redirect, has: ON_PORTAL_HOST, permanent: false }));
}

type HeaderRule = {
  source: string;
  has?: HostCondition[];
  missing?: HostCondition[];
  headers: { key: string; value: string }[];
};

/**
 * Headers for every response. Each host gets its own security policy,
 * since a browser enforces every policy it's sent. Both show the site's
 * photos from Supabase Storage. The portal's also lets its pages call
 * Supabase, show photos picked on the device, and frame the draft
 * preview. The public site's lets its pages load Cloudflare Turnstile for
 * the message forms instead. Every public page allows it, since a link
 * opens a form page without a reload, and the page keeps the policy it
 * loaded with. Until the site is indexed, every page also tells search
 * engines to leave it out.
 */
export function siteHeaders({ indexed, ...mode }: HeaderMode & { indexed: boolean }, supabaseUrl: string | undefined): HeaderRule[] {
  const supabase = supabaseUrl ? [new URL(supabaseUrl).origin] : [];
  const noindex = { key: "X-Robots-Tag", value: "noindex, nofollow" };
  const portal = { ...mode, connect: supabase, images: ["blob:", ...supabase], framesSelf: true };
  return [
    {
      source: "/:path*",
      missing: ON_PORTAL_HOST,
      headers: [...securityHeaders({ ...mode, images: supabase, turnstile: true }), ...(indexed ? [] : [noindex])],
    },
    {
      source: "/:path*",
      has: ON_PORTAL_HOST,
      headers: [...securityHeaders(portal), noindex],
    },
    // Comes last, so its framing headers replace the ones above. The editors frame it.
    { source: PREVIEW_PATH, has: ON_PORTAL_HOST, headers: securityHeaders({ ...portal, framedBySelf: true }) },
  ];
}
