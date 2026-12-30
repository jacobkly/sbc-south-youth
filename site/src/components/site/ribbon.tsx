import { MARK_CROSS, MARK_RIBBON } from "./logo";
import s from "./ribbon.module.css";

/**
 * The ribbon that hangs from the mark on Home and runs down the page. It's
 * drawn as SVG in hundredths of the page width: browsers snap boxes to whole
 * pixels, which left a step where a straight band met a curve.
 */

/** The mark's width, and its tail's left edge, on wide screens and phones. */
const MARK = { wide: { width: 34, x: 78 }, phone: { width: 44, x: 71 } } as const;

/** The band is as wide as the mark's tail: 16 of its 334 units. */
const bandWidth = (size: keyof typeof MARK) => (MARK[size].width * 16) / 334;

/** Each straight stretch's left edge. The `side` one runs beside inner pages. */
const BANDS = {
  first: { wide: 78, phone: 71, className: s.front },
  second: { wide: 8, phone: 4, className: s.fold },
  third: { wide: 88, phone: 91, className: s.front },
  side: { wide: 92, phone: 95, className: s.front },
} as const;

/** Where it turns. Each path starts and ends on the bands above and below it. */
const TURNS = {
  wide: {
    sunday: { h: 40, a: "M78 0C78 14 58 13 42 19C31 23 26 30 24 40H34C36 33 42 28 51 25C68 19 79.63 17 79.63 0Z" },
    event: {
      h: 26,
      a: "M8 0C8 14 38 16 104 21V14C44 11 9.63 11 9.63 0Z",
      b: "M104 15C93 15 88 19 88 26H89.63C89.63 22.5 94 21.5 104 22Z",
    },
    end: { h: 24, a: "M88 0C88 14 60 18 0 18V24H100V18C93 16.5 89.63 11 89.63 0Z" },
  },
  phone: {
    sunday: { h: 60, a: "M71 0C71 19 52 19 34 27C21 33 15 44 13 60H28C30 49 37 42 48 37C65 30 73.1 24 73.1 0Z" },
    event: {
      h: 46,
      a: "M4 0C4 27 42 31 106 34V19C50 18 6.1 19 6.1 0Z",
      b: "M106 23C95 23 91 33 91 46H93.1C93.1 39 97 36 106 36Z",
    },
    end: { h: 40, a: "M91 0C91 22 60 30 0 30V40H100V31C96 28 93.1 19 93.1 0Z" },
  },
} as const;

const SIZES = ["wide", "phone"] as const;

/** A straight stretch, the full height of its section. `--down` ends it early, where a turn takes over. */
export function Band({ at, className = "" }: { at: keyof typeof BANDS; className?: string }) {
  return (
    <svg className={`${s.band} ${className}`} viewBox="0 0 100 1" preserveAspectRatio="none" aria-hidden="true">
      {SIZES.map((size) => (
        <rect
          key={size}
          x={BANDS[at][size]}
          width={bandWidth(size)}
          height="1"
          className={`${BANDS[at].className} ${s[size]}`}
        />
      ))}
    </svg>
  );
}

export function Turn({ to, className = "" }: { to: "sunday" | "event" | "end"; className?: string }) {
  return SIZES.map((size) => {
    const turn = TURNS[size][to];
    return (
      <svg
        key={size}
        viewBox={`0 0 100 ${turn.h}`}
        className={`${s.turn} ${s[size]} ${className}`}
        aria-hidden="true"
      >
        {"b" in turn && <path d={turn.b} className={s.front} />}
        <path d={turn.a} className={"b" in turn ? s.fold : s.front} />
      </svg>
    );
  });
}

/** The mark the ribbon hangs from, drawn in the same units, so its tail runs straight into the band. */
export function BigMark({ className = "" }: { className?: string }) {
  return SIZES.map((size) => {
    const { width, x } = MARK[size];
    return (
      <svg
        key={size}
        viewBox={`0 0 100 ${(width * 363) / 334}`}
        className={`${s.mark} ${s[size]} ${className}`}
        aria-hidden="true"
      >
        <g transform={`translate(${x - (width * 140) / 334}) scale(${width / 334})`}>
          <path d={MARK_RIBBON} className={s.front} />
          <path d={MARK_CROSS} fill="var(--text)" />
        </g>
      </svg>
    );
  });
}
