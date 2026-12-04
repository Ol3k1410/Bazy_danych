import {
    Body,
    Controller,
    Delete,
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
    ApiTags,
} from '@nestjs/swagger';
import { Format, Role } from '@prisma/client';
import { Roles } from '../auth/decorators/roles.decorator';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { CreateReleaseDto } from './dto/create-release.dto';
import { UpdateReleaseDto } from './dto/update-release.dto';
import { ReleaseService } from './release.service';

@ApiTags('Releases')
@Controller('releases')
export class ReleaseController {
    constructor(private readonly releaseService: ReleaseService) {}

    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiBearerAuth()
    @ApiOperation({
        summary: 'Dodanie nowego wydania wraz z artystami, gatunkami i tracklistą',
    })
    @ApiResponse({ status: 201, description: 'Wydanie zostało utworzone' })
    @ApiResponse({
        status: 404,
        description: 'Podany artysta lub gatunek nie istnieje',
    })
    create(@Body() dto: CreateReleaseDto) {
        return this.releaseService.create(dto);
    }

    @Get()
    @ApiOperation({
        summary:
            'Przeglądanie katalogu wydań z filtrowaniem (tytuł, gatunek, artysta, format)',
    })
    @ApiQuery({ name: 'search', required: false, type: String })
    @ApiQuery({ name: 'genreId', required: false, type: Number })
    @ApiQuery({ name: 'artistId', required: false, type: Number })
    @ApiQuery({ name: 'format', required: false, enum: Format })
    findAll(
        @Query('search') search?: string,
        @Query('genreId') genreId?: string,
        @Query('artistId') artistId?: string,
        @Query('format') format?: Format,
    ) {
        return this.releaseService.findAll({
            search,
            genreId: genreId ? parseInt(genreId, 10) : undefined,
            artistId: artistId ? parseInt(artistId, 10) : undefined,
            format,
        });
    }

    @Get('reports/top-artists')
    @ApiOperation({
        summary:
            'Raport SQL: najpopularniejsi artyści wg liczby wypożyczeń (GROUP BY + HAVING)',
    })
    @ApiQuery({
        name: 'minRentals',
        required: false,
        type: Number,
        description: 'Minimalna liczba wypożyczeń (domyślnie 1)',
    })
    getTopArtists(@Query('minRentals') minRentals?: string) {
        const parsedMin = minRentals ? parseInt(minRentals, 10) : 1;
        return this.releaseService.getTopArtists(parsedMin);
    }

    @Get(':id')
    @ApiOperation({
        summary: 'Szczegóły wydania wraz z utworami i dostępnymi egzemplarzami',
    })
    @ApiResponse({ status: 404, description: 'Wydanie nie istnieje' })
    findOne(@Param('id', ParseIntPipe) id: number) {
        return this.releaseService.findOne(id);
    }

    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Aktualizacja podstawowych danych wydania' })
    update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateReleaseDto) {
        return this.releaseService.update(id, dto);
    }

    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(Role.ADMIN)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Usunięcie wydania z katalogu' })
    remove(@Param('id', ParseIntPipe) id: number) {
        return this.releaseService.remove(id);
    }
}