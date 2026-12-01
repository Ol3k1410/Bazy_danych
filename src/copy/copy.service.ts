import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { CreateCopyDto } from './dto/create-copy.dto';
import { UpdateCopyDto } from './dto/update-copy.dto';

@Injectable()
export class CopyService {
  constructor(private readonly prisma: DatabaseService) {}

  async create(dto: CreateCopyDto) {
    try {
      return await this.prisma.copy.create({
        data: dto,
        include: {
          release: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            `Egzemplarz z kodem kreskowym ${dto.barcode} już istnieje`,
          );
        }
        if (error.code === 'P2003') {
          throw new NotFoundException(
            `Wydanie o ID ${dto.releaseId} nie istnieje`,
          );
        }
      }
      throw error;
    }
  }

  async findAll() {
    return this.prisma.copy.findMany({
      include: {
        release: {
          include: {
            artists: {
              include: {
                artist: true,
              },
            },
          },
        },
      },
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const copy = await this.prisma.copy.findUnique({
      where: { id },
      include: {
        release: {
          include: {
            artists: {
              include: {
                artist: true,
              },
            },
          },
        },
      },
    });

    if (!copy) {
      throw new NotFoundException(
        `Egzemplarz o ID ${id} nie został znaleziony`,
      );
    }

    return copy;
  }

  async findByBarcode(barcode: string) {
    const copy = await this.prisma.copy.findUnique({
      where: { barcode },
      include: {
        release: {
          include: {
            artists: {
              include: {
                artist: true,
              },
            },
          },
        },
      },
    });

    if (!copy) {
      throw new NotFoundException(
        `Egzemplarz o kodzie kreskowym ${barcode} nie został znaleziony`,
      );
    }

    return copy;
  }

  async update(id: number, dto: UpdateCopyDto) {
    await this.findOne(id);

    try {
      return await this.prisma.copy.update({
        where: { id },
        data: dto,
        include: {
          release: true,
        },
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictException(
            `Egzemplarz z kodem kreskowym ${dto.barcode} już istnieje`,
          );
        }
        if (error.code === 'P2003') {
          throw new NotFoundException(
            `Wydanie o ID ${dto.releaseId} nie istnieje`,
          );
        }
      }
      throw error;
    }
  }

  async remove(id: number) {
    await this.findOne(id);

    try {
      return await this.prisma.copy.delete({
        where: { id },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2003'
      ) {
        throw new ConflictException(
          'Nie można usunąć egzemplarza, ponieważ posiada historię wypożyczeń',
        );
      }
      throw error;
    }
  }
}
