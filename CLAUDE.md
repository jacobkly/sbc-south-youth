# CLAUDE.md

Guidance for Claude Code in this repo.

## Project

Monorepo for SBC South Youth web projects on `sbcsouthyouth.com`. Each app is its own folder and deploys on its own. Each runs as a Docker image (`finances/Dockerfile`, `site/Dockerfile`, `deploy/docker-compose.yml`) that a workflow in `.github/workflows` builds on pushes to `main`.

- `finances/`: invite-only reimbursement tracker (`finances.` subdomain). Next.js 16 (App Router, TypeScript strict, Tailwind v4) and Supabase (Postgres, Auth, Storage). In maintenance.
- `site/`: public youth website on the apex domain, for students, parents, and visitors, with no logins. Next.js 16 (App Router, TypeScript strict, Tailwind v4).
- The **leader portal** (`portal.` subdomain) lives inside the `site/` app, under `site/src/app/(portal)`. It's invite-only and phone-first. It manages people and roles for both apps, shows activity and free-tier usage, and moves weekly site content, photos, and form messages out of code. Finance data reaches it only for owners and finance viewers, through RLS. **Active.**
- `supabase/`: the Supabase project both apps share: migrations, config, and email templates.

## Current focus

- **The portal is the active work.** People and roles, invites, requester self-service and read-only viewers in finances, the Activity screen, email, storage, and backup status are built. The public site reads heads-ups and events from the database. Everything site editors post is an event, on the portal's Events screen, with one optional photo and a preview that shows a draft the way the site will show it, beside the form on a wide screen and in a tab on a phone. That screen opens with a calendar, a month at a time and a year ahead, and lists every event below it. Picking a day, or a first and last day, shows what's on then beside the calendar, turns off Fridays with no youth (`site.nights_off`), and starts a new event on those days. An event that covers a Friday asks whether regular youth is still on. The site's calendar shows which it is. The portal no longer writes heads-ups, though the public site still shows any that are live. The form inbox is built: the site's forms save to `site.messages` and email the youth inbox, and leaders with Messages follow up on the portal's Messages screen, which is in the navigation only while `contactForm` is on. Big events can take sign-ups. An owner turns on "People need to sign up" in the event editor and sets the price, how to pay, spots, and questions there, and the site then shows a Sign up button on the event. Saying "I paid" (with the name on the account) or "I'll pay cash" gives someone a spot right away, the list turns into a waitlist once every spot is taken, and an owner checks the money later under Sign-ups on the event, adds people by hand, and prints the list. Someone who leaves before saying how they're paying waits as Not paid, without a spot. There's no separate Forms screen: Events and Home show how full each event is and which payments need a look. The owner's System screen has storage, backups, the server's unexpected errors from the last 30 days, and email use, problems, and blocked addresses, and Home brings one of them up only when it needs a look. Leaders can add the portal to their phone's home screen, where it opens full screen, and its Settings shows how. Each app's Settings and Account sit in the account menu at the bottom of the sidebar (top right on phones), and the theme picked there follows the person into the other app. The Attendance role enters how many came to youth each week on the Attendance screen, straight into `public.headcounts` under RLS, with an optional note and a mark for a combined event, which the average and the most leave out. Home and that screen say which of the past month's Fridays still need a count, leaving out the ones turned off. Finance viewers read them there and on Home. Finances can share the portal's sign-in: people sign in once on the portal, pick where to go, and switch apps from the navigation. It stays off until the maintainer sets the cookie domain in both apps.
- **The public site** reads heads-ups and events from the `site` schema, and the local seed holds fake ones. Weekly nights and page copy stay in `site/src/content/`. Photos come from `site.public_photos()`, and a spot without one shows generated art. Forms save to `site.submit_message()` through `src/lib/forms/submit.ts`, after a honeypot, a fill-time check, and Cloudflare Turnstile, and each message emails the youth inbox with Reply-To set to the sender. The public site has one message form, Contact, and it's off (`contactForm` in `site/src/content/site.ts`) until the youth inbox has real email, so people write on Instagram. The site is open but unlisted: it stays out of search until real photos and approved wording are in.
- **Finances** gets bug fixes and small features. Its requester and viewer screens are built. Receipts live in Supabase Storage, compressed in the browser to fit the 1 GB free tier.

