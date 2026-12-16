# Aurum

Personal expense tracker (investment portfolio coming later). Single user.

- `server/`: Express 5 + Prisma + Postgres API
- `client/`: React 19 + Vite + Tailwind + React Query

## Run it locally

You need Node 20+ and Docker (for Postgres).

```bash
# 1. Database
cd server
docker compose up -d

# 2. Server config: copy and fill in JWT_SECRET and the SEED_USER_* values
cp .env.example .env
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"   # paste as JWT_SECRET

# 3. Install, create tables, add categories + your account
npm install
npm run db:migrate
npm run seed

# 4. Start the API (http://localhost:3000)
npm run dev
```

In a second terminal:

```bash
cd client
npm install
npm run dev     # http://localhost:5173, proxies /api to the server
```

Log in with the email and password you put in `SEED_USER_*`.

## Notes

- Signup is disabled (`ALLOW_SIGNUP=false`). To change your password, update
  `SEED_USER_PASSWORD` in `server/.env` and run `npm run seed` again; this also
  logs out existing sessions.
- `npm run seed` is safe to re-run: it only adds missing categories.
- Expense dates are calendar dates (`YYYY-MM-DD`), so they never shift with time zones.

## Database changes

Schema changes go through Prisma Migrate. Never use `prisma db push`, `migrate reset`
or `--accept-data-loss`.

1. Edit `server/prisma/schema.prisma`.
2. `npm run db:migrate -- --name short_description` creates a migration in
   `server/prisma/migrations/` and applies it to your local DB. Read the generated
   SQL: if a new required column needs a value for existing rows, edit the SQL to add
   a default or backfill before committing.
3. Commit the migration folder with the code.
4. `npm run db:deploy` syncs production (`DATABASE_URL_PROD`) with the code. It checks
   that every schema change has a migration, prints the pending SQL, flags anything
   that can lose data, asks for a Neon backup branch, then asks you to type `deploy`.
   It does nothing when production is already in sync.

`npm run db:status:prod` shows production's migration status (read-only).

To have `db:deploy` create the Neon backup branch for you, add `NEON_API_KEY` (Neon
console → Account settings → API keys) and `NEON_PROJECT_ID` (Project settings) to
`server/.env`.

## Weekly report

- In the app: **Weekly** in the top menu. Pick any Monday–Sunday week; the
  download button saves it as a PDF.
- By email: every Monday at 10:00 IST you get last week's report with the PDF
  attached. Set it up in `server/.env`:
  1. Fill in `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` (for Gmail, create
     an app password at https://myaccount.google.com/apppasswords).
  2. Running on your own computer: set `ENABLE_LOCAL_CRON=true`. The email only
     goes out if the server is running at 10:00 on Monday.
  3. Deployed on Vercel: set `CRON_SECRET` (any long random string) in the
     Vercel project's environment variables. `server/vercel.json` already has
     the Monday 04:30 UTC (10:00 IST) cron.
- Test it any time: `npm run report:weekly` emails last week's report now;
  `npm run report:weekly -- --pdf` only saves the PDF and the email (as HTML) to
  `server/reports-out/`.
- The email and PDF include a card status table: this cycle's spend, limit used,
  and the last bill with its due date and whether it is paid.

## Reminders

Every day at 09:00 IST (Vercel cron 03:30 UTC, or the local cron) Aurum checks for:

- Card bills due in 3 days that are not marked paid, and emails you a nudge.
- The 15th of the month: if this month's portfolio snapshot is not saved yet, it
  emails you to update it.

It uses the same SMTP and `CRON_SECRET` settings as the weekly report. Try a date
with `npm run report:reminders -- --date=2026-12-15` (this sends real emails if
something is due).
