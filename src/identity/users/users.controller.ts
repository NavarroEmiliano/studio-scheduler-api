import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto.js';
import { CreateUserService } from './create-user.service.js';
import { GetUserService } from './get-user.service.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { UserRole } from './enums/user-role.enum.js';
import { UserResponse } from './dto/user-response.dto.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { DeactivateUserService } from './deactivate-user.service.js';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(
    private readonly createUserService: CreateUserService,
    private readonly getUserService: GetUserService,
    private readonly deactivateUserService: DeactivateUserService,
  ) {}

  @Post()
  @Roles(UserRole.ADMIN)
  async create(@Body() dto: CreateUserDto): Promise<UserResponse> {
    const { id } = await this.createUserService.create(dto);
    return this.getUserService.getById(id);
  }

  @Get(':id')
  @Roles(UserRole.ADMIN)
  findOne(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ): Promise<UserResponse> {
    return this.getUserService.getById(id);
  }

  @Patch(':id/deactivate')
  @Roles(UserRole.ADMIN)
  deactivate(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() body: unknown,
  ): Promise<UserResponse> {
    if (
      body !== undefined &&
      (body === null ||
        typeof body !== 'object' ||
        Array.isArray(body) ||
        Object.keys(body).length > 0)
    ) {
      throw new BadRequestException('body must be empty');
    }
    return this.deactivateUserService.deactivate(id);
  }
}
