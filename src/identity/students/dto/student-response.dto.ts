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

export type ListStudentsResponse = {
  items: StudentResponse[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
};
