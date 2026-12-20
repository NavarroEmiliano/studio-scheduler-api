import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { ValidateCredentialsService } from './validate-credentials.service.js';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { EnvironmentVariables } from '../config/env.validation.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  AccessTokenService,
} from './access-token.service.js';
import { LoginController } from './login.controller.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { RolesGuard } from './guards/roles.guard.js';
import { MeController } from './me.controller.js';

@Module({
  imports: [
    IdentityModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService<EnvironmentVariables>) => {
        const issuer = config.getOrThrow('JWT_ISSUER', { infer: true });
        const audience = config.getOrThrow('JWT_AUDIENCE', { infer: true });

        return {
          secret: config.getOrThrow('JWT_ACCESS_SECRET', { infer: true }),
          signOptions: {
            algorithm: 'HS256',
            expiresIn: ACCESS_TOKEN_TTL_SECONDS,
            issuer,
            audience,
          },
          verifyOptions: {
            algorithms: ['HS256'],
            issuer,
            audience,
            ignoreExpiration: false,
          },
        };
      },
    }),
  ],
  providers: [
    ValidateCredentialsService,
    AccessTokenService,
    JwtAuthGuard,
    RolesGuard,
  ],
  exports: [AccessTokenService],
  controllers: [LoginController, MeController],
})
export class AuthModule {}
