import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMinSize,
  IsArray,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
} from 'class-validator';

export class CreateRentalDto {
  @ApiProperty({ example: 1, description: 'ID klienta wypożyczającego płyty' })
  @IsInt()
  @IsNotEmpty()
  clientId: number;

  @ApiProperty({
    example: 2,
    description: 'ID pracownika rejestrującego wypożyczenie',
  })
  @IsInt()
  @IsNotEmpty()
  employeeId: number;

  @ApiProperty({
    example: [1, 2],
    description: 'Lista ID fizycznych egzemplarzy (Copies) do wypożyczenia',
    type: [Number],
  })
  @IsArray()
  @ArrayMinSize(1)
  @IsInt({ each: true })
  copyIds: number[];

  @ApiPropertyOptional({
    example: '2026-12-15T23:59:59.000Z',
    description: 'Opcjonalny termin zwrotu (domyślnie +14 dni od dzisiaj)',
  })
  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