## Commands

Run these from `finances/`:

```bash
npm run dev            # dev server at http://localhost:3000
npm run dev:local      # the same against the local stack, with .env.test.local
npm run lint
npm run typecheck
npm test               # Vitest unit tests (src/**/*.test.ts)
npm run build
```

`site/` has the same scripts. Its dev server runs at http://localhost:3001 and the portal at http://portal.localhost:3001. Its `typecheck` runs `next typegen` first, so route types exist before `tsc`.

In both apps, `.env.local` may hold the hosted project's keys, so the maintainer signs in with their own account. Claude runs only `npm run dev:local`, which takes the local stack's values from `.env.test.local` and won't start against a hosted address, and never reads `.env.local`.

Run these from the repo root, where the Supabase CLI is installed:

```bash
npx supabase db push --remote --dry-run  # list migrations the hosted project doesn't have yet
npx supabase db push --remote            # apply them
npm run db:types                   # regenerate finances/src/lib/database.types.ts from the hosted project
npx supabase start                 # local Supabase stack (needs Docker Desktop)
npx supabase migration up --local  # apply new migrations to the local DB, keeping its data
npx supabase db reset              # rebuild local DB from migrations and seed
npx supabase test db               # pgTAP tests in supabase/tests
npm run db:types:local             # finances types from the local stack
npm run db:types:site              # site/src/lib/database.types.ts (public and site schemas)
```

The maintainer runs `link` and `db push --remote` against the hosted project. In CLI 3, plain `db push` goes to the local stack. In 2.x it goes to the linked project, so check the `Target:` line of a dry run first. Claude doesn't handle the database password, and never runs anything with `--linked` or `--remote`, including `npm run db:types`.

- Use `migration up --local` for a new migration. `db reset` wipes local data, including anything another session is using.
- The local type generator formats its output differently from the committed files. When a migration changes the types, edit the committed file by hand in its existing format instead of committing a reformatted one.
- The seed's header comment lists the fake people for each role and their local password. Local email goes to Mailpit at http://localhost:54324.

## Rules

### Public repo

- Never commit secrets, keys, `.env.local`, real names, emails, payment handles, receipts, or financial records.
- Seed data and tests use obviously fake people and amounts.

### Security model (no custom backend)

