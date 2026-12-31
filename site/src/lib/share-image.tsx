import { cacheLife } from "next/cache";
import { ImageResponse } from "next/og";
import { MARK_CROSS, MARK_RIBBON } from "@/components/site/logo";
import { home } from "@/content/home";
import { site } from "@/content/site";
import { getPhotos } from "@/lib/content/loaders";
import { SHARE_SIZE, fontFileUrl, titleSize } from "./share";

/**
 * The link preview posters: what shows up when someone shares a page in
 * a group chat. Drawn like the site, near-black with big type and
 * the mark. They're made when the site builds.
 */

// The site's colors, from globals.css.
const colors = { bg: "#0b0b0f", text: "#f5f3ee", muted: "#a7a5a0", accent: "#3db1ff" };

/** A Google font as a TrueType file, or null so the poster falls back to the built-in font. */
async function googleFont(family: string): Promise<ArrayBuffer | null> {
  try {
    const css = await fetch(`https://fonts.googleapis.com/css2?family=${family}`, { signal: AbortSignal.timeout(10_000) });
    const file = css.ok ? fontFileUrl(await css.text()) : null;
    if (!file) return null;
    const font = await fetch(file, { signal: AbortSignal.timeout(10_000) });
    return font.ok ? await font.arrayBuffer() : null;
  } catch {
    return null;
  }
}

/**
 * Unbounded, like the site's headlines, and Onest for the small text. Cached, so they download once per build.
 */
async function posterFonts() {
  "use cache";
  cacheLife("max");
  const [display, text] = await Promise.all([
    googleFont("Unbounded:wght@600"),
    googleFont("Onest:wght@600"),
  ]);
  return [
    display && { name: "Unbounded", data: display, weight: 600 as const, style: "normal" as const },
    text && { name: "Onest", data: text, weight: 600 as const, style: "normal" as const },
  ].filter((font) => font !== null);
}

/**
 * A photo as a data URL, or null if it can't be fetched, so slow Storage
 * never breaks the build. The renderer reads JPEG and PNG but not WebP, so
 * a photo shrunk to WebP gets the plain poster instead, and a JPEG from
 * an iPhone shows. Cached, so rebuilding an event's poster doesn't
 * download its photo again.
 */
export async function sharePhoto(src: string): Promise<string | null> {
  "use cache";
  cacheLife("days");
  try {
    const response = await fetch(src, { signal: AbortSignal.timeout(10_000) });
    const type = response.headers.get("content-type") ?? "";
    if (!response.ok || !/^image\/(jpeg|png)/.test(type)) return null;
    const data = Buffer.from(await response.arrayBuffer()).toString("base64");
    return `data:${type};base64,${data}`;
  } catch {
    return null;
  }
}

export type SharePoster = {
  /** The small line over the title, in the accent. */
  eyebrow?: string;
  title: string;
  /** A line under the title, like the time and place. */
  detail?: string;
  /** A photo behind it all, from sharePhoto. */
  photo?: string | null;
};

export async function sharePoster({ eyebrow, title, detail, photo }: SharePoster): Promise<ImageResponse> {
  const size = titleSize(title);
  const fonts = await posterFonts();

  return new ImageResponse(
    <div
      style={{
        position: "relative",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        padding: 72,
        backgroundColor: colors.bg,
        color: colors.text,
        fontFamily: "Onest",
        fontWeight: 600,
      }}
    >
      <Backdrop photo={photo} />

      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <Mark height={56} />
          <span style={{ fontSize: 30 }}>{site.name}</span>
        </div>
        <span style={{ fontSize: 26, color: photo ? "rgba(255,255,255,0.8)" : colors.muted }}>
          {new URL(site.url).host}
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", maxWidth: 1000 }}>
        {eyebrow && (
          <span style={{ fontSize: 28, color: colors.accent }}>{eyebrow}</span>
        )}
        <span
          style={{
            marginTop: eyebrow ? 18 : 0,
            fontFamily: "Unbounded",
            fontSize: size,
            lineHeight: 1.05,
            letterSpacing: -0.03 * size,
          }}
        >
          {title}
        </span>
        {detail && <span style={{ marginTop: 26, fontSize: 30, color: "rgba(255,255,255,0.8)" }}>{detail}</span>}
      </div>
    </div>,
    { ...SHARE_SIZE, fonts: fonts.length > 0 ? fonts : undefined },
  );
}

/** The Home poster: the hero photo and headline. The links page shares it too. */
export const homePosterAlt = `${site.name}: ${home.hero.title}`;

export async function homePoster(): Promise<ImageResponse> {
  const hero = (await getPhotos()).spots["home-hero"];
  const photo = hero ? await sharePhoto(hero.src) : null;
  return sharePoster({ title: home.hero.title, detail: site.tagline, photo });
}

/** The church's mark, a blue ribbon and a white cross unless told otherwise. */
function Mark({ height, cross = colors.text }: { height: number; cross?: string }) {
  return (
    <svg viewBox="0 0 334 363" width={(height * 334) / 363} height={height}>
      <path d={MARK_RIBBON} fill={colors.accent} />
      <path d={MARK_CROSS} fill={cross} />
    </svg>
  );
}

/** A photo under a dark fade, or the mark running off the plain poster. */
function Backdrop({ photo }: { photo?: string | null }) {
  const fill = { position: "absolute", top: 0, left: 0, width: SHARE_SIZE.width, height: SHARE_SIZE.height } as const;

  if (!photo) {
    return (
      <div style={{ position: "absolute", top: 90, right: -150, display: "flex", opacity: 0.22 }}>
        <Mark height={760} cross={colors.accent} />
      </div>
    );
  }
  return (
    <div style={{ ...fill, display: "flex" }}>
      {/* eslint-disable-next-line @next/next/no-img-element -- drawn to a PNG, not a page */}
      <img src={photo} alt="" style={{ ...fill, objectFit: "cover" }} />
      <div
        style={{
          ...fill,
          backgroundImage: "linear-gradient(to top, rgba(0,0,0,0.95) 0%, rgba(0,0,0,0.6) 50%, rgba(0,0,0,0.35) 100%)",
        }}
      />
    </div>
  );
}
