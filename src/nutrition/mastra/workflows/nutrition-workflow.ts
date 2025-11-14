import { createStep, createWorkflow } from '@mastra/core/workflows';
import { z } from 'zod';
import { nutritionAgent } from '../agents/nutrition-agent';
import { suggestAgent } from '../agents/suggest-agent';

// ⚙️ 配置开关：控制健康分析方式
// true: 使用 nutrition-agent (AI 分析)
// false: 直接计算 (快速计算)
const USE_AGENT_FOR_ANALYSIS = process.env.USE_AGENT_FOR_ANALYSIS === 'true';

// Step 1A: 使用 Agent 进行健康分析
const healthAnalysisWithAgentStep = createStep({
  id: 'health-analysis-agent',
  inputSchema: z.object({
    gender: z.enum(['男', '女']),
    age: z.number(),
    height: z.number(),
    weight: z.number(),
  }),
  outputSchema: z.object({
    status: z.enum(['0', '1']),
    isFat: z.enum(['0', '1', '2', '3']),
    target: z.array(z.number()),
    suggestions: z.string(),
    basis: z.string(),
    userInfo: z.object({
      gender: z.enum(['男', '女']),
      age: z.number(),
      height: z.number(),
      weight: z.number(),
    }),
  }),
  execute: async ({ inputData }) => {
    const { gender, age, height, weight } = inputData;

    // 调用 nutrition-agent 进行 AI 分析
    const userInput = `我的信息：性别${gender}，年龄${age}岁，身高${height}cm，体重${weight}kg。请分析我的健康状态。

请严格按照以下 JSON 格式返回结果（不要添加其他文字）：
{
  "status": "0或1",
  "isFat": "0或1或2或3",
  "target": [最小体重, 最大体重],
  "suggestions": "健康建议",
  "basis": "评估依据"
}`;

    const result = await nutritionAgent.generate(userInput);

    // 解析 agent 返回的结果
    let healthData;
    try {
      const text = result.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        healthData = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('未找到 JSON 数据');
      }
    } catch (error) {
      console.error('解析健康分析结果失败:', error);
      throw new Error('健康分析数据格式错误');
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return {
      ...healthData,
      userInfo: { gender, age, height, weight },
    };
  },
});

// Step 1B: 直接计算进行健康分析（快速模式）
const healthAnalysisDirectStep = createStep({
  id: 'health-analysis-direct',
  inputSchema: z.object({
    gender: z.enum(['男', '女']),
    age: z.number(),
    height: z.number(),
    weight: z.number(),
  }),
  outputSchema: z.object({
    status: z.enum(['0', '1']),
    isFat: z.enum(['0', '1', '2', '3']),
    target: z.array(z.number()),
    suggestions: z.string(),
    basis: z.string(),
    userInfo: z.object({
      gender: z.enum(['男', '女']),
      age: z.number(),
      height: z.number(),
      weight: z.number(),
    }),
  }),
  // eslint-disable-next-line @typescript-eslint/require-await
  execute: async ({ inputData }) => {
    const { gender, age, height, weight } = inputData;

    // 直接计算进行健康分析
    // 计算 BMI
    const bmi = weight / Math.pow(height / 100, 2);

    // 基础健康区间
    let lower = 18.5;
    let upper = 24.9;

    // 性别修正
    if (gender === '男') {
      upper += 1;
    } else {
      lower -= 0.5;
    }

    // 年龄修正
    if (age >= 60) {
      upper += 1.5;
    }

    const minWeight = lower * Math.pow(height / 100, 2);
    const maxWeight = upper * Math.pow(height / 100, 2);

    // 体重分类
    let isFat: '0' | '1' | '2' | '3' = '0';
    if (bmi < lower) isFat = '1';
    else if (bmi > upper && bmi <= upper + 3) isFat = '2';
    else if (bmi > upper + 3) isFat = '3';

    const status: '0' | '1' = isFat === '0' ? '0' : '1';

    // 生成建议
    let suggestions = '';
    switch (isFat) {
      case '0':
        suggestions = '您的体重处于健康范围，请保持良好的生活习惯。';
        break;
      case '1':
        suggestions = '您的体重偏轻，建议增加营养摄入并适量锻炼。';
        break;
      case '2':
        suggestions = '您的体重略高，建议控制饮食并增加运动。';
        break;
      case '3':
        suggestions = '您的体重明显超重，建议寻求专业营养师或医生指导减重。';
        break;
    }

    // 评估依据
    const basis = `
    根据 WHO BMI 标准并结合性别与年龄修正：
    - 您的性别为 ${gender}，年龄 ${age} 岁；
    - 适宜 BMI 范围：${lower.toFixed(1)} ~ ${upper.toFixed(1)};
    - 您的实际 BMI：${bmi.toFixed(1)};
    - 对应健康体重区间：${minWeight.toFixed(1)}kg ~ ${maxWeight.toFixed(1)}kg。
    `.trim();

    const healthData = {
      status,
      isFat,
      target: [Number(minWeight.toFixed(1)), Number(maxWeight.toFixed(1))],
      suggestions,
      basis,
    };

    // 返回健康分析结果和用户信息
    return {
      ...healthData,
      userInfo: { gender, age, height, weight },
    };
  },
});

