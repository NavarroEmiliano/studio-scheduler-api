import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { IdentityModule } from './identity.module.js';
import { UsersController } from './users/users.controller.js';

@Module({
  imports: [IdentityModule, AuthModule],
  controllers: [UsersController],
})
export class IdentityHttpModule {}
