import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { Repository } from 'typeorm';
import { CreateUserDto } from './dtos/create-user.dto.js';
import { CredentialsService } from '../credentials/credentials.service.js';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private readonly usersRepository: Repository<User>,
    private readonly credentialsService: CredentialsService,
  ) {}

  findAll(): Promise<User[]> {
    return this.usersRepository.find();
  }

  /*     async create(createUserDto: CreateUserDto) {
    const passwordHash = await this.credentialsService.hashPassword(
      createUserDto.password,
    );

    const newUser = this.usersRepository.create({
      firstName: createUserDto.firstName,
      lastName: createUserDto.lastName,
      email: createUserDto.email,
      phone: createUserDto.phone,
      role: createUserDto.role,
      passwordHash,
    });

    return this.usersRepository.save(newUser);
  } */
}
