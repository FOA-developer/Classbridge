"use client";

import { useActionState, useEffect, useRef } from "react";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { uploadNoteFileAction } from "../actions";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.doc,.docx,.ppt,.pptx,.mp3,.mp4";

export function NoteFileForm({ topicId }: { topicId: string }) {
  const [state, action, pending] = useActionState(uploadNoteFileAction, undefined);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (state?.ok) form.current?.reset();
  }, [state]);
  return (
    <form ref={form} action={action} className="space-y-3">
      <input type="hidden" name="topic_id" value={topicId} />
      <div>
        <label className="label" htmlFor="file-title">File title (optional)</label>
        <input id="file-title" name="title" className="input py-2 text-sm" placeholder="e.g. Fractions worksheet…" maxLength={120} />
      </div>
      <div>
        <label className="label" htmlFor="file">File (PDF, image, Word, PowerPoint, MP3/MP4 · max 10 MB)</label>
        <input id="file" name="file" type="file" accept={ACCEPT} required className="block w-full text-sm file:mr-2 file:rounded-xl file:border-0 file:bg-maroon-soft file:px-3 file:py-2 file:font-bold file:text-maroon-ink" />
      </div>
      <button className="btn-green w-full" disabled={pending}>
        <UploadSimple size={18} weight="bold" aria-hidden /> {pending ? "Uploading…" : "Upload file"}
      </button>
      {state?.error && <p role="alert" className="text-sm font-bold text-maroon-ink">{state.error}</p>}
      {state?.ok && (
        <p role="status" className="animate-pop flex items-center gap-1.5 text-sm font-bold text-green-ink">
          <CheckCircle size={18} weight="fill" aria-hidden /> Uploaded
        </p>
      )}
    </form>
  );
}
