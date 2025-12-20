import { Module } from '@nestjs/common';
import { CrController } from './cr.controller';
import { CrService } from './cr.service';

@Module({
  controllers: [CrController],
  providers: [CrService],
  exports: [CrService],
})
export class CrModule {}
