import { cn } from "cn";

/** The church's mark as two shapes, in a 334 by 363 box: the ribbon, and the cross it wraps. */
const MARK_RIBBON =
  "M278.5 83C299 88 318 97 333 111L328 178C312 196 286 211 260 218C290 226 308 240 308 261C307 300 264 328.7 210 328.7C190 328.7 172 325 156 320V362.7H140C138 285 85 237 32 205C18 197 8 187 3 177L.3 129C10 105 35 94 61.5 87C56 100 52 116 50 130.5C35 135 9.5 143 9.5 155C9.5 163 17 165 32 171C75 188 112 215 129 246C138 262 142 280 157 286C173 289 190 291.8 211 291.8C235 291.8 262 287 280 279C287 276 292 273 292 268.5C292 262 282 259 272 256C240 246 205 239 171.5 235.7L174.5 202C230 193.5 272 182 300 168.5C315 161 328.5 152 328.5 144C328.5 125 275 119 247.5 118C255 106 266 93 278.5 83Z";
const MARK_CROSS =
  "M141 .3L177 21L171.7 72.3C190 72.3 206 72.5 219 73.2C234 74 249 76.5 264 79.2C252 90 241 104 233.5 117.2L169.3 116L156.7 279.7C151 274.5 145 266 141 256.5V116.5C115 118 88 122 63.8 126.7C66 111 71 95 77 81.8C98 76.5 119 74 141 72.7Z";

/**
 * The finances icon: a green ribbon and a white cross on a dark tile. It's the
 * same drawing as `src/app/icon.svg`, so change both together. The public
 * site's ribbon is blue and the portal's is white. Decorative: the name always
 * sits beside it. A light ring keeps the tile's edge on dark themes.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "flex shrink-0 items-center justify-center rounded-lg bg-logo-tile shadow-sm ring-1 ring-black/10 dark:ring-white/25",
        className,
      )}
    >
      <svg viewBox="0 0 334 363" className="h-3/4 w-auto" focusable="false">
        <path d={MARK_RIBBON} className="fill-logo-ribbon" />
        <path d={MARK_CROSS} className="fill-logo-cross" />
      </svg>
    </span>
  );
}
