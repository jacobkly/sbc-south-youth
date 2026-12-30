# Recipes

Class names and parts to copy. Paths are in `finances/src`.

## Where things are

| Part | File |
| --- | --- |
| Tokens, variants, `page-title`, `section-title` | `app/globals.css` |
| Shell, `NarrowPage` | `components/nav/app-shell.tsx` |
| What each role sees in the nav | `components/nav/nav-items.ts` |
| Tab bar, top bar, sidebar, rail | `components/nav/` |
| The plus and its sheet | `components/nav/add-button.tsx`, `add-sheet.tsx` |
| Search | `components/nav/search-sheet.tsx`, `lib/nav/search.ts` |
| Back link | `components/nav/back-link.tsx` |
| Big number | `components/money.tsx` (`Headline`, `Money`) |
| Change since last period | `components/trend.tsx` |
| "See all" link beside a section title | `components/section-link.tsx` |
| Underlined words that switch a view | `components/ui/text-toggle.tsx` |
| Label, control, hint, and error | `components/form-field.tsx` |
| Dot and word status | `components/requests/status-badge.tsx` |
| Bottom sheet or dialog | `components/ui/responsive-sheet.tsx` |
| Chart margins, table, and tick labels | `components/reports/report-chart.tsx` |

`Card` is a section with a title and no box. It keeps the shadcn name so older code still works.

## Variants

| Variant | When |
| --- | --- |
| `desktop:` / `touch:` | Mouse or finger, at any width |
| `wide:` | 1024 px and up, with the sidebar |
| `rail:` | A PC window from 640 to 1023 px |
| `typing:` | A text field has focus |

`DESKTOP_QUERY` in `lib/media.ts` must match `desktop`.

## Row in a list

The fill reaches a little past the text on both sides, so the text lines up with the rest of the page.

```tsx
<Link className="-mx-2 flex min-h-16 items-center gap-3 rounded-2xl px-2 py-3 outline-none hover:bg-muted focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:ring-inset @4xl:-mx-3 @4xl:px-3 @4xl:py-3.5">
  <span className="min-w-0 flex-1">
    <span className="block truncate text-[1.0625rem] font-semibold">{name}</span>
    <span className="block truncate text-sm text-muted-foreground">{details}</span>
  </span>
  …
</Link>
```

A row that opens a sheet is a `<button type="button">` with `text-left` and `w-[calc(100%+1rem)]`. A row nobody can open is a plain `<div>`.

## Two columns on a wide screen

```tsx
<div className="grid grid-cols-[minmax(0,1fr)] gap-12 @4xl/main:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)] @4xl/main:gap-x-16">
```

## Labels and values

```tsx
const DETAIL = "grid grid-cols-[7.5rem_minmax(0,1fr)] items-baseline gap-4 py-4";

<dl className="divide-y">
  <div className={DETAIL}>
    <dt className="text-muted-foreground">Purchase date</dt>
    <dd>Oct 2, 2026</dd>
  </div>
</dl>
```

## Section

```tsx
<section aria-labelledby="latest">
  <div className="flex items-baseline justify-between gap-4">
    <h2 id="latest" className="section-title">Latest</h2>
    <SectionLink href="/admin/requests">See all</SectionLink>
  </div>
  …
</section>
```

## Form

```tsx
<NarrowPage>
  <BackLink fallbackHref="/admin/requests" fallbackLabel="Requests" />
  <h1 className="page-title">New request</h1>
  <form className="space-y-7">
    <FormField id="note" label="Note" optional error={errors.note}>
      <Textarea id="note" aria-describedby={describedBy("note", errors.note)} />
    </FormField>
    <Button size="lg" className="w-full">Save</Button>
  </form>
</NarrowPage>
```

- A radio tile is `h-12 cursor-pointer rounded-lg border px-3`.
- A switch row is open, with `min-h-12`, the words on the left, and the switch on the right.
- Errors show beside their field after a failed save, and focus goes to the first one.

## Sheet

The body uses `px-5`, matching `SheetHeader` and `SheetFooter`. A list of rows with a hover fill uses `px-3`, so its text still lines up.

## Floating tab bar

`<main>` keeps `pb-[calc(8rem+env(safe-area-inset-bottom))]` on phones, so the last thing on a page clears the bar.

## Known traps

- `@container` has to be on a parent, never on the element that uses the query.
- The Tailwind form for "below this width" is `@max-2xl/main:`.
- Elements built in a server component and passed to a client one inside an array need a `key`.
- Never update React state straight from a `currententrychange` listener. Put it in a `queueMicrotask`, as `BackLink` does.
- Charts can look blank in full-page screenshots. Scroll to them in a real window before calling it a bug.
