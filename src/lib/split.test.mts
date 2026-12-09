import { test } from "node:test";
import assert from "node:assert/strict";
import { splitBill, toSatang, type Bill } from "./split.ts";

const P = (...ids: string[]) => ids.map((id) => ({ id, name: id.toUpperCase() }));
const bill = (over: Partial<Bill>): Bill => ({
  people: P("a", "b", "c"),
  dishes: [],
  vat: false,
  service: false,
  discountType: "percent",
  discount: "",
  ...over,
});
const sum = (r: Record<string, number>) => Object.values(r).reduce((s, v) => s + v, 0);

test("parses baht to satang without float error", () => {
  assert.equal(toSatang("179.1"), 17910n);
  assert.equal(toSatang("0.07"), 7n);
  assert.equal(toSatang("12.345"), 1234n);
  assert.equal(toSatang(""), 0n);
  assert.equal(toSatang("abc"), 0n);
});

test("dishes go to who ate them; untagged dishes are shared by all", () => {
  const s = splitBill(
    bill({
      dishes: [
        { id: "1", name: "noodles", price: "120", eaters: ["a"] },
        { id: "2", name: "fried rice", price: "90", eaters: ["b", "c"] },
        { id: "3", name: "water", price: "30", eaters: [] },
        { id: "4", name: "blank", price: "", eaters: ["a"] },
      ],
    }),
  );
  assert.equal(s.total, 24000);
  assert.deepEqual(s.perPerson, { a: 13000, b: 5500, c: 5500 });
});

test("100 baht for 3: everyone rounds up, the payer keeps the 2-satang leftover", () => {
  const s = splitBill(bill({ dishes: [{ id: "1", name: "x", price: "100", eaters: [] }], payerId: "c" }));
  assert.equal(s.total, 10000);
  assert.deepEqual(s.perPerson, { a: 3334, b: 3334, c: 3332 });
  assert.equal(s.leftover, 2);
});

test("bill discount skips opted-out dishes, then service, then VAT; shares tie the total", () => {
  const s = splitBill(
    bill({
      dishes: [
        { id: "1", name: "set", price: "300", eaters: ["a", "b"] },
        { id: "2", name: "beer", price: "200", eaters: ["c"], noDiscount: true },
      ],
      vat: true,
      service: true,
      discount: "10",
      payerId: "a",
    }),
  );
  // 135 × 1.1 × 1.07 = 158.895 → 158.90 each for a, b; 200 × 1.177 = 235.40; exact total 553.19
  assert.equal(s.total, 55319);
  assert.equal(s.discount, 3000);
  assert.deepEqual(s.perPerson, { a: 15889, b: 15890, c: 23540 });
  assert.equal(sum(s.perPerson), s.total);
  assert.equal(s.food - s.discount + s.service + s.vat, s.total);
});

test("quantity and per-dish discounts (% or baht)", () => {
  const s = splitBill(
    bill({
      people: P("a", "b"),
      dishes: [
        { id: "1", name: "skewer", price: "50", qty: "3", itemDiscount: "20", itemDiscountType: "percent", eaters: [] },
        { id: "2", name: "pot", price: "100", itemDiscount: "30", itemDiscountType: "amount", eaters: [] },
      ],
    }),
  );
  assert.equal(s.food, 25000);
  assert.equal(s.total, 19000);
  assert.deepEqual(s.perPerson, { a: 9500, b: 9500 });
});

test("a payer who ate nothing can't absorb; the biggest share does", () => {
  const s = splitBill(
    bill({ people: P("a", "b", "c", "d"), dishes: [{ id: "1", name: "x", price: "100", eaters: ["a", "b", "c"] }], payerId: "d" }),
  );
  assert.deepEqual(s.perPerson, { a: 3332, b: 3334, c: 3334, d: 0 });
  assert.equal(s.absorberId, "a");
});

test("a baht discount never goes past the food; stale eaters fall back to everyone", () => {
  const s = splitBill(
    bill({ people: P("a", "b"), dishes: [{ id: "1", name: "x", price: "100", eaters: ["gone"] }], discountType: "amount", discount: "500" }),
  );
  assert.equal(s.total, 0);
  assert.deepEqual(s.perPerson, { a: 0, b: 0 });
});
