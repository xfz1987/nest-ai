# Chat API 使用说明

本项目同时提供 **REST API** 和 **GraphQL API** 两种方式访问聊天功能。

## REST API Vs GraphQL API

- REST API → Controller（控制器）
- GraphQL → Resolver（解析器）

## 启动服务

```bash
# 开发模式
npm run start:dev

# 生产模式
npm run build
npm run start:prod
```

服务将在 `http://localhost:3111` 启动

---

## 方式一：REST API

### 端点

```
POST http://localhost:3111/v1/chat
```

### 请求头

```
Content-Type: application/json
```

### 请求体

```json
{
  "message": "你好，请介绍一下自己"
}
```

### 响应

```json
{
  "message": "AI 的回复内容...",
  "timestamp": "2025-11-13T10:30:00.000Z"
}
```

### cURL 示例

```bash
curl -X POST http://localhost:3111/v1/chat \
  -H "Content-Type: application/json" \
  -d '{"message": "你好，请介绍一下自己"}'
```

### JavaScript Fetch 示例

```javascript
const response = await fetch('http://localhost:3111/v1/chat', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    message: '你好，请介绍一下自己',
  }),
});

const data = await response.json();
console.log(data.message);
```

---

## 方式二：GraphQL API

### 端点

```
POST http://localhost:3111/graphql
```

### GraphQL Playground

开发环境下可以访问：`http://localhost:3111/graphql`

### 查询示例

#### 测试查询

```graphql
query {
  hello
}
```

#### 聊天 Mutation

```graphql
mutation {
  chat(input: { message: "你好，请介绍一下自己" }) {
    message
    timestamp
  }
}
```

#### 使用变量

```graphql
mutation ChatWithAI($input: ChatMessageInput!) {
  chat(input: $input) {
    message
    timestamp
  }
}
```

**变量**:

```json
{
  "input": {
    "message": "你好，请介绍一下自己"
  }
}
```

### JavaScript Fetch 示例

```javascript
const response = await fetch('http://localhost:3111/graphql', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    query: `
      mutation ($input: ChatMessageInput!) {
        chat(input: $input) {
          message
          timestamp
        }
      }
    `,
    variables: {
      input: {
        message: '你好，请介绍一下自己',
      },
    },
  }),
});

const data = await response.json();
console.log(data.data.chat.message);
```

---

## CORS 配置

已配置允许以下来源访问：

- `http://localhost:5173` (本地开发)
- `https://xfz-chatbot-frontend.pages.dev` (前端部署)
- `https://yideng.shop` (自定义域名)

如需添加其他来源，请修改 `src/main.ts` 中的 CORS 配置。

---

## 环境变量

需要在 `.env` 文件中配置：

```env
OPENAI_API_KEY=your_openai_api_key_here
PORT=3111
```

---

## API Schema

### ChatMessageInput

```typescript
{
  message: string; // 用户发送的消息
}
```

### ChatResponse

```typescript
{
  message: string; // AI 回复的消息
  timestamp: string; // ISO 8601 格式的时间戳
}
```

---

## 错误处理

### 错误响应示例

```json
{
  "statusCode": 500,
  "message": "Failed to get response from AI: API key is invalid",
  "error": "Internal Server Error"
}
```

### 常见错误

- **401/403**: OpenAI API Key 无效或未设置
- **429**: OpenAI API 速率限制
- **500**: 服务器内部错误
- **400**: 请求参数错误

---

## 推荐使用场景

- **外部前端应用**: 使用 **GraphQL API** (更灵活，可以精确控制返回字段)
- **内部服务调用**: 使用 **REST API** (更简单，无需学习 GraphQL)
- **移动应用**: 两种方式都可以，GraphQL 可以减少网络传输
- **测试调试**: 使用 GraphQL Playground 更方便
