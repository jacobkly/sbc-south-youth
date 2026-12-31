import { iconSvg } from "@/lib/portal/install";

// The icon the PNGs are drawn from, for browsers that can use an SVG.
export function GET() {
  return new Response(iconSvg("apple-icon.png"), { headers: { "Content-Type": "image/svg+xml" } });
}
