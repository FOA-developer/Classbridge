"use client";

import { useEffect, useState } from "react";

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
    <div role="status" className="mx-auto mt-6 max-w-xl rounded-3xl border-2 border-gold bg-gold-soft px-5 py-3 text-center font-bold text-brown">
      ⏰ It&apos;s learning time for {due.map((d) => d.name).join(" and ")}! Pick your profile to start.
    </div>
  );
}
