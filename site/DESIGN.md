# Design

How the public site looks, and the rules that keep new pages in the same style. The portal has its own look, shared with finances.

## The idea

Big photos, wide type, and one ribbon. The church's mark is a ribbon folded over a cross. On Home the ribbon hangs from the mark, folds past each part, and lands at the bottom. On inner pages it runs down the right side into the footer. Everything else stays quiet, so the ribbon and the photos do the work.

People come for facts: when, where, and what's on. Each page answers one question and stops.

## Color

Dark only. The tokens are in `src/app/globals.css`, and nothing else holds a color, except the shades over photos.

| Token | Use |
| --- | --- |
| `bg` | The page, near-black |
| `surface`, `surface-2` | Form fields, and what sits a step above the page |
| `fg`, `muted` | Text, and text that can wait |
| `line`, `line-strong` | Rules between rows, and edges of things people press or type in |
| `accent`, `on-accent` | The ribbon, the main button, today on the calendar |
| `fold` | The back of the ribbon, only where it folds |
| `picked`, `danger` | A picked choice, and a problem in a form |

Sky blue means the ribbon or something to press. Don't use it to decorate. The mark follows the same rule everywhere, icons included: a blue ribbon and a white cross, on near-black.

## Type

Unbounded for headings, Onest for the rest. Unbounded runs wide, so it's set tight and never in all capitals. Use the scale (`text-display`, `text-h1`, `text-h2`, `text-h3`, `text-body`, `text-small`), and no size below `text-small`. No heading ends in a period, and there are no small labels above headings.

## Layout

- The page fills the screen up to 2560 px, then stops and centers. Sizes follow the page's width with `cqw`.
- The layout changes once, at 768 px. Phones get one column.
- An inner page is a `PageHead`, then a `PageBody` of short `Part`s, all from `src/components/site/page-parts.tsx`. On wide screens a part's title sits to the left of its text, so lines stay short without leaving half the screen empty.
- A page without a photo leaves out `art` and the ribbon.
- Corners are 6 px (`rounded-box`). Rows are split by thin lines. No cards, no shadows, no gradients except the shade behind words on a photo.

## The ribbon

It's one band, drawn as SVG in `src/components/site/ribbon.tsx`, in hundredths of the page's width so the straight parts and the turns always meet. It doesn't move, and it never runs behind text people need to read. One ribbon a page.

## Photos

`Photo` shows the photo a site editor placed in a spot, or the drawing in `src/assets/art` until there's one. Words on a photo always sit on a shade. A new spot goes in `src/lib/photo-spots.ts`. Alt text says what's going on, never who's in it.

## Motion

A press shrinks a button a little, and a field that shows up after a choice rises into place. The top bar slides away going down the page and back going up. That's all. A photo further down fades in over a faint mark. If the next page takes a moment, our mark shows on a dark screen until it's there, and never on a quick one. They all stop when the phone asks for less motion.

## Words

Say it once, in plain words, the way a leader would say it in person. One line under a title, and two or three short sentences in a part. Never make up a fact about the church: mark it `TODO(leadership)`.

## Checks

Look at each page at 375, 768, 1280, and 1920 px, and with a very long and an empty list. Every tap target is at least 44 px, and everything works from a keyboard.
