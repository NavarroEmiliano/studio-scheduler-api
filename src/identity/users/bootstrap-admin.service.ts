import { BadRequestException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { CreateUserService } from './create-user.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserRole } from './enums/user-role.enum.js';
import { validate } from 'class-validator';
import { User } from './entities/user.entity.js';

const ADMIN_BOOTSTRAP_LOCK_KEY = 1002;

type BootstrapAdminInput = Pick<CreateUserDto, 'email' | 'password'>;

@Injectable()
export class BootstrapAdminService {
  constructor(
    private readonly dataSource: DataSource,
    private readonly createUserService: CreateUserService,
  ) {}

  async bootstrap(input: BootstrapAdminInput): Promise<boolean> {
    const dto = new CreateUserDto();

    dto.email = input.email;
    dto.password = input.password;
    dto.role = UserRole.ADMIN;

    const errors = await validate(dto);

    if (errors.length > 0) {
      throw new BadRequestException('invalid admin credentials');
    }

    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1::bigint)', [
        ADMIN_BOOTSTRAP_LOCK_KEY,
      ]);

      const admins = await manager.count(User, {
        where: {
          role: UserRole.ADMIN,
        },
      });

      if (admins > 0) {
        return false;
      }

      await this.createUserService.create(dto, manager);

      return true;
    });
  }
}
