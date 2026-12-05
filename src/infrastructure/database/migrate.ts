import { createDataSource } from "./database.js";

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error("Set DATABASE_URL before running database migrations.");
}

const dataSource = await createDataSource(databaseUrl).initialize();
try {
  const migrations = await dataSource.runMigrations();
  for (const migration of migrations) {
    console.log(`Applied ${migration.name}`);
  }
  if (migrations.length === 0) console.log("Database schema is up to date.");
} finally {
  await dataSource.destroy();
}
