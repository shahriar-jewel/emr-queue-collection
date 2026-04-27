import { IsEmail, IsEnum, IsNotEmpty, IsOptional, IsString, Length } from 'class-validator';
// import { UserType } from '../models/user.model';

export class CreateUserDto {

  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  @Length(10, 20)
  phone: string;

  @IsEmail()
  email: string;

  @IsNotEmpty()
  @Length(6, 255)
  password: string; // Raw password input

  // @IsEnum(UserType)
  // userType: UserType;
}
