# Cloudflare Workers 部署指南

本文档提供将 NestJS + GraphQL 应用部署到 Cloudflare Workers 的完整流程。

## 目录
- [前提条件](#前提条件)
- [项目架构说明](#项目架构说明)
- [部署前准备](#部署前准备)
- [本地开发测试](#本地开发测试)
- [部署到 Cloudflare Workers](#部署到-cloudflare-workers)
- [环境变量配置](#环境变量配置)
- [自定义域名配置](#自定义域名配置)
- [常见问题](#常见问题)
- [监控和调试](#监控和调试)

---

## 前提条件

### 1. 必需的账户和工具
- Cloudflare 账户（[注册地址](https://dash.cloudflare.com/sign-up)）
- Node.js 18+ 和 pnpm（项目使用 pnpm）
- 已安装 Wrangler CLI

### 2. 安装 Wrangler CLI
```bash
# 全局安装（如果还未安装）
pnpm install -g wrangler

# 验证安装
wrangler --version
```

### 3. 登录 Cloudflare
```bash
wrangler login
```
这将打开浏览器窗口，完成 Cloudflare 账户授权。

---

## 项目架构说明

本项目是一个 NestJS 应用，包含以下主要功能：

- **GraphQL API**：使用 Apollo Server 提供 GraphQL 接口
- **Chat 模块**：AI 聊天功能
- **Nutrition 模块**：营养分析功能（支持直接计算模式和 Agent 模式）
- **CORS 配置**：允许指定域名跨域访问

### 技术栈
- NestJS 11.x
- GraphQL (Apollo Server)
- Mastra AI Framework
- OpenAI API
- TypeScript

---

## 部署前准备

### 1. 检查项目配置

#### 检查 `wrangler.toml` 配置
确保 `wrangler.toml` 配置正确：

```toml
name = "nest-worker"
main = "src/main.ts"
compatibility_date = "2024-09-23"
compatibility_flags = [ "nodejs_compat" ]

[vars]
USE_AGENT_FOR_ANALYSIS = "false"

# 可选：自定义域名路由
# routes = [
#   { pattern = "api.yideng.shop/*", zone_name = "yideng.shop" }
# ]
```

**重要说明**：
- `nodejs_compat`：启用 Node.js 兼容性，必需
- `main`：当前指向 `src/main.ts`，但 Cloudflare Workers 需要编译后的代码

### 2. 修改构建配置

由于 NestJS 应用需要编译为适合 Workers 的格式，我们需要确保构建输出正确。

#### 检查 `tsconfig.json`
```bash
cat tsconfig.json
```

确保编译目标兼容 Workers：
```json
{
  "compilerOptions": {
    "module": "commonjs",
    "target": "ES2021",
    "outDir": "./dist",
    // ... 其他配置
  }
}
```

### 3. 更新 package.json 脚本

添加 Workers 相关的 npm 脚本：

```json
{
  "scripts": {
    "build": "nest build",
    "deploy": "wrangler deploy",
    "dev:worker": "wrangler dev",
    "build:deploy": "pnpm build && wrangler deploy"
  }
}
```

---

## 本地开发测试

### 1. 安装依赖
```bash
pnpm install
```

### 2. 配置环境变量
复制 `.env.example` 并创建 `.env` 文件：

```bash
cp .env.example .env
```

编辑 `.env` 文件，设置必要的环境变量：
```env
OPENAI_API_KEY=your_openai_api_key_here
USE_AGENT_FOR_ANALYSIS=false
```

### 3. 本地运行测试
```bash
# NestJS 本地开发模式
pnpm start:dev

# 或者使用 Wrangler 本地开发（模拟 Workers 环境）
pnpm dev:worker
```

访问：
- GraphQL Playground: `http://localhost:3111/graphql`
- 测试查询示例：

```graphql
mutation {
  analyzeNutrition(input: {
    gender: "男"
    age: 30
    height: 175
    weight: 70
  }) {
    success
    data
    message
    error
  }
}
```

---

## 部署到 Cloudflare Workers

### 方式一：直接部署（推荐用于快速测试）

**注意**：由于 NestJS 使用了很多 Node.js 特性，直接部署可能会遇到兼容性问题。建议使用方式二。

```bash
# 构建项目
pnpm build

# 部署
wrangler deploy
```

### 方式二：使用适配器（推荐生产环境）

Cloudflare Workers 不完全支持 NestJS 的所有特性，需要进行适配。

#### 步骤 1: 创建 Worker 入口文件

在项目根目录创建 `worker.ts`：

```typescript
// worker.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './src/app.module';

export default {
  async fetch(request: Request, env: any): Promise<Response> {
    // 创建 NestJS 应用
    const app = await NestFactory.create(AppModule, {
      logger: ['error', 'warn'],
    });

    // 启用 CORS
    app.enableCors({
      origin: [
        'https://yideng.shop',
        'http://localhost:3000',
        'http://localhost:5173',
      ],
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
      credentials: true,
    });

    await app.init();

    // 将请求转发到 NestJS
    const response = await handleRequest(app, request);

    return response;
  },
};

async function handleRequest(app: any, request: Request): Promise<Response> {
  try {
    const url = new URL(request.url);

    // 构造 Express 兼容的请求对象
    const expressRequest = {
      method: request.method,
      url: url.pathname + url.search,
      headers: Object.fromEntries(request.headers),
      body: await request.text(),
    };

    // 处理请求
    const result = await app.getHttpAdapter().getInstance().handle(expressRequest);

    return new Response(result.body, {
      status: result.statusCode,
      headers: result.headers,
    });
  } catch (error) {
    console.error('Worker error:', error);
    return new Response(JSON.stringify({ error: 'Internal Server Error' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    });
  }
}
```

#### 步骤 2: 更新 wrangler.toml

```toml
name = "nest-worker"
main = "worker.ts"  # 改为 worker.ts
compatibility_date = "2024-09-23"
compatibility_flags = [ "nodejs_compat" ]

[build]
command = "pnpm build"

[vars]
USE_AGENT_FOR_ANALYSIS = "false"
```

#### 步骤 3: 部署

```bash
pnpm build:deploy
```

---

## 环境变量配置

Cloudflare Workers 的环境变量分为两种：

### 1. 普通环境变量（在 wrangler.toml 中）
适用于非敏感配置：

```toml
[vars]
USE_AGENT_FOR_ANALYSIS = "false"
NODE_ENV = "production"
```

### 2. 加密的 Secret（推荐用于敏感信息）

**设置 OpenAI API Key**：
```bash
wrangler secret put OPENAI_API_KEY
# 输入后按回车，然后粘贴你的 API Key
```

**查看已设置的 secrets**：
```bash
wrangler secret list
```

**删除 secret**：
```bash
wrangler secret delete OPENAI_API_KEY
```

### 3. 在代码中访问环境变量

在 Workers 环境中，通过 `env` 对象访问：

```typescript
export default {
  async fetch(request: Request, env: any): Promise<Response> {
    const apiKey = env.OPENAI_API_KEY;
    const useAgent = env.USE_AGENT_FOR_ANALYSIS;
    // ...
  }
}
```

在 NestJS 服务中，使用 ConfigService：

```typescript
import { ConfigService } from '@nestjs/config';

constructor(private configService: ConfigService) {}

getApiKey() {
  return this.configService.get<string>('OPENAI_API_KEY');
}
```

---

## 自定义域名配置

### 前提条件
- 你的域名已添加到 Cloudflare（DNS 托管）
- 域名状态为 Active

### 方式一：通过 wrangler.toml 配置

```toml
routes = [
  { pattern = "api.yideng.shop/*", zone_name = "yideng.shop" }
]
```

然后部署：
```bash
wrangler deploy
```

### 方式二：通过 Cloudflare Dashboard 配置

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 选择你的域名
3. 进入 **Workers Routes**
4. 点击 **Add route**
5. 配置：
   - Route: `api.yideng.shop/*`
   - Worker: 选择 `nest-worker`
6. 保存

### 验证自定义域名

```bash
curl https://api.yideng.shop/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __typename }"}'
```

---

## 常见问题

### 1. 部署失败：Module not found

**原因**：Cloudflare Workers 不支持某些 Node.js 模块。

**解决方案**：
- 检查依赖是否支持 Workers 环境
- 使用 `nodejs_compat` 兼容性标志
- 考虑使用替代库

### 2. GraphQL Playground 无法访问

**原因**：Workers 环境可能不支持 Playground。

**解决方案**：
- 在 `app.module.ts` 中禁用 playground（生产环境）
- 使用 GraphQL 客户端或 Postman 测试

```typescript
GraphQLModule.forRoot<ApolloDriverConfig>({
  driver: ApolloDriver,
  autoSchemaFile: true,
  playground: false, // 生产环境禁用
  introspection: false, // 生产环境禁用
})
```

### 3. CORS 错误

**解决方案**：确保在 `src/main.ts` 中正确配置 CORS：

```typescript
app.enableCors({
  origin: [
    'https://yideng.shop',
    'https://your-frontend-domain.com',
  ],
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
  credentials: true,
});
```

### 4. Request timeout

**原因**：Cloudflare Workers 有 CPU 时间限制（免费版 10ms，付费版 50ms）。

**解决方案**：
- 优化代码性能
- 使用异步处理
- 考虑升级到付费计划
- 对于长时间运行的任务，考虑使用 Durable Objects

### 5. OpenAI API 调用失败

**检查清单**：
```bash
# 1. 确认 secret 已设置
wrangler secret list

# 2. 检查 API Key 格式
# 应该是 sk-proj-... 或 sk-...

# 3. 测试 API Key
curl https://api.openai.com/v1/models \
  -H "Authorization: Bearer YOUR_API_KEY"
```

---

## 监控和调试

### 1. 查看实时日志

```bash
wrangler tail
```

这会显示 Workers 的实时日志输出。

### 2. 查看部署历史

```bash
wrangler deployments list
```

### 3. 回滚到之前的版本

```bash
wrangler rollback --message "Rollback to previous version"
```

### 4. 通过 Dashboard 查看

访问 [Cloudflare Workers Dashboard](https://dash.cloudflare.com) 查看：
- 请求统计
- 错误日志
- CPU 使用情况
- 请求延迟

### 5. 添加自定义日志

在代码中添加日志：

```typescript
console.log('[Worker] Request received:', request.url);
console.error('[Worker] Error:', error);
```

---

## 部署后验证

### 1. 健康检查

```bash
# 检查 GraphQL endpoint
curl https://your-worker.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ __typename }"}'
```

### 2. 测试 Nutrition API

```bash
curl -X POST https://your-worker.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { analyzeNutrition(input: { gender: \"男\", age: 30, height: 175, weight: 70 }) { success data message } }"
  }'
```

### 3. 测试 Chat API

```bash
curl -X POST https://your-worker.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { sendMessage(input: { message: \"你好\" }) { success response } }"
  }'
```

---

## 性能优化建议

### 1. 启用缓存

对于不经常变化的数据，使用 Cloudflare Cache API：

```typescript
const cache = caches.default;
const cachedResponse = await cache.match(request);
if (cachedResponse) {
  return cachedResponse;
}
```

### 2. 减小包体积

```bash
# 分析包大小
pnpm build

# 移除未使用的依赖
pnpm prune
```

### 3. 使用 Workers Analytics

在 Cloudflare Dashboard 启用 Workers Analytics 来监控性能指标。

---

## 资源和参考

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [Wrangler CLI 文档](https://developers.cloudflare.com/workers/wrangler/)
- [NestJS 文档](https://docs.nestjs.com/)
- [GraphQL 文档](https://graphql.org/)

---

## 支持

如遇到问题：
1. 查看 Cloudflare Workers 日志：`wrangler tail`
2. 检查 GitHub Issues
3. 联系技术支持

---

**最后更新时间**: 2025-11-14
