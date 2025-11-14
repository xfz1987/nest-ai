# 项目结构说明

本项目现在支持**两种运行模式**，每种模式使用不同的入口文件。

---

## 📂 项目文件结构

```
nest-ai/
├── src/
│   ├── main.ts              ← 传统 NestJS 入口（本地开发）
│   ├── worker-simple.ts     ← Cloudflare Workers 入口（生产部署）⭐ 主要使用
│   ├── worker.ts            ← Cloudflare Workers 备用入口（兼容性差，不推荐）
│   ├── app.module.ts        ← NestJS 应用模块（两种模式共用）
│   ├── chat/                ← 聊天功能模块
│   └── nutrition/           ← 营养分析模块
├── wrangler.toml            ← Cloudflare Workers 配置
├── nest-cli.json            ← NestJS CLI 配置
└── package.json             ← npm 脚本配置
```

---

## 🎯 三个入口文件的区别

### 1. `src/main.ts` - 传统 NestJS 入口

**用途**：本地开发和传统服务器部署

**使用场景**：
- 本地开发调试（`pnpm start:dev`）
- 传统 Node.js 服务器部署（如 VPS、Docker）

**特点**：
```typescript
async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  app.enableCors({ ... });
  await app.listen(3111);  // 监听端口 3111
}
```

**启动方式**：
```bash
pnpm start:dev     # 开发模式，支持热重载
pnpm start:prod    # 生产模式
```

**访问地址**：
- `http://localhost:3111/graphql` - GraphQL API

---

### 2. `src/worker-simple.ts` - Cloudflare Workers 入口 ⭐ **推荐**

**用途**：部署到 Cloudflare Workers（生产环境）

**使用场景**：
- Cloudflare Workers 部署（全球边缘计算）
- 无服务器架构
- 按需扩展

**特点**：
```typescript
// 直接使用 Apollo Server，不启动完整的 NestJS
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    // 处理 GraphQL 请求
  }
}
```

**为什么使用这个而不是 main.ts？**
1. ✅ **更轻量**：不启动完整的 NestJS，减少冷启动时间
2. ✅ **兼容性好**：专门为 Workers 环境设计
3. ✅ **性能更好**：减少 CPU 时间消耗
4. ✅ **手动定义 Schema**：完全控制 GraphQL Schema

**启动方式**：
```bash
pnpm worker:dev     # 本地 Workers 模拟环境
pnpm worker:deploy  # 部署到 Cloudflare Workers
pnpm deploy         # 构建并部署（推荐）
```

**访问地址**：
- 本地：`http://localhost:8787/graphql`
- 生产：`https://nest-worker.*.workers.dev/graphql`

**配置文件**：
```toml
# wrangler.toml
name = "nest-worker"
main = "src/worker-simple.ts"  ← 指定此文件为入口
```

---

### 3. `src/worker.ts` - Cloudflare Workers 备用入口 ⚠️ **不推荐**

**用途**：完整 NestJS 适配到 Workers（理论方案）

**使用场景**：
- 如果 `worker-simple.ts` 无法满足需求
- 需要完整的 NestJS 特性

**特点**：
```typescript
// 尝试启动完整的 NestJS 应用
const app = await NestFactory.create(AppModule);
await app.init();
// 然后适配到 Workers Request/Response
```

**为什么不推荐？**
1. ❌ **兼容性差**：NestJS 不是为 Workers 设计的
2. ❌ **性能差**：冷启动时间长
3. ❌ **可能出错**：很多 Node.js 特性在 Workers 中不可用
4. ❌ **超过 CPU 限制**：可能超过 Workers 的 10ms CPU 时间限制

**状态**：
- 目前保留作为备用方案
- `wrangler.toml` 中未使用此文件
- 有 ESLint 和 TypeScript 错误（未完全适配）

---

## 🔄 两种运行模式对比

| 特性 | 传统 NestJS 模式<br>(`main.ts`) | Cloudflare Workers 模式<br>(`worker-simple.ts`) |
|------|-------------------------------|-----------------------------------------------|
| **入口文件** | `src/main.ts` | `src/worker-simple.ts` |
| **启动命令** | `pnpm start:dev` | `pnpm worker:dev` 或 `pnpm deploy` |
| **运行环境** | Node.js 服务器 | Cloudflare Workers（V8 隔离） |
| **端口** | 3111 | 本地 8787 / 生产无需端口 |
| **部署方式** | VPS/Docker/云服务器 | Cloudflare Workers |
| **扩展方式** | 手动扩展服务器 | 自动全球分布 |
| **冷启动** | 无（长时间运行） | 有（按需启动） |
| **成本** | 固定服务器成本 | 按请求计费（免费额度：100K 请求/天） |
| **GraphQL** | 完整 NestJS GraphQL | 手动定义 Schema + Apollo Server |
| **业务逻辑** | 使用 Service/Resolver | 复用同样的 Service（nutrition、chat） |

---

## 🚀 实际使用建议

### 开发阶段（本地）

使用传统 NestJS 模式，体验更好：

