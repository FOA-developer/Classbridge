"use client";

import { useActionState } from "react";
import { pinAction } from "../actions";

export function PinForm({ setup, next }: { setup: boolean; next: string }) {
  const [state, action, pending] = useActionState(pinAction, undefined);
  const pinInput = "input min-h-16 text-center text-3xl font-black tracking-[0.6em]";
  return (
    <form action={action} className="mt-5 space-y-3">
      <input type="hidden" name="next" value={next} />
      <label className="sr-only" htmlFor="pin">PIN</label>
      <input id="pin" name="pin" type="password" inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="off" className={pinInput} required autoFocus />
      {setup && (
        <>
          <label className="label text-left" htmlFor="confirm">Confirm PIN</label>
          <input id="confirm" name="confirm" type="password" inputMode="numeric" pattern="\d{4}" maxLength={4} autoComplete="off" className={pinInput} required />
        </>
      )}
      {state?.error && <p role="alert" className="animate-pop rounded-2xl bg-maroon-soft px-4 py-3 text-sm font-bold text-maroon-ink">{state.error}</p>}
      <button className="btn-primary w-full" disabled={pending}>{setup ? "Save PIN" : "Unlock"}</button>
    </form>
  );
}
