import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { loadEnvironment } from './config/env.validation.js';
import { createTypeOrmOptions } from './config/typeorm.config.js';
import { IdentityModule } from './identity/identity.module.js';
import { AuthModule } from './auth/auth.module.js';
import { IdentityHttpModule } from './identity/identity-http.module.js';

const environment = loadEnvironment();

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      ignoreEnvFile: true,
      validate: () => environment,
    }),
    TypeOrmModule.forRoot(createTypeOrmOptions(environment)),
    IdentityModule,
    AuthModule,
    IdentityHttpModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
