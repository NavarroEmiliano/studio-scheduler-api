import { Module } from '@nestjs/common';
import { PasswordHasher } from './password/password-hasher.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/entities/user.entity.js';
import { UserRepository } from './users/user.repository.js';
import { CreateUserService } from './users/create-user.service.js';
import { GetUserService } from './users/get-user.service.js';
import { CreateStudentService } from './students/create-student.service.js';
import { CreateStaffService } from './staff/create-staff.service.js';
import { StudentProfile } from './students/entities/student-profile.entity.js';
import { ListStudentsService } from './students/list-students.service.js';
import { UpdateStudentService } from './students/update-student.service.js';
import { DeactivateUserService } from './users/deactivate-user.service.js';
import { BootstrapAdminService } from './users/bootstrap-admin.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User, StudentProfile])],
  providers: [
    PasswordHasher,
    UserRepository,
    CreateUserService,
    GetUserService,
    CreateStudentService,
    CreateStaffService,
    ListStudentsService,
    UpdateStudentService,
    DeactivateUserService,
    BootstrapAdminService,
  ],
  exports: [
    UserRepository,
    PasswordHasher,
    CreateUserService,
    GetUserService,
    CreateStudentService,
    CreateStaffService,
    ListStudentsService,
    UpdateStudentService,
    DeactivateUserService,
    BootstrapAdminService,
  ],
})
export class IdentityModule {}
