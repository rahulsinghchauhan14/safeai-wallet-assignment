import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { AccountEntity } from "../../src/infrastructure/database/account.entity.js";
import { createDataSource } from "../../src/infrastructure/database/database.js";
import { CreateAccounts1796428800000 } from "../../src/infrastructure/database/migrations/1796428800000-create-accounts.js";
import { runDatabaseMigrations } from "../../src/infrastructure/database/run-migrations.js";

test("the registered accounts migration generates InnoDB DDL with the expected column constraints", async () => {
  const dataSource = createDataSource("mysql://localhost/wallet_test");
  assert.ok(Array.isArray(dataSource.options.migrations) && dataSource.options.migrations.includes(CreateAccounts1796428800000));
  assert.equal(dataSource.options.synchronize, false);

  const runner = dataSource.createQueryRunner();
  runner.enableSqlMemory();
  try {
    await new CreateAccounts1796428800000().up(runner);
    const sql = runner.getMemorySql().upQueries.map(({ query }) => query).join("\n");
    assert.match(sql, /CREATE TABLE `accounts`/i);
    assert.match(sql, /`id` char\(36\) [^,]*NOT NULL/i);
    assert.match(sql, /PRIMARY KEY \(`id`\)/i);
    assert.match(sql, /`balance_paise` bigint UNSIGNED NOT NULL DEFAULT 0/i);
    assert.match(sql, /ENGINE=InnoDB/i);
  } finally {
    await runner.release();
  }
});

test("a PostgreSQL URL selects PostgreSQL and generates constrained BIGINT account DDL", async () => {
  const dataSource = createDataSource("postgresql://localhost/wallet_test");
  assert.equal(dataSource.options.type, "postgres");
  assert.equal(dataSource.options.synchronize, false);

  const runner = dataSource.createQueryRunner();
  runner.enableSqlMemory();
  try {
    await new CreateAccounts1796428800000().up(runner);
    const sql = runner.getMemorySql().upQueries.map(({ query }) => query).join("\n");
    assert.match(sql, /CREATE TABLE "accounts"/i);
    assert.match(sql, /"balance_paise" bigint NOT NULL DEFAULT 0/i);
    assert.match(sql, /CHECK \("balance_paise" BETWEEN 0 AND 9007199254740991\)/i);
  } finally {
    await runner.release();
  }
});

test("the accounts migration creates a non-null BIGINT balance with an exact zero default", async (t) => {
  const url = process.env.TEST_DATABASE_URL;
  if (!url) {
    t.skip("TEST_DATABASE_URL is not configured");
    return;
  }
  assert.notEqual(url, process.env.DATABASE_URL || process.env.NETLIFY_DB_URL, "Use a dedicated test database");

  const dataSource = await createDataSource(url).initialize();
  try {
    if (dataSource.options.type === "postgres") {
      await Promise.all([runDatabaseMigrations(dataSource), runDatabaseMigrations(dataSource)]);
      assert.deepEqual(await runDatabaseMigrations(dataSource), []);
    } else {
      await runDatabaseMigrations(dataSource);
    }
    const runner = dataSource.createQueryRunner();
    try {
      const table = await runner.getTable("accounts");
      assert.ok(table);
      assert.equal(table.primaryColumns[0]?.name, "id");
      const balance = table.findColumnByName("balance_paise");
      assert.equal(balance?.type, "bigint");
      if (dataSource.options.type === "mysql") assert.equal(balance.unsigned, true);
      assert.equal(balance.isNullable, false);
    } finally {
      await runner.release();
    }

    const accounts = dataSource.getRepository(AccountEntity);
    const id = randomUUID();
    await accounts.insert({ id });
    try {
      assert.equal((await accounts.findOneByOrFail({ id })).balancePaise, "0");
      await assert.rejects(accounts.update({ id }, { balancePaise: "-1" }));
      const maxBalance = "9007199254740991";
      await accounts.update({ id }, { balancePaise: maxBalance });
      assert.equal((await accounts.findOneByOrFail({ id })).balancePaise, maxBalance);
    } finally {
      await accounts.delete({ id });
    }
  } finally {
    await dataSource.destroy();
  }
});
