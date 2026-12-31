import "server-only";
import { ImageResponse } from "next/og";
import { iconSvg, PORTAL_ICONS, type PortalIcon } from "./install";

/** One of the portal's icons as a PNG, drawn from its SVG. */
export function drawIcon(file: PortalIcon): ImageResponse {
  const size = PORTAL_ICONS[file];
  const svg = Buffer.from(iconSvg(file)).toString("base64");
  return new ImageResponse(
    // eslint-disable-next-line @next/next/no-img-element -- drawn to a PNG, not a page
    <img src={`data:image/svg+xml;base64,${svg}`} width={size} height={size} alt="" />,
    { width: size, height: size },
  );
}
