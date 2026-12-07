import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AppModule } from '../src/app.module.js';
import { PrismaService } from '../src/platform/database/prisma.service.js';

describe('database (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleRef.createNestApplication();
    await app.init();
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await app.close();
  });

  it('uses the test database', async () => {
    const [row] = await prisma.$queryRaw<
      [{ name: string }]
    >`SELECT current_database() AS name`;

    expect(row.name).toMatch(/_test$/);
  });

  it('writes and reads an action log in a freshly reset table', async () => {
    expect(await prisma.actionLog.count()).toBe(0);

    const created = await prisma.actionLog.create({
      data: {
        requestId: 'e2e-db-1',
        method: 'GET',
        route: '/api/v1/health',
        statusCode: 200,
        durationMs: 4,
        platform: 'android',
        ip: '10.0.0.7',
      },
    });

    const found = await prisma.actionLog.findUniqueOrThrow({
      where: { id: created.id },
    });

    expect(found).toMatchObject({
      requestId: 'e2e-db-1',
      statusCode: 200,
      ip: '10.0.0.7',
    });
    expect(found.id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-7/);
    expect(found.createdAt).toBeInstanceOf(Date);
    expect(await prisma.actionLog.count()).toBe(1);
  });
});
