import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { UserRole } from '../../users/enums/user-role.enum.js';
import { Transform } from 'class-transformer';

export class CreateStaffProfileDto {
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName!: string;

  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  lastName!: string;

  @IsOptional()
  @IsString()
  @Length(1, 30)
  phone?: string | null;

  @IsIn([UserRole.RECEPTION, UserRole.INSTRUCTOR])
  role!: UserRole.RECEPTION | UserRole.INSTRUCTOR;
}
