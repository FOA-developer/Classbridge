"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { CHILD_COOKIE, UNLOCK_COOKIE, requireParentUnlocked, requireSubscribedParent } from "@/lib/session";
import { hashPin, isValidPin, signUnlock, verifyPin } from "@/lib/pin";
import { normalizeJoinCode } from "@/lib/join-code";

export type PinState = { error?: string } | undefined;

function safeNext(next: FormDataEntryValue | null) {
  const n = String(next ?? "");
  return n.startsWith("/") && !n.startsWith("//") ? n : "/parent";
}

export async function pinAction(_: PinState, form: FormData): Promise<PinState> {
  const s = await requireSubscribedParent();
  const pin = String(form.get("pin") ?? "");
  const next = safeNext(form.get("next"));
  if (!isValidPin(pin)) return { error: "Enter 4 digits." };

  if (!s.account.parent_pin_hash) {
    const confirm = String(form.get("confirm") ?? "");
    if (pin !== confirm) return { error: "The two PINs don't match." };
    const { error } = await s.supabase.from("accounts").update({ parent_pin_hash: hashPin(pin) }).eq("id", s.userId);
    if (error) return { error: error.message };
  } else if (!verifyPin(pin, s.account.parent_pin_hash)) {
    return { error: "That PIN isn't right. Try again." };
  }
  (await cookies()).set(UNLOCK_COOKIE, signUnlock(s.userId), { httpOnly: true, sameSite: "lax", path: "/", maxAge: 30 * 60 });
  redirect(next);
}

export async function lockParentAreaAction() {
  (await cookies()).delete(UNLOCK_COOKIE);
  redirect("/profiles");
}

export async function joinClassAction(form: FormData) {
  const s = await requireParentUnlocked();
  const childId = String(form.get("child_id"));
  const code = normalizeJoinCode(String(form.get("code") ?? ""));
  const { error } = await s.supabase.rpc("join_class", { p_code: code, p_child: childId });
  revalidatePath(`/parent/child/${childId}`);
  redirect(`/parent/child/${childId}?${error ? "joinError=1" : "joined=1"}`);
}

export async function leaveClassAction(form: FormData) {
  const s = await requireParentUnlocked();
  const childId = String(form.get("child_id"));
  await s.supabase.from("class_members").delete().eq("child_id", childId).eq("class_id", String(form.get("class_id")));
  revalidatePath(`/parent/child/${childId}`);
}

const ReminderSchema = z.object({
  child_id: z.string().uuid(),
  time: z.string().regex(/^\d{2}:\d{2}$/),
  days: z.array(z.coerce.number().int().min(0).max(6)).min(1),
});

export async function saveReminderAction(form: FormData) {
  const s = await requireParentUnlocked();
  const parsed = ReminderSchema.safeParse({ child_id: form.get("child_id"), time: form.get("time"), days: form.getAll("days") });
  if (!parsed.success) redirect(`/parent/child/${form.get("child_id")}?reminderError=1`);
  const { child_id, time, days } = parsed.data;
  await s.supabase.from("reminders").delete().eq("child_id", child_id);
  if (form.get("active") === "on") {
    await s.supabase.from("reminders").insert({ child_id, time, days, active: true });
  }
  revalidatePath(`/parent/child/${child_id}`);
  redirect(`/parent/child/${child_id}?reminderSaved=1`);
}

export async function markNotificationsReadAction() {
  const s = await requireParentUnlocked();
  await s.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("account_id", s.userId).is("read_at", null);
  revalidatePath("/parent");
}

export async function deleteChildAction(form: FormData) {
  const s = await requireParentUnlocked();
  const childId = String(form.get("child_id"));
  if (String(form.get("confirm") ?? "").trim().toLowerCase() !== "delete") redirect(`/parent/child/${childId}?deleteError=1`);
  await s.supabase.from("children").delete().eq("id", childId).eq("parent_id", s.userId);
  const jar = await cookies();
  if (jar.get(CHILD_COOKIE)?.value === childId) jar.delete(CHILD_COOKIE);
  redirect("/parent");
}
