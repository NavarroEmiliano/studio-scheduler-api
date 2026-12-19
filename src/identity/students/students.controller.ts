import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { CreateStudentService } from './create-student.service.js';
import { CreateStudentRequestDto } from './dto/create-student-request.dto.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import { StudentResponse } from './dto/student-response.dto.js';

@Controller('students')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StudentsController {
  constructor(private readonly createStudentService: CreateStudentService) {}
  @Post()
  @Roles(UserRole.ADMIN, UserRole.RECEPTION)
  async create(@Body() dto: CreateStudentRequestDto): Promise<StudentResponse> {
    return this.createStudentService.create(dto);
  }
}
