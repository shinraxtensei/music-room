import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/prisma/client.js';

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

// Each seeder must be safe to run again: upsert, or check before creating.
async function seedIdentity(): Promise<void> {}

async function seedTrackVote(): Promise<void> {}

async function seedPlaylist(): Promise<void> {}

async function seedDelegation(): Promise<void> {}

const seeders = {
  identity: seedIdentity,
  'track-vote': seedTrackVote,
  playlist: seedPlaylist,
  delegation: seedDelegation,
};

async function main(): Promise<void> {
  const [migrations] = await prisma.$queryRaw<[{ count: bigint }]>`
    SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL`;
  console.log(`seed: ${migrations.count} migrations applied`);

  for (const [domain, seed] of Object.entries(seeders)) {
    await seed();
    console.log(`seed: ${domain} done`);
  }
}

try {
  await main();
} finally {
  await prisma.$disconnect();
}
