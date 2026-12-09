// Browser side of live updates: listen for "this bill changed" pings on the bill's Realtime channel.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

let browser: SupabaseClient | null | undefined;

/** Calls onChange whenever the bill is edited or someone ticks paid. Returns an unsubscribe function. */
export function onBillChange(id: string, onChange: () => void): () => void {
  if (browser === undefined) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
    browser = url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
  }
  const c = browser;
  if (!c) return () => {};
  const channel = c.channel(`bill:${id}`).on("broadcast", { event: "changed" }, onChange).subscribe();
  return () => void c.removeChannel(channel);
}
