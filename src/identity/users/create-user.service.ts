import { ConflictException, Injectable } from '@nestjs/common';
import { QueryFailedError, type EntityManager } from 'typeorm';
import { PasswordHasher } from '../password/password-hasher.service.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UserRepository } from './user.repository.js';

@Injectable()
export class CreateUserService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async create(
    dto: CreateUserDto,
    manager?: EntityManager,
  ): Promise<{ id: string }> {
    const normalizedEmail = dto.email.trim().toLowerCase();
    const existingUser = await this.userRepository.findByEmail(
      normalizedEmail,
      manager,
    );

    if (existingUser) {
      throw new ConflictException('email already in use');
    }

    const passwordHash = await this.passwordHasher.hash(dto.password);

    try {
      const { id } = await this.userRepository.createAndSave(
        {
          email: normalizedEmail,
          passwordHash,
          role: dto.role,
        },
        manager,
      );

      return { id };
    } catch (error) {
      if (error instanceof QueryFailedError) {
        const dbError: unknown = error.driverError;

        if (
          typeof dbError === 'object' &&
          dbError !== null &&
          'code' in dbError &&
          dbError.code === '23505' &&
          'constraint' in dbError &&
          dbError.constraint === 'IDX_users_email_unique'
        ) {
          throw new ConflictException('email already in use');
        }
      }

      throw error;
    }
  }
}
