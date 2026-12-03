import type { MasteryStatus } from "@/lib/progress/mastery";
import type { MessageKey } from "@/lib/i18n/messages";

const STYLE: Record<MasteryStatus, { cls: string; key: MessageKey; icon: string }> = {
  new: { cls: "bg-brown-soft text-brown", key: "notStarted", icon: "○" },
  learning: { cls: "bg-green-soft text-green", key: "learningStatus", icon: "◐" },
  needs_practice: { cls: "bg-gold-soft text-brown", key: "needsPractice", icon: "↻" },
  mastered: { cls: "bg-green text-white", key: "mastered", icon: "★" },
};

export function StatusChip({ status, t }: { status: MasteryStatus; t: (k: MessageKey) => string }) {
  const s = STYLE[status];
  return (
    <span className={`chip shrink-0 ${s.cls}`}>
      <span aria-hidden>{s.icon}</span> {t(s.key)}
    </span>
  );
}
