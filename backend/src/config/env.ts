export function readDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const url = env.DATABASE_URL?.trim() || env.NETLIFY_DB_URL?.trim();
  if (!url) throw new Error("Set DATABASE_URL or provision Netlify Database (NETLIFY_DB_URL).");
  return url;
}
