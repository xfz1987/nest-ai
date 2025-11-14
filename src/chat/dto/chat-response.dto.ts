import { ObjectType, Field } from '@nestjs/graphql';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
@ObjectType()
export class ChatResponse {
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => String)
  message: string;

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Field(() => String)
  timestamp: string;
}
