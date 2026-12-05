import assert from "node:assert/strict";
import { test } from "node:test";
import { formatPaise, parsePaise } from "../src/lib/money.ts";

test("wallet forms accept positive whole paise without conversion", () => {
  assert.equal(parsePaise("1"), 1);
  assert.equal(parsePaise(" 2550 "), 2550);
  assert.equal(parsePaise("9007199254740991"), Number.MAX_SAFE_INTEGER);
  for (const invalid of ["", "0", "-1", "1e3", "1.00", "1,000", "9007199254740992"]) {
    assert.equal(parsePaise(invalid), null);
  }
});

test("wallet amounts display whole paise with their unit", () => {
  assert.equal(formatPaise(0), "0 paise");
  assert.equal(formatPaise(1), "1 paisa");
  assert.equal(formatPaise(2550), "2,550 paise");
  assert.equal(formatPaise(Number.MAX_SAFE_INTEGER), "9,00,71,99,25,47,40,991 paise");
});
