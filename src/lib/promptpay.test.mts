import { test } from "node:test";
import assert from "node:assert/strict";
import { promptPayKind, promptPayPayload } from "./promptpay.ts";

// Expected payloads are outputs of the widely used `promptpay-qr` package.
test("matches known PromptPay payloads", () => {
  assert.equal(
    promptPayPayload("0942490949", 17910),
    "00020101021229370016A000000677010111011300669424909495802TH53037645406179.1063044786",
  );
  assert.equal(
    promptPayPayload("081-234-5678", 10000),
    "00020101021229370016A000000677010111011300668123456785802TH53037645406100.006304BB8A",
  );
  assert.equal(
    promptPayPayload("1234567890123", 21420),
    "00020101021229370016A000000677010111021312345678901235802TH53037645406214.20630465AD",
  );
  assert.equal(
    promptPayPayload("0954539553", 50),
    "00020101021229370016A000000677010111011300669545395535802TH530376454040.5063042DFF",
  );
  assert.equal(promptPayPayload("0942490949"), "00020101021129370016A000000677010111011300669424909495802TH530376463040850");
});

test("rejects bad IDs and amounts", () => {
  assert.throws(() => promptPayPayload("12345", 100));
  assert.throws(() => promptPayPayload("0812345678", 0));
  assert.throws(() => promptPayPayload("0812345678", 10.5));
  assert.equal(promptPayKind("1234567890"), null); // 10 digits but not a phone number
});
