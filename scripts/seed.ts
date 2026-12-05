/**
 * Seeds reference data, curricula for all 5 countries, plans/prices and sample lessons.
 *   npm run seed          → reference data + curricula + sample lessons (idempotent)
 *   npm run seed:demo     → the above + a demo family and demo teacher with progress
 *
 * Requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { COUNTRIES, LANGUAGES, LEVELS, PLANS, PLAN_PRICES, SUBJECTS, TOPIC_BANK } from "../lib/curriculum/seed-data";
import { SAMPLE_LESSONS } from "../lib/curriculum/sample-lessons";
import { hashPin } from "../lib/pin";
import { updateMastery, type Mastery } from "../lib/progress/mastery";

config({ path: ".env.local" });
config();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY (add them to .env.local).");
  process.exit(1);
}
const db = createClient(url, key, { auth: { persistSession: false } });
const withDemo = process.argv.includes("--demo");

async function must<T>(label: string, p: PromiseLike<{ data: T; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await p;
  if (error) throw new Error(`${label}: ${error.message}`);
  return data;
}

async function seedReference() {
  await must("languages", db.from("languages").upsert(LANGUAGES.map((l, i) => ({ ...l, sort: i }))));
  await must("countries", db.from("countries").upsert(COUNTRIES.map((c) => ({ code: c.code, name: c.name, currency: c.currency, curriculum_name: c.curriculum_name, sort: c.sort, status: "active" }))));
  await must(
    "country_languages",
    db.from("country_languages").upsert(COUNTRIES.flatMap((c) => c.languages.map((l) => ({ country_code: c.code, language_code: l })))),
  );
  // Every country can also learn in the MVP languages (learners choose their language independently of region).
  await must(
    "country_languages (mvp)",
    db.from("country_languages").upsert(
      COUNTRIES.flatMap((c) => LANGUAGES.filter((l) => l.status !== "planned").map((l) => ({ country_code: c.code, language_code: l.code }))),
    ),
  );
  await must("subjects", db.from("subjects").upsert(SUBJECTS));
  const levelRows = Object.entries(LEVELS).flatMap(([country, levels]) =>
    levels.map((l, i) => ({ id: l.id, country_code: country, name: l.name, stage: l.stage, sort: i })),
  );
  await must("levels", db.from("levels").upsert(levelRows));
  await must("plans", db.from("plans").upsert(PLANS.map(({ code, name, tier, kind, max_children }) => ({ code, name, tier, kind, max_children }))));
  await must(
    "plan_prices",
    db.from("plan_prices").upsert(
      Object.entries(PLAN_PRICES).flatMap(([plan_code, prices]) => Object.entries(prices).map(([currency, amount]) => ({ plan_code, currency, amount }))),
    ),
  );
  console.log(`✓ reference data: ${LANGUAGES.length} languages, ${COUNTRIES.length} countries, ${levelRows.length} levels`);
}

async function seedCurricula() {
  const rows = Object.entries(LEVELS).flatMap(([country, levels]) =>
    levels.flatMap((level) =>
      (["math", "english"] as const).flatMap((subject) =>
        TOPIC_BANK[subject][level.band].map((topic, i) => ({
          seed_key: `${level.id}-${subject}-${i}`,
          country_code: country,
          subject_id: subject,
          level_id: level.id,
          term: i < 2 ? 1 : i === 2 ? 2 : 3,
          title: topic.title,
          objectives: topic.objectives,
          sort: (subject === "math" ? 0 : 100) + i,
          source: "seed",
          review_status: "draft",
          sample_key: topic.sample_key ?? null,
        })),
      ),
    ),
  );
  for (let i = 0; i < rows.length; i += 200) {
    await must("curriculum_topics", db.from("curriculum_topics").upsert(rows.slice(i, i + 200), { onConflict: "seed_key" }));
  }
  console.log(`✓ curricula: ${rows.length} topics across ${Object.keys(LEVELS).length} countries`);

  // Sample lessons for every topic that has a sample_key, in every language available.
  const { data: sampleTopics } = await db.from("curriculum_topics").select("id, sample_key").not("sample_key", "is", null);
  const lessons = (sampleTopics ?? []).flatMap((tp) =>
    Object.entries(SAMPLE_LESSONS[tp.sample_key as string] ?? {}).map(([language_code, content]) => ({
      topic_id: tp.id,
      language_code,
      content,
      ai_generated: false,
      review_status: language_code === "en" ? "approved" : "unreviewed",
    })),
  );
  await must("lessons", db.from("lessons").upsert(lessons, { onConflict: "topic_id,language_code" }));
  console.log(`✓ sample lessons: ${lessons.length}`);
}

async function ensureAuthUser(email: string, password: string) {
  const list = await db.auth.admin.listUsers({ perPage: 1000 });
  let user = list.data.users.find((u) => u.email === email);
  if (!user) {
    const created = await db.auth.admin.createUser({ email, password, email_confirm: true });
    if (created.error) throw created.error;
    user = created.data.user;
  }
  return user!.id;
}

async function ensureUser(email: string, password: string, role: "parent" | "teacher", display_name: string, school_name: string | null = null) {
  const id = await ensureAuthUser(email, password);
  await must("account", db.from("accounts").upsert({ id, role, display_name, country_code: "NG", ui_language: "en", school_name }));
  return id;
}

/**
 * Teacher notes on official topics (the admin owns the curriculum; teachers add notes).
 * Finds the official NG-P4 topic by seed_key and attaches a written lesson and, optionally, a small text file.
 */
