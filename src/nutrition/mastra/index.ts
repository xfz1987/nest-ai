import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { nutritionAgent } from './agents/nutrition-agent';
import { suggestAgent } from './agents/suggest-agent';
import { nutritionWorkflow } from './workflows/nutrition-workflow';

// 注册 Mastra 实例
export const mastra = new Mastra({
  workflows: { nutritionWorkflow },
  agents: { nutritionAgent, suggestAgent },
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
