import { NextResponse } from "next/server";
import { z } from "zod";
import { getActiveChild, getSession, withChildEntitlements } from "@/lib/session";
import { learnerContext } from "@/lib/data/learning";
import { aiQuota, consumeAI } from "@/lib/data/ai-quota";
import { askAboutTopic, explainAgain, explainWrongAnswer, pandaSay, quizHint } from "@/lib/ai/services";
import { describeAIError } from "@/lib/ai/client";
import { checkChildInput } from "@/lib/ai/safety";

const Schemas = {
  explain: z.object({ topicTitle: z.string().max(200), sectionHeading: z.string().max(300), sectionBody: z.string().max(3000) }),
  hint: z.object({ question: z.string().max(600), choices: z.array(z.string().max(200)).max(6) }),
  wrong: z.object({ question: z.string().max(600), choices: z.array(z.string().max(200)).max(6), chosen: z.number().int(), answer: z.number().int() }),
  ask: z.object({ topicTitle: z.string().max(200), question: z.string().max(1000) }),
  panda: z.object({ event: z.enum(["greeting", "correct", "wrong", "done"]), detail: z.string().max(200).optional() }),
} as const;

type Action = keyof typeof Schemas;

/** Child-facing AI help. Always for the active child profile; the Free plan has a daily limit. */
export async function POST(req: Request, { params }: { params: Promise<{ action: string }> }) {
  const { action } = await params;
  if (!(action in Schemas)) return NextResponse.json({ error: "unknown_action" }, { status: 404 });
  const session = await getSession();
  if (!session || session.account?.role !== "parent") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const child = await getActiveChild(session);
  if (!child) return NextResponse.json({ error: "no_child" }, { status: 400 });
  const s = await withChildEntitlements(session, child.id);

  const parsed = Schemas[action as Action].safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "invalid" }, { status: 400 });

  if (action === "ask" && !s.ent.askQuestions) return NextResponse.json({ error: "premium" }, { status: 403 });
  // Panda lines are tiny and don't count toward the daily help limit.
  if (action !== "panda") {
    const q = await aiQuota(s);
    if (!q.allowed) return NextResponse.json({ error: "limit" }, { status: 429 });
  }

  const ctx = await learnerContext(s.supabase, child);
  try {
    let text: string;
    switch (action as Action) {
      case "explain": {
        const d = parsed.data as z.infer<typeof Schemas.explain>;
        text = await explainAgain({ ...d, ctx });
        break;
      }
      case "hint": {
        const d = parsed.data as z.infer<typeof Schemas.hint>;
        text = await quizHint({ ...d, ctx });
        break;
      }
      case "wrong": {
        const d = parsed.data as z.infer<typeof Schemas.wrong>;
        text = await explainWrongAnswer({ ...d, ctx });
        break;
      }
      case "ask": {
        const d = parsed.data as z.infer<typeof Schemas.ask>;
        const check = checkChildInput(d.question);
        if (!check.ok) return NextResponse.json({ error: "input", reason: check.reason }, { status: 400 });
        text = await askAboutTopic({ topicTitle: d.topicTitle, question: check.text, ctx });
        break;
      }
      case "panda": {
        const d = parsed.data as z.infer<typeof Schemas.panda>;
        text = await pandaSay({ ...d, pandaName: child.panda_name || "Panda", childName: child.display_name, languageName: ctx.languageName });
        break;
      }
    }
    if (action !== "panda") await consumeAI(s);
    return NextResponse.json({ text: text! });
  } catch (err) {
    const kind = describeAIError(err);
    if (kind === "error") console.error(`[ai/${action}]`, err);
    return NextResponse.json({ error: kind }, { status: kind === "busy" ? 503 : kind === "refused" ? 422 : 503 });
  }
}
