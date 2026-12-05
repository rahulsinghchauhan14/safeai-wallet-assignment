import { DataSource } from "typeorm";
import { TransactionEntity } from "./transaction.entity.js";
import { CreateTransactions1796428801000 } from "./migrations/1796428801000-create-transactions.js";
import { AccountEntity } from "./account.entity.js";
import { CreateAccounts1796428800000 } from "./migrations/1796428800000-create-accounts.js";

export function createDataSource(url: string): DataSource {
  const common = {
    url,
    entities: [AccountEntity, TransactionEntity],
    migrations: [CreateAccounts1796428800000, CreateTransactions1796428801000],
    synchronize: false,
    migrationsRun: false,
    poolSize: 5,
    connectTimeoutMS: 5000,
  };

  if (/^postgres(?:ql)?:\/\//i.test(url)) {
    return new DataSource({
      ...common,
      type: "postgres",
      migrationsTransactionMode: "all",
      parseInt8: false,
    });
  }

  if (/^mysql:\/\//i.test(url)) {
    return new DataSource({
      ...common,
      type: "mysql",
      // MySQL table DDL commits implicitly.
      migrationsTransactionMode: "none",
      supportBigNumbers: true,
      bigNumberStrings: true,
    });
  }

  throw new Error("The database URL must use postgres://, postgresql://, or mysql://.");
}
