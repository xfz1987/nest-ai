import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NutritionRequestInput } from './dto/nutrition-request.input';
import { NutritionResponse } from './dto/nutrition-response.dto';
import { mastra } from './mastra';

@Injectable()
export class NutritionService {
  private readonly logger = new Logger(NutritionService.name);

  constructor(private configService: ConfigService) {
    // 确保环境变量已设置
    const apiKey = this.configService.get<string>('OPENAI_API_KEY');
    if (!apiKey) {
      this.logger.warn(
        'OPENAI_API_KEY is not set in environment variables. Workflow may fail.',
      );
    } else {
      // 将环境变量设置到 process.env，供 Mastra workflow 使用
      process.env.OPENAI_API_KEY = apiKey;
    }

    // 设置 USE_AGENT_FOR_ANALYSIS（如果存在）
    const useAgent = this.configService.get<string>('USE_AGENT_FOR_ANALYSIS');
    if (useAgent !== undefined) {
      process.env.USE_AGENT_FOR_ANALYSIS = useAgent;
    }
  }

  async analyze(input: NutritionRequestInput): Promise<NutritionResponse> {
    try {
      // 验证输入
      this.validateInput(input);

      this.logger.log(
        `Starting nutrition analysis for user: ${JSON.stringify(input)}`,
      );

      // 获取 workflow
      const workflow = mastra.getWorkflow('nutritionWorkflow');
      if (!workflow) {
        throw new InternalServerErrorException('Nutrition workflow not found');
      }

      // 创建并启动 workflow run
      const run = await workflow.createRunAsync();
      const result = await run.start({
        inputData: {
          gender: input.gender,
          age: input.age,
          height: input.height,
          weight: input.weight,
        },
      });

      // 处理结果
      if (result.status === 'success') {
        this.logger.log('Nutrition analysis completed successfully');
        return {
          success: true,
          data: JSON.stringify(result.result),
        };
      } else if (result.status === 'failed') {
        this.logger.error(`Workflow failed: ${result.error?.message}`);
        return {
          success: false,
          error: 'Workflow Error',
          message: result.error?.message || 'Workflow execution failed',
        };
      } else {
        this.logger.error('Workflow was suspended');
        return {
          success: false,
          error: 'Workflow Suspended',
          message: 'Workflow execution was suspended',
        };
      }
    } catch (error) {
      this.logger.error(`Error during nutrition analysis: ${error}`);
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new InternalServerErrorException(
        error instanceof Error ? error.message : 'Unknown error occurred',
      );
    }
  }

  /**
   * 验证输入数据
   */
  private validateInput(input: NutritionRequestInput): void {
    if (!input) {
      throw new BadRequestException('请提供请求体');
    }

    if (!input.gender || !['男', '女'].includes(input.gender)) {
      throw new BadRequestException('性别必须是"男"或"女"');
    }

    if (typeof input.age !== 'number' || input.age < 1 || input.age > 120) {
      throw new BadRequestException('年龄必须是 1-120 之间的数字');
    }

    if (
      typeof input.height !== 'number' ||
      input.height < 50 ||
      input.height > 250
    ) {
      throw new BadRequestException('身高必须是 50-250 之间的数字（厘米）');
    }

    if (
      typeof input.weight !== 'number' ||
      input.weight < 10 ||
      input.weight > 300
    ) {
      throw new BadRequestException('体重必须是 10-300 之间的数字（公斤）');
    }
  }
}
