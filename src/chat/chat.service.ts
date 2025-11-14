import { Injectable, Logger } from '@nestjs/common';
import OpenAI from 'openai';
import { ConfigService } from '@nestjs/config';
import { ChatResponse } from './dto/chat-response.dto';

@Injectable()
export class ChatService {
  private readonly logger = new Logger(ChatService.name);
  private openai: OpenAI;

  constructor(private configService: ConfigService) {
    // 从环境变量读取 API Key
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      throw new Error('OPENAI_API_KEY is not set in environment variables');
    }

    this.openai = new OpenAI({
      apiKey,
    });
  }

  async chat(message: string): Promise<ChatResponse> {
    try {
      this.logger.log('Calling OpenAI API...');

      // 调用 OpenAI API (使用 gpt-4o-mini - 最便宜的模型)
      const completion = await this.openai.chat.completions.create({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'user',
            content: message,
          },
        ],
      });

      const responseMessage =
        completion.choices[0]?.message?.content || 'No response';
      this.logger.log('OpenAI response received');

      return {
        message: responseMessage,
        timestamp: new Date().toISOString(),
      };
    } catch (error: any) {
      this.logger.error('OpenAI API Error:', error);
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const errorMessage = error.message;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const errorStatus = error.status;
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-member-access
      const errorType = error.type;
      this.logger.error('Error details:', {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        message: errorMessage,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        status: errorStatus,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        type: errorType,
      });
      throw new Error(
        `Failed to get response from AI: ${errorMessage || 'Unknown error'}`,
      );
    }
  }
}
