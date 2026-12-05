import { MigrationExecutor, type DataSource } from "typeorm";

export async function runDatabaseMigrations(dataSource: DataSource) {
  if (dataSource.options.type !== "postgres") return dataSource.runMigrations();

  const runner = dataSource.createQueryRunner();
  try {
    await runner.startTransaction("READ COMMITTED");
    try {
      // Hold the lock while TypeORM reads and writes its migration journal on this connection.
      await runner.query("SELECT pg_advisory_xact_lock(hashtext($1))", ["safeai-wallet-typeorm-migrations"]);
      const executor = new MigrationExecutor(dataSource, runner);
      executor.transaction = "all";
      const applied = await executor.executePendingMigrations();
      await runner.commitTransaction();
      return applied;
    } catch (error) {
      await runner.rollbackTransaction();
      throw error;
    }
  } finally {
    await runner.release();
  }
}
