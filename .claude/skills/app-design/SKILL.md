---
name: app-design
description: The look, layout, navigation, and flow of the signed-in apps (finances and the leader portal). Use it before building, restyling, or reviewing any screen, form, list, sheet, chart, or navigation in `finances/` or the portal part of `site/`. It doesn't cover the public website, which has its own look.
---

# App design

These are working tools, used mostly on an iPhone, a few minutes at a time. A screen should say its one important thing first, then get out of the way. The look is calm: white or near-black, big type, open space, and color only where it means something.

Finances is the reference. When this file and the finances code disagree, the code wins, and this file needs a fix. Copy code from `finances/`, never import across apps.

- For ready-made class names and code to copy, read [references/recipes.md](references/recipes.md).
- For the portal's own nav, parts, and rules, read [references/portal.md](references/portal.md).

## Before you start a screen

Answer these first. If you can't, the layout won't fix it.

1. What does someone open this screen to find out or do? That goes at the top.
2. What's waiting on them? That comes second.
3. What does it show today? A redesign keeps all of it. Regroup or move information, but never drop it, and never drop a feature.
4. How does someone get here, and how do they get back?

## Principles

1. **One main thing per screen.** Home and Reports open with one big number. A form opens with its first field. A list opens with its first rows.
2. **Every place is in view or one named tap away.** No "More" tab and no menu named after nothing.
3. **Say it once.** Don't repeat a number on the same screen, title a page with the word already lit in the nav, or add a button that does what the nav does.
4. **Space separates, not boxes.** Sections sit open on the page. A fill or border means "you can press this" or "read this first".
5. **Color means something.** Cafe is orange, youth is teal, and each status has its own color. Everything else is ink and grey. The one exception is the logo: finances' ribbon is green, the portal's is white, and the public site's is blue. That green stays in the logo.
6. **Words stay plain.** Short labels, the words people use, and no hint that says what the label already said.

## Shell and navigation

| Screen | Navigation |
| --- | --- |
| Phone, upright tablet | Top bar and floating tab bar |
| PC window, 640 to 1023 px, with a mouse | Icon rail |
| 1024 px and up | Sidebar |

- **Tab bar:** two tabs, a big plus, two tabs. Pick the four places people go most. The plus is a solid ink circle that stands above the bar, with a plain plus icon. It opens a sheet of everything this person can add, or goes straight there when there's only one thing.
- **Top bar:** logo, a wide "Search or go to…" pill, Activity, and the person's picture. It slides away scrolling down and comes back on the first scroll up, or when something in it takes focus. The rule is `tuckBar` in `finances/src/lib/nav/scroll-bar.ts`.
- **Search goes places too.** Every button that opens it says "Search or go to…", apart from the rail, which only fits "Search". Before someone types, its sheet shows every place they can go as cards with an icon and a name, so nothing on a phone is only in a menu. Typing turns that into a list of matches.
- **Add:** the middle of the tabs on a phone. On a PC it's at the top of the sidebar or rail, right under the app switcher, never at the bottom.
- **Account menu:** Account, Settings, theme, the other app, and sign out, all behind the picture. On a phone that's top right. On a PC it's the bottom of the sidebar.
- A place without a tab still needs a home. Payees sits beside the Requests title on phones, and lights the Requests tab.
- `navFor` in each app's `nav-items.ts` decides everything a role sees. Every nav part reads it, so no part has its own list.
- The bars are solid. Never put see-through or blurred bars over content.
- The tab bar hides while the keyboard is up (`typing:hidden`).

## Width and columns

- The shell's `<main>` is the only width container: centered, `max-w-[clamp(80rem,68vw,140rem)]`. It grows with the monitor and always leaves room at the sides. Pages never set `max-w-*`.
- On a wide screen, fill the width with columns, not longer lines. Use `@…/main` container queries, never viewport breakpoints. `@4xl/main` is the usual step from one column to two.
- Forms, settings, and single-record screens sit in `NarrowPage` (48rem). Very wide text and fields are hard to use.
- A grid that only sets columns from `@4xl/main` needs a base of `grid-cols-[minmax(0,1fr)]`, or long text pushes phones sideways.

## Type

| Use | Class |
| --- | --- |
| The screen's one number | `Headline`, 3.25 to 3.75rem on phones, 5.25rem on wide screens |
| Page title | `page-title`, 2rem |
| Section title | `section-title`, 1.5rem |
| Row name and amount | `text-[1.0625rem] font-semibold` |
| Body | `text-base` |
| Second line, status | `text-sm` (15 px here) |
| Smallest allowed | `text-xs` (13 px here) |

