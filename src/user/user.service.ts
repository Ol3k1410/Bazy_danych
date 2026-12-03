import {
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { DatabaseService } from '../database/database.service';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

const userSelect = {
    id: true,
    email: true,
    firstName: true,
    lastName: true,
    phoneNumber: true,
    role: true,
    isActive: true,
    createdAt: true,
    updatedAt: true,
};

@Injectable()
export class UserService {
    constructor(private readonly prisma: DatabaseService) {}

    async create(dto: CreateUserDto) {
        const passwordHash = await bcrypt.hash(dto.password, 10);

        try {
            return await this.prisma.user.create({
                data: {
                    email: dto.email,
                    passwordHash,
                    firstName: dto.firstName,
                    lastName: dto.lastName,
                    phoneNumber: dto.phoneNumber,
                    role: dto.role,
                },
                select: userSelect,
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Użytkownik z tym adresem e-mail już istnieje');
            }
            throw error;
        }
    }

    async findAll() {
        return this.prisma.user.findMany({
            select: userSelect,
            orderBy: { id: 'asc' },
        });
    }

    async findOne(id: number) {
        const user = await this.prisma.user.findUnique({
            where: { id },
            select: userSelect,
        });

        if (!user) {
            throw new NotFoundException(`Użytkownik o ID ${id} nie został znaleziony`);
        }

        return user;
    }

    async findByEmailWithPassword(email: string) {
        return this.prisma.user.findUnique({
            where: { email },
        });
    }

    async update(id: number, dto: UpdateUserDto) {
        await this.findOne(id);

        try {
            return await this.prisma.user.update({
                where: { id },
                data: dto,
                select: userSelect,
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2002'
            ) {
                throw new ConflictException('Użytkownik z tym adresem e-mail już istnieje');
            }
            throw error;
        }
    }

    async remove(id: number) {
        await this.findOne(id);

        try {
            return await this.prisma.user.delete({
                where: { id },
                select: userSelect,
            });
        } catch (error) {
            if (
                error instanceof Prisma.PrismaClientKnownRequestError &&
                error.code === 'P2003'
            ) {
                throw new ConflictException(
                    'Nie można usunąć użytkownika, ponieważ posiada powiązane wypożyczenia',
                );
            }
            throw error;
        }
    }
}