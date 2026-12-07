import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx prisma/seed.ts',
  },
  // Not env(): generate runs in builds that have no database configured
  datasource: { url: process.env.DATABASE_URL ?? '' },
});