```bash
# 1. 启动开发服务器
pnpm start:dev

# 2. 访问 GraphQL Playground
open http://localhost:3111/graphql

# 3. 修改代码会自动热重载
```

**优点**：
- ✅ 支持热重载，开发体验好
- ✅ 完整的 GraphQL Playground
- ✅ 更详细的错误信息
- ✅ 可以使用 NestJS 所有特性

---

### 部署前测试（Workers 环境模拟）

测试 Workers 兼容性：

```bash
# 1. 创建本地环境变量
cp .dev.vars.example .dev.vars

# 2. 编辑 .dev.vars 填入 API Key
# OPENAI_API_KEY=sk-proj-...

# 3. 启动 Workers 本地开发服务器
pnpm worker:dev

# 4. 访问
open http://localhost:8787/graphql
```

**优点**：
- ✅ 模拟真实 Workers 环境
- ✅ 测试兼容性问题
- ✅ 验证部署前的问题

---

### 生产部署（Cloudflare Workers）

```bash
# 1. 登录 Cloudflare
wrangler login

# 2. 设置 API Key
pnpm worker:secret

# 3. 一键部署
pnpm deploy
```

**使用的入口**：`src/worker-simple.ts`

---

## 📋 配置文件说明

### 1. `wrangler.toml` - Workers 配置

```toml
main = "src/worker-simple.ts"  ← Cloudflare Workers 入口
```

控制：
- `pnpm worker:dev` 使用哪个文件
- `pnpm worker:deploy` 部署哪个文件

---

### 2. `nest-cli.json` - NestJS 配置

```json
{
  "sourceRoot": "src"
}
```

NestJS CLI 默认寻找 `src/main.ts` 作为入口。

控制：
- `pnpm start:dev` 使用哪个文件
- `pnpm build` 构建哪些文件

---

### 3. `package.json` - npm 脚本

```json
{
  "scripts": {
    // 传统 NestJS 模式
    "start:dev": "nest start --watch",      // → main.ts
    "start:prod": "node dist/main",         // → main.ts

    // Cloudflare Workers 模式
    "worker:dev": "wrangler dev",           // → worker-simple.ts
    "worker:deploy": "wrangler deploy",     // → worker-simple.ts
    "deploy": "pnpm build && wrangler deploy"
  }
}
```

---

## 🔍 代码复用说明

### 共享的业务逻辑

两种模式都使用相同的业务逻辑：

```
src/
├── chat/
│   ├── chat.service.ts      ← 聊天业务逻辑（两种模式共用）
│   └── chat.resolver.ts     ← NestJS 模式使用
└── nutrition/
    ├── nutrition.service.ts ← 营养分析业务逻辑（两种模式共用）
    └── nutrition.resolver.ts ← NestJS 模式使用
```

### Workers 模式如何复用？

在 `worker-simple.ts` 中：

```typescript
// 直接调用 Service 的逻辑
const openai = new OpenAI({ apiKey: env.OPENAI_API_KEY });
const completion = await openai.chat.completions.create({ ... });

// 或者调用 Mastra workflow
const workflow = mastra.getWorkflow('nutritionWorkflow');
const result = await workflow.createRunAsync();
```

**区别**：
- ❌ 不使用 NestJS 的 Resolver
- ✅ 直接在 GraphQL Resolver 函数中调用相同的业务逻辑
- ✅ 手动定义 GraphQL Schema（而不是用装饰器）

---

## 🎯 总结

### 当前项目配置

| 场景 | 使用的入口文件 | 启动命令 |
|------|--------------|---------|
| **本地开发** | `src/main.ts` | `pnpm start:dev` |
| **Workers 测试** | `src/worker-simple.ts` | `pnpm worker:dev` |
| **生产部署** | `src/worker-simple.ts` | `pnpm deploy` |

### 关键点

1. **`main.ts`** = 传统 NestJS，用于本地开发 ✅
2. **`worker-simple.ts`** = Cloudflare Workers，用于生产部署 ✅
3. **`worker.ts`** = 备用方案，目前不使用 ⚠️

### 为什么有两个入口？

因为 Cloudflare Workers 环境和 Node.js 环境不同：
- Workers 不支持长时间运行的进程
- Workers 有 CPU 时间限制（10ms）
- Workers 不支持所有 Node.js 特性

所以需要：
- **开发时**：用完整的 NestJS（`main.ts`），体验好
- **部署时**：用轻量级适配器（`worker-simple.ts`），性能好

---

## 🆘 常见问题

**Q: 为什么我修改代码后，Workers 部署没有生效？**

A: 需要重新构建和部署：
```bash
pnpm build
pnpm worker:deploy
```

**Q: 我应该修改哪个文件的业务逻辑？**

A: 修改 Service 文件（如 `chat.service.ts`），两种模式都会生效。

**Q: 为什么 `worker-simple.ts` 要手动定义 GraphQL Schema？**

A: 因为 NestJS 的 Code First 方式依赖装饰器和元数据，在 Workers 环境下启动成本太高。手动定义 Schema 更轻量。

**Q: `worker.ts` 可以删除吗？**

A: 可以，目前不使用。保留它只是作为备用方案。

---

**最后更新**: 2025-11-14
