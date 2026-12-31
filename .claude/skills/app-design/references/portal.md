# The portal

The portal (`site/src/app/(portal)`) has this design too. Its tokens, type, space, buttons, fields, sheets, rows, and shell are copies of finances' own. This page covers what's different.

When finances changes one of these, bring the change over:

| `finances/src` | `site/src` |
| --- | --- |
| `app/globals.css` tokens and utilities | `app/(portal)/portal.css` |
| `components/ui` | `components/portal/ui` |
| `components/nav` | `components/portal/nav` |
| `lib/nav/scroll-bar.ts` and its test | `lib/portal/nav/` |
| `components/section-link.tsx`, `components/form-field.tsx` | `components/portal/` |
| `lib/theme.ts` and its test | `lib/portal/` |

`site/src/app/globals.css` and its `glass` utility belong to the public site, and so does the draft preview in `app/(portal-preview)`. Leave them alone.

## Only in the portal

- `portal.css` scans only the portal's folders (`source(none)` and the `@source` lines).
- The `installed` variant is for the home screen app. With no browser buttons, every screen needs its own way back.
- The staging banner and `assertWritable()`.
- `LoadError`, for a section that couldn't load.

## Width

- `<main>` is `max-w-[clamp(80rem,50vw,100rem)]`, narrower than finances', since most portal screens hold only a few rows.
- A form with something worth seeing beside it, like the event editor and its preview, puts the two side by side once there's room. On a phone the preview is a tab.
- The button that closes search is as tall as the search field beside it.

## Navigation

The portal has more places than tabs, and most people see only a few, so the tabs come from the person's roles. `navFor(roles)` in `site/src/lib/portal/nav-items.ts` decides all of it, and `nav-items.test.ts` checks each role.

**PC:** the app switcher, Add, then Home, Events, Forms, Attendance, People, Activity, and System, with the account at the bottom.

**Phone:** the logo, a wide "Search or go to…" button, Activity, and the person's picture on top, and tabs below.

| Person | Tabs |
| --- | --- |
| Owner | Home, Events, plus, Attendance, People |
| Site editor | Home, plus, Events |
| Finance viewer | Home, Attendance, Activity |
| Attendance | None. Attendance is their whole portal, and their home |

- Tabs fill in this order, up to four: Home, Events, Attendance, People, Messages, Activity. With a plus, there's the same number on each side.
- **Beside a title on phones:** Events and Forms. `SectionHeading` shows the pair when one of them has no tab.
- **Behind the picture:** sections with no other spot on a phone, like System, then Account, Settings, the other apps, and sign out.
- **The plus** adds an event, a headcount, or a person, whichever the roles allow. Only people who edit the site get one. A count alone is entered on its own screen.
- Messages is in the navigation only while the site has a form that sends some (`contactForm`).
- A new place needs a tab, a top bar icon, a spot beside a title, or a row in the account menu.
- If you change a section's roles, change `PORTAL_SECTIONS` in `finances/src/lib/destinations.ts` too.

## Shared parts

All in `site/src/components/portal`:

- `nav/section-heading.tsx`: a section's title. `quiet` hides it where the nav already says it.
- `nav/back-link.tsx`: the way back from a page inside a section.
- `rows.tsx`: open rows for lists, and label and value pairs.
- `view-links.tsx`: the underlined links that switch views, like Events and Calendar.
- `empty-state.tsx` and `loading/page-skeletons.tsx`: empty lists and loading pages.

## When the main thing isn't money

| Screen | Leads with |
| --- | --- |
| Home | Trouble, if there is any, then what's waiting and what's coming up. Numbers come after |
| Events | What's coming up, then drafts, then past |
| Event editor | The first field. The preview sits beside it on a wide screen and one tap away on a phone, and never pushes the form down. Sign-up questions show only once "People need to sign up" is on |
| Messages | Who wrote, what about, and how long ago. New ones have a dot |
| One message | The message in large, readable text, then the actions and who has it |
| Forms | Spots taken, then the people |
| Attendance | The field to enter a count, or the latest count for people who only read |
| People | Names and roles |
| System | Storage, backups, and errors. Owners only, and Home brings one up when it needs a look |
| Email | Whether anything is wrong, in one sentence, then use against the limits |

- A big number is right for a headcount and wrong almost everywhere else here. Lead with a sentence or a list instead.
- `cafe`, `youth`, and `spent` are for money. Leave them out of the portal.
- **Statuses:** new is `review`, in progress and needs attention are `info`, paid and done are `good`, and trouble is `destructive`.
- Long forms are the portal's main work. Group fields under section titles, keep `space-y-7`, and keep the save button in reach. The tab bar steps aside while someone types.
- Say when something will show on the public site, in words, beside the button that does it.
