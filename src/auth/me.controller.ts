import {
  Controller,
  Get,
  Req,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import {
  JwtAuthGuard,
  type AuthenticatedRequest,
} from './guards/jwt-auth.guard.js';
import { GetUserService } from '../identity/users/get-user.service.js';
import { UserResponse } from '../identity/users/dto/user-response.dto.js';

@Controller('auth')
@UseGuards(JwtAuthGuard)
export class MeController {
  constructor(private readonly getUserService: GetUserService) {}
  @Get('me')
  me(@Req() request: AuthenticatedRequest): Promise<UserResponse> {
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException();
    }
    return this.getUserService.getById(user.id);
  }
}
