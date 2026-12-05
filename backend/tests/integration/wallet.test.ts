import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { In } from "typeorm";
import { createApp } from "../../src/app.js";
import { AccountEntity } from "../../src/infrastructure/database/account.entity.js";
import { TransactionEntity } from "../../src/infrastructure/database/transaction.entity.js";
import { createDataSource } from "../../src/infrastructure/database/database.js";
import { runDatabaseMigrations } from "../../src/infrastructure/database/run-migrations.js";
import { UserService } from "../../src/modules/user/user.service.js";
import { WalletService } from "../../src/modules/wallet/wallet.service.js";

test("authenticated wallets and their transaction history", async t => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) return t.skip("Set TEST_DATABASE_URL to an isolated PostgreSQL or MySQL database");
  assert.notEqual(url, process.env.DATABASE_URL || process.env.NETLIFY_DB_URL);
  const db = await createDataSource(url).initialize();
  t.after(() => db.destroy());
  await runDatabaseMigrations(db);
  const app = createApp({ users: new UserService(db), wallet: new WalletService(db), jwtSecret: randomUUID() });
  const server = app.listen(0, "127.0.0.1");
  await once(server, "listening");
  t.after(() => new Promise<void>(resolve => server.close(() => resolve())));
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const base = "http://127.0.0.1:" + address.port + "/api";
  const ids: string[] = [];
  try {
    async function request(path: string, body?: object, token?: string) {
      const response = await fetch(base + path, {
        method: body ? "POST" : "GET",
        headers: { "Content-Type": "application/json", Authorization: "Bearer " + (token ?? "") },
        body: body && JSON.stringify(body),
      });
      return { status: response.status, body: await response.json() };
    }
    async function register() {
      const username = randomUUID();
      const email = username + "@example.org";
      const password = randomUUID();
      const created = await request("/accounts", { username, email, password });
      assert.equal(created.status, 201);
      ids.push(created.body.accountId);
      assert.equal((await request("/accounts", { username, email, password })).status, 409);
      assert.equal((await request("/login", { email, password: randomUUID() })).status, 401);
      const login = await request("/login", { email, password });
      assert.equal(login.status, 200);
      return { id: created.body.accountId, token: login.body.token };
    }
    const a = await register();
    const b = await register();
    const transfer = { fromAccountId: a.id, toAccountId: b.id, amountPaise: 30 };
    const ledger = db.getRepository(TransactionEntity);
    assert.equal((await request("/accounts/" + a.id + "/deposits", { amountPaise: 100 }, a.token)).status, 200);
    await t.test("a transfer moves funds and records one transfer", async () => {
      assert.equal((await request("/transfers", transfer, b.token)).status, 403);
      assert.equal((await request("/transfers", transfer, a.token)).status, 200);
      assert.equal((await request("/accounts/" + a.id + "/balance", undefined, a.token)).body.balancePaise, 70);
      assert.equal((await request("/accounts/" + b.id + "/balance", undefined, b.token)).body.balancePaise, 30);
      assert.equal(await ledger.countBy({ fromAccountId: a.id, toAccountId: b.id }), 1);
    });
    await t.test("transaction search only returns rows involving the signed-in account", async () => {
      const senderHistory = "/accounts/" + a.id + "/transactions";
      const recipientHistory = "/accounts/" + b.id + "/transactions";
      const all = await request(senderHistory, undefined, a.token);
      assert.equal(all.status, 200);
      assert.equal(all.body.transactions.length, 2);
      assert.equal(all.body.hasMore, false);
      const sent = await request(senderHistory + "?q=sent", undefined, a.token);
      assert.equal(sent.body.transactions[0].amountPaise, 30);
      const byId = await request(recipientHistory + "?q=" + sent.body.transactions[0].id.slice(0, 8), undefined, b.token);
      assert.deepEqual(byId.body.transactions, sent.body.transactions);
      const deposits = await request(recipientHistory + "?q=deposit", undefined, b.token);
      assert.deepEqual(deposits.body.transactions, []);
      const secondPage = await request(senderHistory + "?page=2", undefined, a.token);
      assert.deepEqual(secondPage.body.transactions, []);
    });
    await t.test("an overdraft leaves both balances and history intact", async () => {
      const refused = await request("/transfers", { ...transfer, amountPaise: 71 }, a.token);
      assert.equal(refused.status, 409);
      assert.equal(refused.body.error.code, "insufficient_funds");
      assert.equal((await request("/accounts/" + a.id + "/balance", undefined, a.token)).body.balancePaise, 70);
      assert.equal((await request("/accounts/" + b.id + "/balance", undefined, b.token)).body.balancePaise, 30);
      assert.equal(await ledger.countBy({ fromAccountId: a.id }), 1);
    });
  } finally {
    if (ids.length) {
      await db.getRepository(TransactionEntity).delete({ toAccountId: In(ids) });
      await db.getRepository(AccountEntity).delete({ id: In(ids) });
    }
  }
});
