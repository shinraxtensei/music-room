import { Module } from '@nestjs/common';
import { AppConfigModule } from './platform/config/config.module.js';
import { HealthModule } from './platform/health/health.module.js';
import { RedisModule } from './platform/redis/redis.module.js';

@Module({
  imports: [AppConfigModule, RedisModule, HealthModule],
})
export class AppModule {}