- The browser talks directly to Supabase. **RLS is the security model.** Every table has RLS enabled and denies by default. Hiding UI is never the protection.
- Business rules live in Postgres: status changes only go through RPC functions, constraints and triggers block invalid data, and triggers write the audit log.
- `security definer` functions must `SET search_path = ''` and fully qualify every name.
- Check roles with `public.has_role(...)`, which reads `public.users.roles` and also requires the person to be active. `current_app_role()` is a compatibility wrapper for older finance rules. Never read roles from `user_metadata`.
- `anon` gets no access to anything. The one exception is the public `site-photos` bucket, so published photos load by URL.
- Site content tables and functions (posts, events, photos, messages) live in the `site` schema. Shared platform tables (invites, activity, email log, app errors) live in `public`, next to `public.users`, and so do headcounts, since finance viewers read them too.
- The service role key never goes in the frontend or any `NEXT_PUBLIC_` variable.
- Form messages enter `site.messages` only through `site.submit_message()`, which the site's server calls with the secret key. It takes a salted hash of the sender's IP, never the IP, and refuses a 6th message in an hour with HTTP 429 (`PT429`). Only the Messages role reads them, and it changes them only through `site.triage_message()`. Its leader picker reads `site.message_assignees()`, since that role can't read other people's roles.
- Event sign-ups enter `site.registrations` only through `site.submit_registration()`, which the site's server calls with the secret key, or `site.add_registration()`, for owners. The first returns a one-time key, stored only as a hash, that lets that person say how they're paying through `site.choose_payment()`. Owners change them only through `site.set_registration_status()`, `site.set_registration_paid()`, and `site.update_registration()`. All of them lock the event's sign-ups first, and none gives out more spots than there are. No payment company is linked, so "I paid" is only what someone said until an owner marks it. Only owners read them, since they hold minors' names and phone numbers, and an owner can delete one only once it's cancelled. The two optional notes (`food_note`, `other_note`) are as far as it goes: never add a birth date, school, or medical question, and never put a payment handle in the code: the price, how to pay, and which extra questions to ask live in `site.event_signups`.
- Photo files live in the public `site-photos` bucket at `<photo id>/lg.webp` and `sm.webp`, or `lg.jpg` and `sm.jpg` from Safari, which can't make WebP. The row's `mime_type` says which, and `src/lib/photo-files.ts` builds every path and URL. Files are 1 MB at most. The portal redraws each photo on a canvas before upload, which strips EXIF such as GPS, so an original file never goes up. Site editors upload only into the folder of a photo that has no row yet, so a photo's files never change once it's up, and uploads stop at 95% of the 1 GB plan (`site.photo_uploads_open()`). The row checks both files are there and takes its size from them. A photo comes down only through `site.remove_photo()`, which keeps a tombstone (who, when, why, and the takedown request), and only then can its files be deleted. The portal deletes them right after, and `site.photos_with_files_left()` finds any that didn't go. Alt text describes the scene, never who's in it.
- The portal only puts photos on events, one each (`site/src/lib/portal/photos/event-cover.ts`). One that's swapped out, taken off, or never saved comes down for good. Any photo that's up without an event shows on System. The table and the public pages still know named spots (`site/src/lib/photo-spots.ts`) and heads-ups' photos. Changes that affect public pages call `updateTag("photos")`.
- Functions that only scheduled jobs run (pruning, retention) are plain functions with `execute` revoked from `public`, `anon`, `authenticated`, and `service_role`. `pg_cron` runs them as the database owner.
- `backup_job` is the nightly backup's own role. It reads every row (`pg_read_all_data` and `bypassrls`) and writes nothing, and `public.record_backup()` is the only function it can run. Never grant it more, and never put its password in the repo.

### Activity and email

- No client writes `public.activity_log` directly. Only security definer functions do: the `log_activity()` trigger, the `log_event()` RPC, and a few RPCs that log their own event, like `record_backup()`. `public.activity_feed` is a `security_invoker` view joining it with finances' `request_events`, so each table's RLS decides what a person sees.
- Never put message text, email addresses, or phone numbers in an activity row's `changes`. A form message's activity rows are only for the Messages role, the same people who can read the message, and a sign-up's are only for owners and name nobody.
- `public.email_log` is also the email outbox. `email_reserve()` checks suppressions and the free plan's daily and monthly limits, then queues a row. Database triggers queue finance and owner emails, `site.submit_message()` queues form alerts, `site.queue_message_digest()` queues the morning's digest of messages whose alerts never went, `pg_net` asks the portal's `/api/email/drain` to send them, and Resend's webhook records delivery. Apart from Supabase Auth's own code emails, never send email any other way.
- The owner's Email screen mirrors `email_reserve()`'s caps in `site/src/lib/portal/email/summary.ts`, so change both together. `public.email_summary()` returns counts only, never an address or a subject, and `public.queue_quota_warning()` emails owners at most once a Los Angeles month, once the last 31 days pass 2,400. `public.queue_storage_warning()` does the same once stored files reach 80% of the free plan's 1 GB, and again at 95%, where new site photos stop.
- Retention runs nightly in `pg_cron`: site and platform activity after 2 years, email addresses after 90 days, cron history after 14 days, handled form messages after 12 months, spam after 30 days, form rate-limit rows after 24 hours, event sign-ups 60 days after the event, and taken-down photos' tombstones after 2 years. Finance records are never pruned.

