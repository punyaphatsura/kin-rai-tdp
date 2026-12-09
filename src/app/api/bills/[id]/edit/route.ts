import { getPrivate } from "@/lib/db";
import { BILL_ID } from "@/lib/share";
import { json, keyMatches, unavailable } from "@/lib/server";

/** Payer only (x-edit-key): the full editor state, to keep editing on another device. */
export async function GET(req: Request, ctx: RouteContext<"/api/bills/[id]/edit">) {
  const { id } = await ctx.params;
  if (!BILL_ID.test(id)) return json({ error: "Not found" }, 404);
  try {
    const doc = await getPrivate(id);
    if (!doc) return json({ error: "Not found" }, 404);
    if (!keyMatches(doc.keyHash, req.headers.get("x-edit-key"))) return json({ error: "Wrong edit key" }, 403);
    return json({ bill: doc.bill, paid: doc.paid });
  } catch (e) {
    console.error(e);
    return unavailable();
  }
}