// Step 2: 使用 suggest-agent 生成饮食和运动建议
const generateSuggestionsStep = createStep({
  id: 'generate-suggestions',
  inputSchema: z.object({
    status: z.enum(['0', '1']),
    isFat: z.enum(['0', '1', '2', '3']),
    target: z.array(z.number()),
    suggestions: z.string(),
    basis: z.string(),
    userInfo: z.object({
      gender: z.enum(['男', '女']),
      age: z.number(),
      height: z.number(),
      weight: z.number(),
    }),
  }),
  outputSchema: z.object({
    breakfast: z.any(),
    lunch: z.any(),
    dinner: z.any(),
    exercise: z.any(),
    summary: z.string(),
  }),
  execute: async ({ inputData }) => {
    const { userInfo, ...healthData } = inputData;

    // 构建给 suggest-agent 的提示
    const userInput = `
用户信息：
- 性别：${userInfo.gender}
- 年龄：${userInfo.age}岁
- 身高：${userInfo.height}cm
- 体重：${userInfo.weight}kg

健康分析结果：
${JSON.stringify(healthData, null, 2)}

请根据以上信息，制定详细的一日三餐饮食计划和运动方案。`.trim();

    // 调用 suggest-agent
    const result = await suggestAgent.generate(userInput);

    // 解析 agent 返回的建议
    let suggestions;
    try {
      const text = result.text || '';
      const jsonMatch = text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        suggestions = JSON.parse(jsonMatch[0]);
      } else {
        throw new Error('未找到 JSON 数据');
      }
    } catch (error) {
      console.error('解析建议结果失败:', error);
      throw new Error('建议数据格式错误');
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return suggestions;
  },
});

// Step 3: 生成最终健康报告
const generateReportStep = createStep({
  id: 'generate-report',
  inputSchema: z.object({
    breakfast: z.any(),
    lunch: z.any(),
    dinner: z.any(),
    exercise: z.any(),
    summary: z.string(),
  }),
  outputSchema: z.object({
    userInfo: z.object({
      gender: z.enum(['男', '女']),
      age: z.number(),
      height: z.number(),
      weight: z.number(),
    }),
    healthAnalysis: z.object({
      status: z.enum(['0', '1']),
      isFat: z.enum(['0', '1', '2', '3']),
      target: z.array(z.number()),
      suggestions: z.string(),
      basis: z.string(),
    }),
    dietPlan: z.object({
      breakfast: z.any(),
      lunch: z.any(),
      dinner: z.any(),
    }),
    exercisePlan: z.any(),
    summary: z.string(),
    generatedAt: z.string(),
    analysisMode: z.string(),
  }),
  // eslint-disable-next-line @typescript-eslint/require-await, @typescript-eslint/unbound-method
  execute: async ({ inputData, getStepResult }) => {
    // 根据模式获取对应步骤的结果
    const healthAnalysisResult = USE_AGENT_FOR_ANALYSIS
      ? getStepResult(healthAnalysisWithAgentStep)
      : getStepResult(healthAnalysisDirectStep);

    if (!healthAnalysisResult) {
      throw new Error('健康分析步骤失败');
    }

    const { userInfo, ...healthData } = healthAnalysisResult;

    // 组装完整的健康报告
    const report = {
      userInfo,
      healthAnalysis: healthData,
      dietPlan: {
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        breakfast: inputData.breakfast,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        lunch: inputData.lunch,
        // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
        dinner: inputData.dinner,
      },
      // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
      exercisePlan: inputData.exercise,
      summary: inputData.summary,
      generatedAt: new Date().toISOString(),
      analysisMode: USE_AGENT_FOR_ANALYSIS ? 'AI Agent 分析' : '快速计算',
    };

    return report;
  },
});

// 创建完整的 workflow
export const nutritionWorkflow = createWorkflow({
  id: 'nutrition-workflow',
  description: '完整的健康分析与建议工作流（支持 AI/快速 双模式）',
  inputSchema: z.object({
    gender: z.enum(['男', '女']).describe('性别'),
    age: z.number().min(1).max(120).describe('年龄（岁）'),
    height: z.number().min(50).max(250).describe('身高（厘米）'),
    weight: z.number().min(10).max(300).describe('体重（公斤）'),
  }),
  outputSchema: z.object({
    userInfo: z.object({
      gender: z.enum(['男', '女']),
      age: z.number(),
      height: z.number(),
      weight: z.number(),
    }),
    healthAnalysis: z.object({
      status: z.enum(['0', '1']),
      isFat: z.enum(['0', '1', '2', '3']),
      target: z.array(z.number()),
      suggestions: z.string(),
      basis: z.string(),
    }),
    dietPlan: z.object({
      breakfast: z.any(),
      lunch: z.any(),
      dinner: z.any(),
    }),
    exercisePlan: z.any(),
    summary: z.string(),
    generatedAt: z.string(),
    analysisMode: z.string(),
  }),
})
  // 根据配置选择不同的健康分析步骤
  .then(
    USE_AGENT_FOR_ANALYSIS
      ? healthAnalysisWithAgentStep
      : healthAnalysisDirectStep,
  )
  .then(generateSuggestionsStep)
  .then(generateReportStep);

nutritionWorkflow.commit();

// 导出配置状态供外部使用
export { USE_AGENT_FOR_ANALYSIS };
