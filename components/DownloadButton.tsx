"use client";

import { useEffect, useState } from "react";
import { downloadForOffline, downloadedTopicIds } from "@/lib/offline/downloads";
import { CheckCircle } from "@phosphor-icons/react/dist/csr/CheckCircle";
import { CircleNotch } from "@phosphor-icons/react/dist/csr/CircleNotch";
import { DownloadSimple } from "@phosphor-icons/react/dist/csr/DownloadSimple";

/** Saves lessons + quizzes to this device for offline learning. */
export function DownloadButton({
  childId,
  topicIds,
  label,
  doneLabel,
  small = false,
}: {
  childId: string;
  topicIds?: string[];
  label: string;
  doneLabel: string;
  small?: boolean;
}) {
  const [state, setState] = useState<"idle" | "busy" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    if (!topicIds?.length) return;
    downloadedTopicIds(childId).then((ids) => {
      if (topicIds.every((id) => ids.has(id))) setState("done");
    });
  }, [childId, topicIds]);

  const go = async () => {
    setState("busy");
    setMsg("");
    try {
      const n = await downloadForOffline(childId, topicIds);
      setState("done");
      if (!topicIds) setMsg(`${n} lessons saved`);
    } catch (e) {
      setState("error");
      setMsg(e instanceof Error ? e.message : "Download failed");
    }
  };

  const cls = small ? "btn-ghost min-h-10 px-2.5 py-1.5 text-xs" : "btn-ghost min-h-11 px-4 py-2 text-xs";
  if (state === "done") {
    return (
      <span className={`${cls} cursor-default border-green/50 text-green-ink`} role="status" title={doneLabel || "Saved for offline"} aria-label={doneLabel || "Saved for offline"}>
        <CheckCircle size={18} weight="fill" aria-hidden /> {doneLabel}{msg ? ` · ${msg}` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={go} disabled={state === "busy"} className={cls} aria-label={label || "Download for offline"} title={label || "Download for offline"}>
        {state === "busy" ? <CircleNotch size={18} weight="bold" className="animate-spin" aria-hidden /> : <DownloadSimple size={18} weight="bold" aria-hidden />} {label}
      </button>
      {state === "error" && <span className="text-xs font-bold text-maroon-ink">{msg}</span>}
    </span>
  );
}
