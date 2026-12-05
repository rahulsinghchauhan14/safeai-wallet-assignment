import assert from "node:assert/strict";
import { once } from "node:events";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import jwt from "jsonwebtoken";
import { createApp } from "../../src/app.js";
import { createDataSource } from "../../src/infrastructure/database/database.js";
import { UserService } from "../../src/modules/user/user.service.js";
import { WalletService } from "../../src/modules/wallet/wallet.service.js";

test("health and sign-in routes are public and wallet routes require a valid JWT", async () => {
  const db = createDataSource("mysql://localhost/wallet_test");
  const secret = randomUUID();
  const app = createApp({ users: new UserService(db), wallet: new WalletService(db), jwtSecret: secret });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  try {
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const base = "http://127.0.0.1:" + address.port + "/api";
    assert.deepEqual(await (await fetch(base + "/health")).json(), { status: "ok" });
    const postJson = (path: string, body: string, token?: string) => fetch(base + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: "Bearer " + token }) },
      body,
    });
    assert.equal((await postJson("/accounts", "{}")).status, 400);
    assert.equal((await postJson("/login", "{}")).status, 400);

    const accountId = randomUUID();
    const balancePath = base + "/accounts/" + accountId + "/balance";
    assert.equal((await fetch(balancePath)).status, 401);
    assert.equal((await postJson("/accounts/" + accountId + "/deposits", "{")).status, 401);
    const validToken = jwt.sign({}, secret, { subject: accountId, expiresIn: "1h" });
    const historyPath = base + "/accounts/" + accountId + "/transactions";
    assert.equal((await fetch(historyPath)).status, 401);
    assert.equal((await fetch(historyPath + "?page=0", {
      headers: { Authorization: "Bearer " + validToken },
    })).status, 400);
    assert.equal((await fetch(base + "/accounts/" + randomUUID() + "/transactions", {
      headers: { Authorization: "Bearer " + validToken },
    })).status, 403);
    assert.equal((await postJson("/transfers", "{", validToken)).status, 400);
    const invalidDeposit = await postJson("/accounts/" + accountId + "/deposits", '{"amountPaise":0}', validToken);
    assert.equal(invalidDeposit.status, 400);
    assert.equal((await invalidDeposit.json()).error.code, "invalid_amount");

    for (const token of [
      "invalid",
      jwt.sign({}, secret, { subject: accountId, expiresIn: -1 }),
      jwt.sign({}, secret, { subject: accountId }),
      jwt.sign({}, secret, { subject: "invalid-account", expiresIn: "1h" }),
      jwt.sign({}, randomUUID(), { subject: accountId, expiresIn: "1h" }),
    ]) {
      const response = await postJson("/transfers", "{}", token);
      assert.equal(response.status, 401);
      assert.equal((await response.json()).error.code, "unauthorized");
    }
    const response = await fetch(base + "/accounts/" + randomUUID() + "/balance", {
      headers: { Authorization: "Bearer " + validToken },
    });
    assert.equal(response.status, 403);
  } finally {
    await new Promise<void>(resolve => server.close(() => resolve()));
  }
});
