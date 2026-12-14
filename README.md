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
npm run prisma:push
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
  `npm run report:weekly -- --pdf` only saves the PDF to `server/reports-out/`.
