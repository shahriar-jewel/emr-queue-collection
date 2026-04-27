import { IsNotEmpty, IsString, MaxLength, IsOptional } from "class-validator";

export class RoleDto {

    @IsNotEmpty({ message: 'Role name is required' })
    @IsString()
    @MaxLength(255)
    name: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    description?: string;
}
