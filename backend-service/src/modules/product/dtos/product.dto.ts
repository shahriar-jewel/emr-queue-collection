import {
    IsNotEmpty, IsString, MaxLength, IsOptional,
    IsNumber, Min, IsPositive
} from "class-validator";
import { Transform } from "class-transformer";

export class ProductDto {

    @IsNotEmpty()
    @IsString()
    name: string;

    @IsNotEmpty()
    @Transform(({ value }) => parseFloat(parseFloat(value).toFixed(2))) // Ensure 2 decimal places
    @IsNumber({}, { message: "Price must be a valid number." })
    @Min(0, { message: "Price must be at least 0." })
    price: number;
}
