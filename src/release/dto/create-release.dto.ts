import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { ReleaseType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
    ArrayMinSize,
    IsArray,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Max,
    Min,
    ValidateNested,
} from 'class-validator';

export class ReleaseArtistItemDto {
    @ApiProperty({ example: 1, description: 'ID artysty z tabeli Artists' })
    @IsInt()
    artistId: number;

    @ApiPropertyOptional({
        example: 'MAIN',
        description: 'Rola artysty w wydaniu (np. MAIN, FEAT)',
    })
    @IsOptional()
    @IsString()
    role?: string;
}

export class CreateTrackItemDto {
    @ApiProperty({ example: 'Tamagotchi', description: 'Tytuł utworu' })
    @IsString()
    @IsNotEmpty()
    title: string;

    @ApiProperty({ example: 1, description: 'Numer utworu na płycie' })
    @IsInt()
    @Min(1)
    trackNumber: number;

    @ApiProperty({ example: 202, description: 'Czas trwania w sekundach' })
    @IsInt()
    @Min(1)
    durationSeconds: number;
}

export class CreateReleaseDto {
    @ApiProperty({ example: 'Marmur', description: 'Tytuł wydania' })
    @IsString()
    @IsNotEmpty()
    title: string;

    @ApiProperty({
        enum: ReleaseType,
        example: ReleaseType.ALBUM,
        description: 'Typ wydania (ALBUM, SINGLE, EP)',
    })
    @IsEnum(ReleaseType)
    releaseType: ReleaseType;

    @ApiProperty({ example: 2016, description: 'Rok wydania' })
    @IsInt()
    @Min(1900)
    @Max(2100)
    releaseYear: number;

    @ApiPropertyOptional({
        example: 'Asfalt Records',
        description: 'Wytwórnia muzyczna',
    })
    @IsOptional()
    @IsString()
    label?: string;

    @ApiProperty({
        type: [ReleaseArtistItemDto],
        description: 'Lista wykonawców przypisanych do wydania',
    })
    @IsArray()
    @ArrayMinSize(1)
    @ValidateNested({ each: true })
    @Type(() => ReleaseArtistItemDto)
    artists: ReleaseArtistItemDto[];

    @ApiProperty({
        example: [1, 2],
        type: [Number],
        description: 'Lista ID gatunków muzycznych (Genres)',
    })
    @IsArray()
    @ArrayMinSize(1)
    @IsInt({ each: true })
    genreIds: number[];

    @ApiPropertyOptional({
        type: [CreateTrackItemDto],
        description: 'Opcjonalna lista utworów (tracklista)',
    })
    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CreateTrackItemDto)
    tracks?: CreateTrackItemDto[];
}