import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';
import { ValidateCredentialsService } from './validate-credentials.service.js';

@Module({
  imports: [IdentityModule],
  providers: [ValidateCredentialsService],
})
export class AuthModule {}
