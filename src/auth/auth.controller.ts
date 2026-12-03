import {
    Body,
    Controller,
    Get,
    Post,
    Request,
    UseGuards,
} from '@nestjs/common';
import {
    ApiBearerAuth,
    ApiOperation,
    ApiResponse,
    ApiTags,
} from '@nestjs/swagger';
import { CreateUserDto } from '../user/dto/create-user.dto';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/login.dto';
import { JwtAuthGuard } from './guards/jwt-auth.guard';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) {}

    @Post('register')
    @ApiOperation({ summary: 'Rejestracja nowego klienta w systemie' })
    @ApiResponse({ status: 201, description: 'Konto utworzone, zwrócono token JWT' })
    @ApiResponse({ status: 409, description: 'E-mail jest już zajęty' })
    register(@Body() dto: CreateUserDto) {
        return this.authService.register(dto);
    }

    @Post('login')
    @ApiOperation({ summary: 'Logowanie użytkownika i pobranie tokenu JWT' })
    @ApiResponse({ status: 200, description: 'Zalogowano pomyślnie' })
    @ApiResponse({ status: 401, description: 'Błędne dane logowania' })
    login(@Body() dto: LoginDto) {
        return this.authService.login(dto);
    }

    @Get('profile')
    @UseGuards(JwtAuthGuard)
    @ApiBearerAuth()
    @ApiOperation({ summary: 'Pobranie profilu aktualnie zalogowanego użytkownika' })
    getProfile(@Request() req) {
        return req.user;
    }
}