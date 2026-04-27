import { IsString, IsEmail, IsOptional, IsNotEmpty, Length, IsIn } from 'class-validator';

export class CreateGuardianDto {
  @IsNotEmpty({message: "Name is required"})
  name: string;

  @IsNotEmpty({message: "Phone is required"})
  phone: string;

  @IsEmail()
  @IsNotEmpty({message: "Email is required"})
  email: string;

  @IsString()
  @IsNotEmpty()
  address: string;

  @IsString()
  @IsOptional()
  @Length(0, 255)
  description?: string;

  @IsString()
  @IsOptional()
  @Length(0, 100)
  cityId?: string;

  @IsString()
  @IsOptional()
  @Length(0, 100)
  locationId?: string;

  @IsString()
  @IsIn(['Male', 'Female', 'Other']) // adjust based on allowed values
  gender: string;

  @IsString()
  @IsNotEmpty({message: "Password is required"})
  @Length(6, 255) // assuming password needs to be at least 6 characters
  password: string;

  @IsString()
  @IsOptional()
  @Length(0, 255)
  socialMediaProfileLink?: string;
}
