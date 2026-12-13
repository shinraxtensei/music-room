import { execFileSync } from 'node:child_process';
import { testDatabaseUrl, withClient } from './test-database.js';

export default async function setup(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  const testUrl = testDatabaseUrl(databaseUrl);
  const name = new URL(testUrl).pathname.slice(1);

  await withClient(databaseUrl!, async (client) => {
    const { rowCount } = await client.query(
      'SELECT 1 FROM pg_database WHERE datname = $1',
      [name],
    );
    if (!rowCount) await client.query(`CREATE DATABASE "${name}"`);
  });

  execFileSync('npx', ['prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: testUrl },
    stdio: 'inherit',
  });
}
