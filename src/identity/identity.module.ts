import { Module } from '@nestjs/common';
import { PasswordHasher } from './password/password-hasher.service.js';

@Module({
  providers: [PasswordHasher],
})
export class IdentityModule {}
