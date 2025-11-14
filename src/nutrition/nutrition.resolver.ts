import { Resolver, Mutation, Args } from '@nestjs/graphql';
import { NutritionService } from './nutrition.service';
import { NutritionRequestInput } from './dto/nutrition-request.input';
import { NutritionResponse } from './dto/nutrition-response.dto';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
@Resolver()
export class NutritionResolver {
  constructor(private readonly nutritionService: NutritionService) {}

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Mutation(() => NutritionResponse, {
    description: '营养分析：根据用户的性别、年龄、身高、体重进行营养分析',
  })
  async analyzeNutrition(
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    @Args('input') input: NutritionRequestInput,
  ): Promise<NutritionResponse> {
    return this.nutritionService.analyze(input);
  }
}
