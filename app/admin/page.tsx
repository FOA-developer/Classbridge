import { ChalkboardTeacher } from "@phosphor-icons/react/dist/ssr/ChalkboardTeacher";
import { Paperclip } from "@phosphor-icons/react/dist/ssr/Paperclip";
import { PencilSimple } from "@phosphor-icons/react/dist/ssr/PencilSimple";
import { ShieldCheck } from "@phosphor-icons/react/dist/ssr/ShieldCheck";
import type { Metadata } from "next";
import { FileIcon } from "@/components/FileIcon";
import { requireAdmin } from "@/lib/session";
import { createServiceClient } from "@/lib/supabase/server";
import { hasServiceRole } from "@/lib/env";
import { currentPlan } from "@/lib/entitlements";
import { relativeTime } from "@/lib/data/progress";
import { formatBytes, signMaterials, type Curriculum, type Material } from "@/lib/data/curricula";
import { setHiddenAction } from "./actions";

export const metadata: Metadata = { title: "Admin" };
export const dynamic = "force-dynamic";

const TABS = [
  { id: "overview", label: "Overview" },
  { id: "users", label: "Users" },
  { id: "teachers", label: "Teachers & curricula" },
  { id: "materials", label: "Materials" },
] as const;
type Tab = (typeof TABS)[number]["id"];

type AccountRow = { id: string; role: "parent" | "teacher"; display_name: string; country_code: string | null; school_name: string | null; created_at: string };
type SubRow = { account_id: string; plan_code: string; status: string; current_period_end: string };

