/** Class join codes: 6 characters, no look-alike characters (0/O, 1/I/L). */
const ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

export function generateJoinCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 6; i++) code += ALPHABET[Math.floor(random() * ALPHABET.length)];
  return code;
}

export function normalizeJoinCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isWellFormedJoinCode(input: string): boolean {
  const c = normalizeJoinCode(input);
  return c.length === 6 && [...c].every((ch) => ALPHABET.includes(ch));
}
