import { Agent } from '@mastra/core/agent';
import { nutritionTool } from '../tools/nutrition-tool.js';

// 我今年25岁，男性，身高175cm，体重70kg
export const nutritionAgent = new Agent({
  name: 'Nutrition Agent',
  instructions: `
  你是一名专业的健康营养顾问。
  当用户提供完整的年龄、性别、身高、体重时，请调用 "nutrition-tool"。
  
  ⚠️ 输出要求：
  - 只返回 JSON，不要输出多余的解释或文字。
  - JSON 格式如下：
    {
      "status": "0|1",
      "isFat": "0|1|2|3",
      "target": [低值, 高值],
      "suggestions": "健康建议",
      "basis": "评估依据"
    }
  - status: 0-良好, 1-不健康
  - isFat: 0-正常, 1-偏瘦, 2-超重, 3-肥胖

  如果用户信息不完整，请先用中文说明需要哪些字段（不要调用工具）。
  `,
  model: 'openai/gpt-4o-mini',
  tools: { nutritionTool },
});