async function addNote(teacherId: string, seedKey: string, lessonText: string, file?: { title: string; name: string; lines: string[] }) {
  const { data: topic } = await db.from("curriculum_topics").select("id").eq("seed_key", seedKey).maybeSingle();
  if (!topic) return;
  const note = (await must(
    "note",
    db.from("topic_notes").upsert({ teacher_id: teacherId, topic_id: topic.id, lesson_text: lessonText, hidden: false }, { onConflict: "teacher_id,topic_id" }).select("id").single(),
  )) as { id: string };
  if (!file) return;
  const body = file.lines.join("\n");
  const path = `${teacherId}/notes/${note.id}/demo-${file.name}`;
  const up = await db.storage.from("materials").upload(path, new Blob([body], { type: "text/plain" }), { contentType: "text/plain", upsert: true });
  if (up.error) {
    console.warn(`  (skipped demo file: ${up.error.message})`);
    return;
  }
  await db.from("materials").delete().eq("note_id", note.id);
  await must("note file", db.from("materials").insert({ owner_id: teacherId, note_id: note.id, topic_id: topic.id, title: file.title, file_path: path, file_name: file.name, mime_type: "text/plain", size_bytes: body.length }));
}

async function seedDemo() {
  const parentId = await ensureUser("parent@classbridge.demo", "ClassBridge2026!", "parent", "Mrs. Okafor");
  const teacherId = await ensureUser("teacher@classbridge.demo", "ClassBridge2026!", "teacher", "Mr. Bello", "Unity Primary School, Lagos");
  const teacher2Id = await ensureUser("teacher2@classbridge.demo", "ClassBridge2026!", "teacher", "Mrs. Adeyemi", "Bright Future Academy, Abuja");
  await ensureAuthUser("admin@classbridge.demo", "ClassBridge2026!"); // founder/admin view (listed in ADMIN_EMAILS)

  await must("pin", db.from("accounts").update({ parent_pin_hash: hashPin("1234") }).eq("id", parentId));
  const end = new Date(Date.now() + 30 * 24 * 3600 * 1000).toISOString();
  await must(
    "subscription",
    db.from("subscriptions").upsert(
      { account_id: parentId, plan_code: "family", status: "active", currency: "NGN", amount: 2500, current_period_end: end, provider: "simulated", provider_ref: "demo" },
      { onConflict: "account_id" },
    ),
  );

  // Children (re-create for a clean demo)
  await db.from("children").delete().eq("parent_id", parentId);
  const kids = await must(
    "children",
    db
      .from("children")
      .insert([
        { parent_id: parentId, display_name: "Ada", level_id: "NG-P4", country_code: "NG", language_code: "en", panda_name: "Bamboo" },
        { parent_id: parentId, display_name: "Musa", level_id: "NG-P4", country_code: "NG", language_code: "ha", panda_name: "Zaki" },
      ])
      .select("id, display_name"),
  );
  const [ada, musa] = kids as { id: string; display_name: string }[];

  // Teacher class with join code, both children linked
  await db.from("classes").delete().eq("teacher_id", teacherId);
  const cls = (await must(
    "class",
    db
      .from("classes")
      .insert({ teacher_id: teacherId, name: "Primary 4 Mathematics", country_code: "NG", subject_id: "math", level_id: "NG-P4", join_code: "P4MATH" })
      .select("id")
      .single(),
  )) as { id: string };
  await must("members", db.from("class_members").insert([{ class_id: cls.id, child_id: ada.id }, { class_id: cls.id, child_id: musa.id }]));

  // Mr. Bello's school is on the School plan, so his learners get full access and are pointed to his page.
  await must(
    "school subscription",
    db.from("subscriptions").upsert(
      { account_id: teacherId, plan_code: "school", status: "active", currency: "NGN", amount: 20000, current_period_end: end, provider: "simulated", provider_ref: "demo" },
      { onConflict: "account_id" },
    ),
  );

  // Teachers' notes on official Primary 4 topics (legacy teacher curricula removed)
  await db.from("curricula").delete().in("owner_id", [teacherId, teacher2Id]);
  await db.from("topic_notes").delete().in("teacher_id", [teacherId, teacher2Id]);
  await addNote(
    teacherId,
    "NG-P4-math-0",
    [
      "A fraction is part of a whole.",
      "",
      "Example: Mama buys 12 oranges at Balogun market. She gives 1/4 of them to her neighbour. How many does she give?",
      "Step 1: Divide 12 into 4 equal groups: 12 ÷ 4 = 3.",
      "Step 2: One group is 1/4, so she gives 3 oranges.",
      "",
      "Try: Tunde has 20 sweets and eats 1/5 of them. How many does he eat? (Answer: 4)",
    ].join("\n"),
    {
      title: "Fractions worksheet (Term 1)",
      name: "fractions-worksheet.txt",
      lines: ["Unity Primary School: Primary 4 Fractions worksheet", "", "1. What is 1/2 of 10?", "2. What is 1/4 of 8?", "3. Amaka has 15 mangoes and gives away 1/3. How many does she give away?", "4. Colour 3/4 of a shape with 4 equal parts."],
    },
  );
  await addNote(teacherId, "NG-P4-math-1", "To multiply 23 × 14: 23 × 10 = 230 and 23 × 4 = 92, then 230 + 92 = 322. Always split the second number into tens and ones.");
  await addNote(
    teacher2Id,
    "NG-P4-english-0",
    "A noun is a naming word: it names a person (Ada, teacher), a place (Abuja, market) or a thing (book, mango).\n\nFind the nouns: \"Musa took his bag to the market.\" (Musa, bag, market)",
    { title: "Reading log", name: "reading-log.txt", lines: ["Bright Future Academy reading log", "", "Date | Story | Pages | My favourite part"] },
  );

  // Progress history
  const { data: topics } = await db.from("curriculum_topics").select("id, title, seed_key").eq("level_id", "NG-P4").eq("source", "seed");
  const byKey = new Map((topics ?? []).map((t) => [t.seed_key, t]));
  const fractions = byKey.get("NG-P4-math-0")!;
  const multiply = byKey.get("NG-P4-math-1")!;
  const nouns = byKey.get("NG-P4-english-0")!;
  const day = (d: number) => new Date(Date.now() - d * 24 * 3600 * 1000).toISOString();
  const history: { child: string; topic: string; score: number; at: string }[] = [
    { child: ada.id, topic: fractions.id, score: 3, at: day(6) },
    { child: ada.id, topic: fractions.id, score: 5, at: day(3) },
    { child: ada.id, topic: nouns.id, score: 4, at: day(2) },
    { child: ada.id, topic: multiply.id, score: 2, at: day(1) },
    { child: musa.id, topic: fractions.id, score: 2, at: day(4) },
    { child: musa.id, topic: nouns.id, score: 5, at: day(1) },
  ];
  await must(
    "attempts",
    db.from("quiz_attempts").insert(history.map((h) => ({ client_uuid: crypto.randomUUID(), child_id: h.child, topic_id: h.topic, score: h.score, total: 5, answers: [], created_at: h.at }))),
  );
  const state = new Map<string, Mastery>();
  for (const h of history) state.set(`${h.child}:${h.topic}`, updateMastery(state.get(`${h.child}:${h.topic}`) ?? null, h.score, 5));
  await must(
    "mastery",
    db.from("topic_mastery").upsert(
      [...state.entries()].map(([k, m]) => {
        const [child_id, topic_id] = k.split(":");
        return { child_id, topic_id, score: m.score, attempts: m.attempts, status: m.status };
      }),
    ),
  );
  await must(
    "events",
    db.from("activity_events").insert(history.map((h) => ({ child_id: h.child, topic_id: h.topic, type: "lesson_completed", created_at: h.at }))),
  );
  await db.from("notifications").delete().eq("account_id", parentId);
  await must(
    "notifications",
    db.from("notifications").insert([
      { account_id: parentId, child_id: ada.id, type: "mastered", title: "Ada has mastered Fractions 🎉", body: "Great progress — celebrate it together!", created_at: day(3) },
      { account_id: parentId, child_id: musa.id, type: "needs_practice", title: "Musa needs more practice on Fractions", body: "Encourage another practice round; the panda will help.", created_at: day(4) },
      { account_id: parentId, child_id: ada.id, type: "quiz_completed", title: "Ada completed Multiplying 2-digit numbers", body: "Scored 2/5.", created_at: day(1) },
    ]),
  );
  await db.from("child_teacher_follows").upsert({ child_id: ada.id, teacher_id: teacher2Id });
  await db.from("reminders").insert([{ child_id: ada.id, days: [1, 2, 3, 4, 5], time: "16:30" }, { child_id: musa.id, days: [1, 3, 5], time: "17:00" }]);

  console.log("✓ demo data");
  console.log("  Parent:  parent@classbridge.demo / ClassBridge2026!  (parent PIN 1234)");
  console.log("  Teacher: teacher@classbridge.demo / ClassBridge2026!  (class join code P4MATH, School plan, notes on Fractions + Multiplying)");
  console.log("  Teacher: teacher2@classbridge.demo / ClassBridge2026!  (notes on Nouns; Ada follows her)");
  console.log("  Admin:   admin@classbridge.demo / ClassBridge2026!  (must be listed in ADMIN_EMAILS in .env.local)");
}

(async () => {
  await seedReference();
  await seedCurricula();
  if (withDemo) await seedDemo();
})().catch((e) => {
  console.error("Seed failed:", e.message ?? e);
  process.exit(1);
});
