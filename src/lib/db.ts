// Server only: imported by route handlers, never by components.
// Uses the secret key, which bypasses RLS; the bills table has no policies, so nothing else can reach it.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { Bill } from "./split.ts";
import type { Shared } from "./share.ts";

const g = globalThis as typeof globalThis & { _supabase?: SupabaseClient };

function client(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;
  if (!url || !key) return null;
  g._supabase ??= createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return g._supabase;
}

/** Thrown when storage isn't configured or a query fails; routes answer 503 and the app falls back to link-only bills. */
export class StorageError extends Error {}
const db = () => {
  const c = client();
  if (!c) throw new StorageError("Supabase is not configured");
  return c;
};
const fail = (what: string, e: { message: string } | null): never => {
  throw new StorageError(`${what}: ${e?.message ?? "unknown error"}`);
};

/** Inserts a bill; false if the id is already taken (caller retries with a new one). */
export async function insertBill(id: string, keyHash: string, bill: Bill, shared: Shared): Promise<boolean> {
  const { error } = await db().from("bills").insert({ id, key_hash: keyHash, bill, shared });
  if (error?.code === "23505") return false; // unique violation
  if (error) fail("insert bill", error);
  return true;
}

export async function getPublic(id: string): Promise<{ shared: Shared; paid: string[]; updatedAt: string } | null> {
  const { data, error } = await db().from("bills").select("shared, paid, updated_at").eq("id", id).maybeSingle();
  if (error) fail("read bill", error);
  return data ? { shared: data.shared, paid: data.paid, updatedAt: data.updated_at } : null;
}

export async function getPrivate(id: string): Promise<{ keyHash: string; bill: Bill; paid: string[] } | null> {
  const { data, error } = await db().from("bills").select("key_hash, bill, paid").eq("id", id).maybeSingle();
  if (error) fail("read bill", error);
  return data ? { keyHash: data.key_hash, bill: data.bill, paid: data.paid } : null;
}

export async function updateBill(id: string, bill: Bill, shared: Shared, paid: string[]): Promise<void> {
  const { error } = await db().from("bills").update({ bill, shared, paid, updated_at: new Date().toISOString() }).eq("id", id);
  if (error) fail("update bill", error);
}

/** Ticks or unticks one person; null if the bill or person doesn't exist. */
export async function setPaid(id: string, personId: string, paid: boolean): Promise<string[] | null> {
  const { data, error } = await db().rpc("set_paid", { p_id: id, p_person: personId, p_paid: paid });
  if (error) fail("set paid", error);
  return Array.isArray(data) ? data : null;
}

/** Tells open pages this bill changed, over Supabase Realtime. Carries no data: pages reload through the API. */
export async function ping(id: string): Promise<void> {
  const c = client();
  if (!c) return;
  const channel = c.channel(`bill:${id}`);
  try {
    await channel.httpSend("changed", {});
  } catch (e) {
    console.error("realtime ping failed", e); // pages still catch up on their slow refresh
  } finally {
    void c.removeChannel(channel);
  }
}
