import {
    ForbiddenException,
    Injectable,
    UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { UserService } from '../user/user.service';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
    constructor(
        private readonly userService: UserService,
        private readonly jwtService: JwtService,
    ) {}

    async register(dto: CreateUserDto) {
        // Publiczna rejestracja zawsze tworzy konto klienta (CLIENT)
        const user = await this.userService.create({
            ...dto,
            role: Role.CLIENT,
        });

        const payload = { sub: user.id, email: user.email, role: user.role };
        return {
            user,
            accessToken: await this.jwtService.signAsync(payload),
        };
    }

    async login(dto: LoginDto) {
        const user = await this.userService.findByEmailWithPassword(dto.email);
        if (!user) {
            throw new UnauthorizedException('Nieprawidłowy e-mail lub hasło');
        }

        if (!user.isActive) {
            throw new ForbiddenException('Konto użytkownika zostało zablokowane');
        }

        const isPasswordValid = await bcrypt.compare(
            dto.password,
            user.passwordHash,
        );
        if (!isPasswordValid) {
            throw new UnauthorizedException('Nieprawidłowy e-mail lub hasło');
        }

        const payload = { sub: user.id, email: user.email, role: user.role };
        return {
            accessToken: await this.jwtService.signAsync(payload),
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                role: user.role,
            },
        };
    }
}