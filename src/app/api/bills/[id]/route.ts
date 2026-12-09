import { getPrivate, getPublic, ping, updateBill } from "@/lib/db";
import { BILL_ID, validBill, validShared } from "@/lib/share";
import { json, keyMatches, readJson, unavailable } from "@/lib/server";

/** Public: what friends see, plus who has paid. */
export async function GET(_req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { id } = await ctx.params;
  if (!BILL_ID.test(id)) return json({ error: "Not found" }, 404);
  try {
    const doc = await getPublic(id);
    return doc ? json(doc) : json({ error: "Not found" }, 404);
  } catch (e) {
    console.error(e);
    return unavailable();
  }
}

/** Payer only (x-edit-key): replaces the bill after an edit. */
export async function PUT(req: Request, ctx: RouteContext<"/api/bills/[id]">) {
  const { id } = await ctx.params;
  if (!BILL_ID.test(id)) return json({ error: "Not found" }, 404);
  const body = await readJson(req);
  if (!body || !validBill(body.bill) || !validShared(body.shared)) return json({ error: "Invalid bill" }, 400);
  try {
    const doc = await getPrivate(id);
    if (!doc) return json({ error: "Not found" }, 404);
    if (!keyMatches(doc.keyHash, req.headers.get("x-edit-key"))) return json({ error: "Wrong edit key" }, 403);
    const ids = new Set(body.bill.people.map((p) => p.id));
    const paid = doc.paid.filter((p) => ids.has(p)); // drop people who were removed from the bill
    await updateBill(id, body.bill, body.shared, paid);
    await ping(id);
    return json({ paid });
  } catch (e) {
    console.error(e);
    return unavailable();
  }
}
