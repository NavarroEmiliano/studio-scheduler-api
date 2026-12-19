import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateUserService } from '../users/create-user.service.js';
import { CreateStudentProfileDto } from './dto/create-student-profile.dto.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { StudentProfile } from './entities/student-profile.entity.js';
import { User } from '../users/entities/user.entity.js';
import { toUserResponse } from '../users/dto/user-response.dto.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { StudentResponse } from './dto/student-response.dto.js';

type CreateStudentInput = CreateStudentProfileDto &
  Pick<CreateUserDto, 'email' | 'password'>;

@Injectable()
export class CreateStudentService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly createUserService: CreateUserService,
  ) {}

  async create(input: CreateStudentInput): Promise<StudentResponse> {
    return this.dataSource.transaction(async (manager) => {
      const { id: userId } = await this.createUserService.create(
        {
          email: input.email,
          password: input.password,
          role: UserRole.STUDENT,
        },
        manager,
      );

      const profile = await manager.save(StudentProfile, {
        userId,
        firstName: input.firstName.trim(),
        lastName: input.lastName.trim(),
        phone: input.phone ?? null,
      });

      const user = await manager.findOneByOrFail(User, { id: userId });

      return {
        user: toUserResponse(user),
        profile: {
          id: profile.id,
          userId: profile.userId,
          firstName: profile.firstName,
          lastName: profile.lastName,
          phone: profile.phone,
          createdAt: profile.createdAt.toISOString(),
          updatedAt: profile.updatedAt.toISOString(),
        },
      };
    });
  }
}
