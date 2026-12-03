import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import {
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    MinLength,
} from 'class-validator';

export class CreateUserDto {
    @ApiProperty({ example: 'jan.kowalski@example.com' })
    @IsEmail({}, { message: 'Niepoprawny format adresu e-mail' })
    email: string;

    @ApiProperty({ example: 'Secret123!', minLength: 6 })
    @IsString()
    @MinLength(6, { message: 'Hasło musi mieć co najmniej 6 znaków' })
    password: string;

    @ApiProperty({ example: 'Jan' })
    @IsString()
    @IsNotEmpty()
    firstName: string;

    @ApiProperty({ example: 'Kowalski' })
    @IsString()
    @IsNotEmpty()
    lastName: string;

    @ApiPropertyOptional({ example: '+48123456789' })
    @IsOptional()
    @IsString()
    phoneNumber?: string;

    @ApiPropertyOptional({ enum: Role, default: Role.CLIENT })
    @IsOptional()
    @IsEnum(Role)
    role?: Role;
}