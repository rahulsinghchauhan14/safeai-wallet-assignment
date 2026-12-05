import { readDatabaseUrl } from "../../config/env.js";
import { createDataSource } from "./database.js";
import { runDatabaseMigrations } from "./run-migrations.js";

const dataSource = await createDataSource(readDatabaseUrl()).initialize();
try {
  const migrations = await runDatabaseMigrations(dataSource);
  for (const migration of migrations) {
    console.log(`Applied ${migration.name}`);
  }
  if (migrations.length === 0) console.log("Database schema is up to date.");
} finally {
  await dataSource.destroy();
}
