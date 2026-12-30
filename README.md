# SBC South Youth

Web projects for SBC South Youth. This repo holds every app under the `sbcsouthyouth.com` domain. Each app lives in its own folder and deploys on its own.

## Apps

| Folder | What it is | Status |
|---|---|---|
| [`finances/`](finances/) | Invite-only app for tracking reimbursements, receipts, and expense reports for the youth ministry (`finances.` subdomain) | In use |
| [`site/`](site/) | Public youth website (about, events, photos, contact) on the main domain, plus the leader portal (`portal.` subdomain) | Not public yet; portal in development |
| [`supabase/`](supabase/) | The database, auth, and file storage both apps share | |

## Finances app

Members who buy supplies for the youth cafe or youth events get paid back by the ministry. The finances app keeps a record of each reimbursement: who was paid, what it was for, the receipts, and its approval and payment status. It also produces monthly, quarterly, and yearly reports and CSV exports.

The app only keeps records. It never moves money.

**Stack:** Next.js (TypeScript, App Router, Tailwind CSS), Supabase (Postgres, Auth, Storage). Finances runs in Docker behind a Cloudflare tunnel.

See [`finances/README.md`](finances/README.md) for local setup.

## Site and leader portal

The public site is for students, parents, and visitors, with no logins. Its heads-ups, events, and photos come from the database, and its Visit, Join, Serve, and Contact forms email the youth inbox.

The leader portal is where leaders run the site from a phone. It's invite-only, lives in the site app on `portal.sbcsouthyouth.com`, and can be added to a phone's home screen. Leaders use it to:

- invite people and set their roles
- post events, each with a photo if they like, and turn off Fridays with no youth
- run sign-ups for big events
- follow up on form messages
- enter how many came to youth each week
- see recent activity, email and storage use, and the last backup

