// 不用了，再workflow里面使用就行了
// 之前在nutrition-agent copy中使用
import { createTool } from '@mastra/core';
import { z } from 'zod';

export const nutritionTool = createTool({
  id: 'nutrition-tool',
  description: '根据用户的年龄、性别、身高、体重生成健康分析报告',
  // ✅ 输入定义（zod 自动验证）
  inputSchema: z.object({
    gender: z.enum(['男', '女']).describe('性别'),
    age: z.number().min(1).max(120).describe('年龄（岁）'),
    height: z.number().min(50).max(250).describe('身高（厘米）'),
    weight: z.number().min(10).max(300).describe('体重（公斤）'),
  }),

  // ✅ 输出定义（zod 自动类型推导）
  outputSchema: z.object({
    status: z.enum(['0', '1']).describe('0-良好, 1-不健康'),
    isFat: z
      .enum(['0', '1', '2', '3'])
      .describe('0-正常, 1-偏瘦, 2-超重, 3-肥胖'),
    target: z.array(z.number()).length(2).describe('健康体重范围 [低值, 高值]'),
    suggestions: z.string().describe('健康建议'),
    basis: z.string().describe('评估依据，如BMI标准说明'),
  }),

  // ✅ 工具逻辑实现
  // eslint-disable-next-line @typescript-eslint/require-await
  execute: async ({ context }) => {
    const { age, gender, height, weight } = context;
    // 计算 BMI
    const bmi = weight / Math.pow(height / 100, 2);

    // ✅ 基础健康区间
    let lower = 18.5;
    let upper = 24.9;

    // ✅ 性别修正
    if (gender === '男') {
      upper += 1; // 男性上限略高
    } else {
      lower -= 0.5; // 女性下限略宽
    }

    // ✅ 年龄修正
    if (age >= 60) {
      upper += 1.5; // 老年人上限放宽
    }

    const minWeight = lower * Math.pow(height / 100, 2);
    const maxWeight = upper * Math.pow(height / 100, 2);

    // ✅ 体重分类
    let isFat: '0' | '1' | '2' | '3' = '0';
    if (bmi < lower) isFat = '1';
    else if (bmi > upper && bmi <= upper + 3) isFat = '2';
    else if (bmi > upper + 3) isFat = '3';

    const status: '0' | '1' = isFat === '0' ? '0' : '1';

    // ✅ 生成建议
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

    // ✅ 评估依据（更专业）
    const basis = `
    根据 WHO BMI 标准并结合性别与年龄修正：
    - 您的性别为 ${gender}，年龄 ${age} 岁；
    - 适宜 BMI 范围：${lower.toFixed(1)} ~ ${upper.toFixed(1)};
    - 您的实际 BMI：${bmi.toFixed(1)};
    - 对应健康体重区间：${minWeight.toFixed(1)}kg ~ ${maxWeight.toFixed(1)}kg。
    `.trim();

    return {
      status,
      isFat,
      target: [Number(minWeight.toFixed(1)), Number(maxWeight.toFixed(1))] as [
        number,
        number,
      ],
      suggestions,
      basis,
    };
  },
});
