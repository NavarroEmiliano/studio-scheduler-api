import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UserRole } from '../identity/users/enums/user-role.enum.js';
import { isEnum, isUUID } from 'class-validator';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;

type AccessTokenClaims = {
  sub: string;
  role: UserRole;
  iss: string;
  aud: string;
  iat: number;
  exp: number;
};

@Injectable()
export class AccessTokenService {
  constructor(private readonly jwtService: JwtService) {}

  sign(user: { id: string; role: UserRole }): Promise<string> {
    return this.jwtService.signAsync({
      sub: user.id,
      role: user.role,
    });
  }

  async verify(token: string): Promise<AccessTokenClaims> {
    const payload =
      await this.jwtService.verifyAsync<Record<string, unknown>>(token);

    if (!this.isAccessTokenClaims(payload)) {
      throw new Error('invalid access token payload');
    }

    return payload;
  }

  private isAccessTokenClaims(
    payload: Record<string, unknown>,
  ): payload is AccessTokenClaims {
    return (
      typeof payload === 'object' &&
      payload !== null &&
      !Array.isArray(payload) &&
      isUUID(payload.sub) &&
      isEnum(payload.role, UserRole) &&
      typeof payload.iss === 'string' &&
      typeof payload.aud === 'string' &&
      Number.isSafeInteger(payload.iat) &&
      Number.isSafeInteger(payload.exp)
    );
  }
}
