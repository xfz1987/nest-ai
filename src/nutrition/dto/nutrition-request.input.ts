import { InputType, Field, Int, Float } from '@nestjs/graphql';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
@InputType()
export class NutritionRequestInput {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => String, { description: '性别：男或女' })
  gender: '男' | '女';

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return
  @Field(() => Int, { description: '年龄（1-120）' })
  age: number;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-return, @typescript-eslint/no-unsafe-call
  @Field(() => Float, { description: '身高（厘米，50-250）' })
  height: number;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-return
  @Field(() => Float, { description: '体重（公斤，10-300）' })
  weight: number;
}
