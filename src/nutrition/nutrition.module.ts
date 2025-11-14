import { Module } from '@nestjs/common';
import { NutritionService } from './nutrition.service';
import { NutritionResolver } from './nutrition.resolver';

@Module({
  providers: [NutritionResolver, NutritionService],
  exports: [NutritionService],
})
export class NutritionModule {}
