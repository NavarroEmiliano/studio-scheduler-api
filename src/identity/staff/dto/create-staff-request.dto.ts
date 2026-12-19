import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { CreateStaffProfileDto } from './create-staff-profile.dto.js';

export class CreateStaffRequestDto extends CreateStaffProfileDto {
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email!: string;

  @IsNotEmpty()
  @IsString()
  @Length(12, 72)
  password!: string;
}
