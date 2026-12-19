import {
  IsEmail,
  IsNotEmpty,
  IsString,
  Length,
  MaxLength,
} from 'class-validator';
import { CreateStudentProfileDto } from './create-student-profile.dto.js';

export class CreateStudentRequestDto extends CreateStudentProfileDto {
  @IsEmail()
  @IsNotEmpty()
  @MaxLength(254)
  email!: string;

  @IsNotEmpty()
  @IsString()
  @Length(12, 72)
  password!: string;
}
