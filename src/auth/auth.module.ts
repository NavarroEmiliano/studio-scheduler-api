import { Module } from '@nestjs/common';
import { IdentityModule } from '../identity/identity.module.js';

@Module({
  imports: [IdentityModule],
})
export class AuthModule {}
