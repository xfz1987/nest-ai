# Cloudflare Workers 快速部署指南

本项目已经配置好部署到 Cloudflare Workers,请按照以下步骤操作。

## 📋 前提条件

1. Cloudflare 账户（免费即可）
2. 已安装 Node.js 18+ 和 pnpm
3. 已安装 wrangler CLI（项目已包含）

## 🚀 快速部署步骤

### 1. 登录 Cloudflare

```bash
# 全局安装 wrangler（如果还没有）
pnpm install -g wrangler

# 登录 Cloudflare 账户
wrangler login
```

这会打开浏览器窗口，完成授权即可。

### 2. 设置环境变量

必须设置 OpenAI API Key：

```bash
# 运行此命令后，会提示输入 API Key
pnpm worker:secret

# 或者直接使用 wrangler
wrangler secret put OPENAI_API_KEY
```

### 3. 部署到 Cloudflare Workers

```bash
# 构建并部署
pnpm deploy

# 或者分步执行
pnpm build
pnpm worker:deploy
```

部署成功后，会显示类似以下信息：
```
✨ Uploaded nest-worker
✨ Published nest-worker
  https://nest-worker.<your-subdomain>.workers.dev
```

### 4. 测试部署

```bash
# 健康检查
curl https://nest-worker.<your-subdomain>.workers.dev/health

# 测试 GraphQL
curl -X POST https://nest-worker.<your-subdomain>.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ hello }"}'

# 测试营养分析
curl -X POST https://nest-worker.<your-subdomain>.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { analyzeNutrition(input: { gender: \"男\", age: 30, height: 175, weight: 70 }) { success data message } }"
  }'
```

## 🔧 本地开发测试

在部署前，可以先在本地测试 Workers 环境：

```bash
# 启动本地 Workers 开发服务器
pnpm worker:dev
```

访问 `http://localhost:8787/graphql` 进行测试。

**注意**：本地测试需要在项目根目录创建 `.dev.vars` 文件：

```bash
# .dev.vars 文件内容
OPENAI_API_KEY=your_openai_api_key_here
USE_AGENT_FOR_ANALYSIS=false
```

## 📊 监控和日志

### 查看实时日志

```bash
pnpm worker:tail
```

### 查看部署历史

```bash
wrangler deployments list
```

### 回滚到之前版本

```bash
wrangler rollback
```

## 🌐 自定义域名配置

### 方式一：通过 wrangler.toml

编辑 `wrangler.toml`，取消注释并修改：

```toml
routes = [
  { pattern = "api.yideng.shop/*", zone_name = "yideng.shop" }
]
```

然后重新部署：
```bash
pnpm deploy
```

### 方式二：通过 Cloudflare Dashboard

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com)
2. 选择你的域名
3. 进入 **Workers Routes**
4. 点击 **Add route**
5. 配置路由和 Worker

## 📝 可用的 npm 脚本

```bash
# 本地开发（NestJS 模式）
pnpm start:dev

# Workers 本地开发
pnpm worker:dev

# 构建项目
pnpm build

# 部署到 Cloudflare Workers
pnpm worker:deploy

# 构建并部署（一键部署）
pnpm deploy

# 查看实时日志
pnpm worker:tail

# 设置 OpenAI API Key
pnpm worker:secret
```

## ⚙️ 环境变量说明

### 必需的环境变量（Secret）

- `OPENAI_API_KEY`: OpenAI API 密钥（通过 `wrangler secret put` 设置）

### 可选的环境变量（在 wrangler.toml 中配置）

- `USE_AGENT_FOR_ANALYSIS`: 是否使用 Agent 模式进行营养分析（默认 `false`）

## 🐛 常见问题

### 1. 部署失败：Authentication Error

```bash
# 重新登录
wrangler login
```

### 2. API Key 未设置

确保已经设置 Secret：
```bash
wrangler secret list  # 查看已设置的 secrets
pnpm worker:secret    # 重新设置
```

### 3. GraphQL 请求失败

检查：
- URL 是否正确（必须是 `/graphql`）
- Content-Type 是否为 `application/json`
- 请求体格式是否正确

### 4. CORS 错误

代码中已配置允许的源：
- `https://yideng.shop`
- `http://localhost:3000`
- `http://localhost:5173`

如需添加其他源，编辑 `src/worker-simple.ts` 中的 CORS 配置。

## 📖 GraphQL API 示例

### 查询示例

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

### Mutation 示例

```graphql
# 聊天
mutation {
  chat(message: "你好") {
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

## 🔗 相关链接

- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)
- [Wrangler CLI 文档](https://developers.cloudflare.com/workers/wrangler/)
- [GraphQL 文档](https://graphql.org/)
- [项目完整文档](./DEPLOYMENT.md)

## 💡 技术栈

- **Runtime**: Cloudflare Workers
- **Framework**: NestJS + Apollo GraphQL
- **AI**: OpenAI GPT-4o-mini + Mastra Framework
- **Language**: TypeScript

---

**最后更新**: 2025-11-14

如有问题，请查看完整的 [DEPLOYMENT.md](./DEPLOYMENT.md) 文档或提交 Issue。
