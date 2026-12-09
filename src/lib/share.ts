// What friends see. Sent either inside a link (/pay#z<data>, never reaches the server)
// or stored in the database and fetched by id (/pay#<id>).
import { promptPayKind } from "./promptpay.ts";
import type { Bill } from "./split.ts";

// id: the person's id in the bill (database links only, used for "paid"); name; satang; [dish, people sharing it]
export type SharedPerson = { id?: string; n: string; a: number; d: [string, number][] };
export type Shared = {
  v: 1;
  date: string;
  total: number; // satang
  payer: number; // index into people
  pp: string; // payer's PromptPay ID
  an: string; // account name
  bk: string; // bank-account fallback text
  people: SharedPerson[];
};

const toB64url = (bytes: Uint8Array) => {
  let bin = "";
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
};
const fromB64url = (s: string) => {
  const bin = atob(s.replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
};
const pipe = async (bytes: Uint8Array, stream: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes as BlobPart]).stream().pipeThrough(stream)).arrayBuffer());

/** "z" + deflated JSON when the browser can compress, else "j" + plain JSON. */
export async function encodeShare(s: Shared): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(s));
  if (typeof CompressionStream === "undefined") return "j" + toB64url(json);
  return "z" + toB64url(await pipe(json, new CompressionStream("deflate-raw")));
}

const str = (v: unknown, max: number) => typeof v === "string" && v.length <= max;
const satang = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < 1e10;

const optStr = (v: unknown, max: number) => v === undefined || str(v, max);
const strList = (v: unknown, maxLen: number, maxItems: number) =>
  Array.isArray(v) && v.length <= maxItems && v.every((x) => str(x, maxLen));

/** Anyone can edit a link or call the API, so everything is checked before use. */
export function validShared(s: unknown): s is Shared {
  const x = s as Shared;
  return (
    !!x && x.v === 1 && str(x.date, 20) && satang(x.total) && str(x.pp, 30) && str(x.an, 80) && str(x.bk, 120) &&
    Array.isArray(x.people) && x.people.length >= 1 && x.people.length <= 50 &&
    Number.isInteger(x.payer) && x.payer >= 0 && x.payer < x.people.length &&
    (x.pp === "" || promptPayKind(x.pp) !== null) &&
    x.people.every(
      (p) =>
        !!p && optStr(p.id, 40) && str(p.n, 60) && satang(p.a) && Array.isArray(p.d) && p.d.length <= 100 &&
        p.d.every((d) => Array.isArray(d) && str(d[0], 80) && Number.isInteger(d[1]) && d[1] >= 1 && d[1] <= 50),
    )
  );
}

/** Shape check for the payer's editor state before it is stored. */
export function validBill(b: unknown): b is Bill {
  const x = b as Bill;
  const kind = (v: unknown) => v === undefined || v === "percent" || v === "amount";
  return (
    !!x && Array.isArray(x.people) && x.people.length >= 1 && x.people.length <= 50 &&
    x.people.every((p) => !!p && str(p.id, 40) && str(p.name, 60)) &&
    Array.isArray(x.dishes) && x.dishes.length <= 200 &&
    x.dishes.every(
      (d) =>
        !!d && str(d.id, 40) && str(d.name, 80) && str(d.price, 12) && optStr(d.qty, 6) && optStr(d.itemDiscount, 12) &&
        kind(d.itemDiscountType) && strList(d.eaters, 40, 50) && (d.noDiscount === undefined || typeof d.noDiscount === "boolean"),
    ) &&
    typeof x.vat === "boolean" && typeof x.service === "boolean" && kind(x.discountType) && str(x.discount, 12) &&
    optStr(x.payerId, 40) && optStr(x.receipt, 14) && optStr(x.promptPay, 30) && optStr(x.accountName, 80) && optStr(x.bank, 120) &&
    (x.paid === undefined || strList(x.paid, 40, 50))
  );
}

/** Public bill ids: 10 letters/digits. */
export const BILL_ID = /^[A-Za-z0-9]{10}$/;

/** Reads a link's packed data; bad data gives null. */
export async function decodeShare(hash: string): Promise<Shared | null> {
  try {
    const raw = hash.replace(/^#/, "");
    if (raw.length < 2 || raw.length > 20000) return null;
    let bytes = fromB64url(raw.slice(1));
    if (raw[0] === "z") bytes = await pipe(bytes, new DecompressionStream("deflate-raw"));
    else if (raw[0] !== "j") return null;
    if (bytes.length > 200000) return null;
    const s: unknown = JSON.parse(new TextDecoder().decode(bytes));
    return validShared(s) ? s : null;
  } catch {
    return null;
  }
}
