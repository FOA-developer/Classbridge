import { createHmac, randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

/** Server-only helpers for parent/child PINs and the short-lived "parent area unlocked" cookie. */

export function hashPin(pin: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(pin, salt, 32).toString("hex");
  return `${salt}:${hash}`;
}

export function verifyPin(pin: string, stored: string | null | undefined): boolean {
  if (!stored) return false;
  const [salt, hash] = stored.split(":");
  if (!salt || !hash) return false;
  const candidate = scryptSync(pin, salt, 32);
  const expected = Buffer.from(hash, "hex");
  return expected.length === candidate.length && timingSafeEqual(candidate, expected);
}

export function isValidPin(pin: string): boolean {
  return /^\d{4}$/.test(pin);
}

function secret(): string {
  return process.env.COOKIE_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY || "classbridge-dev-secret-change-me";
}

/** Token = `${userId}.${expiresAtMs}.${hmac}` */
export function signUnlock(userId: string, ttlMs = 30 * 60 * 1000): string {
  const exp = Date.now() + ttlMs;
  const mac = createHmac("sha256", secret()).update(`${userId}.${exp}`).digest("hex");
  return `${userId}.${exp}.${mac}`;
}

export function verifyUnlock(token: string | undefined, userId: string): boolean {
  if (!token) return false;
  const [uid, exp, mac] = token.split(".");
  if (uid !== userId || !exp || !mac) return false;
  if (Number(exp) < Date.now()) return false;
  const expected = createHmac("sha256", secret()).update(`${uid}.${exp}`).digest("hex");
  return expected.length === mac.length && timingSafeEqual(Buffer.from(expected), Buffer.from(mac));
}
