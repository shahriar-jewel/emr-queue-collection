import {
    IsNotEmpty,
    IsString,
    MaxLength,
    Matches,
    IsEmail,
    IsOptional,
    IsNumber,
    ValidateIf,
    Validate,
  } from "class-validator";
  import { Transform } from "class-transformer";
  import { PasswordMatchConstraint } from "../../../../validators/password-match.constraint";

  export class SignupDto {
    @IsNotEmpty({ message: 'First name should not be empty' })
    @IsString()
    @MaxLength(50)
    firstName: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(10)
    empId: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(255)
    password: string;

    @ValidateIf(o => o.confirmPassword !== undefined)
    @Validate(PasswordMatchConstraint)
    confirmPassword: string;

    @IsNotEmpty()
    @IsString()
    roleId: number;

    @IsOptional()
    @IsString()
    @MaxLength(1)
    @Matches(/^(M|F|O)$/, {
      message: 'Gender must be "M", "F", or "O".',
    })
    gender?: string;

    @IsOptional()
    @IsEmail({}, { message: 'Invalid email address.' })
    @MaxLength(100)
    email?: string;

    @IsOptional()
    @IsString()
    @MaxLength(255)
    address?: string;

    @IsNotEmpty()
    @IsString()
    @MaxLength(15)
    @Transform(({ value }) => {
      // If mobile doesn't start with '88', prepend '88'
      if (!value.startsWith('88')) {
        return `88${value}`;
      }
      return value;
    })
    @Matches(/^88\d{11}$/, {
      message: 'Mobile number must start with "88" followed by 11 digits.',
    })
    phone: string;

    @IsOptional()
    inactiveAt?: Date;

    @IsOptional()
    @IsNumber()
    inactiveBy?: number;

    @IsOptional()
    @IsNumber()
    createdBy?: number;

    @IsOptional()
    @IsNumber()
    updatedBy?: number;
  }
