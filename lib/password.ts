import crypto from "node:crypto";

const SCRYPT_PREFIX = "scrypt$";
const KEY_LEN = 64;

export function hashPassword(plainPassword: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(plainPassword, salt, KEY_LEN).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

export function isHashedPassword(storedPassword: string): boolean {
  return typeof storedPassword === "string" && storedPassword.startsWith(SCRYPT_PREFIX);
}

export function verifyPassword(plainPassword: string, storedPassword: string): boolean {
  if (!plainPassword || !storedPassword) return false;

  if (isHashedPassword(storedPassword)) {
    const parts = storedPassword.split("$");
    if (parts.length !== 3) return false;
    const [, salt, hashHex] = parts;
    if (!salt || !hashHex) return false;
    try {
      const expected = Buffer.from(hashHex, "hex");
      const actual = crypto.scryptSync(plainPassword, salt, expected.length);
      return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
    } catch {
      return false;
    }
  }

  // Legacy plain-text comparison for existing stored records before migration
  const a = Buffer.from(plainPassword, "utf8");
  const b = Buffer.from(storedPassword, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
