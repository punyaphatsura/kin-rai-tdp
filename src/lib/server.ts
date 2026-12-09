// Server only: helpers for the bill API routes.
import { createHash, randomBytes, randomInt, timingSafeEqual } from "node:crypto";

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789"; // no 0/O, 1/l/I look-alikes
/** 10 random characters: about 58 bits, unguessable for a lunch bill. */
export const newBillId = () => Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
export const newEditKey = () => randomBytes(24).toString("base64url");
export const hashKey = (key: string) => createHash("sha256").update(key).digest("hex");
export function keyMatches(keyHash: string, key: string | null): boolean {
  if (!key || key.length > 64) return false;
  const a = Buffer.from(hashKey(key), "hex");
  const b = Buffer.from(keyHash, "hex");
  return a.length === b.length && timingSafeEqual(a, b);
}

/** Parses a JSON body of at most 100 KB; null if missing, too big or not JSON. */
export async function readJson(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const text = await req.text();
    if (text.length > 100_000) return null;
    const v: unknown = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

export const json = (body: unknown, status = 200) =>
  Response.json(body, { status, headers: { "Cache-Control": "no-store" } });

/** Database down or not configured: the client falls back to link-only sharing. */
export const unavailable = () => json({ error: "Bill storage is unavailable" }, 503);
