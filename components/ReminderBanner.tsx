"use client";

import { useEffect, useState } from "react";
import { Alarm } from "@phosphor-icons/react/dist/csr/Alarm";

type Reminder = { child_id: string; name: string; days: number[]; time: string };

/** Shows the panda's learning-time reminder when a reminder set by the parent is due (device local time). */
export function ReminderBanner({ reminders }: { reminders: Reminder[] }) {
  const [due, setDue] = useState<Reminder[]>([]);
  useEffect(() => {
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    setDue(reminders.filter((r) => r.days.includes(now.getDay()) && r.time <= hhmm));
  }, [reminders]);
  if (!due.length) return null;
  return (
    <div role="status" className="animate-pop mx-auto mt-6 flex max-w-xl items-center gap-3 rounded-2xl border-2 border-gold/60 bg-gold-soft px-4 py-3 font-bold text-gold-ink">
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-gold text-on-gold">
        <Alarm size={22} weight="fill" aria-hidden />
      </span>
      It&apos;s learning time for {due.map((d) => d.name).join(" and ")}! Pick your profile to start.
    </div>
  );
}