### Roles

Roles are a fixed Postgres enum, `public.app_role`, and each person's roles are a list on their row in `public.users.roles`. Roles stack, and `owner` counts as every role. New kinds of access mean a new enum value plus its rules, never a roles table.

| Role | Shown as | Can do |
| --- | --- | --- |
| `owner` | Owner | Everything in both apps. The only role that invites people, changes roles, removes access, and approves or pays reimbursements. Can turn on two-step sign-in under Account |
| `finance_viewer` | Finance viewer | Read every submitted request, receipt, and report in finances, and every headcount. Change nothing, and never see drafts |
| `finance_requester` | Requester | In finances only: submit their own reimbursements with receipt photos and see only their own requests |
| `site_editor` | Events | Post events, each with a photo if they like, and turn Fridays off |
| `site_messages` | Messages | Read and handle Visit, Join, Serve, and Contact messages |
| `attendance` | Attendance | Enter how many came to youth each week, and fix or remove a count that's off |

- Only owners change roles, through the `set_roles()` RPC. The database always keeps at least one active owner, and removing access keeps the roles so it can be undone.
- Nobody under 18 gets an account.
- A person's page and the invite form ask what someone can do one app at a time, over the same roles (`site/src/lib/portal/people/access.ts`), and People can list only who can open finances or the portal.
- Everyone signs in with email and password. Forgot password and first-time setup use a 6-digit emailed code. No magic links or social sign-in.
- Two-step sign-in is optional. Adding an authenticator app under Account turns it on, and removing the last one turns it off. `public.needs_code()` says whether a session still owes a code, and `require_aal2()`, the policies that need a code, and both apps all ask it.
- **One sign-in:** with `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN` set the same in both apps, finances shares the portal's cookie. Finances sends `/login`, `/forgot`, and `/setup` to the portal with a `next` back to its `FINANCES_URL`, and the portal follows a `next` only to its own paths or that address. Signing in ends on `/start` ("Where to?"), which skips ahead for someone with one app. `/start?choose` never skips, so a sign-in finances can't see stops there instead of bouncing between the apps. An owner with an authenticator app still enters a code, and finances checks it too.
- Both apps' app switchers list only what a person can use. Finances' `PORTAL_SECTIONS` (`finances/src/lib/destinations.ts`) mirrors the portal nav's roles, so change both together.
- The shared cookie reaches every `sbcsouthyouth.com` host, the public site and staging included, and scripts on those pages can read it. That's one more reason the public site loads no outside script but Turnstile.

### Database

- All schema changes go in Supabase CLI migrations in `supabase/migrations`. No dashboard-only changes.
- `uuid` PKs (`gen_random_uuid()`), `timestamptz`, and `created_at`/`updated_at` with an `updated_at` trigger.
- Money is stored as integer cents and displayed as USD.
- All period math (month, quarter, year, "future date") uses `America/Los_Angeles`.
- A migration ships on `main` with the code that needs it, and its timestamp always comes after the newest one there. The maintainer runs `db push` from `main` before pushing code that depends on it.

### Frontend

