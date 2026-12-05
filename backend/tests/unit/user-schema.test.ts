import assert from "node:assert/strict";
import { test } from "node:test";
import { createAccountBodySchema, loginSchema } from "../../src/modules/user/user.schema.js";

test("registration requires a username, email and password", () => {
  assert.equal(createAccountBodySchema.safeParse({ username: "alice", email: "alice@example.org", password: "correct-passphrase" }).success, true);
  assert.equal(createAccountBodySchema.safeParse(undefined).success, false);
  assert.equal(createAccountBodySchema.safeParse({}).success, false);
  assert.equal(createAccountBodySchema.safeParse({ balancePaise: 100 }).success, false);
  assert.equal(createAccountBodySchema.safeParse(null).success, false);
});

test("login normalizes the email and preserves the password", () => {
  assert.deepEqual(loginSchema.parse({ email: " ALICE@example.org ", password: " secret pass " }), {
    email: "alice@example.org",
    password: " secret pass ",
  });
});
