import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import { CreateStudentService } from './create-student.service.js';
import { CreateStudentRequestDto } from './dto/create-student-request.dto.js';
import { JwtAuthGuard } from '../../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../../auth/guards/roles.guard.js';
import { Roles } from '../../auth/decorators/roles.decorator.js';
import { UserRole } from '../users/enums/user-role.enum.js';
import {
  ListStudentsResponse,
  StudentResponse,
} from './dto/student-response.dto.js';
import { ListStudentsService } from './list-students.service.js';
import { ListStudentsQueryDto } from './dto/list-students-query.dto.js';

@Controller('students')
@UseGuards(JwtAuthGuard, RolesGuard)
export class StudentsController {
  constructor(
    private readonly createStudentService: CreateStudentService,
    private readonly listStudentService: ListStudentsService,
  ) {}
  @Post()
  @Roles(UserRole.ADMIN, UserRole.RECEPTION)
  create(@Body() dto: CreateStudentRequestDto): Promise<StudentResponse> {
    return this.createStudentService.create(dto);
  }

  @Get()
  @Roles(UserRole.ADMIN, UserRole.RECEPTION)
  list(@Query() query: ListStudentsQueryDto): Promise<ListStudentsResponse> {
    return this.listStudentService.list(query);
  }
}
