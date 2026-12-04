"use client";

import { ClipboardText } from "@phosphor-icons/react/dist/csr/ClipboardText";
import { Sparkle } from "@phosphor-icons/react/dist/csr/Sparkle";
import { X } from "@phosphor-icons/react/dist/csr/X";
import { useActionState, useEffect, useState, useTransition } from "react";
import { parseCurriculumAction, saveTopicsAction } from "../actions";
import type { ParsedTopic } from "@/lib/ai/services";

const EXAMPLE = `First Term
1. Word problems with money
2. Measuring mass in grams and kilograms
Second Term
3. Reading bar charts`;

/** Teacher pastes curriculum → AI (or a line-by-line fallback) drafts topics → teacher reviews/edits → saves. */
export function CurriculumInput({ curriculumId, aiAvailable }: { curriculumId: string; aiAvailable: boolean }) {
  const [state, action, parsing] = useActionState(parseCurriculumAction, undefined);
  const [drafts, setDrafts] = useState<ParsedTopic[]>([]);
  const [saving, startSave] = useTransition();
  const [msg, setMsg] = useState<string | null>(null);

  useEffect(() => {
    if (state?.topics) setDrafts(state.topics);
  }, [state]);

  const update = (i: number, patch: Partial<ParsedTopic>) => setDrafts((d) => d.map((x, j) => (j === i ? { ...x, ...patch } : x)));

  return (
    <section className="card space-y-3">
      <h2 className="text-xl font-black"><ClipboardText size={18} weight="duotone" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Add topics</h2>
      <p className="text-sm text-muted">
        Paste the topics and learning objectives you&apos;re teaching this term. {aiAvailable ? "AI organises them into topics for you to review." : "Put one topic per line."} Published
        topics are visible to every ClassBridge learner who picks this curriculum.
      </p>
      <form action={action} className="space-y-2">
        <input type="hidden" name="curriculum_id" value={curriculumId} />
        <label htmlFor="curriculum" className="sr-only">Curriculum text</label>
        <textarea id="curriculum" name="curriculum" rows={8} className="input font-mono text-sm" placeholder={EXAMPLE} />
        {state?.error && <p role="alert" className="text-sm font-bold text-maroon-ink">{state.error}</p>}
        <button className="btn-green w-full" disabled={parsing}>{parsing ? "Organising…" : "Organise into topics"}</button>
      </form>

      {drafts.length > 0 && (
        <div className="space-y-2 border-t border-line pt-3">
          <h3 className="font-extrabold">Review before saving ({drafts.length})</h3>
          {state?.usedAI && <p className="text-xs text-muted"><Sparkle size={18} weight="fill" className="inline-block shrink-0 align-[-3px]" aria-hidden />{" "}Drafted with AI. Check each topic; you&apos;re responsible for curriculum alignment.</p>}
          <ul className="space-y-2">
            {drafts.map((d, i) => (
              <li key={i} className="rounded-2xl bg-paper p-2">
                <div className="flex gap-2">
                  <label className="sr-only" htmlFor={`term-${i}`}>Term</label>
                  <select id={`term-${i}`} value={d.term} onChange={(e) => update(i, { term: Number(e.target.value) })} className="rounded-xl border border-line bg-card px-2 text-sm">
                    {[1, 2, 3].map((n) => <option key={n} value={n}>T{n}</option>)}
                  </select>
                  <label className="sr-only" htmlFor={`title-${i}`}>Topic title</label>
                  <input id={`title-${i}`} value={d.title} onChange={(e) => update(i, { title: e.target.value })} className="flex-1 rounded-xl border border-line bg-card px-2 py-1 text-sm font-bold" />
                  <button type="button" onClick={() => setDrafts((x) => x.filter((_, j) => j !== i))} className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-muted transition-colors duration-150 hover:bg-maroon-soft hover:text-maroon-ink" aria-label="Remove topic"><X size={16} weight="bold" aria-hidden /></button>
                </div>
                {d.objectives.length > 0 && <p className="mt-1 pl-1 text-xs text-muted">{d.objectives.join(" · ")}</p>}
              </li>
            ))}
          </ul>
          {msg && <p role="status" className="text-sm font-bold text-maroon-ink">{msg}</p>}
          <button
            className="btn-primary w-full"
            disabled={saving}
            onClick={() =>
              startSave(async () => {
                const r = await saveTopicsAction(curriculumId, drafts.filter((d) => d.title.trim()));
                if ("error" in r && r.error) setMsg(r.error);
                else {
                  setDrafts([]);
                  setMsg(null);
                }
              })
            }
          >
            {saving ? "Saving…" : "Publish topics"}
          </button>
        </div>
      )}
    </section>
  );
}
