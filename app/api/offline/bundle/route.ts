import { NextResponse } from "next/server";
import { getSession, withChildEntitlements, type Child } from "@/lib/session";
import { getTopicsForChild, learnerContext, resolveLesson } from "@/lib/data/learning";
import { subjectName as localName } from "@/lib/i18n/subjects";

/**
 * Builds an offline bundle for one child: minimal profile + lessons (with quizzes) for the requested topics,
 * or — when none are given — the child's recommended/unlocked topics (up to 8). Only lessons that already
 * exist (cached, sample or generated now) are included.
 */
export async function GET(req: Request) {
  const session = await getSession();
  if (!session || session.account?.role !== "parent") return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const url = new URL(req.url);
  const childId = url.searchParams.get("child") ?? "";
  const wanted = (url.searchParams.get("topics") ?? "").split(",").filter(Boolean);

  const { data: child } = await session.supabase.from("children").select("*").eq("id", childId).eq("parent_id", session.userId).maybeSingle<Child>();
  if (!child) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const s = await withChildEntitlements(session, child.id);
  if (!s.ent.offlineDownloads) return NextResponse.json({ error: "plan" }, { status: 403 });

  const [ctx, topics, { data: subjects }] = await Promise.all([
    learnerContext(s.supabase, child),
    getTopicsForChild(s.supabase, child, s.ent),
    s.supabase.from("subjects").select("id, name"),
  ]);
  const subjectName = new Map((subjects ?? []).map((x) => [x.id, localName(x.id, child.language_code, x.name as string)]));

  const open = topics.filter((t) => !t.locked);
  if (wanted.length && wanted.some((id) => topics.find((t) => t.id === id)?.locked)) {
    return NextResponse.json({ error: "plan" }, { status: 403 });
  }
  const selected = wanted.length
    ? open.filter((t) => wanted.includes(t.id))
    : [...open.filter((t) => t.status !== "mastered"), ...open.filter((t) => t.status === "mastered")].slice(0, 8);

  const out = [];
  for (const t of selected) {
    const lesson = await resolveLesson(s.supabase, { ...t, subjectName: subjectName.get(t.subject_id) ?? t.subject_id }, child, ctx);
    if (lesson) out.push({ topicId: t.id, title: t.title, subjectId: t.subject_id, subjectName: subjectName.get(t.subject_id) ?? "", lesson });
  }

  return NextResponse.json({
    account: { userId: s.userId, tier: s.tier, periodEnd: s.subscription?.current_period_end ?? null },
    profile: {
      id: child.id,
      display_name: child.display_name,
      panda_name: child.panda_name,
      language_code: child.language_code,
      level_name: ctx.levelName,
      tts_lang: ctx.ttsLang,
    },
    topics: out,
  });
}
