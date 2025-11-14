# NestJS GraphQL API - Cloudflare Workers 版本

这是一个运行在 Cloudflare Workers 上的 NestJS + GraphQL API，提供 AI 聊天和营养分析功能。

## ✨ 特性

- 🚀 部署在 Cloudflare Workers 上，全球边缘计算
- 📊 GraphQL API，使用 Apollo Server
- 🤖 AI 聊天功能（基于 OpenAI GPT-4o-mini）
- 🥗 营养分析功能（基于 Mastra AI Framework）
- 🔒 安全的环境变量管理
- 🌐 自动 CORS 配置

## 🎯 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 本地开发

```bash
# 复制环境变量模板
cp .dev.vars.example .dev.vars

# 编辑 .dev.vars，填入你的 OpenAI API Key

# 启动 Workers 本地开发服务器
pnpm worker:dev
```

访问 `http://localhost:8787/graphql` 测试 API。

### 3. 部署到 Cloudflare Workers

```bash
# 登录 Cloudflare
wrangler login

# 设置 OpenAI API Key（首次部署必需）
pnpm worker:secret

# 一键部署
pnpm deploy
```

## 📚 API 文档

### GraphQL Endpoint

```
POST /graphql
```

### 可用的查询和 Mutation

#### 查询

```graphql
# 健康检查
query {
  health {
    status
    timestamp
  }
}

# Hello World
query {
  hello
}
```

#### Mutation

```graphql
# AI 聊天
mutation {
  chat(message: "你好，请介绍一下自己") {
    message
    timestamp
  }
}

# 营养分析
mutation {
  analyzeNutrition(input: {
    gender: "男"
    age: 30
    height: 175
    weight: 70
  }) {
    success
    data
    error
    message
  }
}
```

## 🛠️ 可用命令

| 命令 | 说明 |
|------|------|
| `pnpm worker:dev` | 启动本地 Workers 开发服务器 |
| `pnpm worker:deploy` | 部署到 Cloudflare Workers |
| `pnpm worker:tail` | 查看实时日志 |
| `pnpm worker:secret` | 设置 OpenAI API Key |
| `pnpm deploy` | 构建并部署（推荐） |
| `pnpm build` | 仅构建项目 |
| `pnpm start:dev` | 启动传统 NestJS 开发服务器 |

## 🔐 环境变量

### 生产环境（Cloudflare Workers Secrets）

通过 wrangler 命令设置：

```bash
wrangler secret put OPENAI_API_KEY
```

### 本地开发（.dev.vars 文件）

创建 `.dev.vars` 文件：

```env
OPENAI_API_KEY=sk-proj-...
USE_AGENT_FOR_ANALYSIS=false
```

## 📖 详细文档

- [快速部署指南](./DEPLOYMENT_GUIDE.md) - 简洁的部署步骤
- [完整部署文档](./DEPLOYMENT.md) - 详细的配置和故障排除
- [API 使用文档](./API_USAGE.md) - API 使用示例
- [GraphQL 路由文档](./GRAPHQL_ROUTING.md) - GraphQL 路由说明

## 🏗️ 项目结构

```
nest-ai/
├── src/
│   ├── worker-simple.ts      # Cloudflare Workers 入口（主要）
│   ├── worker.ts             # NestJS 完整适配器（备用）
│   ├── main.ts               # 传统 NestJS 入口
│   ├── app.module.ts         # 应用模块
│   ├── chat/                 # 聊天功能模块
│   │   ├── chat.service.ts
│   │   └── chat.resolver.ts
│   └── nutrition/            # 营养分析模块
│       ├── nutrition.service.ts
│       ├── nutrition.resolver.ts
│       └── mastra/           # Mastra AI 配置
├── wrangler.toml             # Cloudflare Workers 配置
├── .dev.vars.example         # 本地环境变量模板
└── package.json              # 项目配置和脚本
```

## 🌐 CORS 配置

默认允许以下源访问：

- `https://yideng.shop`
- `http://localhost:3000`
- `http://localhost:5173`
- `https://xfz-chatbot-frontend.pages.dev`

如需修改，编辑 `src/worker-simple.ts` 文件。

## 📊 监控

查看实时日志：

```bash
pnpm worker:tail
```

或在 [Cloudflare Dashboard](https://dash.cloudflare.com) 查看详细的分析和日志。

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

UNLICENSED

---

**开发者**: Your Name
**最后更新**: 2025-11-14
