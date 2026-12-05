import { Injectable, NotFoundException } from '@nestjs/common';
import { UserRepository } from './user.repository.js';
import { toUserResponse, UserResponse } from './dto/user-response.dto.js';

@Injectable()
export class GetUserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getById(id: string): Promise<UserResponse> {
    const user = await this.userRepository.findById(id);

    if (!user) {
      throw new NotFoundException('user not found');
    }

    return toUserResponse(user);
  }
}
