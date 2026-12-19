import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { StudentProfile } from './entities/student-profile.entity.js';
import { Repository } from 'typeorm';
import { ListStudentsResponse } from './dto/student-response.dto.js';
import { toUserResponse } from '../users/dto/user-response.dto.js';

type ListStudentsInput = {
  page?: number;
  limit?: number;
  search?: string;
};

@Injectable()
export class ListStudentsService {
  constructor(
    @InjectRepository(StudentProfile)
    private readonly studentRepository: Repository<StudentProfile>,
  ) {}

  async list({
    page = 1,
    limit = 20,
    search,
  }: ListStudentsInput): Promise<ListStudentsResponse> {
    const query = this.studentRepository
      .createQueryBuilder('student')
      .innerJoinAndSelect('student.user', 'user');

    if (search) {
      query.where(
        '(student.firstName ILIKE :search OR student.lastName ILIKE :search OR user.email ILIKE :search)',
        { search: `%${search}%` },
      );
    }
    query
      .orderBy('student.createdAt', 'DESC')
      .addOrderBy('student.id', 'ASC')
      .skip((page - 1) * limit)
      .take(limit);

    const [students, total] = await query.getManyAndCount();

    const items = students.map((student) => ({
      user: toUserResponse(student.user),
      profile: {
        id: student.id,
        userId: student.userId,
        firstName: student.firstName,
        lastName: student.lastName,
        phone: student.phone,
        createdAt: student.createdAt.toISOString(),
        updatedAt: student.updatedAt.toISOString(),
      },
    }));

    return {
      items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }
}
