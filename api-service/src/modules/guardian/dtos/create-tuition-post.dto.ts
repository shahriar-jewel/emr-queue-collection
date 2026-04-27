import { Transform } from 'class-transformer';
import {
    IsString,
    IsOptional,
    IsNotEmpty,
    Length,
    IsInt,
    IsDateString,
    IsUUID,
    IsIn,
    IsArray,
} from 'class-validator';

export class CreateTuitionPostDto {

    @IsString()
    @IsNotEmpty({ message: 'Tuition type is required' })
    @Length(1, 50)
    tuitionType: string;

    @IsString()
    @IsNotEmpty({ message: 'City ID is required' })
    cityId: string;

    @IsString()
    @IsNotEmpty({ message: 'Location ID is required' })
    locationId: string;

    @IsString()
    @IsNotEmpty({ message: 'Category ID is required' })
    categoryId: string;

    @IsString()
    @IsNotEmpty({ message: 'Class ID is required' })
    classId: string;

    @IsArray()
    @IsNotEmpty({ message: "Subject ID/ID's is required" })
    subjectIds: string[];

    @IsString()
    @IsIn(['male', 'female', 'any'], { message: 'Student gender must be Male, Female, or Any' })
    studentGender: string;

    @IsString()
    @IsOptional()
    curriculumName?: string;

    @IsString()
    @IsOptional()
    numberOfStudents?: string;

    @IsString()
    @IsIn(['male', 'female', 'any'], { message: 'Tutor gender preference must be Male, Female, or Other' })
    tutorGenderPreference: string;

    @IsString({ message: 'Days per week is required' })
    daysPerWeek: string;

    @IsString()
    @IsNotEmpty({ message: 'Salary is required' })
    salary: string;

    @IsOptional()
    @Transform(({ value }) => (value === null || value === '') ? undefined : value)
    @IsDateString({}, { message: 'Hire date must be a valid date' })
    hireDate?: string;

    @IsString()
    @IsOptional()
    @Length(0, 255)
    addressDetails?: string;

    @IsString()
    @IsOptional()
    @Length(0, 255)
    instituteName?: string;

    @IsString()
    @IsOptional()
    tutoringTime?: string;

    @IsString()
    @IsOptional()
    howDidYouHear?: string;

    @IsString()
    @IsOptional()
    @Length(0, 255)
    moreRequirements?: string;
}