- Next.js 16 has breaking changes from older versions. Check `finances/node_modules/next/dist/docs/` before using an API you're unsure of (see `finances/AGENTS.md`).
- Finances' `NEXT_PUBLIC_*` values are written into its image at build time, from repository variables. A new one needs an `ARG` in `finances/Dockerfile` and a `build-args` line in `finances-image.yml`. A server-only setting goes in `deploy/docker-compose.yml`, never in the image. The site's build works the same way (`site/Dockerfile`, `site-image.yml`), and its secrets go in `site.env` on the server (`deploy/site.env.example`).
- The finances app stays out of search engines: `robots.txt` disallows everything and metadata sets `noindex, nofollow`.
- **Mobile-first.** The main user is on an iPhone, so design and check every screen at phone width in iOS Safari first. Then check 768, 1440, and 3440 px, since pages widen with the monitor.
- In finances and the portal, use shadcn/ui components for dialogs, pickers, tabs, and menus instead of hand-rolling them (`src/components/ui` in finances, `src/components/portal/ui` in the site app).
- **Design:** use the `app-design` skill (`.claude/skills/app-design`) before building or restyling any finances or portal screen. It holds the look, navigation, spacing, and parts for both. Both apps have it, finances is the reference, and the skill's `references/portal.md` covers what's only in the portal. Copy code from `finances/`, never import across apps.
- Both apps have two themes, light and dark, plus matching the device, and read a saved `grey` as dark.
- In finances, phones get four tabs around an add button, and a top bar with search, Activity, and the account. `navFor()` in `finances/src/components/nav/nav-items.ts` decides what each role sees. The portal works the same way: `navFor()` in `site/src/lib/portal/nav-items.ts` picks up to four tabs from the person's roles, and search, Activity, and the account sit in the top bar. The portal's search also lists every place the person can go, and System is in the account menu on phones. Neither has a More tab.
- In both, the app shell's `<main>` is the only width container. It grows with the monitor and leaves room at the sides. Lists and dashboards fill it and add columns with `@…/main` container queries, never viewport breakpoints. In finances, forms, settings, and detail screens sit in `NarrowPage`. The portal has no `NarrowPage`: every screen fills `<main>`, and those lay out in two columns with `Columns` (`site/src/components/portal/nav/columns.tsx`), so every page starts and ends at the same edges. Never make the portal narrower than finances. Pages never set their own `max-w-*`.
- Accessible, with loading, empty, and error states on every screen.
- The portal installs on a phone's home screen and opens full screen, with no browser buttons. Every portal screen needs its own way back, and a section that couldn't load shows `LoadError` (`site/src/components/portal/load-error.tsx`) with Try again, never "refresh the page". The portal host serves its own manifest and icons in place of the public site's (`site/src/lib/host.ts`, `site/src/lib/portal/install.ts`).

### Public site (`site/`)

