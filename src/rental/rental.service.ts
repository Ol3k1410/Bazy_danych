import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { CopyStatus, Prisma, RentalStatus } from '@prisma/client';
import { DatabaseService } from '../database/database.service';
import { CreateRentalDto } from './dto/create-rental.dto';

@Injectable()
export class RentalService {
  constructor(private readonly prisma: DatabaseService) {}

  // Transakcja 1: Rejestracja nowego wypożyczenia (atomowa)
  async create(dto: CreateRentalDto) {
    const dueDate = dto.dueDate
      ? new Date(dto.dueDate)
      : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000); // domyślnie +14 dni

    return this.prisma.$transaction(async (tx) => {
      // 1. Sprawdzenie czy klient i pracownik istnieją
      const [client, employee] = await Promise.all([
        tx.user.findUnique({ where: { id: dto.clientId } }),
        tx.user.findUnique({ where: { id: dto.employeeId } }),
      ]);

      if (!client) {
        throw new NotFoundException(`Klient o ID ${dto.clientId} nie istnieje`);
      }
      if (!employee) {
        throw new NotFoundException(
          `Pracownik o ID ${dto.employeeId} nie istnieje`,
        );
      }

      // 2. Pobranie egzemplarzy i weryfikacja dostępności
      const copies = await tx.copy.findMany({
        where: { id: { in: dto.copyIds } },
      });

      if (copies.length !== dto.copyIds.length) {
        throw new NotFoundException(
          'Jeden lub więcej podanych egzemplarzy nie istnieje',
        );
      }

      const unavailable = copies.filter(
        (c) => c.status !== CopyStatus.AVAILABLE,
      );
      if (unavailable.length > 0) {
        const ids = unavailable.map((c) => c.id).join(', ');
        throw new ConflictException(
          `Egzemplarze o ID [${ids}] nie są obecnie dostępne do wypożyczenia`,
        );
      }

      // 3. Utworzenie nagłówka wypożyczenia (Rentals) oraz pozycji (Rental_Items)
      const rental = await tx.rental.create({
        data: {
          clientId: dto.clientId,
          employeeId: dto.employeeId,
          dueDate,
          status: RentalStatus.ACTIVE,
          items: {
            create: dto.copyIds.map((copyId) => ({
              copyId,
              fineAmount: new Prisma.Decimal(0),
            })),
          },
        },
        include: {
          client: {
            select: { id: true, firstName: true, lastName: true, email: true },
          },
          employee: { select: { id: true, firstName: true, lastName: true } },
          items: {
            include: {
              copy: { include: { release: true } },
            },
          },
        },
      });

      // 4. Zmiana statusu wszystkich wypożyczonych płyt na RENTED
      await tx.copy.updateMany({
        where: { id: { in: dto.copyIds } },
        data: { status: CopyStatus.RENTED },
      });

      return rental;
    });
  }

  async findAll() {
    return this.prisma.rental.findMany({
      include: {
        client: {
          select: { id: true, firstName: true, lastName: true, email: true },
        },
        employee: { select: { id: true, firstName: true, lastName: true } },
        items: {
          include: {
            copy: { include: { release: true } },
          },
        },
      },
      orderBy: { id: 'desc' },
    });
  }

  // Rejestracja zwrotu płyty (lub wszystkich płyt z wypożyczenia) + wyliczenie kary
  async returnRental(rentalId: number, copyId?: number) {
    return this.prisma.$transaction(async (tx) => {
      const rental = await tx.rental.findUnique({
        where: { id: rentalId },
        include: { items: true },
      });

      if (!rental) {
        throw new NotFoundException(
          `Wypożyczenie o ID ${rentalId} nie istnieje`,
        );
      }

      // Wybieramy pozycje do zwrotu (konkretną płytę albo wszystkie jeszcze niezwrócone)
      const itemsToReturn = rental.items.filter(
        (item) =>
          item.returnDate === null &&
          (copyId === undefined || item.copyId === copyId),
      );

      if (itemsToReturn.length === 0) {
        throw new BadRequestException(
          'Brak aktywnych pozycji do zwrotu w ramach tego wypożyczenia',
        );
      }

      const now = new Date();
      const msPerDay = 1000 * 60 * 60 * 24;
      const daysOverdue = Math.max(
        0,
        Math.floor((now.getTime() - rental.dueDate.getTime()) / msPerDay),
      );
      const calculatedFine = new Prisma.Decimal((daysOverdue * 2.0).toFixed(2));

      // Aktualizacja pozycji w Rental_Items oraz przywrócenie statusu AVAILABLE w Copies
      for (const item of itemsToReturn) {
        await tx.rentalItem.update({
          where: { id: item.id },
          data: {
            returnDate: now,
            fineAmount: calculatedFine,
          },
        });

        await tx.copy.update({
          where: { id: item.copyId },
          data: { status: CopyStatus.AVAILABLE },
        });
      }

      // Sprawdzenie, czy wszystkie płyty z tego wypożyczenia zostały już zwrócone
      const remainingUnreturned = await tx.rentalItem.count({
        where: {
          rentalId,
          returnDate: null,
        },
      });

      const updatedRental = await tx.rental.update({
        where: { id: rentalId },
        data: {
          status:
            remainingUnreturned === 0 ? RentalStatus.RETURNED : rental.status,
        },
        include: {
          items: {
            include: { copy: { include: { release: true } } },
          },
        },
      });

      return {
        message: 'Zwrot został pomyślnie zarejestrowany',
        daysOverdue,
        finePerCopy: Number(calculatedFine),
        rental: updatedRental,
      };
    });
  }

  // Raport SQL nr 2 (Zapytanie 2 z Etapu 2): Przetrzymane wypożyczenia z naliczeniem kary
  async getOverdue() {
    return this.prisma.$queryRaw`
      SELECT
        r.id AS rental_id,
        u.first_name || ' ' || u.last_name AS client_name,
        u.email,
        rel.title AS release_title,
        c.barcode,
        r.due_date,
        GREATEST(0, (CURRENT_DATE - r.due_date::date))::int AS days_overdue,
        (GREATEST(0, (CURRENT_DATE - r.due_date::date)) * 2.00)::numeric(8,2) AS calculated_fine
      FROM "Rentals" r
      JOIN "Users" u ON r.client_id = u.id
      JOIN "Rental_Items" ri ON r.id = ri.rental_id
      JOIN "Copies" c ON ri.copy_id = c.id
      JOIN "Releases" rel ON c.release_id = rel.id
      WHERE r.status IN ('ACTIVE', 'OVERDUE')
        AND r.due_date < CURRENT_TIMESTAMP
        AND ri.return_date IS NULL
      ORDER BY days_overdue DESC;
    `;
  }

  // Raport SQL (Widok z Etapu 2): Podsumowanie aktywności klientów
  async getClientStats() {
    return this.prisma.$queryRaw`
      SELECT
        u.id AS client_id,
        u.first_name,
        u.last_name,
        u.email,
        COUNT(DISTINCT r.id)::int AS total_rentals_count,
        COALESCE(SUM(ri.fine_amount), 0)::numeric(8,2) AS total_fines_paid
      FROM "Users" u
      LEFT JOIN "Rentals" r ON u.id = r.client_id
      LEFT JOIN "Rental_Items" ri ON r.id = ri.rental_id
      WHERE u.role = 'CLIENT'
      GROUP BY u.id, u.first_name, u.last_name, u.email
      ORDER BY total_rentals_count DESC;
    `;
  }
}
