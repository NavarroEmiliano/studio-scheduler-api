import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { toUserResponse, UserResponse } from './dto/user-response.dto.js';
import { User } from './entities/user.entity.js';
import { UserRole } from './enums/user-role.enum.js';

const USER_DEACTIVATION_LOCK_KEY = 1001;

@Injectable()
export class DeactivateUserService {
  constructor(private readonly dataSource: DataSource) {}

  deactivate(id: string): Promise<UserResponse> {
    return this.dataSource.transaction('READ COMMITTED', async (manager) => {
      await manager.query('SELECT pg_advisory_xact_lock($1::bigint)', [
        USER_DEACTIVATION_LOCK_KEY,
      ]);

      const user = await manager.findOneBy(User, { id });

      if (!user) {
        throw new NotFoundException('user not found');
      }

      if (!user.isActive) {
        return toUserResponse(user);
      }

      if (user.role === UserRole.ADMIN) {
        const activeAdmins = await manager.count(User, {
          where: {
            role: UserRole.ADMIN,
            isActive: true,
          },
        });

        if (activeAdmins <= 1) {
          throw new ConflictException(
            'cannot deactivate the last active admin',
          );
        }
      }

      user.isActive = false;

      const deactivatedUser = await manager.save(User, user);

      return toUserResponse(deactivatedUser);
    });
  }
}
