# ClassBridge

**Connecting Every Child to Better Learning.** ClassBridge is an AI-powered, multilingual learning platform for primary and secondary school children. It covers Nigeria, Tanzania, Rwanda, Eswatini and Somalia, and has dashboards for parents and teachers.

Stack: **Next.js 15** (App Router, TypeScript, Tailwind v4) · **Supabase** (Postgres, Auth, row-level security) · **Claude API** (AI lessons and help) · **Serwist** (PWA / offline).

---

## Setup (about 10 minutes)

1. **Install:** `npm install`
2. **Create a Supabase project** at supabase.com, then:
   - In the **SQL Editor**, paste and run each migration in order: [`0001_init.sql`](supabase/migrations/0001_init.sql), [`0002_grants.sql`](supabase/migrations/0002_grants.sql), [`0003_plans_free_school.sql`](supabase/migrations/0003_plans_free_school.sql). Paste the file's *contents*, not its path.
   - Under **Authentication → Sign In / Providers → Email**, turn **off** “Confirm email” for the demo. Otherwise new users must confirm by email before signing in.
3. **Environment:** copy `.env.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (Project Settings → API)
   - `ANTHROPIC_API_KEY` (optional; without it the app uses the pre-written sample lessons)
   - `COOKIE_SECRET` (any long random string)
4. **Seed data:** `npm run seed:demo`. This loads 5 countries, levels, Maths and English topic outlines (~1,000 topics), plans and prices, sample lessons, and a demo family and teacher.
5. **Run:** `npm run dev` → http://localhost:3000

> Offline mode needs a service worker, which only runs in a production build: `npm run build && npm start`.

### Demo accounts (created by `npm run seed:demo`)

| Role | Email | Password | Extra |
|---|---|---|---|
| Parent (Family plan) | `parent@classbridge.demo` | `ClassBridge2026!` | Parent PIN **1234**; children **Ada** (English) and **Musa** (Hausa), Primary 4 |
| Teacher | `teacher@classbridge.demo` | `ClassBridge2026!` | Class “Primary 4 Mathematics”, join code **P4MATH** |

---

## Demo script (PRD §12.1)

1. **Landing page** `/` → **Pricing** `/pricing`. Show Free, Individual, Family and School, and switch currency (₦ / US$ / TZS / RWF / E).
2. **Sign up** as a new parent → you start on **Free** → add a child profile (country, class, learning language, consent). Upgrade from the parent area → **simulated checkout** (clearly labelled).
   *Or* sign in as the demo parent.
3. **Who's learning?** Pick **Musa** (Hausa). The learner home is in Hausa, and the panda greets him by name.
4. Open **Mathematics → Fractions**. Read the lesson (try **Explain again**), take the 5-question practice with instant feedback, and finish.
5. **Switch language** from the header (e.g. Yorùbá, Igbo, siSwati). The lesson and UI change language.
6. **Settings → country:** switch to Eswatini or Tanzania to show their curriculum and class levels.
7. **Parent area** (PIN 1234): progress per child, the learning updates feed (Musa's new quiz shows up), needs-practice topics, reminders, and the class join code.
8. **Teacher** (sign in as the teacher): class with assigned learners, **needs support** list, **paste curriculum → review → save**, and the printable **learning report**.
9. **Offline** (production build): on the learner home tap **Save lessons for offline** → DevTools → Network → *Offline* → reload → the offline app opens → pick a profile and complete a quiz → go back online → the banner confirms the sync and the parent feed updates.
10. `/status` shows what's **functional / simulated / in development**.

---

## Project map

```
app/
  page.tsx, pricing/, (auth)/         landing, plans, sign-up/in
  subscribe/                          plan selection + simulated checkout
  profiles/                           family profile picker, add child
  learn/                              learner home, subjects, lesson player, settings
  parent/                             PIN-gated dashboard, child detail, reminders, join class
  teacher/                            classes, learners, needs support, curriculum input, reports
  offline/                            offline learning app (precached)
  status/                             prototype status (functional / simulated / in development)
  api/ai/[action]  api/sync  api/offline/bundle
  sw.ts                               service worker (Serwist)
lib/
  ai/          Claude client, child-safety layer, lesson/help/curriculum services
  curriculum/  seed data (countries, languages, levels, topics, plans) + sample lessons
  data/        learning, progress, teacher, sync recording, AI quota
  offline/     IndexedDB store, downloads, outbox sync
  i18n/        UI strings for en / ha / yo / ig / ss
  entitlements.ts  Free vs Premium features (single source of truth)
  payments/    PaymentProvider interface (simulated now)
supabase/migrations/   schema + row-level security
scripts/seed.ts        reference data, curricula, sample lessons, demo data
tests/unit/            Vitest
```

## Key decisions

- **Languages are data.** The MVP has English, Hausa, Yorùbá, Igbo and siSwati. To add a language, add a row in `lib/curriculum/seed-data.ts` (or the `languages` table) and a dictionary in `lib/i18n/messages.ts`. No other code changes are needed. All 25 PRD languages are already listed as `planned`.
- **Plans:** **Free** (default, 1 child, first 2 topics per subject, 3 AI helps a day), and paid **Individual** (1 child), **Family** (up to 4 children) and **School** (bought by a teacher; every learner linked to their classes gets Premium). Defined in `lib/curriculum/seed-data.ts`; features in `lib/entitlements.ts`.
- **Full multilingual support on every plan, including Free.** Plans differ in content depth, AI help and reports, not languages.
- **All 5 country curricula are in the MVP.** Learners can switch country. Seed topic outlines are labelled “draft, pending educator review”.
- **Child privacy:** only adults have logins. Children are profiles under the parent account, row-level security keeps each child's records separate, the parent area is PIN-gated, and we collect a minimal profile (display name, class, language).
- **AI safety:** a shared child-safe system prompt, input checks (no personal info or links), output checks, AI content is labelled, and the panda's free-text questions are on paid plans only and topic-scoped. Without an AI key, everything falls back to the pre-written content.
- **AI model:** defaults to `claude-opus-5-5`, with server-side refusal fallback enabled. Override with `CLASSBRIDGE_AI_MODEL` / `CLASSBRIDGE_AI_FAST_MODEL`.

## Scripts

`npm run dev` · `npm run build` · `npm start` · `npm test` · `npm run typecheck` · `npm run lint` · `npm run seed` · `npm run seed:demo`

## Not yet built

Real payment gateway (simulated now) · email/push reminders · native-speaker review workflow for translations · lip-synced panda voice · more subjects.
