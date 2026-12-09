import { test } from "node:test";
import assert from "node:assert/strict";
import { isOpen } from "./hours.ts";

// 2026-01-04 is a Sunday (getDay 0); at(d, "HH:MM") is that week's day d.
const at = (day: number, hm: string) => new Date(2026, 0, 4 + day, +hm.slice(0, 2), +hm.slice(3));

test("same-day hours", () => {
  const r = { hours: "10:00-21:00" };
  assert.equal(isOpen(r, at(3, "09:59")), false);
  assert.equal(isOpen(r, at(3, "10:00")), true);
  assert.equal(isOpen(r, at(3, "20:59")), true);
  assert.equal(isOpen(r, at(3, "21:00")), false);
});

test("hours past midnight belong to the opening day", () => {
  const r = { hours: "18:00-02:00", days: [5] }; // Friday night only
  assert.equal(isOpen(r, at(5, "17:59")), false);
  assert.equal(isOpen(r, at(5, "23:30")), true);
  assert.equal(isOpen(r, at(6, "01:30")), true); // Saturday 01:30 is still Friday's shift
  assert.equal(isOpen(r, at(6, "02:00")), false);
  assert.equal(isOpen(r, at(5, "01:30")), false); // Thursday had no shift
  assert.equal(isOpen({ hours: "10:00-00:00" }, at(2, "23:59")), true);
});

test("closed days and unknown hours", () => {
  const r = { hours: "12:00-19:00", days: [0, 2, 3, 4, 5, 6] }; // closed Monday
  assert.equal(isOpen(r, at(1, "13:00")), false);
  assert.equal(isOpen(r, at(2, "13:00")), true);
  assert.equal(isOpen({}, at(2, "13:00")), null);
});
