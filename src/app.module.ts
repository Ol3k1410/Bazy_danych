import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DatabaseModule } from './database/database.module';
import { ArtistModule } from './artist/artist.module';
import { GenreModule } from './genre/genre.module';
import { CopyModule } from './copy/copy.module';
import { RentalModule } from './rental/rental.module';
import { UserModule } from './user/user.module';
import { AuthModule } from './auth/auth.module';
import { ReleaseModule } from './release/release.module';

@Module({
  imports: [
    DatabaseModule,
    ArtistModule,
    GenreModule,
    CopyModule,
    RentalModule,
    UserModule,
    AuthModule,
    ReleaseModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
