import { createCipheriv, createDecipheriv, createHash, randomBytes } from "crypto";

// A user's own Quicknode key, carried by the user as an encrypted code.
// No database: /setkey validates the key, then hands back a personal code
// that is the key encrypted with AES-256-GCM. The user pastes that code
// with /latest, /perps or /spot, and only then is the key decrypted,
// server side, for that one reply. Keys and codes are never logged.

function serverKey(): Buffer {
  const secret = process.env.CRON_SECRET || process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret) throw new Error("server secret is not set");
  return createHash("sha256").update(secret).digest();
}

export function encryptUserKey(apiKey: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", serverKey(), iv);
  const body = Buffer.concat([cipher.update(apiKey, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return "dk1_" + Buffer.concat([iv, tag, body]).toString("base64url");
}

export function decryptUserKey(code: string): string | null {
  try {
    if (!code.startsWith("dk1_")) return null;
    const raw = Buffer.from(code.slice(4), "base64url");
    if (raw.length < 29) return null;
    const iv = raw.subarray(0, 12);
    const tag = raw.subarray(12, 28);
    const body = raw.subarray(28);
    const decipher = createDecipheriv("aes-256-gcm", serverKey(), iv);
    decipher.setAuthTag(tag);
    return Buffer.concat([decipher.update(body), decipher.final()]).toString("utf8");
  } catch {
    return null;
  }
}
