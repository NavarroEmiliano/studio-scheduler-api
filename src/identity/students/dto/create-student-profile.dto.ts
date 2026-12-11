import { IsNotEmpty, IsOptional, Length, MaxLength } from 'class-validator';

export class CreateStudentProfileDto {
  @IsNotEmpty()
  @MaxLength(100)
  firstName!: string;

  @IsNotEmpty()
  @MaxLength(100)
  lastName!: string;

  @IsOptional()
  @Length(1, 30)
  phone?: string;
}
