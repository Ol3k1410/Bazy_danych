import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Condition, CopyStatus, Format } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
} from 'class-validator';

export class CreateCopyDto {
  @ApiProperty({ example: 1, description: 'ID wydania (Release)' })
  @IsInt()
  @IsNotEmpty()
  releaseId: number;

  @ApiProperty({
    example: '5901234567890',
    description: 'Unikalny kod kreskowy nośnika',
  })
  @IsString()
  @IsNotEmpty()
  barcode: string;

  @ApiProperty({
    enum: Format,
    example: Format.CD,
    description: 'Format fizyczny nośnika',
  })
  @IsEnum(Format)
  format: Format;

  @ApiPropertyOptional({
    enum: Condition,
    default: Condition.GOOD,
    description: 'Stan zużycia płyty',
  })
  @IsOptional()
  @IsEnum(Condition)
  condition?: Condition;

  @ApiPropertyOptional({
    enum: CopyStatus,
    default: CopyStatus.AVAILABLE,
    description: 'Status magazynowy',
  })
  @IsOptional()
  @IsEnum(CopyStatus)
  status?: CopyStatus;
}