Once one sign-in is turned on (see [Deployment](#deployment)), people sign in once on the portal and switch between it and finances from the navigation.

See [`site/README.md`](site/README.md) for how it works and for local setup.

### Roles

Each person can hold several roles. Owner counts as all of them.

| Role | Can do |
| --- | --- |
| Owner | Everything in both apps. The only role that invites people, changes roles, removes access, and approves or pays reimbursements. Can turn on two-step sign-in under Account |
| Finance viewer | Read every submitted request, receipt, and report in finances, and each week's headcount. Change nothing |
| Requester | Submit their own reimbursements in finances and see only their own requests |
| Site editor | Post events, each with a photo if they like, and turn off Fridays with no youth |
| Messages | Read and handle messages from the site's forms |
| Attendance | Enter how many came to youth each week, note a night that was different, and fix a count that's off |

The database enforces every role with row-level security, so hiding a button is never what keeps someone out.

## Database

Both apps use one Supabase project, kept in [`supabase/`](supabase/): migrations, config, email templates, the database tests, and fake seed data. The Supabase CLI is installed at the repo root, so run these from here:

```bash
npm install                                  # installs the Supabase CLI
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push --remote --dry-run      # list migrations the hosted project doesn't have yet
npx supabase db push --remote                # apply them, in order
npm run db:types                             # regenerate the finances app's database types
```

Migrations can land on `dev` or `main`. Push them from the `dev` checkout after it has merged `main`, and before pushing any code that needs them.

The site's heads-ups, events, form messages, and photo records live in a separate `site` schema, and photo files in the public `site-photos` bucket. `[api] schemas` in `supabase/config.toml` exposes it locally. On the hosted project, add `site` under Project Settings → Data API → Exposed schemas too. Anyone without the Site editor role still reads nothing there, and the public site reads only what's live, through functions only the server's secret key can call.

### Local stack

With Docker Desktop, run the whole backend on your computer:

```bash
npx supabase start                    # start it; `npx supabase status` prints the URL and keys
npx supabase db reset                 # rebuild it from the migrations and supabase/seed.sql
npx supabase migration up --local     # apply new migrations without wiping the data
npx supabase test db                  # run the database tests in supabase/tests
npm run db:types:local                # finances types from the local stack
npm run db:types:site                 # the site's types (public and site schemas)
```

The seed adds fake people for each kind of access. Its header comment lists them with the local password. Emails sent locally land in Mailpit at http://localhost:54324.

### Scheduled jobs and secrets

`pg_cron` runs these inside the database:

| Job | When (UTC) | What it does |
| --- | --- | --- |
| `email-storage-warning` | 14:50 | Emails owners once a month when stored files reach 80% of the free plan's 1 GB, and again at 95%, where new site photos stop |
| `email-quota-warning` | 14:55 | Emails owners once a month when the last 31 days pass 2,400 of Resend's 3,000 emails |
| `email-daily-digest` | 15:00 | Asks the portal to send anything still in the email queue, and to send the form inbox one email listing the messages whose alerts never went |
| `prune-old-activity` | 10:00 | Deletes site and people activity older than two years. Finance history stays |
| `clear-old-email-addresses` | 10:05 | Clears recipient addresses from the email log after 90 days |
| `prune-cron-history` | 10:10 | Deletes `pg_cron`'s own run history after 14 days |
| `prune-messages` | 10:15 | Deletes form messages 12 months after they were handled, and spam after 30 days. Open messages stay |
| `prune-form-rate-limits` | 10:20 | Deletes the forms' rate-limit rows after 24 hours |
| `prune-removed-photos` | 10:25 | Deletes the record of a taken-down photo 2 years after it came down |
| `prune-app-errors` | 10:30 | Deletes errors from the owners' error log after 30 days |

When a change queues an email, the database asks the portal to send it right away through `pg_net`. That needs three Vault secrets on the hosted project: `email_drain_url` (`https://portal.sbcsouthyouth.com/api/email/drain`), `email_drain_secret` (the same value as the site's `EMAIL_DRAIN_SECRET`), and, only when the URL can't name the portal host, `email_drain_host`. Without them, emails wait in the queue.

### Backups

A nightly backup job runs outside this repo. It signs in as the `backup_job` database role, which can read every row but write nothing, dumps the database, copies the stored files, and then reports the sizes with `select public.record_backup(<dump bytes>, <file bytes>, <file count>);`. The owner's portal Home shows the last one and turns amber after 48 hours.

The role can't sign in until it has a password. Set it in the SQL editor, never in a migration:

```sql
alter role backup_job with login password '<a long random password>';
```

### GitHub Actions

- [`db.yml`](.github/workflows/db.yml) runs the database tests on a fresh local stack whenever `supabase/` changes.
- [`keep-alive.yml`](.github/workflows/keep-alive.yml) pings the database daily so the free project doesn't pause. It needs the `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` repository secrets.

## Deployment

### Finances

Finances runs as a Docker image on a host with a Cloudflare tunnel and Watchtower.

- [`finances-image.yml`](.github/workflows/finances-image.yml) runs on every push to `main` that changes `finances/`. It lints, typechecks, and tests, then builds [`finances/Dockerfile`](finances/Dockerfile) and pushes `ghcr.io/<owner>/sbc-finances` as `:latest` and `:sha-xxxxxxx`.
- Next writes `NEXT_PUBLIC_*` values into the build, so they're repository variables (Settings > Secrets and variables > Actions > Variables), not settings on the host: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, plus the two cookie ones once one sign-in is on. Changing one needs a new build, which **Run workflow** on the Actions tab starts.
- [`deploy/docker-compose.yml`](deploy/docker-compose.yml) runs the image on the host's `edge` network, with no open ports. The tunnel sends `finances.sbcsouthyouth.com` to `http://sbc-finances:3000`, and Watchtower pulls each new `:latest` within a minute.
- To roll back, set the compose file's image to a `:sha-` tag and run `docker compose up -d`.

### Site

The public site and the portal are one Docker image on the same host as finances.

- [`site-image.yml`](.github/workflows/site-image.yml) runs on every push to `main` that changes `site/`. It lints, typechecks, and tests, then builds [`site/Dockerfile`](site/Dockerfile) and pushes `ghcr.io/<owner>/sbc-youth-site` as `:latest` and `:sha-xxxxxxx`. Updates and rollbacks work the same as for finances.
- The tunnel sends both `sbcsouthyouth.com` and `portal.sbcsouthyouth.com` to `http://sbc-youth-site:3000`. The app picks the site or the portal by the `Host` header, so don't override it. `www.sbcsouthyouth.com` redirects to `sbcsouthyouth.com` with a Cloudflare redirect rule.
- **Built into the image**, from repository variables: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, shared with finances, and optionally `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, the two cookie ones, `SITE_INDEXED`, and `GIVE_CASHTAG`. Changing one needs a new build.
- **Secrets** go in `site.env` next to the compose file on the host. Start from [`deploy/site.env.example`](deploy/site.env.example). [`site/.env.example`](site/.env.example) explains every variable.
- The build has no secret key, so a new image starts with no events. Pages pick them up a minute or two after it starts, and the calendar feed within 15 minutes.
- Cloudflare caches files like scripts and fonts on its own. Leave pages uncached there, since a portal change couldn't clear them.
- The forms count messages per sender by the `cf-connecting-ip` header, which Cloudflare sets. Without Cloudflare in front, the proxy must set `x-real-ip` itself and drop any `cf-connecting-ip` a sender adds.
- The forms need a Cloudflare Turnstile widget with each public hostname on it. Its site key is a repository variable, and its secret goes in `site.env` with `FORM_IP_SALT` and `YOUTH_INBOX_EMAIL`.
- One sign-in for both apps needs the repository variable `NEXT_PUBLIC_AUTH_COOKIE_DOMAIN=sbcsouthyouth.com`, then a new build of both. Finances also needs it as an `environment` setting in the compose file. The cookie then reaches every `sbcsouthyouth.com` host, so the public site keeps its outside scripts to Turnstile alone.
- Apply new migrations before deploying code that needs them.

A staging copy must set `APP_ENV=staging`. It shares production's data, so its portal is read-only and sends email only to the owner alert address. Its forms still save, marked as staging tests. Leave the cookie domain unset there, so staging keeps its own sign-in, and keep the copy private. Its portal's hostname starts with `portal-`: the site treats any host like that as a portal, and links `portal-staging.sbcsouthyouth.com` to `staging.sbcsouthyouth.com`.

Site changes go to `dev` first. Finances changes go to `main`, and `dev` merges `main` afterward.

## License

[MIT](LICENSE)
