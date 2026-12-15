import { writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// Config is validated when AppModule is imported; nothing connects to these
process.env.NODE_ENV ??= 'development';
process.env.API_PORT ??= '3000';
process.env.API_PUBLIC_URL ??= 'http://localhost:3000';
process.env.DATABASE_URL ??=
  'postgresql://openapi:openapi@localhost:5432/openapi';
process.env.REDIS_URL ??= 'redis://localhost:6379';
process.env.CORS_ORIGINS ??= 'http://localhost:3000';

const { Test } = await import('@nestjs/testing');
const { AppModule } = await import('../src/app.module.js');
const { PrismaService } =
  await import('../src/platform/database/prisma.service.js');
const { REDIS } = await import('../src/platform/redis/redis.module.js');
const { setupApp } = await import('../src/platform/setup-app.js');
const { createOpenApiDocument } =
  await import('../src/platform/http/swagger.js');

const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
  .overrideProvider(PrismaService)
  .useValue({})
  .overrideProvider(REDIS)
  .useValue({ quit: async () => {} })
  .compile();
const app = moduleRef.createNestApplication({ logger: false });
setupApp(app);
await app.init();

// npm runs scripts from the package root
const out = resolve('openapi.json');
await writeFile(
  out,
  `${JSON.stringify(createOpenApiDocument(app), null, 2)}\n`,
);
await app.close();
console.log(`Wrote ${out}`);
