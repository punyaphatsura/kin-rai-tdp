export type Person = { id: string; name: string };
export type DiscountType = "percent" | "amount";
export type Dish = {
  id: string;
  name: string;
  price: string; // baht per unit, as typed
  qty?: string; // whole number, default 1
  itemDiscount?: string;
  itemDiscountType?: DiscountType;
  eaters: string[]; // nobody ticked = shared by everyone
  noDiscount?: boolean; // left out of the whole-bill discount
};
export type Bill = {
  people: Person[];
  dishes: Dish[];
  vat: boolean; // 7%, charged on food + service, as Thai receipts do
  service: boolean; // 10%, charged on food after discounts
  discountType: DiscountType;
  discount: string;
  payerId?: string; // who paid the restaurant; gets the money back and keeps the rounding leftover
  receipt?: string; // total printed on the paper receipt, to check against
  promptPay?: string;
  accountName?: string;
  bank?: string; // fallback text, e.g. "KBank 123-4-56789-0"
  paid?: string[]; // people who have paid the payer back
};

export type Split = {
  food: number; // all amounts in satang
  discount: number;
  service: number;
  vat: number;
  total: number;
  perPerson: Record<string, number>;
  leftover: number; // satang taken off the payer so the shares add up to the total exactly
  absorberId?: string;
};

export const SERVICE_PCT = 10n;
export const VAT_PCT = 7n;

// Exact fractions in BigInt: floats turn 158.895 into 158.89499… and round the wrong way.
type Q = { n: bigint; d: bigint };
const q = (n: bigint, d = 1n): Q => (d < 0n ? { n: -n, d: -d } : { n, d });
const add = (a: Q, b: Q) => q(a.n * b.d + b.n * a.d, a.d * b.d);
const sub = (a: Q, b: Q) => q(a.n * b.d - b.n * a.d, a.d * b.d);
const mul = (a: Q, b: Q) => q(a.n * b.n, a.d * b.d);
const div = (a: Q, b: Q) => q(a.n * b.d, a.d * b.n);
const ZERO = q(0n);
const isPos = (a: Q) => a.n > 0n;
const ceil = (a: Q) => Number(a.n >= 0n ? (a.n + a.d - 1n) / a.d : a.n / a.d);
const round = (a: Q) => Number((2n * a.n + a.d) / (2n * a.d)); // half up, for non-negative display values
const min = (a: Q, b: Q) => (sub(a, b).n <= 0n ? a : b);

/** "12.5" → 1250 satang. Junk and negatives → 0; extra decimals are cut. */
export function toSatang(s: string | undefined): bigint {
  const m = (s ?? "").trim().match(/^(\d*)(?:\.(\d*))?$/);
  if (!m || (!m[1] && !m[2])) return 0n;
  return BigInt(m[1] || "0") * 100n + BigInt((m[2] ?? "").slice(0, 2).padEnd(2, "0"));
}
const pct = (s: string | undefined) => {
  const n = Math.floor(parseFloat(s ?? ""));
  return BigInt(Number.isFinite(n) ? Math.min(Math.max(n, 0), 100) : 0);
};
const qtyOf = (s: string | undefined) => {
  const n = Math.floor(parseFloat(s ?? ""));
  return BigInt(Number.isFinite(n) && n > 0 ? n : 1);
};

/**
 * Splits a bill in this order: dish discount → share among eaters → whole-bill discount
 * (by share of discountable food) → service charge → VAT → each share rounded UP to the satang.
 * Rounding up can overshoot the bill by a few satang; that leftover comes off the payer.
 */
export function splitBill(b: Bill): Split {
  const ids = b.people.map((p) => p.id);
  const known = new Set(ids);
  const food: Record<string, Q> = {};
  const discountable: Record<string, Q> = {};
  for (const id of ids) food[id] = discountable[id] = ZERO;

  let gross = ZERO;
  let afterItem = ZERO;
  let base = ZERO; // food the whole-bill discount applies to
  for (const d of b.dishes) {
    const line = q(toSatang(d.price) * qtyOf(d.qty));
    if (!isPos(line)) continue;
    gross = add(gross, line);
    const net =
      d.itemDiscountType === "amount"
        ? q(line.n - toSatang(d.itemDiscount) > 0n ? line.n - toSatang(d.itemDiscount) : 0n)
        : mul(line, q(100n - pct(d.itemDiscount), 100n));
    afterItem = add(afterItem, net);
    if (!d.noDiscount) base = add(base, net);
    const eaters = d.eaters.filter((id) => known.has(id));
    const sharers = eaters.length ? eaters : ids;
    const share = div(net, q(BigInt(sharers.length || 1)));
    for (const id of sharers) {
      food[id] = add(food[id], share);
      if (!d.noDiscount) discountable[id] = add(discountable[id], share);
    }
  }

  const billDiscount = isPos(base)
    ? b.discountType === "amount"
      ? min(q(toSatang(b.discount)), base)
      : mul(base, q(pct(b.discount), 100n))
    : ZERO;
  const charge = mul(q(100n + (b.service ? SERVICE_PCT : 0n), 100n), q(100n + (b.vat ? VAT_PCT : 0n), 100n));

  let exactTotal = ZERO;
  const perPerson: Record<string, number> = {};
  for (const id of ids) {
    const myDiscount = isPos(base) ? mul(billDiscount, div(discountable[id], base)) : ZERO;
    const mine = mul(sub(food[id], myDiscount), charge);
    exactTotal = add(exactTotal, mine);
    perPerson[id] = ceil(mine);
  }

  const total = ids.length ? ceil(exactTotal) : 0;
  const leftover = Object.values(perPerson).reduce((s, v) => s + v, 0) - total; // ≥ 0: ceilings never sum below the ceiling of the sum
  let absorberId: string | undefined;
  if (leftover > 0) {
    absorberId = b.payerId && known.has(b.payerId) && perPerson[b.payerId] >= leftover
      ? b.payerId
      : ids.reduce((best, id) => (perPerson[id] > perPerson[best] ? id : best), ids[0]);
    perPerson[absorberId] -= leftover;
  }

  const afterDiscount = sub(afterItem, billDiscount);
  const service = b.service ? mul(afterDiscount, q(SERVICE_PCT, 100n)) : ZERO;
  return {
    food: round(gross),
    discount: round(sub(gross, afterDiscount)),
    service: round(service),
    vat: b.vat ? total - round(afterDiscount) - round(service) : 0, // the rest, so the rows add up to the total
    total,
    perPerson,
    leftover,
    absorberId,
  };
}

/** 123456 satang → "1,234.56฿". */
export const baht = (satang: number) =>
  (satang / 100).toLocaleString("th-TH", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + "฿";
