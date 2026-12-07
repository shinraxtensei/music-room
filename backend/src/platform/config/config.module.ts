import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppConfig } from './app-config.service.js';
import { envSchema } from './env.schema.js';

@Global()
@Module({
  imports: [ConfigModule.forRoot({ validationSchema: envSchema })],
  providers: [AppConfig],
  exports: [AppConfig],
})
export class AppConfigModule {}
