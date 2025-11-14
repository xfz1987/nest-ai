/**
 * Cloudflare Workers 入口文件
 *
 * 由于 Cloudflare Workers 环境的限制,我们需要一个轻量级的适配器
 * 来处理 GraphQL 请求并调用 NestJS 应用
 */

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
// eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
import type { NestExpressApplication } from '@nestjs/platform-express';

// Cloudflare Workers 环境变量类型
interface Env {
  OPENAI_API_KEY: string;
  // eslint-disable-next-line @typescript-eslint/no-unsafe-return
  USE_AGENT_FOR_ANALYSIS?: string;
}

// 缓存 NestJS 应用实例以提高性能
let cachedApp: NestExpressApplication | null = null;

/**
 * 创建或获取 NestJS 应用实例
 */
async function getApp(env: Env): Promise<NestExpressApplication> {
  if (cachedApp) {
    return cachedApp;
  }

  // 将 Workers 环境变量设置到 process.env
  process.env.OPENAI_API_KEY = env.OPENAI_API_KEY;
  process.env.USE_AGENT_FOR_ANALYSIS = env.USE_AGENT_FOR_ANALYSIS || 'false';

  // 创建 NestJS 应用
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error', 'warn', 'log'],
  });

  // 配置 CORS
  app.enableCors({
    origin: [
      'https://yideng.shop',
      'http://localhost:3000',
      // 'http://localhost:5173',
      // 'https://xfz-chatbot-frontend.pages.dev',
    ],
    methods: ['GET', 'POST', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    credentials: true,
    maxAge: 86400,
  });

  // 初始化应用
  await app.init();

  // 缓存应用实例
  cachedApp = app;

  return app;
}

/**
 * 处理 HTTP 请求
 */
async function handleRequest(
  request: Request,
  app: NestExpressApplication,
): Promise<Response> {
  try {
    const url = new URL(request.url);
    const path = url.pathname;

    // 获取 Express 实例
    const httpAdapter = app.getHttpAdapter();
    const instance = httpAdapter.getInstance();

    // 构建 Request 和 Response 对象
    const req: any = {
      method: request.method,
      url: path + url.search,
      headers: Object.fromEntries(request.headers),
      body: request.method !== 'GET' ? await request.text() : undefined,
    };

    // 创建响应对象
    let statusCode = 200;
    let responseHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    let responseBody = '';

    const res: any = {
      statusCode,
      setHeader: (name: string, value: string) => {
        responseHeaders[name] = value;
      },
      getHeader: (name: string) => responseHeaders[name],
      write: (chunk: string) => {
        responseBody += chunk;
      },
      end: (data?: string) => {
        if (data) responseBody += data;
      },
      status: (code: number) => {
        statusCode = code;
        return res;
      },
      send: (data: any) => {
        responseBody = typeof data === 'string' ? data : JSON.stringify(data);
        return res;
      },
      json: (data: any) => {
        responseBody = JSON.stringify(data);
        responseHeaders['Content-Type'] = 'application/json';
        return res;
      },
    };

    // 处理请求 - 注意：这里简化了处理逻辑
    // 在真实环境中，可能需要更复杂的适配
    await new Promise<void>((resolve, reject) => {
      try {
        instance(req, res, (err: any) => {
          if (err) reject(err);
          else resolve();
        });
      } catch (error) {
        reject(error);
      }
    });

    // 返回响应
    return new Response(responseBody, {
      status: statusCode,
      headers: responseHeaders,
    });
  } catch (error) {
    console.error('[Worker] Request handling error:', error);
    return new Response(
      JSON.stringify({
        error: 'Internal Server Error',
        message: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        status: 500,
        headers: { 'Content-Type': 'application/json' },
      },
    );
  }
}

/**
 * Cloudflare Workers 导出对象
 */
export default {
  async fetch(
    request: Request,
    env: Env,
    ctx: ExecutionContext,
  ): Promise<Response> {
    try {
      console.log(`[Worker] Received ${request.method} ${request.url}`);

      // 健康检查端点
      const url = new URL(request.url);
      if (url.pathname === '/health' || url.pathname === '/') {
        return new Response(
          JSON.stringify({
            status: 'ok',
            message: 'NestJS GraphQL API is running on Cloudflare Workers',
            timestamp: new Date().toISOString(),
          }),
          {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          },
        );
      }

      // 获取或创建应用实例
      const app = await getApp(env);

      // 处理请求
      const response = await handleRequest(request, app);

      return response;
    } catch (error) {
      console.error('[Worker] Fatal error:', error);
      return new Response(
        JSON.stringify({
          error: 'Fatal Error',
          message: error instanceof Error ? error.message : 'Unknown error',
          timestamp: new Date().toISOString(),
        }),
        {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        },
      );
    }
  },
};
