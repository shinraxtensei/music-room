import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/platform/database/prisma.service.js';
import { resetDatabase } from './test-database.js';

describe('database (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('runs on a test database separate from the dev one', async () => {
    const [{ name }] = await prisma.$queryRaw<
      [{ name: string }]
    >`SELECT current_database() AS name`;
    const devName = name.replace(/_test$/, '');

    expect(name).toMatch(/_test$/);
    expect(devName).not.toBe(name);
    const databases = await prisma.$queryRaw<{ datname: string }[]>`
      SELECT datname FROM pg_database WHERE datname IN (${name}, ${devName})`;
    expect(databases.map((d) => d.datname).sort()).toEqual(
      [devName, name].sort(),
    );
  });

  it('is migrated: the migration history table exists', async () => {
    const [{ exists }] = await prisma.$queryRaw<[{ exists: boolean }]>`
      SELECT to_regclass('public._prisma_migrations') IS NOT NULL AS exists`;

    expect(exists).toBe(true);
  });

  it('resets cleanly when there is nothing to truncate', async () => {
    await expect(resetDatabase(process.env.DATABASE_URL!)).resolves.toEqual([]);
  });
});
