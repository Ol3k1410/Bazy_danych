import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Format, Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { CreateReleaseDto } from './dto/create-release.dto';
import { UpdateReleaseDto } from './dto/update-release.dto';

export interface ReleaseFilters {
    search?: string;
    genreId?: number;
    artistId?: number;
    format?: Format;
}

@Injectable()
export class ReleaseService {
    constructor(private readonly prisma: DatabaseService) {}

    async create(dto: CreateReleaseDto) {
        try {
            return await this.prisma.release.create({
                data: {
                    title: dto.title,
                    releaseType: dto.releaseType,
                    releaseYear: dto.releaseYear,
                    label: dto.label,
                    artists: {
                        create: dto.artists.map((a) => ({
                            artistId: a.artistId,
                            role: a.role ?? 'MAIN',
                        })),
                    },
                    genres: {
                        create: dto.genreIds.map((genreId) => ({
                            genreId,
                        })),
                    },
                    tracks: dto.tracks
                        ? {
                            create: dto.tracks.map((t) => ({
                                title: t.title,
                                trackNumber: t.trackNumber,
                                durationSeconds: t.durationSeconds,
                            })),
                        }
                        : undefined,
                },
                include: {
                    artists: { include: { artist: true } },
                    genres: { include: { genre: true } },
                    tracks: { orderBy: { trackNumber: 'asc' } },
                    copies: true,
                },
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2003'
            ) {
                throw new NotFoundException(
                    'Jeden z podanych artystów (artistId) lub gatunków (genreId) nie istnieje w bazie',
                );
            }
            throw error;
        }
    }

    async findAll(filters: ReleaseFilters) {
        const { search, genreId, artistId, format } = filters;

        return this.prisma.release.findMany({
            where: {
                AND: [
                    search
                        ? {
                            title: {
                                contains: search,
                                mode: 'insensitive',
                            },
                        }
                        : {},
                    genreId
                        ? {
                            genres: {
                                some: { genreId },
                            },
                        }
                        : {},
                    artistId
                        ? {
                            artists: {
                                some: { artistId },
                            },
                        }
                        : {},
                    format
                        ? {
                            copies: {
                                some: { format },
                            },
                        }
                        : {},
                ],
            },
            include: {
                artists: { include: { artist: true } },
                genres: { include: { genre: true } },
                copies: {
                    select: {
                        id: true,
                        barcode: true,
                        format: true,
                        status: true,
                        condition: true,
                    },
                },
            },
            orderBy: { releaseYear: 'desc' },
        });
    }

    async findOne(id: number) {
        const release = await this.prisma.release.findUnique({
            where: { id },
            include: {
                artists: { include: { artist: true } },
                genres: { include: { genre: true } },
                tracks: { orderBy: { trackNumber: 'asc' } },
                copies: true,
            },
        });

        if (!release) {
            throw new NotFoundException(`Wydanie o ID ${id} nie zostało znalezione`);
        }

        return release;
    }

    async update(id: number, dto: UpdateReleaseDto) {
        await this.findOne(id);

        return this.prisma.release.update({
            where: { id },
            data: dto,
            include: {
                artists: { include: { artist: true } },
                genres: { include: { genre: true } },
                tracks: { orderBy: { trackNumber: 'asc' } },
            },
        });
    }

    async remove(id: number) {
        await this.findOne(id);

        try {
            return await this.prisma.release.delete({
                where: { id },
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2003'
            ) {
                throw new ConflictException(
                    'Nie można usunąć wydania, ponieważ jego egzemplarze posiadają historię wypożyczeń',
                );
            }
            throw error;
        }
    }

    // Raport SQL nr 1 (Zapytanie 3 z Etapu 2): Najpopularniejsi wykonawcy (GROUP BY + HAVING)
    async getTopArtists(minRentals = 1) {
        return this.prisma.$queryRaw`
      SELECT
        a.id AS artist_id,
        a.name AS artist_name,
        COUNT(DISTINCT rel.id)::int AS releases_count,
        COUNT(ri.id)::int AS total_rentals_count
      FROM "Artists" a
      JOIN "Release_Artists" ra ON a.id = ra.artist_id
      JOIN "Releases" rel ON ra.release_id = rel.id
      JOIN "Copies" c ON rel.id = c.release_id
      JOIN "Rental_Items" ri ON c.id = ri.copy_id
      GROUP BY a.id, a.name
      HAVING COUNT(ri.id) >= ${minRentals}
      ORDER BY total_rentals_count DESC, artist_name ASC;
    `;
    }
}