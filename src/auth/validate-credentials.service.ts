import { Injectable, UnauthorizedException } from '@nestjs/common';
import { UserRepository } from '../identity/users/user.repository.js';
import { PasswordHasher } from '../identity/password/password-hasher.service.js';
import { UserRole } from '../identity/users/enums/user-role.enum.js';

@Injectable()
export class ValidateCredentialsService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordHasher: PasswordHasher,
  ) {}

  async validate(
    email: string,
    password: string,
  ): Promise<{ id: string; role: UserRole }> {
    const normalizedEmail = email.trim().toLowerCase();

    const user =
      await this.userRepository.findByEmailWithPasswordHash(normalizedEmail);

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    let isAuthorized: boolean;

    try {
      isAuthorized = await this.passwordHasher.verify(
        user.passwordHash,
        password,
      );
    } catch {
      throw new UnauthorizedException();
    }

    if (!isAuthorized) {
      throw new UnauthorizedException();
    }

    return {
      id: user.id,
      role: user.role,
    };
  }
}
