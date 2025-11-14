import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ChatResponse } from './dto/chat-response.dto';

// 定义请求 DTO
export class ChatRequestDto {
  message: string;
}

@Controller({
  path: 'chat',
  version: '1',
})
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  async sendMessage(@Body() body: ChatRequestDto): Promise<ChatResponse> {
    return this.chatService.chat(body.message);
  }
}
