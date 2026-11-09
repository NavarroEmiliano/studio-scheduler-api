import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './entities/user.entity.js';
import { CredentialsModule } from '../credentials/credentials.module.js';

@Module({
  imports: [TypeOrmModule.forFeature([User]), CredentialsModule],
  controllers: [UsersController],
  providers: [UsersService],
})
export class UsersModule {}
