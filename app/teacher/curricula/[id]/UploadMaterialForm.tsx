"use client";

import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { useActionState, useEffect, useRef } from "react";
import { uploadMaterialAction } from "../actions";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.doc,.docx,.ppt,.pptx,.mp3,.mp4";

export function UploadMaterialForm({ curriculumId, topicId, compact = false }: { curriculumId: string; topicId?: string; compact?: boolean }) {
  const [state, action, pending] = useActionState(uploadMaterialAction, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  const id = topicId ?? "curriculum";
  return (
    <form ref={form} action={action} className={compact ? "flex flex-wrap items-end gap-2" : "space-y-2"}>
      <input type="hidden" name="curriculum_id" value={curriculumId} />
      {topicId && <input type="hidden" name="topic_id" value={topicId} />}
      <div className={compact ? "min-w-40 flex-1" : ""}>
        <label className="label" htmlFor={`title-${id}`}>File title (optional)</label>
        <input id={`title-${id}`} name="title" className="input py-2 text-sm" placeholder="e.g. Fractions worksheet…" maxLength={120} />
      </div>
      <div className={compact ? "min-w-40 flex-1" : ""}>
        <label className="label" htmlFor={`file-${id}`}>File (PDF, image, Word, PowerPoint, MP3/MP4 · max 10 MB)</label>
        <input id={`file-${id}`} name="file" type="file" accept={ACCEPT} required className="block w-full text-sm file:mr-2 file:rounded-xl file:border-0 file:bg-maroon-soft file:px-3 file:py-2 file:font-bold file:text-maroon-ink" />
      </div>
      <button className="btn-green px-4 py-2 text-sm" disabled={pending}>{pending ? "Uploading…" : <><UploadSimple size={18} weight="bold" aria-hidden /> Upload</>}</button>
      {state?.error && <p role="alert" className="w-full text-sm font-bold text-maroon-ink">{state.error}</p>}
      {state?.ok && <p role="status" className="animate-pop flex w-full items-center gap-1.5 text-sm font-bold text-green-ink"><CheckCircle size={18} weight="fill" aria-hidden /> Uploaded</p>}
    </form>
  );
}
