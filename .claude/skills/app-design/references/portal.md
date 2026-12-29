# Bringing the portal over

The portal (`site/src/app/(portal)`) still has the look finances used to have. This is how to move it to this design. It changes the look and the flow. Changes to what the portal does are separate work, in separate commits.

## What carries over as it is

Tokens, type, space, shape, buttons, fields, sheets, rows, states, and the shell. Copy these from finances into the matching portal folder, then change the imports:

| From `finances/src` | To `site/src` |
| --- | --- |
| `app/globals.css` tokens and utilities | `app/(portal)/portal.css` |
| `components/ui` | `components/portal/ui` |
| `components/nav` | `components/portal/nav` |
| `lib/nav/scroll-bar.ts` and its test | `lib/portal/nav/` |
| `components/section-link.tsx` | `components/portal/` |
| `components/form-field.tsx` | `components/portal/form-field.tsx` |

Keep what only the portal has:

- `portal.css` scans only the portal's folders (`source(none)` and the `@source` lines).
- The `installed` variant, for the home screen app. With no browser buttons, every screen needs its own way back.
- The staging banner and `assertWritable()`.
- `checkbox.tsx`, which finances doesn't have.
- `LoadError` for a section that couldn't load.

`site/src/app/globals.css` and its `glass` utility belong to the public site. Leave them alone.

## Navigation

The portal has more places than four tabs can hold, and most people see only a few. So the tabs come from the person's roles, and there is still no More tab.

- `navFor(roles)` returns the same shape as in finances: `tabs`, `shortcuts`, `main`, `menu`, and what the plus adds.
- Each place needs a tab, a top bar icon, a spot beside a related title, or a row in the account menu. Activity goes in the top bar. Settings and Account go in the account menu.
- Email is something an owner checks now and then. It fits better beside another owner screen than on a tab.
- Someone with one job, like Attendance, gets that screen and their account. Don't pad the bar.
- The plus adds what this person can add: a heads-up, an event, photos, a count, or an invite. With one choice it goes straight there. With none, leave it out.

This split is a proposal for an owner, not a decision. Show it to the maintainer before building it:

| Tab bar | Beside a title | Top bar |
| --- | --- | --- |
| Home, Posts, plus, Messages, People | Photos with Posts, Attendance with Home, Email with People | Search if it's built, Activity |

If you change a section's roles, change `PORTAL_SECTIONS` in `finances/src/lib/destinations.ts` too.

## When the main thing isn't money

| Screen | Leads with |
| --- | --- |
| Home | What's waiting: new messages, drafts, a missing headcount. Numbers come after |
| Posts and events | What's on the site now, then scheduled, drafts, and past |
| Post or event editor | The first field. Preview is one tap away and never pushes the form down |
| Photos | The photos. Spots without one come first, since those need work |
| Messages | Who wrote, what about, and how long ago. New ones are bold with a dot |
| One message | The message in large, readable text, then who has it, then the actions |
| Attendance | This week's count, or the field to enter it |
| People | Names and roles. Waiting invites come first |
| Email | Whether anything is wrong, in one sentence, then use against the limits |

- A big number is right for a headcount and wrong almost everywhere else here. Lead with a sentence or a list instead.
- `cafe`, `youth`, and `spent` are for money. Leave them out of the portal, and add tokens for post and message statuses if the shared ones don't fit.
- Long forms are the portal's main work. Group fields under section titles, keep `space-y-7`, and keep the save button in reach. The tab bar steps aside while someone types.
- Say when something will show on the public site, in words, beside the button that does it.

## Removing the grey theme

Finances has only light, dark, and match this device. It reads a saved `grey` as dark. The portal still offers grey and shares the saved choice, so:

1. Copy how `finances/src/lib/theme.ts` reads a saved `grey`, with its tests.
2. Take `grey` out of the portal's `THEMES`, `portal.css`, and the theme picker.
3. Leave the database's check on `users.theme` as it is. Old rows still hold `grey`, so narrowing it needs a data change first.

## Order of work

1. Tokens, fonts, and `ui`. Every screen changes a little and nothing should break.
2. Shell, nav, and account menu.
3. Home, Posts, and Messages.
4. Photos, Attendance, People, Activity, Email, Settings, and Account.
5. Sign-in, "Where to?", and the not-found and no-access pages. People move between the apps here, so they should match.

List what each screen shows before changing it, and check that list again after.
