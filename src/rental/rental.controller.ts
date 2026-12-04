import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';import { CreateRentalDto } from './dto/create-rental.dto';
import { RentalService } from './rental.service';

@ApiTags('Rentals')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(Role.EMPLOYEE, Role.ADMIN)
@Controller('rentals')
export class RentalController {
  constructor(private readonly rentalService: RentalService) {}

  @Post()
  @ApiOperation({
    summary: 'Rejestracja nowego wypożyczenia (transakcja atomowa)',
  })
  @ApiResponse({
    status: 201,
    description: 'Wypożyczenie zarejestrowane, status płyt zmieniony na RENTED',
  })
  @ApiResponse({
    status: 404,
    description: 'Klient, pracownik lub egzemplarz nie istnieje',
  })
  @ApiResponse({
    status: 409,
    description: 'Wybrany egzemplarz jest już wypożyczony',
  })
  create(@Body() dto: CreateRentalDto) {
    return this.rentalService.create(dto);
  }

  @Get()
  @ApiOperation({ summary: 'Lista wszystkich wypożyczeń w systemie' })
  findAll() {
    return this.rentalService.findAll();
  }

  @Get('overdue')
  @ApiOperation({
    summary: 'Raport przetrzymanych wypożyczeń wraz z wyliczoną karą',
  })
  getOverdue() {
    return this.rentalService.getOverdue();
  }

  @Get('client-stats')
  @ApiOperation({
    summary: 'Statystyki wypożyczeń i naliczonych kar dla klientów',
  })
  getClientStats() {
    return this.rentalService.getClientStats();
  }

  @Patch(':id/return')
  @ApiOperation({
    summary:
      'Rejestracja zwrotu płyty (lub całego wypożyczenia) z naliczeniem kary',
  })
  @ApiQuery({
    name: 'copyId',
    required: false,
    type: Number,
    description:
      'Opcjonalne ID konkretnego egzemplarza (jeśli brak, zwraca wszystkie z wypożyczenia)',
  })
  @ApiResponse({ status: 200, description: 'Zwrot zarejestrowany' })
  @ApiResponse({ status: 404, description: 'Wypożyczenie nie istnieje' })
  returnRental(
    @Param('id', ParseIntPipe) id: number,
    @Query('copyId') copyId?: string,
  ) {
    const parsedCopyId = copyId ? parseInt(copyId, 10) : undefined;
    return this.rentalService.returnRental(id, parsedCopyId);
  }
}
