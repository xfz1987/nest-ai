import { ObjectType, Field } from '@nestjs/graphql';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
@ObjectType()
export class NutritionResponse {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => Boolean, { description: '请求是否成功' })
  success: boolean;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => String, {
    nullable: true,
    description: '返回数据（JSON 字符串）',
  })
  data?: string;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => String, { nullable: true, description: '错误信息' })
  error?: string;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => String, { nullable: true, description: '详细消息' })
  message?: string;
}
