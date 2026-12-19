import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CreateStaffService } from './create-staff.service.js';
import { CreateStaffRequestDto } from './dto/create-staff-request.dto.js';
import { StaffResponse } from './dto/staff-response.dto.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';

@Controller('staff')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StaffController {
  constructor(private readonly createStaffService: CreateStaffService) {}
  @Post()
  @Roles(UserRole.ADMIN)
  async create(@Body() dto: CreateStaffRequestDto): Promise<StaffResponse> {
    return this.createStaffService.create(dto);
  }
}