- Headings use Bricolage Grotesque through `font-heading`. Everything else is Geist.
- Numbers always get `tabular-nums`. Big amounts use `Money`, with small raised cents.
- **Page titles:** every page has one `h1`. Make it `sr-only` when the lit tab already says it (Home, Income, Reports). Show it everywhere else.
- Fields are at least 16 px, so iPhones don't zoom in on them.

## Color

Tokens live in `finances/src/app/globals.css`. Components use tokens only, never a hex value or a Tailwind palette color like `amber-500`.

| Token | Means |
| --- | --- |
| `foreground`, `primary` | Ink: text, the main button, income in charts |
| `muted-foreground` | Labels and second lines |
| `muted` | Hover, the lit tab, quiet fills |
| `card` | A notice or a grey panel |
| `cafe`, `youth` | Those two groups, everywhere they appear |
| `spent` | Expenses in charts |
| `review`, `info`, `pay`, `good`, `destructive` | Statuses |

- Two themes, light and dark, plus "match this device". Check both.
- A status is a dot and a word in its color. Never color alone.
- Good and bad changes stay grey with an arrow, since less spending isn't always good.
- A new meaning needs a new token, checked at 4.5:1 for text and 3:1 for marks in both themes.

## Space and shape

- Phone sides are 20 px. Sections are 48 px apart (`space-y-12` or `gap-12`), form fields 28 px (`space-y-7`), import steps 40 px (`space-y-10`). When in doubt, add space.
- Buttons, tabs, and chips are pills. Fields and notices are `rounded-lg`. Rows are `rounded-2xl` so their hover fill has soft ends.
- Only things that float have a shadow: the tab bar, sheets, and menus.
- Lines (`divide-y`) go between label and value pairs. Lists of rows use space instead.

## Parts

- **Buttons:** one solid button per screen or sheet. Others are outline, secondary, or ghost. 44 px tall, and 52 px (`lg`) for a form's submit.
- **Fields:** 48 px tall with the label above, through `FormField`. Mark optional fields, not required ones. An error replaces the hint.
- **Choices:** 2 to 4 short options are tiles or a `TextToggle`. More go in a select. On and off is a switch in an open row, not a box.
- **Lists:** the whole row is the target, at least 64 px tall: name and amount on the first line, quiet details below, status on the right.
- **Sheets:** `ResponsiveSheetContent` is a bottom sheet on touch and a dialog with a mouse. Use one for a short job that comes back to the same screen. A long form gets its own page. Close is a round button in the top corner, level with the title or the search field, and it stays put while the rest scrolls.
- **Notices:** one `Alert` for something to act on. Never stack them, and never use one for a tip.
- **Confirmations:** only for what's hard to undo. The button says what it does ("Cancel request"), never "OK" or "Yes".

## Charts

- Color follows the thing, never its rank: cafe stays orange when it's alone.
- Two or more series get a legend. Text stays in text colors, with a colored mark beside it.
- Every chart has "Show the numbers" (`ChartNumbers`) with the same data as a table.
- One scale per chart. Use a sentence when there are only one or two points.

## Every screen has all its states

- **Loading:** a `loading.tsx` with skeletons in the shape of the real page, and the real title. Nothing jumps when data arrives.
- **Empty:** say what will be here, and how to add the first one if they can.
- **Error:** say what didn't load, with a Try again button.
- **Not allowed to change:** viewers see the same page without the controls, not greyed-out ones.
- **Long content:** a 40-character name and a seven-figure amount still fit at 375 px.

## Motion

Only `transform`, `translate`, `scale`, `opacity`, and color, at 200 ms or less. Pressing shrinks a control slightly (`active:scale-[0.98]`). Every one has a `motion-reduce:` answer. Nothing plays on its own.

## Never

- A "More" tab
- A box around every section, or a card inside a card
- A page title that repeats the lit tab
- The same number twice on one screen
- A row of equal stat cards as the top of a page
- Colored left borders on cards or notices
- Gradients, glows, glass, or blurred bars
- Sparkle or star icons, or emoji as icons
- Small capital labels above headings
- An icon in a tinted square beside every heading
- Badges with a fill for every status
- Centered text in a working screen, apart from sign-in
- Marketing words, or a sentence explaining what the screen is

## Check before you finish

1. Look at it at 375, 768, 1440, and 3440 px, in light and dark. Nothing scrolls sideways.
2. Sign in as each role that can open it.
3. On a phone, the main thing shows without scrolling, and nothing hides behind the tab bar.
4. Tab through it with a keyboard. The focus ring always shows.
5. Compare it with the old screen. Everything it showed is still there or one tap away.
6. The console is clean, and lint, types, tests, and the build pass.
