import { Module } from '@nestjs/common';
import { PasswordHasher } from './password/password-hasher.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/entities/user.entity.js';
import { UserRepository } from './users/user.repository.js';
import { CreateUserService } from './users/create-user.service.js';
import { GetUserService } from './users/get-user.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [
    PasswordHasher,
    UserRepository,
    CreateUserService,
    GetUserService,
  ],
})
export class IdentityModule {}