/** Founder view: every user, profile counts, teachers and everything they've published. Uses the service role. */
export default async function AdminPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  await requireAdmin();
  const { tab: rawTab } = await searchParams;
  const tab: Tab = (TABS.find((x) => x.id === rawTab)?.id ?? "overview") as Tab;

  if (!hasServiceRole()) {
    return (
      <>
        <main className="mx-auto max-w-3xl"><p className="card">The admin view needs SUPABASE_SERVICE_ROLE_KEY in .env.local.</p></main>
      </>
    );
  }

  const db = createServiceClient();
  const [authUsers, { data: accounts }, { data: children }, { data: subs }, { data: classes }, { data: members }, { data: curriculaRows }, { data: topics }, { data: materialRows }, { data: countries }, { data: levels }, { data: subjects }] =
    await Promise.all([
      db.auth.admin.listUsers({ perPage: 1000 }),
      db.from("accounts").select("id, role, display_name, country_code, school_name, created_at"),
      db.from("children").select("id, parent_id, country_code, language_code, level_id"),
      db.from("subscriptions").select("account_id, plan_code, status, current_period_end"),
      db.from("classes").select("id, teacher_id, name"),
      db.from("class_members").select("class_id, child_id"),
      db.from("curricula").select("*").order("created_at", { ascending: false }),
      db.from("curriculum_topics").select("id, curriculum_id, title, lesson_text").not("curriculum_id", "is", null),
      db.from("materials").select("*").order("created_at", { ascending: false }),
      db.from("countries").select("code, name"),
      db.from("levels").select("id, name"),
      db.from("subjects").select("id, name"),
    ]);

  const users = authUsers.data?.users ?? [];
  const acc = (accounts ?? []) as AccountRow[];
  const accById = new Map(acc.map((a) => [a.id, a]));
  const subByAcc = new Map(((subs ?? []) as SubRow[]).map((x) => [x.account_id, x]));
  const kids = children ?? [];
  const kidsByParent = new Map<string, number>();
  for (const k of kids) kidsByParent.set(k.parent_id, (kidsByParent.get(k.parent_id) ?? 0) + 1);
  const curricula = (curriculaRows ?? []) as Curriculum[];
  const topicRows = (topics ?? []) as { id: string; curriculum_id: string; title: string; lesson_text: string | null }[];
  const materials = (materialRows ?? []) as Material[];
  const countryName = new Map((countries ?? []).map((c) => [c.code, c.name as string]));
  const levelName = new Map((levels ?? []).map((l) => [l.id, l.name as string]));
  const subjectName = new Map((subjects ?? []).map((x) => [x.id, x.name as string]));
  const parents = acc.filter((a) => a.role === "parent");
  const teachers = acc.filter((a) => a.role === "teacher");
  const planOf = (id: string) => currentPlan(subByAcc.get(id));
  const planCounts = new Map<string, number>();
  for (const a of acc) planCounts.set(planOf(a.id).name, (planCounts.get(planOf(a.id).name) ?? 0) + 1);
  const writtenLessons = topicRows.filter((tp) => tp.lesson_text);
  const topicsByCur = (id: string) => topicRows.filter((tp) => tp.curriculum_id === id);
  const filesByCur = (id: string) => materials.filter((m) => m.curriculum_id === id);

  return (
    <>
      <main>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="eyebrow flex items-center gap-1.5"><ShieldCheck size={16} weight="fill" aria-hidden /> ClassBridge admin</p>
            <h1 className="mt-1 text-[2rem] leading-tight font-black">{TABS.find((x) => x.id === tab)?.label}</h1>
            <p className="max-w-2xl text-muted">Everything teachers publish is live for all users. Hide anything that shouldn&apos;t be.</p>
          </div>
        </div>

        {tab === "overview" && (
          <div className="mt-6 space-y-6">
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
              <Stat label="Sign-ins (all users)" value={users.length} />
              <Stat label="Parents" value={parents.length} />
              <Stat label="Child profiles" value={kids.length} />
              <Stat label="Teachers" value={teachers.length} />
              <Stat label="Classes" value={(classes ?? []).length} />
              <Stat label="Learners in classes" value={new Set((members ?? []).map((m) => m.child_id)).size} />
              <Stat label="Teacher curricula" value={curricula.length} />
              <Stat label="Teacher topics" value={topicRows.length} />
              <Stat label="Written lessons" value={writtenLessons.length} />
              <Stat label="Uploaded files" value={materials.length} />
              <Stat label="Hidden items" value={curricula.filter((c) => c.hidden).length + materials.filter((m) => m.hidden).length} />
              <Stat label="Storage used" value={formatBytes(materials.reduce((n, m) => n + (m.size_bytes ?? 0), 0)) || "0 B"} />
            </div>
            <div className="grid gap-6 md:grid-cols-3">
              <Breakdown title="Accounts by plan" rows={[...planCounts.entries()]} />
              <Breakdown title="Child profiles by country" rows={count(kids.map((k) => countryName.get(k.country_code) ?? k.country_code))} />
              <Breakdown title="Child profiles by language" rows={count(kids.map((k) => k.language_code))} />
            </div>
          </div>
        )}

        {tab === "users" && (
          <section className="card mt-6 overflow-x-auto p-0">
            <table className="w-full tabular-nums min-w-[900px] text-left text-sm">
              <thead className="border-b border-line text-xs tracking-[0.1em] text-muted uppercase">
                <tr>
                  <th className="px-4 py-3">Name</th><th>Email</th><th>Role</th><th>Country</th><th>Plan</th><th>Child profiles</th><th>Joined</th><th>Last sign-in</th>
                </tr>
              </thead>
              <tbody>
                {users
                  .slice()
                  .sort((a, b) => b.created_at.localeCompare(a.created_at))
                  .map((u) => {
                    const a = accById.get(u.id);
                    return (
                      <tr key={u.id} className="border-t border-line">
                        <td className="px-4 py-2 font-bold">{a?.display_name ?? <span className="text-muted">—</span>}</td>
                        <td>{u.email}</td>
                        <td>{a ? <span className={`chip ${a.role === "teacher" ? "bg-maroon-soft text-maroon-ink" : "bg-green-soft text-green-ink"}`}>{a.role}</span> : <span className="text-muted">admin / no profile</span>}</td>
                        <td>{a?.country_code ? countryName.get(a.country_code) : "—"}</td>
                        <td>{a ? planOf(a.id).name : "—"}</td>
                        <td>{a?.role === "parent" ? kidsByParent.get(u.id) ?? 0 : "—"}</td>
                        <td>{new Date(u.created_at).toLocaleDateString()}</td>
                        <td>{u.last_sign_in_at ? relativeTime(u.last_sign_in_at) : "never"}</td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
          </section>
        )}

        {tab === "teachers" && (
          <div className="mt-6 space-y-4">
            {teachers.length === 0 && <p className="card text-muted">No teachers yet.</p>}
            {teachers.map((tc) => {
              const theirClasses = (classes ?? []).filter((c) => c.teacher_id === tc.id);
              const learners = new Set((members ?? []).filter((m) => theirClasses.some((c) => c.id === m.class_id)).map((m) => m.child_id)).size;
              const theirCurricula = curricula.filter((c) => c.owner_id === tc.id);
              return (
                <section key={tc.id} className="card">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <h2 className="text-xl font-black"><ChalkboardTeacher size={22} weight="duotone" className="inline-block shrink-0 align-[-4px] text-maroon-ink" aria-hidden />{" "}{tc.display_name}</h2>
                      <p className="text-sm text-muted">
                        {[tc.school_name, tc.country_code ? countryName.get(tc.country_code) : null, `${planOf(tc.id).name} plan`].filter(Boolean).join(" · ")}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 text-sm">
                      <span className="chip bg-paper px-3 py-1 ring-1 ring-line">{theirClasses.length} classes</span>
                      <span className="chip bg-paper px-3 py-1 ring-1 ring-line">{learners} learners</span>
                      <span className="chip bg-paper px-3 py-1 ring-1 ring-line">{theirCurricula.length} curricula</span>
                    </div>
                  </div>
                  {theirClasses.length > 0 && <p className="mt-2 text-sm"><strong>Classes:</strong> {theirClasses.map((c) => c.name).join(", ")}</p>}
                  {theirCurricula.length > 0 && (
                    <ul className="mt-3 divide-y divide-line rounded-2xl border border-line">
                      {theirCurricula.map((c) => (
                        <li key={c.id} className={`flex flex-wrap items-center justify-between gap-2 px-3 py-2 ${c.hidden ? "bg-maroon-soft/50" : ""}`}>
                          <div className="min-w-0">
                            <div className="font-bold">{c.title} {c.hidden && <span className="chip bg-maroon-soft text-maroon-ink">Hidden</span>}</div>
                            <div className="text-xs text-muted">
                              {countryName.get(c.country_code)} · {levelName.get(c.level_id)} · {subjectName.get(c.subject_id)} · {topicsByCur(c.id).length} topics ·{" "}
                              {topicsByCur(c.id).filter((x) => x.lesson_text).length} written lessons · {filesByCur(c.id).length} files · {relativeTime(c.created_at)}
                            </div>
                            {topicsByCur(c.id).length > 0 && <div className="mt-1 text-xs">{topicsByCur(c.id).map((x) => x.title).join(" · ")}</div>}
                          </div>
                          <HideButton kind="curriculum" id={c.id} hidden={c.hidden} />
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </div>
        )}

        {tab === "materials" && <MaterialsTab materials={materials} curricula={curricula} accById={accById} />}
      </main>
    </>
  );
}

async function MaterialsTab({
  materials,
  curricula,
  accById,
}: {
  materials: Material[];
  curricula: Curriculum[];
  accById: Map<string, AccountRow>;
}) {
  const signed = await signMaterials(materials);
  const curById = new Map(curricula.map((c) => [c.id, c]));
  // Teacher notes on official topics (migration 0007). Empty before the migration is run.
  const { data: noteRows } = await createServiceClient()
    .from("topic_notes")
    .select("id, teacher_id, lesson_text, hidden, updated_at, curriculum_topics(title, level_id)")
    .order("updated_at", { ascending: false })
    .limit(200);
  const notes = (noteRows ?? []) as unknown as { id: string; teacher_id: string; lesson_text: string | null; hidden: boolean; updated_at: string; curriculum_topics: { title: string; level_id: string } | null }[];
  return (
    <div className="mt-6 space-y-6">
      <section className="card overflow-x-auto p-0">
        <h2 className="px-4 pt-4 text-xl font-black"><Paperclip size={22} weight="bold" className="inline-block shrink-0 align-[-4px] text-maroon-ink" aria-hidden />{" "}Uploaded files ({materials.length})</h2>
        <table className="mt-2 w-full min-w-[800px] text-left text-sm">
          <thead className="border-b border-line text-xs tracking-[0.1em] text-muted uppercase">
            <tr><th className="px-4 py-3">File</th><th>Curriculum</th><th>Teacher</th><th>Size</th><th>Uploaded</th><th className="sr-only">Moderation</th></tr>
          </thead>
          <tbody>
            {signed.length === 0 && <tr><td colSpan={6} className="px-4 py-3 text-muted">No files yet.</td></tr>}
            {signed.map((m) => (
              <tr key={m.id} className={`border-t border-line ${m.hidden ? "bg-maroon-soft/50" : ""}`}>
                <td className="px-4 py-2">
                  <FileIcon mime={m.mime_type} className="inline align-[-5px]" /> {m.url ? <a href={m.url} target="_blank" rel="noreferrer" className="font-bold hover:text-maroon-ink">{m.title}</a> : m.title}
                  <div className="text-xs text-muted">{m.file_name}</div>
                </td>
                <td>{m.curriculum_id ? curById.get(m.curriculum_id)?.title : "Teacher note"}</td>
                <td>{accById.get(m.owner_id)?.display_name}</td>
                <td>{formatBytes(m.size_bytes)}</td>
                <td>{relativeTime(m.created_at)}</td>
                <td className="pr-4"><HideButton kind="material" id={m.id} hidden={m.hidden} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="card">
        <h2 className="text-xl font-black"><PencilSimple size={22} weight="bold" className="inline-block shrink-0 align-[-4px] text-maroon-ink" aria-hidden />{" "}Teacher notes ({notes.length})</h2>
        <p className="text-sm text-muted">Notes teachers wrote on official topics. Hidden notes (and their files) disappear for every child.</p>
        <ul className="mt-3 space-y-2">
          {notes.length === 0 && <li className="text-sm text-muted">No notes yet.</li>}
          {notes.map((n) => (
            <li key={n.id} className={`flex items-start justify-between gap-3 rounded-2xl border border-line px-3 py-2 ${n.hidden ? "bg-maroon-soft/50" : ""}`}>
              <details className="min-w-0 flex-1">
                <summary className="cursor-pointer">
                  <strong>{n.curriculum_topics?.title ?? "Topic"}</strong>{" "}
                  <span className="text-sm text-muted">· {accById.get(n.teacher_id)?.display_name} · {relativeTime(n.updated_at)}</span>
                </summary>
                <p className="mt-2 text-sm whitespace-pre-wrap">{n.lesson_text || "(files only)"}</p>
              </details>
              <HideButton kind="note" id={n.id} hidden={n.hidden} />
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

function HideButton({ kind, id, hidden }: { kind: "curriculum" | "material" | "note"; id: string; hidden: boolean }) {
  return (
    <form action={setHiddenAction}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="hidden" value={hidden ? "false" : "true"} />
      <button className={`${hidden ? "btn-green" : "btn-ghost"} px-3 py-1.5 text-xs`}>{hidden ? "Show again" : "Hide"}</button>
    </form>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="card p-4">
      <div className="text-[1.75rem] leading-none font-black tabular-nums">{value}</div>
      <div className="mt-2 text-xs font-bold text-muted">{label}</div>
    </div>
  );
}

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <section className="card">
      <h2 className="font-extrabold">{title}</h2>
      <ul className="mt-2 space-y-1 text-sm">
        {rows.length === 0 && <li className="text-muted">None yet</li>}
        {rows.sort((a, b) => b[1] - a[1]).map(([k, v]) => (
          <li key={k} className="flex justify-between"><span>{k}</span><strong>{v}</strong></li>
        ))}
      </ul>
    </section>
  );
}

function count(values: string[]): [string, number][] {
  const m = new Map<string, number>();
  for (const v of values) m.set(v, (m.get(v) ?? 0) + 1);
  return [...m.entries()];
}
