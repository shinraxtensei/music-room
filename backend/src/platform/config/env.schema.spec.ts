import { envSchema } from './env.schema.js';

const valid = {
  NODE_ENV: 'production',
  API_PORT: '3000',
  API_PUBLIC_URL: 'http://localhost:3000',
  DATABASE_URL:
    'postgresql://musicroom:secret@postgres:5432/musicroom?schema=public',
  REDIS_URL: 'redis://redis:6379',
  CORS_ORIGINS: 'http://localhost:3000, https://musicroom.example',
};

describe('envSchema', () => {
  it('parses a valid environment', () => {
    const env = envSchema.parse(valid);

    expect(env.API_PORT).toBe(3000);
    expect(env.CORS_ORIGINS).toEqual([
      'http://localhost:3000',
      'https://musicroom.example',
    ]);
  });

  it('accepts an empty CORS_ORIGINS as no allowed origins', () => {
    expect(
      envSchema.parse({ ...valid, CORS_ORIGINS: '' }).CORS_ORIGINS,
    ).toEqual([]);
  });

  it('rejects a missing variable and names it', () => {
    const { REDIS_URL: _, ...missing } = valid;
    const result = envSchema.safeParse(missing);

    expect(result.success).toBe(false);
    expect(result.error?.issues.map((issue) => issue.path)).toEqual([
      ['REDIS_URL'],
    ]);
  });

  it.each([
    ['API_PORT', 'abc'],
    ['API_PORT', '70000'],
    ['NODE_ENV', 'staging'],
    ['REDIS_URL', 'http://redis:6379'],
    ['DATABASE_URL', 'mysql://db:3306/musicroom'],
    ['CORS_ORIGINS', 'not-a-url'],
  ])('rejects %s=%s', (key, value) => {
    const result = envSchema.safeParse({ ...valid, [key]: value });

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path[0]).toBe(key);
  });
});
