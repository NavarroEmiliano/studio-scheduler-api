import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { AccessTokenService } from '../access-token.service.js';
import { UserRepository } from '../../identity/users/user.repository.js';
import type { Request } from 'express';
import type { UserRole } from '../../identity/users/enums/user-role.enum.js';

export type AuthenticatedUser = {
  id: string;
  role: UserRole;
  email: string;
};

export type AuthenticatedRequest = Request & {
  user?: AuthenticatedUser;
};

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly accessTokenService: AccessTokenService,
    private readonly userRepository: UserRepository,
  ) {}
  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const authorization = request.headers.authorization;

    if (!authorization) {
      throw new UnauthorizedException();
    }

    const parts = authorization.split(' ');
    const [type, token] = parts;

    if (parts.length !== 2 || type !== 'Bearer' || !token) {
      throw new UnauthorizedException();
    }

    let userId: string;

    try {
      const payload = await this.accessTokenService.verify(token);
      userId = payload.sub;
    } catch {
      throw new UnauthorizedException();
    }

    const user = await this.userRepository.findById(userId);

    if (!user || !user.isActive) {
      throw new UnauthorizedException();
    }

    request.user = {
      id: user.id,
      role: user.role,
      email: user.email,
    };

    return true;
  }
}
