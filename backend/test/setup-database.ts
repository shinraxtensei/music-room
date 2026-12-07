import { resetDatabase, testDatabaseUrl } from './test-database.js';

// Runs before each e2e file: point the app at the test database and empty it
process.env.DATABASE_URL = testDatabaseUrl();
await resetDatabase(process.env.DATABASE_URL);
