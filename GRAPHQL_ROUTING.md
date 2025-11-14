# GraphQL Resolver 路由说明

## GraphQL 路由机制

在 GraphQL 中，**所有请求都发送到同一个端点** (`/graphql`)，然后通过 **操作名称** 来路由到不同的 Resolver。

---

## 示例：多个 Resolver

假设你的项目有多个 Resolver：

### chat.resolver.ts
```typescript
@Resolver()
export class ChatResolver {
  @Query(() => String)
  hello(): string {
    return 'Hello from Chat!';
  }

  @Mutation(() => ChatResponse)
  async chat(@Args('input') input: ChatMessageInput): Promise<ChatResponse> {
    // 处理聊天逻辑
  }
}
```

### user.resolver.ts
```typescript
@Resolver()
export class UserResolver {
  @Query(() => User)
  getUser(@Args('id') id: string): User {
    // 获取用户信息
  }

  @Mutation(() => User)
  createUser(@Args('input') input: CreateUserInput): User {
    // 创建用户
  }
}
```

### product.resolver.ts
```typescript
@Resolver()
export class ProductResolver {
  @Query(() => [Product])
  getProducts(): Product[] {
    // 获取产品列表
  }

  @Mutation(() => Product)
  createProduct(@Args('input') input: CreateProductInput): Product {
    // 创建产品
  }
}
```

---

## 路由规则

GraphQL 会根据 **操作名称**（Query/Mutation 的方法名）自动路由到对应的 Resolver：

### 自动生成的 Schema
```graphql
type Query {
  hello: String!           # → ChatResolver.hello()
  getUser(id: String!): User!        # → UserResolver.getUser()
  getProducts: [Product!]!           # → ProductResolver.getProducts()
}

type Mutation {
  chat(input: ChatMessageInput!): ChatResponse!     # → ChatResolver.chat()
  createUser(input: CreateUserInput!): User!        # → UserResolver.createUser()
  createProduct(input: CreateProductInput!): Product!  # → ProductResolver.createProduct()
}
```

---

## 前端如何调用特定的 Resolver

### 调用 ChatResolver.chat()
```javascript
const response = await fetch('http://localhost:3111/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `
      mutation {
        chat(input: { message: "Hello" }) {
          message
          timestamp
        }
      }
    `
  })
});
```

### 调用 UserResolver.getUser()
```javascript
const response = await fetch('http://localhost:3111/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `
      query {
        getUser(id: "123") {
          id
          name
          email
        }
      }
    `
  })
});
```

### 调用 ProductResolver.getProducts()
```javascript
const response = await fetch('http://localhost:3111/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `
      query {
        getProducts {
          id
          name
          price
        }
      }
    `
  })
});
```

---

## 关键点

### 1. **操作名称必须唯一**
```typescript
// ❌ 错误：两个 Resolver 中有重复的操作名
@Resolver()
export class ChatResolver {
  @Query(() => String)
  hello(): string { ... }  // 操作名: hello
}

@Resolver()
export class UserResolver {
  @Query(() => String)
  hello(): string { ... }  // 操作名: hello (冲突!)
}

// ✅ 正确：使用不同的操作名
@Resolver()
export class ChatResolver {
  @Query(() => String)
  chatHello(): string { ... }  // 操作名: chatHello
}

@Resolver()
export class UserResolver {
  @Query(() => String)
  userHello(): string { ... }  // 操作名: userHello
}
```

### 2. **GraphQL 自动合并所有 Resolver**
NestJS 会自动扫描所有带 `@Resolver()` 装饰器的类，并将它们合并到一个统一的 GraphQL Schema 中。

### 3. **前端通过操作名称调用**
前端只需要知道操作的名称（如 `chat`, `getUser`, `getProducts`），GraphQL 会自动路由到正确的 Resolver 方法。

---

## 与 REST API 的对比

### REST API（使用 Controller）
```
POST /v1/chat          → ChatController.sendMessage()
GET  /v1/users/:id     → UserController.getUser()
GET  /v1/products      → ProductController.getProducts()
```
- 通过 **URL 路径** 区分
- 每个端点有独立的路径

### GraphQL API（使用 Resolver）
```
POST /graphql  →  根据操作名称路由
  - chat          → ChatResolver.chat()
  - getUser       → UserResolver.getUser()
  - getProducts   → ProductResolver.getProducts()
```
- 通过 **操作名称** 区分
- 所有操作共享同一个端点 `/graphql`

---

## 最佳实践

### 1. **使用清晰的操作命名**
```typescript
// ✅ 好的命名
@Mutation(() => ChatResponse)
async chat(...) { }

@Mutation(() => ChatResponse)
async sendChatMessage(...) { }

// ❌ 不好的命名
@Mutation(() => ChatResponse)
async mutation1(...) { }
```

### 2. **按模块组织 Resolver**
```
src/
├── chat/
│   ├── chat.resolver.ts    # chat, sendMessage
│   ├── chat.service.ts
│   └── chat.module.ts
├── user/
│   ├── user.resolver.ts    # getUser, createUser, updateUser
│   ├── user.service.ts
│   └── user.module.ts
└── product/
    ├── product.resolver.ts # getProducts, createProduct
    ├── product.service.ts
    └── product.module.ts
```

### 3. **在 Module 中注册 Resolver**
```typescript
// chat.module.ts
@Module({
  providers: [ChatResolver, ChatService],
})
export class ChatModule {}

// user.module.ts
@Module({
  providers: [UserResolver, UserService],
})
export class UserModule {}

// app.module.ts
@Module({
  imports: [
    GraphQLModule.forRoot(...),
    ChatModule,
    UserModule,
  ],
})
export class AppModule {}
```

---

## 查看所有可用的操作

启动服务后，访问 GraphQL Playground (`http://localhost:3111/graphql`)，点击右侧的 **"DOCS"** 或 **"SCHEMA"** 标签，可以看到所有可用的 Query 和 Mutation。

![GraphQL Schema](https://i.imgur.com/example.png)

这样就能清楚地看到：
- 有哪些 Query 可以调用
- 有哪些 Mutation 可以调用
- 每个操作需要什么参数
- 每个操作返回什么数据

---

## 总结

| 特性 | REST API | GraphQL API |
|------|----------|-------------|
| 路由方式 | URL 路径 | 操作名称 |
| 端点 | 多个端点 | 单一端点 `/graphql` |
| 区分方式 | HTTP 方法 + 路径 | Query/Mutation 名称 |
| 命名冲突 | 不同路径可重名 | 操作名必须唯一 |
| 调试工具 | Postman, cURL | GraphQL Playground |

**关键点**：在 GraphQL 中，前端通过 **操作名称**（如 `chat`, `getUser`）来调用特定的 Resolver，而不是通过 URL 路径。所有请求都发送到同一个 `/graphql` 端点，GraphQL 引擎会根据操作名称自动路由到正确的 Resolver 方法。
