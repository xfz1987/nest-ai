import { Resolver, Query, Mutation, Args } from '@nestjs/graphql';
import { ChatService } from './chat.service';
import { ChatResponse } from './dto/chat-response.dto';

// eslint-disable-next-line @typescript-eslint/no-unsafe-call
@Resolver()
export class ChatResolver {
  constructor(private readonly chatService: ChatService) {}

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Query(() => String, { description: 'Hello world query' })
  hello(): string {
    return 'Hello from NestJS GraphQL!';
  }

  // eslint-disable-next-line @typescript-eslint/no-unsafe-call
  @Mutation(() => ChatResponse, { description: 'Send a message to AI chatbot' })
  async chat(
    // eslint-disable-next-line @typescript-eslint/no-unsafe-call
    @Args('message') message: string,
  ): Promise<ChatResponse> {
    return this.chatService.chat(message);
  }
}
