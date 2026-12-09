import { test } from "node:test";
import assert from "node:assert/strict";
import { indexAt, landingAngle } from "./wheel.ts";

test("wheel lands on the picked wedge", () => {
  for (const n of [1, 2, 3, 7, 33, 100]) {
    for (let k = 0; k < 2000; k++) {
      const win = Math.floor(Math.random() * n);
      const start = (Math.random() - 0.5) * 50;
      const end = landingAngle(start, win, n, 6, Math.random());
      assert.ok(end > start);
      assert.equal(indexAt(end, n), win);
      assert.equal(indexAt(end % (2 * Math.PI), n), win);
      const back = landingAngle(start, win, n, 1, Math.random(), -1); // drag flicked backward
      assert.ok(back <= start - 2 * Math.PI);
      assert.equal(indexAt(back, n), win);
      assert.equal(indexAt(back % (2 * Math.PI), n), win);
    }
  }
});
