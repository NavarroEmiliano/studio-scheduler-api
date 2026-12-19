import { BadRequestException, Injectable } from '@nestjs/common';
import { CreateStaffProfileDto } from './dto/create-staff-profile.dto.js';
import { CreateUserDto } from '../users/dto/create-user.dto.js';
import { DataSource } from 'typeorm';
import { CreateUserService } from '../users/create-user.service.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { StaffProfile } from './entities/staff-profile.entity.js';
import { toUserResponse } from '../users/dto/user-response.dto.js';
import { User } from '../users/entities/user.entity.js';
import { StaffResponse } from './dto/staff-response.dto.js';

type CreateStaffInput = CreateStaffProfileDto &
  Pick<CreateUserDto, 'email' | 'password'>;

@Injectable()
export class CreateStaffService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly createUserService: CreateUserService,
  ) {}

  async create(input: CreateStaffInput): Promise<StaffResponse> {
    if (
      input.role !== UserRole.RECEPTION &&
      input.role !== UserRole.INSTRUCTOR
    ) {
      throw new BadRequestException('Invalid staff role');
    }
    return this.dataSource.transaction(async (manager) => {
      const { id: userId } = await this.createUserService.create(
        {
          email: input.email,
          password: input.password,
          role: input.role,
        },
        manager,
      );

      const profile = await manager.save(StaffProfile, {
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
