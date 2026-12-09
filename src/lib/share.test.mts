import { test } from "node:test";
import assert from "node:assert/strict";
import { decodeShare, encodeShare, type Shared } from "./share.ts";

const sample: Shared = {
  v: 1,
  date: "9 ธ.ค. 2569",
  total: 55319,
  payer: 0,
  pp: "081-234-5678",
  an: "สมชาย ใจดี",
  bk: "",
  people: [
    { n: "Jack", a: 15889, d: [["ชุดหมูกระทะ", 2]] },
    { n: "แบงค์", a: 15890, d: [["ชุดหมูกระทะ", 2]] },
    { n: "Ploy", a: 23540, d: [["เบียร์", 1]] },
  ],
};

test("a bill survives the trip through a link, Thai text included", async () => {
  const hash = await encodeShare(sample);
  assert.match(hash, /^z[A-Za-z0-9_-]+$/); // URL-safe, compressed
  assert.deepEqual(await decodeShare("#" + hash), sample);
});

test("edited or broken links are refused", async () => {
  const bad = async (patch: Partial<Shared>) => decodeShare(await encodeShare({ ...sample, ...patch } as Shared));
  assert.equal(await decodeShare("#zgarbage!!"), null);
  assert.equal(await decodeShare(""), null);
  assert.equal(await bad({ payer: 7 }), null);
  assert.equal(await bad({ pp: "12345" }), null);
  assert.equal(await bad({ total: -1 }), null);
  assert.equal(await bad({ people: [] }), null);
  assert.equal(await bad({ people: [{ n: "x", a: 1.5, d: [] }] }), null);
});
