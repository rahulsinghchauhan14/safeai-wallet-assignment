import assert from "node:assert/strict";
import { test } from "node:test";
import { balanceToPaise } from "../../src/shared/money.js";

test("balance conversion preserves zero and the highest safe JSON integer", () => {
  assert.equal(balanceToPaise(0n), 0);
  assert.equal(balanceToPaise(9_007_199_254_740_991n), 9_007_199_254_740_991);
});

test("balance conversion rejects values outside the wallet balance range", () => {
  assert.throws(() => balanceToPaise(-1n), RangeError);
  assert.throws(() => balanceToPaise(9_007_199_254_740_992n), RangeError);
});
