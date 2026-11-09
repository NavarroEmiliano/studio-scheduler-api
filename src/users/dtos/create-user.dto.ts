import { UserRole } from '../enums/user-role.enum.js';

export class CreateUserDto {
  firstName!: string;
  lastName!: string;
  email!: string;
  password!: string;
  phone!: string;
  role!: UserRole;
}
