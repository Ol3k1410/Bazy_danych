import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserService } from '../../user/user.service';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(private readonly userService: UserService) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: process.env.JWT_SECRET || 'super_secret_music_rental_jwt_key',
        });
    }

    async validate(payload: { sub: number; email: string; role: string }) {
        const user = await this.userService.findOne(payload.sub);
        if (!user || !user.isActive) {
            throw new UnauthorizedException('Konto nieaktywne lub nie istnieje');
        }
        return user;
    }
}