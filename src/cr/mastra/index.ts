import { Mastra } from '@mastra/core/mastra';
import { PinoLogger } from '@mastra/loggers';
import { CodeStyleAgent } from './agents/code-style-agent';
import { SecurityAgent } from './agents/security-agent';
import { SummaryAgent } from './agents/summary-agent';

// 注册 Mastra 实例
export const mastra = new Mastra({
  agents: {
    'Security Agent': SecurityAgent,
    'Code Style Agent': CodeStyleAgent,
    'Summary Agent': SummaryAgent,
  },
  logger: new PinoLogger({
    name: 'Mastra',
    level: 'info',
  }),
});
