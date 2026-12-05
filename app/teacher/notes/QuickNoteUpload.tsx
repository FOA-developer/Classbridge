"use client";

import { useActionState, useRef } from "react";
import { UploadSimple } from "@phosphor-icons/react/dist/csr/UploadSimple";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { CircleNotch } from "@phosphor-icons/react/dist/csr/CircleNotch";
import { uploadNoteFileAction } from "./actions";

const ACCEPT = ".pdf,.png,.jpg,.jpeg,.webp,.gif,.txt,.doc,.docx,.ppt,.pptx,.mp3,.mp4";

/** One-tap upload on a topic row: choose a file and it uploads straight away as this teacher's note for the topic. */
export function QuickNoteUpload({ topicId, title }: { topicId: string; title: string }) {
  const [state, action, pending] = useActionState(uploadNoteFileAction, undefined);
  const form = useRef<HTMLFormElement>(null);
  return (
    <form ref={form} action={action} className="flex flex-col items-end gap-1">
      <input type="hidden" name="topic_id" value={topicId} />
      <label
        className={`btn-ghost min-h-10 cursor-pointer px-3 py-2 text-xs has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-gold ${pending ? "pointer-events-none opacity-60" : ""}`}
      >
        {pending ? <CircleNotch size={16} weight="bold" className="animate-spin" aria-hidden /> : <UploadSimple size={16} weight="bold" aria-hidden />}
        {pending ? "Uploading…" : "Upload PDF"}
        <input
          type="file"
          name="file"
          accept={ACCEPT}
          className="sr-only"
          aria-label={`Upload a PDF or file for ${title}`}
          onChange={(e) => {
            if (e.target.files?.length) form.current?.requestSubmit();
          }}
        />
      </label>
      {state?.ok && !pending && (
        <span role="status" className="flex items-center gap-1 text-xs font-bold text-green-ink">
          <CheckCircle size={14} weight="fill" aria-hidden /> Uploaded
        </span>
      )}
      {state?.error && !pending && <span role="alert" className="max-w-48 text-right text-xs font-bold text-maroon-ink">{state.error}</span>}
    </form>
  );
}
