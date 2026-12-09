import { insertBill } from "@/lib/db";
import { validBill, validShared } from "@/lib/share";
import { hashKey, json, newBillId, newEditKey, readJson, unavailable } from "@/lib/server";

/** Saves a new bill. Returns its public id and the edit key (shown once, kept on the payer's device). */
export async function POST(req: Request) {
  const body = await readJson(req);
  if (!body || !validBill(body.bill) || !validShared(body.shared)) return json({ error: "Invalid bill" }, 400);
  const key = newEditKey();
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const id = newBillId();
      if (await insertBill(id, hashKey(key), body.bill, body.shared)) return json({ id, key }, 201);
    }
    return unavailable();
  } catch (e) {
    console.error(e);
    return unavailable();
  }
}
