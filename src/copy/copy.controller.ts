import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';import { CopyService } from './copy.service';
import { CreateCopyDto } from './dto/create-copy.dto';
import { UpdateCopyDto } from './dto/update-copy.dto';

@ApiTags('Copies')
@Controller('copies')
export class CopyController {
  constructor(private readonly copyService: CopyService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Dodawanie nowego fizycznego egzemplarza do magazynu',
  })
  @ApiResponse({ status: 201, description: 'Egzemplarz został utworzony' })
  @ApiResponse({ status: 404, description: 'Wydanie (releaseId) nie istnieje' })
  @ApiResponse({
    status: 409,
    description: 'Kod kreskowy już istnieje w bazie',
  })
  create(@Body() dto: CreateCopyDto) {
    return this.copyService.create(dto);
  }

  @Get()
  @ApiOperation({
    summary: 'Pobieranie listy wszystkich egzemplarzy w magazynie',
  })
  findAll() {
    return this.copyService.findAll();
  }

  @Get('barcode/:barcode')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Wyszukiwanie egzemplarza po kodzie kreskowym (skaner)',
  })
  @ApiResponse({
    status: 404,
    description: 'Egzemplarz o podanym kodzie nie istnieje',
  })
  findByBarcode(@Param('barcode') barcode: string) {
    return this.copyService.findByBarcode(barcode);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Pobieranie szczegółów egzemplarza po ID' })
  @ApiResponse({ status: 404, description: 'Egzemplarz nie istnieje' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.copyService.findOne(id);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.EMPLOYEE, Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Aktualizacja danych, statusu lub stanu zużycia egzemplarza',
  })
  @ApiResponse({ status: 404, description: 'Egzemplarz nie istnieje' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCopyDto) {
    return this.copyService.update(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.ADMIN)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Usuwanie egzemplarza z magazynu' })
  @ApiResponse({ status: 404, description: 'Egzemplarz nie istnieje' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.copyService.remove(id);
  }
}
