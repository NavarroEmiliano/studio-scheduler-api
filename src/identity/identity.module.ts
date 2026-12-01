import { Module } from '@nestjs/common';
import { PasswordHasher } from './password/password-hasher.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './users/entities/user.entity.js';
import { UserRepository } from './users/user.repository.js';

@Module({
  imports: [TypeOrmModule.forFeature([User])],
  providers: [PasswordHasher, UserRepository],
})
export class IdentityModule {}