- **Design-led, not a productivity tool.** Dark only: near-black, big photos, wide display type, and one sky-blue ribbon that runs down each page. `site/DESIGN.md` has the rules, and the tokens live in `site/src/app/globals.css`. Keep pages short: say it once, in plain words, with no cards or filler. Check every screen at 375 px and 1280 px.
- No shadcn or Radix on the public site. Use styled native form controls (native `<select>` gives the iOS picker) and native `<dialog>`. Portal code stays under `app/(portal)`, `components/portal`, and `lib/portal`, and an ESLint rule keeps it out of public pages. The one exception is the portal's draft preview in `app/(portal-preview)`: site components with the public styles, on a portal page that only the portal itself may frame. Every other page refuses to be framed.
- In a route handler, redirect with `redirect()` and a path, never `new URL(path, request.url)`: behind the tunnel, `request.url` isn't the public address.
- Server Components by default. Client Components only for interactive islands. Animate with CSS transitions and keyframes (no animation library), only `transform`, `translate`, `scale`, and `opacity`, and every animation respects reduced motion. Home JS stays under 150 KB gzipped, and the framework alone is about 135 KB.
- Page copy lives in `site/src/content/`. Anything leadership must approve (times, address, bios, safety policy, giving wording) is a placeholder marked `TODO(leadership)`. Never invent facts about the church, its people, or its policies. The What we believe page only restates the church's own statement.
- Minors' privacy: never commit photos of students, and never show a student's last name, school, contact details, or social handle. Never render a group chat invite link.
- Event photos come only from Supabase Storage through the portal, and nothing is hotlinked. A spot without a photo shows generated art, so each needs a real one before launch.
- **Search engines:** the site is open to anyone with the link, and every public response says `noindex` until `SITE_INDEXED=true` is set where the site is built (`site/src/lib/indexing.ts`). Never turn indexing on without the maintainer. The portal is never indexed.
- **Staging:** nothing hosts a staging copy right now. One would live at `staging.sbcsouthyouth.com`, kept private, with `APP_ENV=staging` set, since an empty `APP_ENV` means production. Work happens on a branch from `main` and merges back once it's checked. There's no `dev` branch.
- **Portal hosts:** any host starting with `portal` serves `app/(portal)/portal/` at its root (rewrites in `site/src/lib/host.ts`), and `/portal/*` is a 404 on every other host. Portal code links with host-relative paths (`/people`, not `/portal/people`).
- **Portal staging is read-only.** A copy with `APP_ENV=staging` shares production's data. Every server action that changes data calls `assertWritable()` first, and staging email goes only to `OWNER_ALERT_EMAIL`. Actions that need a role start with `requireRole()` (`site/src/lib/portal/auth/require-role.ts`), which checks the role and calls `assertWritable()` for them.
- The Supabase secret key is only for the site's server, in `server-only` modules. It may only call functions that `service_role` alone can execute, and never reads tables. The only other calls are three Auth admin calls (create an invited account, ban a removed one, unban a reinstated one), each from a server action that first checks the caller is an owner.
- Public pages read posts, events, and photos only through `site.public_*()` functions that only `service_role` can execute. Every other portal write runs as the signed-in person, so RLS applies.
- Pages get that content only from `site/src/lib/content/loaders.ts`. It caches each read with the `feed` lifetime under the `events` and `posts` tags, so a portal server action can refresh them right away with `updateTag`. A read that fails while building gives empty states so the build finishes. Once the site is running, the error stands, so Next keeps serving the last good page.
- The portal's event editor keeps its rules in a pure, unit-tested planner (`site/src/lib/portal/events/save.ts`), and triggers in the `site` schema back the status rules: a published event never goes back to a draft, only a published event can be cancelled, and only drafts can be deleted. A published event's slug never changes, so shared links keep working.
- **Forms** save only through `site.submit_message()`, from `site/src/lib/forms/submit.ts`, which checks the honeypot, the fill time, and Cloudflare Turnstile first. Never store a sender's IP address, only its HMAC keyed with `FORM_IP_SALT`, for the hourly limit. The address comes from Cloudflare's `cf-connecting-ip` header first. Form alerts on staging go to `OWNER_ALERT_EMAIL` with no Reply-To. Turnstile is the only outside script the public site loads, every public page's CSP allows it because client navigation keeps the first page's policy, and the portal host never allows it.
- **Errors:** report an unexpected server error with `reportError()` (`site/src/lib/errors/report.ts`), or in a portal action with `actionError()` or `reportPortalError()` (`site/src/lib/portal/errors.ts`), never only `console.error`. Uncaught page, route, and action errors reach it through `site/src/instrumentation.ts`. A refusal the person already sees in words, or an email the email log already marks failed, isn't an error. The log in `public.app_errors` is for owners only: it keeps no stacks, takes email addresses and phone numbers out of each message, and stops at 100 an hour.

### Git

- Claude may commit. **Claude never pushes.** The maintainer pushes.
- No `Co-authored-by` trailers and no "Generated with Claude Code" lines.
- Subject line follows Conventional Commits: `<type>(<scope>): <subject>`. Use the imperative mood, lowercase type, and no trailing period, and keep the whole line under ~72 characters. Include a scope unless the change is truly repo-wide.
- Types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`.
- Small commits are the subject line only.
- Big commits add a body after a blank line: a short paragraph on what changed and why, then `-` bullets for the main changes. Wrap the body at 72 characters.

```
feat(finances): add request entry form

Let the admin enter a reimbursement for any payee in one screen,
including receipts, and save it as a draft, approved, or paid.

- Add the payee picker with search and inline "add new payee".
- Compress receipt photos in the browser before upload.
- Offer "Enter another" after saving to speed up backfill.
```

## Additional rules

<!-- Add project rules here. -->
