import { ping, setPaid } from "@/lib/db";
import { BILL_ID } from "@/lib/share";
import { json, readJson, unavailable } from "@/lib/server";

/**
 * Anyone with the link can tick or untick "paid" for a person on that bill (no login by design).
 * The payer sees each change live and can undo it.
 */
export async function POST(req: Request, ctx: RouteContext<"/api/bills/[id]/paid">) {
  const { id } = await ctx.params;
  if (!BILL_ID.test(id)) return json({ error: "Not found" }, 404);
  const body = await readJson(req);
  const personId = body?.personId;
  if (typeof personId !== "string" || personId.length > 40 || typeof body?.paid !== "boolean") return json({ error: "Invalid request" }, 400);
  try {
    const paid = await setPaid(id, personId, body.paid);
    if (!paid) return json({ error: "Not found" }, 404);
    await ping(id);
    return json({ paid });
  } catch (e) {
    console.error(e);
    return unavailable();
  }
}
