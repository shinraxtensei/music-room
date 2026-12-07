import { testDatabaseUrl, withClient } from './test-database.js';

// Runs before each e2e file: point the app at the test database and empty it
process.env.DATABASE_URL = testDatabaseUrl();

await withClient(process.env.DATABASE_URL, async (client) => {
  const { rows } = await client.query<{ tablename: string }>(
    `SELECT tablename FROM pg_tables
     WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`,
  );
  if (rows.length === 0) return;
  const tables = rows.map(({ tablename }) => `"${tablename}"`).join(', ');
  await client.query(`TRUNCATE ${tables} RESTART IDENTITY CASCADE`);
});
