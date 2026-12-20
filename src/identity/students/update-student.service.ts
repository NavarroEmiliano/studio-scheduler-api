import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { StudentProfile } from './entities/student-profile.entity.js';
import { Repository } from 'typeorm';
import { StudentResponse } from './dto/student-response.dto.js';
import { toUserResponse } from '../users/dto/user-response.dto.js';

type UpdateStudentInput = {
  firstName?: string;
  lastName?: string;
  phone?: string | null;
};

@Injectable()
export class UpdateStudentService {
  constructor(
    @InjectRepository(StudentProfile)
    private readonly studentRepository: Repository<StudentProfile>,
  ) {}

  async update(
    id: string,
    input: UpdateStudentInput,
  ): Promise<StudentResponse> {
    if (!id) {
      throw new BadRequestException();
    }

    if (
      input.firstName === undefined &&
      input.lastName === undefined &&
      input.phone === undefined
    ) {
      throw new BadRequestException();
    }

    const student = await this.studentRepository.findOne({
      where: {
        id,
      },
      relations: {
        user: true,
      },
    });

    if (!student) {
      throw new NotFoundException();
    }

    if (input.firstName !== undefined) {
      student.firstName = input.firstName;
    }

    if (input.lastName !== undefined) {
      student.lastName = input.lastName;
    }

    if (input.phone !== undefined) {
      student.phone = input.phone;
    }

    const updatedStudent = await this.studentRepository.save(student);

    return {
      user: toUserResponse(updatedStudent.user),
      profile: {
        id: updatedStudent.id,
        userId: updatedStudent.userId,
        firstName: updatedStudent.firstName,
        lastName: updatedStudent.lastName,
        phone: updatedStudent.phone,
        createdAt: updatedStudent.createdAt.toISOString(),
        updatedAt: updatedStudent.updatedAt.toISOString(),
      },
    };
  }
}
