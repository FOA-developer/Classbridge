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

type DemoTopic = { title: string; term: number; objectives: string[]; lesson_text?: string };

/** A published teacher curriculum (re-created for a clean demo). */
async function publishCurriculum(
  owner: { id: string; name: string; school: string },
  c: { title: string; description: string; level_id: string; subject_id: string; class_id?: string },
  topics: DemoTopic[],
) {
  const cur = (await must(
    "curriculum",
    db
      .from("curricula")
      .insert({ owner_id: owner.id, class_id: c.class_id ?? null, title: c.title, description: c.description, author_name: owner.name, school_name: owner.school, country_code: "NG", level_id: c.level_id, subject_id: c.subject_id })
      .select("id")
      .single(),
  )) as { id: string };
  await must(
    "curriculum topics",
    db.from("curriculum_topics").insert(
      topics.map((tp, i) => ({
        country_code: "NG", subject_id: c.subject_id, level_id: c.level_id, term: tp.term, title: tp.title, objectives: tp.objectives,
        lesson_text: tp.lesson_text ?? null, sort: 200 + i, source: "teacher", review_status: "approved", class_id: c.class_id ?? null, curriculum_id: cur.id,
      })),
    ),
  );
  return cur.id;
}

/** A small text worksheet so the demo has a real downloadable file. */
async function uploadDemoFile(ownerId: string, curriculumId: string, title: string, fileName: string, lines: string[]) {
  const body = lines.join("\n");
  const path = `${ownerId}/${curriculumId}/demo-${fileName}`;
  const up = await db.storage.from("materials").upload(path, new Blob([body], { type: "text/plain" }), { contentType: "text/plain", upsert: true });
  if (up.error) {
    console.warn(`  (skipped demo file: ${up.error.message}. Run 0004_curricula_materials.sql to create the storage bucket.)`);
    return;
  }
  await must("material", db.from("materials").insert({ owner_id: ownerId, curriculum_id: curriculumId, title, file_path: path, file_name: fileName, mime_type: "text/plain", size_bytes: body.length }));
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

  // Published curricula + materials (visible to every user)
  await db.from("curricula").delete().in("owner_id", [teacherId, teacher2Id]);
  const belloCur = await publishCurriculum(
    { id: teacherId, name: "Mr. Bello", school: "Unity Primary School, Lagos" },
    { title: "Primary 4 Maths: Unity Primary scheme of work", description: "First-term maths for our Primary 4 classes, with worked examples from Lagos markets.", level_id: "NG-P4", subject_id: "math", class_id: cls.id },
    [
      {
        title: "Word problems with fractions", term: 1, objectives: ["Solve simple word problems involving fractions of quantities"],
        lesson_text: [
          "A fraction is part of a whole.",
          "",
          "Example: Mama buys 12 oranges at Balogun market. She gives 1/4 of them to her neighbour. How many does she give?",
          "Step 1: Divide 12 into 4 equal groups: 12 ÷ 4 = 3.",
          "Step 2: One group is 1/4, so she gives 3 oranges.",
          "",
          "Try: Tunde has 20 sweets and eats 1/5 of them. How many does he eat? (Answer: 4)",
        ].join("\n"),
      },
      {
        title: "Naira and kobo: shopping maths", term: 1, objectives: ["Add and subtract amounts of money", "Work out change"],
        lesson_text: "100 kobo make 1 naira.\n\nExample: A pencil costs ₦150 and an eraser costs ₦80. Together they cost ₦230. If you pay with ₦500, your change is ₦500 − ₦230 = ₦270.",
      },
      { title: "Measuring length in metres and centimetres", term: 2, objectives: ["Convert between metres and centimetres"] },
    ],
  );
  await uploadDemoFile(teacherId, belloCur, "Fractions worksheet (Term 1)", "fractions-worksheet.txt", [
    "Unity Primary School: Primary 4 Fractions worksheet",
    "",
    "1. What is 1/2 of 10?",
    "2. What is 1/4 of 8?",
    "3. Amaka has 15 mangoes and gives away 1/3. How many does she give away?",
    "4. Colour 3/4 of a shape with 4 equal parts.",
  ]);

  const adeyemiCur = await publishCurriculum(
    { id: teacher2Id, name: "Mrs. Adeyemi", school: "Bright Future Academy, Abuja" },
    { title: "Primary 4 English: Reading for fun", description: "Short reading lessons with Nigerian stories, for any Primary 4 learner.", level_id: "NG-P4", subject_id: "english" },
    [
      {
        title: "Reading a short story: The clever tortoise", term: 1, objectives: ["Read a short story", "Answer questions about the main character"],
        lesson_text: "Once upon a time, Tortoise wanted to join the birds at a feast in the sky. Each bird lent him a feather so he could fly...\n\nQuestions: Who wanted to go to the feast? How did Tortoise get to the sky? Was Tortoise kind or clever?",
      },
      { title: "Describing words in stories", term: 1, objectives: ["Find adjectives in a story", "Use adjectives to describe people and places"] },
    ],
  );
  await uploadDemoFile(teacher2Id, adeyemiCur, "Reading log", "reading-log.txt", ["Bright Future Academy reading log", "", "Date | Story | Pages | My favourite part"]);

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
  await db.from("reminders").insert([{ child_id: ada.id, days: [1, 2, 3, 4, 5], time: "16:30" }, { child_id: musa.id, days: [1, 3, 5], time: "17:00" }]);

  console.log("✓ demo data");
  console.log("  Parent:  parent@classbridge.demo / ClassBridge2026!  (parent PIN 1234)");
  console.log("  Teacher: teacher@classbridge.demo / ClassBridge2026!  (class join code P4MATH, School plan)");
  console.log("  Teacher: teacher2@classbridge.demo / ClassBridge2026!  (published English curriculum)");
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
