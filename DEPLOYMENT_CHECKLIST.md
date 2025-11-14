# 📋 Cloudflare Workers 部署检查清单

使用此清单确保你的部署流程顺利完成。

## ✅ 部署前检查

### 1. 账户和工具准备
- [ ] 已注册 Cloudflare 账户
- [ ] 已安装 Node.js 18+
- [ ] 已安装 pnpm
- [ ] 已安装 wrangler CLI (`pnpm install -g wrangler`)

### 2. 项目准备
- [ ] 已克隆/下载项目代码
- [ ] 运行 `pnpm install` 安装所有依赖
- [ ] 已获取 OpenAI API Key

### 3. 配置文件检查
- [ ] `wrangler.toml` 配置正确
- [ ] `src/worker-simple.ts` 存在
- [ ] `package.json` 包含 worker 相关脚本

## 🚀 部署步骤

### 步骤 1: 登录 Cloudflare
```bash
wrangler login
```
- [ ] 浏览器打开授权页面
- [ ] 成功授权
- [ ] 终端显示登录成功消息

### 步骤 2: 设置环境变量（Secret）
```bash
pnpm worker:secret
# 或
wrangler secret put OPENAI_API_KEY
```
- [ ] 输入 OpenAI API Key
- [ ] 确认 secret 设置成功
- [ ] （可选）运行 `wrangler secret list` 验证

### 步骤 3: 本地测试（可选但推荐）
```bash
# 创建本地环境变量文件
cp .dev.vars.example .dev.vars
# 编辑 .dev.vars，填入 API Key

# 启动本地开发服务器
pnpm worker:dev
```
- [ ] 本地服务器成功启动（端口 8787）
- [ ] 访问 `http://localhost:8787/health` 返回正常
- [ ] 测试 GraphQL 端点正常工作

### 步骤 4: 构建项目
```bash
pnpm build
```
- [ ] 构建成功完成
- [ ] 没有 TypeScript 错误
- [ ] `dist` 目录生成

### 步骤 5: 部署到 Cloudflare Workers
```bash
pnpm worker:deploy
# 或一键部署
pnpm deploy
```
- [ ] 部署命令成功执行
- [ ] 显示部署成功消息
- [ ] 获取到 Workers URL（`https://nest-worker.*.workers.dev`）

## ✅ 部署后验证

### 1. 健康检查
```bash
curl https://your-worker.workers.dev/health
```
- [ ] 返回状态码 200
- [ ] 响应包含 `status: "ok"`

### 2. GraphQL 端点测试
```bash
curl -X POST https://your-worker.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"{ hello }"}'
```
- [ ] 返回正确的 GraphQL 响应
- [ ] 没有错误信息

### 3. Chat API 测试
```bash
curl -X POST https://your-worker.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { chat(message: \"你好\") { message timestamp } }"}'
```
- [ ] OpenAI API 调用成功
- [ ] 返回 AI 生成的回复

### 4. Nutrition API 测试
```bash
curl -X POST https://your-worker.workers.dev/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { analyzeNutrition(input: { gender: \"男\", age: 30, height: 175, weight: 70 }) { success data message } }"
  }'
```
- [ ] 营养分析执行成功
- [ ] 返回分析结果数据

### 5. CORS 测试
从前端应用测试：
- [ ] 允许的源可以正常访问
- [ ] OPTIONS 预检请求成功
- [ ] 没有 CORS 错误

## 🔧 监控和维护

### 查看日志
```bash
pnpm worker:tail
```
- [ ] 实时日志正常显示
- [ ] 没有异常错误

### Cloudflare Dashboard 检查
访问 https://dash.cloudflare.com
- [ ] Workers 显示为 "Active"
- [ ] 查看请求统计正常
- [ ] 查看错误日志（应该为 0 或很少）

## 🌐 自定义域名设置（可选）

### 如果需要使用自定义域名

- [ ] 域名已添加到 Cloudflare
- [ ] DNS 记录配置正确
- [ ] 在 `wrangler.toml` 中配置 routes
- [ ] 重新部署
- [ ] 测试自定义域名访问

配置示例：
```toml
routes = [
  { pattern = "api.yideng.shop/*", zone_name = "yideng.shop" }
]
```

## 📊 性能和成本监控

- [ ] 设置使用量告警（在 Cloudflare Dashboard）
- [ ] 监控每日请求数
- [ ] 检查平均响应时间
- [ ] 确认在免费额度内（免费版：100,000 请求/天）

## 🐛 故障排查

如果遇到问题，依次检查：

1. **部署失败**
   - [ ] 检查 wrangler 登录状态
   - [ ] 验证 `wrangler.toml` 配置
   - [ ] 查看构建日志

2. **API 调用失败**
   - [ ] 验证 OPENAI_API_KEY 已设置
   - [ ] 检查 API Key 余额
   - [ ] 查看 Workers 日志

3. **CORS 错误**
   - [ ] 检查 `worker-simple.ts` CORS 配置
   - [ ] 确认前端域名在允许列表中

4. **超时错误**
   - [ ] 检查是否在免费版限制内（CPU 时间 10ms）
   - [ ] 考虑优化代码或升级计划

## 📝 更新和回滚

### 更新部署
```bash
# 修改代码后
pnpm build
pnpm worker:deploy
```
- [ ] 代码修改已测试
- [ ] 重新部署成功
- [ ] 验证新功能正常

### 回滚到之前版本
```bash
wrangler rollback
```
- [ ] 选择要回滚的版本
- [ ] 确认回滚成功
- [ ] 验证服务恢复正常

## ✨ 完成！

如果所有检查项都已完成 ✅，恭喜你成功部署了 NestJS GraphQL API 到 Cloudflare Workers！

## 📚 其他资源

- [快速部署指南](./DEPLOYMENT_GUIDE.md)
- [完整部署文档](./DEPLOYMENT.md)
- [API 使用文档](./API_USAGE.md)
- [Cloudflare Workers 文档](https://developers.cloudflare.com/workers/)

---

**提示**: 将此检查清单打印或保存，每次部署时参考使用。
