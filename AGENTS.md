# ClassBridge — agent guide

Context for AI coding agents (Claude Code, Codex, Cursor, etc.) working in this repo. Keep it up to date when product decisions or architecture change.

## What this is
ClassBridge is an AI-powered, multilingual learning platform for African primary and secondary school children. Its tagline is "Connecting Every Child to Better Learning". It has three user types: **child** (a profile under a parent, with no login), **parent**, and **teacher**. A panda study buddy guides learners.

Sources of truth, in order of precedence:
1. **Decisions below** (made by the product owner/developer; they override the documents)
2. `Class Bridge – Product Requirements Document (v1.1).docx` (PRD)
3. `PROJECT CLASSBRIDGE.docx` (original product direction)
4. Team user-flow diagrams for the learner, parent and teacher flows

**Milestone:** demo on **Fri 4 Dec 2026** (demo-first), then harden into the MVP.

## Product decisions (don't re-litigate these)
- **Stack:** Next.js 15 (App Router, TypeScript, Tailwind v4) + Supabase (Postgres, Auth, RLS) + AI via OpenRouter (free Gemma 4 by default; Anthropic also supported) + YarnGPT voice + Serwist (PWA/offline). The developer manages keys in `.env.local`. Never print or commit secrets.
- **Languages (MVP):** English (base), Hausa, Yorùbá, Igbo, siSwati. More are added in phases, so languages are **data**: a row in `LANGUAGES` (`lib/curriculum/seed-data.ts`) plus a dictionary in `lib/i18n/messages.ts`. French and the other PRD languages are `planned` rows.
- **Full multilingual support on every plan, including Free.** Never gate languages.
- **Curricula:** all 5 PRD countries are in the MVP: Nigeria (default), Tanzania, Rwanda, Eswatini and Somalia. Any user can switch region to view another country's curriculum, which is a core aim. Seed topic outlines are marked "draft, pending educator review".
- **Offline mode is in the MVP:** downloadable lessons/quizzes in IndexedDB, an outbox that syncs when back online, and profiles that work offline. AI features need internet.
- **Plans** (changed 2026-12-03; overrides the PRD's Basic/Premium grid):
  - **Free** is the default for every parent. It needs no subscription row and allows 1 child profile, the first 2 topics per subject, 3 AI helps a day, all languages and offline lessons.
  - **Individual** (paid, 1 child) and **Family** (paid, up to 4 children) are Premium: the full library, unlimited AI, "ask the panda", detailed reports and adaptive recommendations.
  - **School** (paid) is bought by a **teacher** account. Every child linked to that teacher's classes gets Premium (`child_has_school_plan` RPC).
  - There is **no Basic plan and no Basic Family plan.** An expired paid plan falls back to Free.
  - Prices: NGN/USD/TZS/RWF/SZL. The School price (₦20,000/month, 200 learners) is a placeholder pending PM confirmation.
- **Checkout is simulated** and clearly labelled. It sits behind `PaymentProvider` (`lib/payments/provider.ts`), so Paystack or Flutterwave can be added later.
- **Teacher ↔ child linking** is by class **join code**, which the parent enters.
- **Curriculum ownership** (decided 2026-12-05, overrides the earlier "teachers publish curricula"):
  - The **admin** uploads official curriculum PDFs at `/admin/curriculum`, **always choosing the country first** so countries never mix. AI extracts classes → subjects → terms → topics (mapped only to that country's levels). The admin reviews, then publishes.
  - Publishing **replaces** the official topics for each (class, subject) it covers. Old topics are `archived` (kept for progress history), never deleted.
  - **Teachers add notes** (written lesson + files) to official topics at `/teacher/notes`. They no longer create curricula; `/teacher/curricula/new` redirects to notes, and the legacy curricula tables are kept but unused.
  - **Children see notes from their class teachers (automatic) and teachers they follow** (`child_teacher_follows`; Follow buttons in the teacher directory).
- **Four views** (decided 2026-12-04):
  - **Admin** (founder; emails in `ADMIN_EMAILS`, at `/admin`): every user, child-profile counts, plans, teachers with their classes and curricula, every uploaded file and written lesson, hide/show.
  - **Teacher**: classes/join codes/progress/reports, plus **publish curricula, written lessons and files**.
  - **Child**: choose region + class, then **pick curricula** (official is always on, plus any teacher's).
  - **Parent**: child profiles, progress and each child's curricula.
- **Teacher content is public:** everything a teacher publishes (curricula, topics, written lessons, files) is visible to **every** signed-in user **immediately**. The admin moderates afterwards by hiding (`hidden` flag); there is no pre-approval.
- **"From your school":** if a child is in a class whose teacher has the School plan, the learner's Curricula page points them to that teacher's public page (teacher directory at `/learn/teachers`).
- **Design:** the app is always light with a white background (children's product). The landing page leads with the main aim: making education accessible.
- **Child privacy:** only adults have logins. Collect minimal child data (display name, class, language), require parental consent, PIN-gate the parent area, and use RLS on every table.

## Where learning material comes from
1. **Official curriculum:** `curriculum_topics` with `curriculum_id` null, `class_id` null and `archived` false. Either admin-published (`import_id` set; `lib/data/curriculum-import.ts`) or the seeded drafts from `lib/curriculum/seed-data.ts` where nothing is published yet.
   **Teacher notes:** `topic_notes` (one per teacher per topic) plus `materials.note_id` files; shown on the topic page (`lib/data/notes.ts`).
2. **Teacher curricula:** the `curricula` table, with topics linked by `curriculum_topics.curriculum_id`. `curricula.class_id` (optional) means learners in that class get it automatically. Children follow others via `child_curricula`.
3. **Teacher written lessons:** `curriculum_topics.lesson_text`. The AI builds the interactive lesson and quiz from it in the child's language (`generateLesson` teacherText). Without AI, it's shown as written. Saving it clears cached `lessons` for that topic.
4. **Teacher files:** the `materials` table plus the private storage bucket `materials`. Uploads go through server actions with the service role; links are signed (1h). Max 10 MB; allowed types are in `lib/data/curricula.ts`.
5. **Names in the learner's language:** subject names come from `lib/i18n/subjects.ts`. Topic titles come from `topic_translations`, then a lesson's title in that language, then English. Missing titles are AI-translated in the background with `after()` (`lib/data/topic-i18n.ts`), so the page is never slowed; `title_en` keeps the original for AI prompts.
6. **Lessons** for any topic: cache → sample → AI → English fallback (`resolveLesson`).
Child topic list = official + followed + class curricula (`getTopicsForChild`). Teacher topics are never plan-locked.

## Architecture map
```
app/                 routes: landing, pricing, (auth), subscribe, profiles, learn, parent, teacher, admin, offline, status
app/admin/           founder view (service role; requireAdmin)
app/teacher/curricula/  publish/manage curricula, topics, written lessons, file uploads (actions.ts)
app/learn/curriculum, app/learn/teachers  child's curriculum picker, teacher directory + public teacher pages
app/api/             ai/[action] (explain|hint|wrong|ask|panda), sync (offline outbox), offline/bundle
app/sw.ts            Serwist service worker (production build only)
components/          PlanGrid, LessonPlayer, panda/Panda, ConnectionStatus, DownloadButton, …
lib/entitlements.ts  SINGLE SOURCE OF TRUTH for plan → features (Tier = "free" | "premium")
lib/session.ts       getSession, require* guards, withChildEntitlements (School plan upgrade per child)
lib/curriculum/      seed-data.ts (countries, languages, levels, topic bank, PLANS, PLAN_PRICES), sample-lessons.ts
lib/ai/              client.ts (model config), safety.ts (child-safety layer), services.ts
lib/data/            learning (getTopicsForChild, resolveLesson), curricula (teacher content, directory, signed file links), record, progress, teacher, ai-quota
lib/offline/         IndexedDB (idb), downloads, outbox sync with idempotent client_uuid
lib/progress/        mastery.ts (isomorphic: 0.6·latest + 0.4·previous; <0.5 needs practice, ≥0.8 mastered), recommend.ts
lib/i18n/messages.ts UI dictionaries en/ha/yo/ig/ss with English fallback
supabase/migrations/ 0001_init (schema + RLS), 0002_grants (table grants), 0003_plans_free_school, 0004_curricula_materials (curricula, materials, storage bucket, directory RPCs), 0005_topic_translations, 0006_tts_audio (storage bucket for spoken audio), 0007_official_curriculum_and_notes (curriculum_imports, archived topics, topic_notes, child_teacher_follows, curricula bucket)
scripts/seed.ts      reference data, ~1,000 topics, sample lessons; --demo adds the demo family and teacher
tests/unit/          Vitest
```

## Conventions
- **UI/design:** read `DESIGN.md` first. It's the design system: colour tokens in `app/globals.css` (light only, white background), Phosphor icons, 3D `data-press` tiles and `AppShell`. Don't hard-code colours in pages or use emoji in interface chrome.
- **Teacher writes:** check ownership with the teacher's own RLS client, then write topics, materials and files with the service role (see `app/teacher/curricula/actions.ts`). Admin pages use the service role after `requireAdmin()`.
- **Entitlements:** check features via `s.ent` from the session. For anything child-specific, use `withChildEntitlements(s, childId)` (or `requireActiveChild()`, which already applies it) so the School plan is respected. Enforce on the server as well as in the UI.
- **AI:** all calls go through `lib/ai/llm.ts` (`structured()` with a zod schema, or `text()`). Provider: **OpenRouter** when `OPENROUTER_API_KEY` is set (the developer's choice, because Anthropic credits aren't an option), otherwise Anthropic directly. Models come from `CLASSBRIDGE_AI_MODEL` / `CLASSBRIDGE_AI_FAST_MODEL`; OpenRouter defaults are **free** models (developer decision: no paid credits): `google/gemma-4-31b-it:free` (lessons) and `google/gemma-4-26b-a4b-it:free` (quick replies), with fallbacks from `CLASSBRIDGE_AI_FALLBACK_MODELS` (default `nvidia/nemotron-3.5-super-vl:free,openrouter/free`). `llm.ts` picks json_schema / json_object / prompt-only per model from the OpenRouter model list and retries once on malformed JSON. `npm run ai:test -- ha yo ig` compares a model's lessons by language. Every child-facing call goes through `lib/ai/safety.ts`. The app must work **without** any AI key by falling back to sample lessons and static panda lines.
- **Voice (Listen):** `components/ListenButton.tsx` everywhere. Hausa/Yorùbá/Igbo (and English when the device has no voice) use YarnGPT through `app/api/tts` (`lib/tts/yarngpt.ts`, key `YARNGPT_API_KEY`, server-only). Audio is cached in the private `tts` bucket by hash(voice, lang, text), so each sentence is paid once. siSwati isn't supported by YarnGPT and uses the device voice if any. Voices are picked from YarnGPT's catalogue (don't hard-code ids); `YARNGPT_VOICE_<LANG>` pins one.
- **Tailwind v4:** custom component classes (`btn`, `card`, `input`, `chip`, …) are defined with `@utility` in `app/globals.css`, not `@layer components`.
- **Brand tokens:** maroon `#7a1f2b`, brown `#6b4226`, green `#2e7d32`, gold `#c9a227` (placeholders until the designer confirms them).
- **Database changes:** add a **new** numbered migration in `supabase/migrations/` and never edit an applied one. New Supabase projects need explicit GRANTs (see 0002). Keep migrations idempotent where possible.
- **Mobile-first:** the layout must work at phone width, with accessible contrast and labels.

## Commands
`npm run dev` · `npm run build` · `npm start` (offline/service worker needs a production build) · `npm run typecheck` · `npm run lint` · `npm test` · `npm run seed` · `npm run seed:demo`

Before reporting a task as done, run `npm run typecheck`, `npm run lint`, `npm test` and `npm run build`.

## Setup status / gotchas
- Migrations are run by pasting the SQL **contents** into the Supabase SQL Editor, not the file path. Order: 0001 → 0002 → 0003 → 0004 → 0005 → 0006 → 0007.
- "permission denied for table …" means 0002_grants.sql hasn't been run.
- The developer is on Windows (PowerShell). Give SQL inline in chat rather than relying on clipboard commands.
- Demo accounts (from `seed:demo`):
  - Parent: `parent@classbridge.demo` / `ClassBridge2026!`, PIN 1234, Family plan, children Ada (en) and Musa (ha), NG Primary 4.
  - Teacher: `teacher@classbridge.demo` / `ClassBridge2026!`, Mr. Bello, Unity Primary School, **School plan**, class code **P4MATH**, published maths curriculum + worksheet.
  - Teacher 2: `teacher2@classbridge.demo` / `ClassBridge2026!`, Mrs. Adeyemi, published English curriculum.
  - Admin: `admin@classbridge.demo` / `ClassBridge2026!` (must be in `ADMIN_EMAILS`).

## Not yet built
Real payment gateway · email/push reminders · native-speaker review workflow for translations · lip-synced panda voice · more subjects · RLS test suite.
