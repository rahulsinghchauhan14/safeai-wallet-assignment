import assert from "node:assert/strict";
import { test } from "node:test";
import {
  accountParamsSchema,
  depositBodySchema,
  transferBodySchema,
} from "../../src/modules/wallet/wallet.schema.js";

const sourceId = "1c98de8a-381f-4b52-80c1-91e92d314a26";
const destinationId = "abc68af8-dc0e-4906-becf-21ace224b6ee";

test("account path parameters must be UUIDs and parse to lowercase", () => {
  assert.deepEqual(accountParamsSchema.parse({ id: sourceId.toUpperCase() }), { id: sourceId });
  assert.equal(accountParamsSchema.safeParse({ id: "missing-account" }).success, false);
  assert.equal(accountParamsSchema.safeParse({}).success, false);
});

test("deposits and transfers accept only positive, safe integer paise", () => {
  for (const amountPaise of [1, 9_007_199_254_740_991]) {
    assert.equal(depositBodySchema.parse({ amountPaise }).amountPaise, amountPaise);
    assert.equal(
      transferBodySchema.parse({ fromAccountId: sourceId, toAccountId: destinationId, amountPaise })
        .amountPaise,
      amountPaise,
    );
  }

  for (const amountPaise of [0, -1, 1.5, "50", true, null, undefined, 9_007_199_254_740_992]) {
    assert.equal(depositBodySchema.safeParse({ amountPaise }).success, false);
    assert.equal(
      transferBodySchema.safeParse({ fromAccountId: sourceId, toAccountId: destinationId, amountPaise })
        .success,
      false,
    );
  }
});

test("transfer schemas normalize both IDs and require exactly the documented fields", () => {
  const body = { fromAccountId: sourceId.toUpperCase(), toAccountId: destinationId, amountPaise: 30 };
  assert.deepEqual(transferBodySchema.parse(body), { ...body, fromAccountId: sourceId });
  assert.equal(transferBodySchema.safeParse({ ...body, toAccountId: "" }).success, false);
  assert.equal(transferBodySchema.safeParse({ ...body, toAccountId: undefined }).success, false);
  assert.equal(transferBodySchema.safeParse({ ...body, extra: true }).success, false);
  assert.equal(depositBodySchema.safeParse({ amountPaise: 30, extra: true }).success, false);
});
