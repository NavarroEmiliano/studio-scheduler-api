import { UserResponse } from '../../users/dto/user-response.dto.js';

export type StudentResponse = {
  user: UserResponse;
  profile: {
    id: string;
    userId: string;
    firstName: string;
    lastName: string;
    phone: string | null;
    createdAt: string;
    updatedAt: string;
  };
};
