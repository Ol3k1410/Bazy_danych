import { ApiPropertyOptional } from '@nestjs/swagger';
import { ReleaseType } from '@prisma/client';
import { IsEnum, IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

export class UpdateReleaseDto {
    @ApiPropertyOptional({ example: 'Marmur (Edycja Specjalna)' })
    @IsOptional()
    @IsString()
    title?: string;

    @ApiPropertyOptional({ enum: ReleaseType })
    @IsOptional()
    @IsEnum(ReleaseType)
    releaseType?: ReleaseType;

    @ApiPropertyOptional({ example: 2016 })
    @IsOptional()
    @IsInt()
    @Min(1900)
    @Max(2100)
    releaseYear?: number;

    @ApiPropertyOptional({ example: '2020' })
    @IsOptional()
    @IsString()
    label?: string;
}