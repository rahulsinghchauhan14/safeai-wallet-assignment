import { DataSource } from "typeorm";
import { TransactionEntity } from "./transaction.entity.js";
import { CreateTransactions1796428801000 } from "./migrations/1796428801000-create-transactions.js";
import { AccountEntity } from "./account.entity.js";
import { CreateAccounts1796428800000 } from "./migrations/1796428800000-create-accounts.js";

export function createDataSource(url: string): DataSource {
  return new DataSource({
    type: "mysql",
    url,
    entities: [AccountEntity, TransactionEntity],
    migrations: [CreateAccounts1796428800000, CreateTransactions1796428801000],
    synchronize: false,
    migrationsRun: false,
    // MySQL table DDL commits implicitly. Balance writes use their own transactions.
    migrationsTransactionMode: "none",
    supportBigNumbers: true,
    bigNumberStrings: true,
    poolSize: 5,
  });
}
