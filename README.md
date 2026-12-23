# NeuroBook Sequence

Organise your tasks. Simplify your workflow.

NeuroBook Sequence is a minimalist task manager by Axon AI Labs. Each user keeps private lists of tasks that are available on any device.

**Live application:** https://sequence-woad.vercel.app

## Features

- Email and password accounts with email confirmation and password reset
- Create, rename and delete lists, with an open-task count beside each one
- Add, edit, complete, reopen and delete tasks
- Optional descriptions and due dates, with overdue tasks highlighted and a Due filter that lists the soonest first
- All, Open, Due and Done filters, and a confirmed "Clear completed" action
- List and card layouts
- Light, dark and system themes
- Keyboard and screen-reader support, on desktop and mobile

## Technology

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS v4, shadcn/ui, Lucide, Supabase Auth and PostgreSQL, Zod, Vitest and Playwright. Deployed on Vercel.

## Architecture

```text
app/(auth)/         Login, registration and password-reset pages
app/(dashboard)/    Signed-in layout, home page and list page
app/auth/confirm/   Completes emailed confirmation and reset links
components/         Interactive components; components/ui holds shadcn/ui primitives
lib/actions/        Server Actions: every mutation in the application
lib/supabase/       Server client, session check and generated database types
lib/validations.ts  Zod schemas for all input
proxy.ts            Session refresh and login redirects
supabase/           Local configuration, SQL migrations and email templates
scripts/            Demonstration account provisioning
tests/              Unit, integration and end-to-end tests
```

Server Components read data and Server Actions change it, then revalidate the page. The browser never calls Supabase directly. Completing, renaming and deleting a task update the screen immediately and roll back if the request fails.

There are two tables: `lists`, owned by a user, and `items`, owned through their list. Open counts are calculated by the database in the same query that loads the lists.

## Local development

You need Node.js 22.18 or later, Docker, and pnpm (run `corepack enable` to use the version pinned in `package.json`).

```bash
pnpm install
pnpm db:start                # start local Supabase and apply the migrations
pnpm exec supabase status    # show the local URL and keys
cp .env.example .env.local   # then fill in the two values below
pnpm dev
```

Open http://localhost:3000. Emails sent by the local stack, including confirmation links, appear at http://127.0.0.1:55424.

### Environment variables

| Name                       | Value                                                   |
| -------------------------- | ------------------------------------------------------- |
| `SUPABASE_URL`             | Project URL (`http://127.0.0.1:55421` for the local stack) |
| `SUPABASE_PUBLISHABLE_KEY` | Publishable key, starting `sb_publishable_`             |

Both are read only on the server. The application never needs a secret or service-role key.

### Commands

| Command                 | Purpose                                             |
| ----------------------- | --------------------------------------------------- |
| `pnpm dev`              | Start the development server                        |
| `pnpm build`            | Create a production build                           |
| `pnpm start`            | Serve the production build                          |
| `pnpm lint`             | Run ESLint                                          |
| `pnpm typecheck`        | Run the TypeScript compiler                         |
| `pnpm test`             | Run unit tests                                      |
| `pnpm test:integration` | Run database authorisation tests                    |
| `pnpm test:e2e`         | Run browser tests against the production build      |
| `pnpm db:start`         | Start the local Supabase stack                      |
| `pnpm db:stop`          | Stop it                                             |
| `pnpm db:reset`         | Recreate the local database from the migrations     |
| `pnpm db:types`         | Regenerate `database.types.ts` after a schema change |
| `pnpm seed:demo`        | Create or reset the demonstration account           |

## Testing

```bash
pnpm test

pnpm db:start
pnpm test:integration

pnpm exec playwright install chromium
pnpm build
pnpm test:e2e
```

Integration and end-to-end tests read their connection details from the running local stack and accept no other target, so they cannot touch production data. The integration tests sign in as two ordinary users and attempt each kind of cross-account access directly against the database API.

GitHub Actions runs every check on pushes and pull requests, using a disposable Supabase stack. It needs no secrets.

## Deployment

### 1. Supabase

1. Create a project, then apply the migrations:

   ```bash
   pnpm exec supabase login
   pnpm exec supabase link --project-ref <project-ref>
   pnpm exec supabase db push --remote
   ```

2. Under **Authentication → URL Configuration**, set the Site URL to the production HTTPS address. Emailed links are built from it.
3. Under **Authentication → Sign In / Providers → Email**, keep **Confirm email** and **Secure password change** on, and set the minimum password length to 8.
4. Under **Authentication → Emails**, configure a custom SMTP provider. Supabase's built-in sender is heavily rate limited and only delivers to members of your Supabase organisation, so public registration does not work without one.
5. In the same section, replace the **Confirm signup** and **Reset password** templates with the files in `supabase/templates/`. The default templates do not work with this application.
6. Review the limits under **Authentication → Rate Limits**.

Do not run `supabase config push`: `supabase/config.toml` holds local test settings, including relaxed rate limits.

### 2. Vercel

Import the repository, add `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` as environment variables, and deploy. No other settings are needed.

Afterwards, check registration, the emailed link, login and logout on the production address.

### 3. Demonstration account

```bash
cp .env.demo.example .env.demo.local   # then fill in the values
pnpm seed:demo
```

This creates the account if it does not exist, restores its password and replaces its lists with the sample data. Due dates are set relative to the day it runs, so run it again shortly before a demonstration. It needs the project's secret key, so run it from a trusted machine; `.env.demo.local` is ignored by Git. Share the credentials privately.

## Security

- Row-Level Security is enabled on both tables, with separate policies for reading, creating, updating and deleting. Users reach only their own lists and the items inside them, and cannot transfer either to another account. Anonymous requests have no table access.
- Every Server Action verifies the user and validates its input with Zod. Identifiers from the browser are treated as untrusted.
- Passwords and sessions are managed by Supabase Auth. Session cookies are `HttpOnly`, `SameSite=Lax` and, in production, `Secure`.
- A password can be changed only from an emailed reset link, so visitors sharing the demonstration account cannot lock each other out.
- Emailed links redirect only to fixed paths within the application.
- Registration and password reset respond the same way whether or not an account exists.
- Database errors are replaced with plain messages before they reach the user.

## Known limitations

- A list shows its first 1,000 tasks, the default Supabase API row limit.
- Changes made on another device appear after navigating or refreshing.
- Supabase applies per-address authentication limits to the application server rather than to each visitor, because requests are made from the server. Review the limits before expecting heavy traffic.
- On Node.js 24.4.1, a first `pnpm install` can run out of memory while unpacking the Supabase CLI. Installing with another supported Node.js version avoids this.
