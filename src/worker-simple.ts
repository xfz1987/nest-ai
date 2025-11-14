/**
 * Cloudflare Workers 简化版入口文件
 *
 * 使用轻量级方案直接处理 GraphQL 请求
 * 绕过 NestJS 的完整启动流程,提高性能和兼容性
 */

import { ApolloServer } from '@apollo/server';
import { startServerAndCreateCloudflareWorkersHandler } from '@as-integrations/cloudflare-workers';
import OpenAI from 'openai';
import { mastra } from './nutrition/mastra';

// Cloudflare Workers 环境变量类型
interface Env {
  OPENAI_API_KEY: string;
  USE_AGENT_FOR_ANALYSIS?: string;
}

// GraphQL Schema 定义
const typeDefs = `
  type Query {
    hello: String!
    health: HealthStatus!
  }

  type Mutation {
    chat(message: String!): ChatResponse!
    analyzeNutrition(input: NutritionInput!): NutritionResponse!
  }

  type HealthStatus {
    status: String!
    timestamp: String!
  }

  type ChatResponse {
    message: String!
    timestamp: String!
  }

  type NutritionResponse {
    success: Boolean!
    data: String
    error: String
    message: String
  }

  input NutritionInput {
    gender: String!
    age: Int!
    height: Float!
    weight: Float!
  }
`;

// Resolver 函数
const resolvers = {
  Query: {
    hello: () => 'Hello from NestJS GraphQL on Cloudflare Workers!',
    health: () => ({
      status: 'ok',
      timestamp: new Date().toISOString(),
    }),
  },
  Mutation: {
    chat: async (_: any, { message }: { message: string }, context: any) => {
      try {
        const openai = new OpenAI({
          apiKey: context.env.OPENAI_API_KEY,
        });

        const completion = await openai.chat.completions.create({
          model: 'gpt-4o-mini',
          messages: [{ role: 'user', content: message }],
        });

        return {
          message: completion.choices[0]?.message?.content || 'No response',
          timestamp: new Date().toISOString(),
        };
      } catch (error: any) {
        console.error('Chat error:', error);
        throw new Error(`Failed to get AI response: ${error.message}`);
      }
    },

    analyzeNutrition: async (
      _: any,
      { input }: { input: any },
      context: any,
    ) => {
      try {
        // 验证输入
        if (!input.gender || !['男', '女'].includes(input.gender)) {
          return {
            success: false,
            error: 'Validation Error',
            message: '性别必须是"男"或"女"',
          };
        }

        if (input.age < 1 || input.age > 120) {
          return {
            success: false,
            error: 'Validation Error',
            message: '年龄必须是 1-120 之间的数字',
          };
        }

        // 设置环境变量供 Mastra 使用
        process.env.OPENAI_API_KEY = context.env.OPENAI_API_KEY;
        process.env.USE_AGENT_FOR_ANALYSIS =
          context.env.USE_AGENT_FOR_ANALYSIS || 'false';

        // 执行营养分析工作流
        const workflow = mastra.getWorkflow('nutritionWorkflow');
        if (!workflow) {
          return {
            success: false,
            error: 'Workflow Not Found',
            message: 'Nutrition workflow not configured',
          };
        }

        const run = await workflow.createRunAsync();
        const result = await run.start({
          inputData: {
            gender: input.gender,
            age: input.age,
            height: input.height,
            weight: input.weight,
          },
        });

        if (result.status === 'success') {
          return {
            success: true,
            data: JSON.stringify(result.result),
          };
        } else if (result.status === 'failed') {
          return {
            success: false,
            error: 'Workflow Error',
            message: result.error.message || 'Workflow execution failed',
          };
        } else {
          return {
            success: false,
            error: 'Workflow Suspended',
            message: 'Workflow execution was suspended',
          };
        }
      } catch (error: any) {
        console.error('Nutrition analysis error:', error);
        return {
          success: false,
          error: 'Internal Error',
          message: error.message || 'Unknown error occurred',
        };
      }
    },
  },
};

// 创建 Apollo Server
async function createApolloServer(env: Env) {
  const server = new ApolloServer({
    typeDefs,
    resolvers,
  });

  return server;
}

// Cloudflare Workers 导出
export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    const url = new URL(request.url);

    // 处理 CORS 预检请求
    if (request.method === 'OPTIONS') {
      return new Response(null, {
        status: 204,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          'Access-Control-Max-Age': '86400',
        },
      });
    }

    // 健康检查
    if (url.pathname === '/health' || url.pathname === '/') {
      return new Response(
        JSON.stringify({
          status: 'ok',
          message: 'GraphQL API is running',
          timestamp: new Date().toISOString(),
        }),
        {
          status: 200,
          headers: {
            'Content-Type': 'application/json',
            'Access-Control-Allow-Origin': '*',
          },
        },
      );
    }

    // 处理 GraphQL 请求
    if (url.pathname === '/graphql') {
      try {
        const server = await createApolloServer(env);
        const handler = startServerAndCreateCloudflareWorkersHandler(server, {
          context: async () => ({ env }),
        });

        const response = await handler(request, env, ctx);

        // 添加 CORS 头
        const headers = new Headers(response.headers);
        headers.set('Access-Control-Allow-Origin', '*');
        headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
        headers.set(
          'Access-Control-Allow-Headers',
          'Content-Type, Authorization',
        );

        return new Response(response.body, {
          status: response.status,
          headers,
        });
      } catch (error: any) {
        console.error('GraphQL error:', error);
        return new Response(
          JSON.stringify({
            errors: [{ message: error.message || 'Internal server error' }],
          }),
          {
            status: 500,
            headers: {
              'Content-Type': 'application/json',
              'Access-Control-Allow-Origin': '*',
            },
          },
        );
      }
    }

    // 404
    return new Response('Not Found', { status: 404 });
  },
};
