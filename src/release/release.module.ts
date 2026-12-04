import { Module } from '@nestjs/common';
import { ReleaseService } from './release.service';
import { ReleaseController } from './release.controller';

@Module({
  providers: [ReleaseService],
  controllers: [ReleaseController]
})
export class ReleaseModule {}
