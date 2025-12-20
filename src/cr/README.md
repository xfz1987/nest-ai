# AI Code Review Agent

基于 Mastra 框架实现的智能代码审查系统，集成多个专业 AI Agent 提供自动化的代码审查服务。

## 功能特性

- **多 Agent 并行分析**:
  - **Security Agent**: 检测安全漏洞（SQL 注入、XSS、认证问题等）
  - **Code Style Agent**: 检查代码风格、最佳实践和代码质量
  - **Summary Agent**: 汇总分析结果并生成清晰的 GitHub 评论

- **GitHub 深度集成**:
  - 自动获取 PR 变更内容
  - 在 GitHub 上直接发布审查评论
  - 支持批准/请求更改/评论三种审查状态

- **CI/CD 集成**:
  - 通过 GitHub Actions 自动触发
  - 支持 PR 开启、同步和重新开启事件

## 架构设计

```
┌─────────────────┐
│  GitHub PR      │
│  Events         │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ GitHub Actions  │
│ Workflow        │
└────────┬────────┘
         │
         v
┌─────────────────┐
│ CR Controller   │
│ (NestJS)        │
└────────┬────────┘
         │
         v
┌─────────────────┐
│  CR Service     │
└────────┬────────┘
         │
         v
┌─────────────────────────────────────┐
│     Mastra Code Review Workflow     │
│                                     │
│  ┌──────────────┐                  │
│  │ Fetch PR     │                  │
│  │ Data & Files │                  │
│  └──────┬───────┘                  │
│         │                           │
│    ┌────┴─────┐                    │
│    │          │                     │
│    v          v                     │
│  ┌────────┐ ┌────────┐             │
│  │Security│ │ Code   │             │
│  │ Agent  │ │ Style  │             │
│  │        │ │ Agent  │             │
│  └───┬────┘ └────┬───┘             │
│      │           │                  │
│      └─────┬─────┘                  │
│            │                        │
│            v                        │
│      ┌─────────┐                   │
│      │ Summary │                   │
│      │ Agent   │                   │
│      └────┬────┘                   │
│           │                         │
│           v                         │
│      ┌─────────┐                   │
│      │ Post to │                   │
│      │ GitHub  │                   │
│      └─────────┘                   │
└─────────────────────────────────────┘
```

## 环境配置

### 必需的环境变量

在 `.env` 文件中配置以下变量：

```env
# OpenAI API Key (用于 AI Agents)
OPENAI_API_KEY=sk-your-openai-api-key

# GitHub Token (用于访问 GitHub API)
GITHUB_TOKEN=ghp_your-github-token
```

### GitHub Token 权限要求

GitHub Token 需要以下权限：
- `repo` (完整仓库访问)
- `pull_request` (读写 PR)
- `contents` (读取文件内容)

### GitHub Secrets 配置

在仓库的 Settings -> Secrets and variables -> Actions 中添加：

- `CR_SERVICE_URL`: Code Review 服务的 URL (例如: `https://your-domain.com`)
- `GITHUB_TOKEN`: 已自动提供，无需手动配置

### 本地映射
ngrok http 你的nest启动端口

## 使用方式

### 方式一：GitHub Actions 自动触发 (推荐)

1. GitHub Actions workflow 已配置在 `.github/workflows/ai-code-review.yml`

2. 当以下事件发生时自动触发代码审查：
   - PR 被创建 (`opened`)
   - PR 有新的提交 (`synchronize`)
   - PR 被重新开启 (`reopened`)

3. AI Agent 会自动分析代码并在 PR 中发布审查评论

### 方式二：手动 API 调用

发送 POST 请求到 `/cr/review` 端点：

```bash
curl -X POST http://your-service-url/cr/review \
  -H "Content-Type: application/json" \
  -d '{
    "owner": "username",
    "repo": "repository-name",
    "prNumber": 123
  }'
```

### 方式三：Webhook 集成

配置 GitHub Webhook:

1. 在仓库的 Settings -> Webhooks 中添加 webhook
2. Payload URL: `http://your-service-url/cr/webhook`
3. Content type: `application/json`
4. 选择 "Let me select individual events"
5. 勾选 "Pull requests"

## 代码结构

```
src/cr/
├── README.md                          # 本文档
├── cr.module.ts                       # NestJS 模块定义
├── cr.controller.ts                   # API 控制器
├── cr.service.ts                      # 业务逻辑服务
└── mastra/
    ├── index.ts                       # Mastra 实例配置
    ├── agents/
    │   ├── security-agent.ts          # 安全检查 Agent
    │   ├── code-style-agent.ts        # 代码风格检查 Agent
    │   └── summary-agent.ts           # 结果汇总 Agent
    ├── tools/
    │   └── github-tools.ts            # GitHub API 集成工具
    └── workflows/
        └── code-review-workflow.ts    # 代码审查工作流
```

## API 端点

### POST /cr/webhook

接收 GitHub PR webhook 事件

**请求体**:
```json
{
  "action": "opened|synchronize|reopened",
  "number": 123,
  "pull_request": { ... },
  "repository": { ... }
}
```

### POST /cr/review

手动触发代码审查

**请求体**:
```json
{
  "owner": "username",
  "repo": "repository-name",
  "prNumber": 123
}
```

**响应**:
```json
{
  "message": "Code review completed",
  "success": true,
  "reviewId": 456789
}
```

## 开发指南

### 本地开发

```bash
# 安装依赖
pnpm install

# 配置环境变量
cp .env.example .env
# 编辑 .env 文件添加必要的 API keys

# 启动开发服务器
pnpm start:dev
```

### 自定义 Agents

你可以通过修改 `mastra/agents/` 目录下的文件来自定义 Agent 的行为：

```typescript
// mastra/agents/security-agent.ts
export const SecurityAgent = new Agent({
  name: 'Security Agent',
  instructions: `你可以在这里自定义 Agent 的提示词...`,
  model: {
    provider: 'OPEN_AI',
    name: 'gpt-4o',
  },
  outputSchema: z.object({
    // 定义输出格式
  }),
});
```

### 添加新的 Agent

1. 在 `mastra/agents/` 下创建新的 Agent 文件
2. 在 `mastra/index.ts` 中注册 Agent
3. 在 `workflows/code-review-workflow.ts` 中集成新的 Agent

## 常见问题

### Q: 如何更改审查的严格程度？
A: 修改各个 Agent 的 `instructions` 提示词，调整检查的重点和严格程度。

### Q: 审查评论语言可以切换吗？
A: 可以。在 Summary Agent 的 instructions 中指定输出语言（中文/英文）。

### Q: 如何禁用某个类型的检查？
A: 在 workflow 中注释掉相应的 Agent 步骤，或者在 Agent 的 instructions 中说明跳过特定类型的检查。

### Q: API 调用费用如何？
A: 系统使用 OpenAI GPT-4o 模型。每次 PR 审查会进行 3 次 Agent 调用（Security + Style + Summary）。建议监控 OpenAI 使用量。

## 技术栈

- **Mastra**: TypeScript AI Agent 框架
- **NestJS**: 后端服务框架
- **OpenAI GPT-4o**: 大语言模型
- **GitHub API**: PR 数据获取和评论发布
- **GitHub Actions**: CI/CD 自动化

## 参考资料

- [Mastra 官方文档](https://mastra.ai/)
- [Mastra GitHub PR Review Bot](https://agenthicks.com/github-repos/mastra-pr-reviewer)
- [GitHub API 文档](https://docs.github.com/en/rest)

## 许可证

与项目主许可证相同
