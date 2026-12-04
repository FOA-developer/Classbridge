import { ArrowsClockwise } from "@phosphor-icons/react/dist/ssr/ArrowsClockwise";
import { Circle } from "@phosphor-icons/react/dist/ssr/Circle";
import { CircleHalf } from "@phosphor-icons/react/dist/ssr/CircleHalf";
import { Star } from "@phosphor-icons/react/dist/ssr/Star";
import type { MasteryStatus } from "@/lib/progress/mastery";
import type { MessageKey } from "@/lib/i18n/messages";

const STYLE: Record<MasteryStatus, { cls: string; key: MessageKey; Icon: typeof Star }> = {
  new: { cls: "bg-raised text-muted", key: "notStarted", Icon: Circle },
  learning: { cls: "bg-green-soft text-green-ink", key: "learningStatus", Icon: CircleHalf },
  needs_practice: { cls: "bg-gold-soft text-gold-ink", key: "needsPractice", Icon: ArrowsClockwise },
  mastered: { cls: "bg-green text-white", key: "mastered", Icon: Star },
};

export function StatusChip({ status, t }: { status: MasteryStatus; t: (k: MessageKey) => string }) {
  const s = STYLE[status];
  return (
    <span className={`chip shrink-0 py-1 ${s.cls}`}>
      <s.Icon size={14} weight="fill" aria-hidden /> {t(s.key)}
    </span>
  );
}
