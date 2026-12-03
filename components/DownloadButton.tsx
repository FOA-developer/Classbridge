"use client";

import { useEffect, useState } from "react";
import { downloadForOffline, downloadedTopicIds } from "@/lib/offline/downloads";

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

  const cls = small ? "btn-ghost px-3 py-1.5 text-xs" : "btn-ghost px-4 py-2 text-sm";
  if (state === "done") {
    return (
      <span className={`${cls} border-green text-green`} role="status" title={doneLabel || "Saved for offline"}>
        ✓ {doneLabel}{msg ? ` · ${msg}` : ""}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-2">
      <button type="button" onClick={go} disabled={state === "busy"} className={cls} aria-label={label || "Download for offline"} title={label || "Download for offline"}>
        {state === "busy" ? "⏳" : "⬇️"} {label}
      </button>
      {state === "error" && <span className="text-xs font-bold text-maroon">{msg}</span>}
    </span>
  );
}
