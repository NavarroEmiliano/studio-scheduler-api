import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { IdentityModule } from './identity.module.js';
import { UsersController } from './users/users.controller.js';
import { StudentsController } from './students/students.controller.js';
import { StaffController } from './staff/staff.controller.js';

@Module({
  imports: [IdentityModule, AuthModule],
  controllers: [UsersController, StudentsController, StaffController],
})
export class IdentityHttpModule {}
