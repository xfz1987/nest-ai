# Migration Guide: Cloudflare Worker → NestJS GraphQL

This document explains the migration from the Cloudflare Worker HTTP API to NestJS GraphQL API.

## Overview of Changes

### Architecture Comparison

| Aspect | Cloudflare Worker (Old) | NestJS GraphQL (New) |
|--------|------------------------|---------------------|
| Framework | Cloudflare Worker | NestJS |
| API Type | REST (HTTP endpoints) | GraphQL |
| Endpoint | `/api/analyze` (POST) | `/graphql` (POST) |
| Request Format | JSON body | GraphQL mutation |
| CORS | Manual headers | Built-in support |
| Validation | Manual function | NestJS validators + manual |
| Environment | Edge runtime | Node.js |

## API Comparison

### Old: Cloudflare Worker REST API

**Endpoint:** `POST /api/analyze`

**Request:**
```json
{
  "gender": "男",
  "age": 30,
  "height": 175,
  "weight": 70
}
```

**Response:**
```json
{
  "success": true,
  "data": { ... }
}
```

### New: NestJS GraphQL API

**Endpoint:** `POST /graphql`

**Request:**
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
    error
    message
  }
}
```

**Response:**
```json
{
  "data": {
    "analyzeNutrition": {
      "success": true,
      "data": "{ ... }",
      "error": null,
      "message": null
    }
  }
}
```

## Code Structure Comparison

### Old: Single Worker File

```
worker.ts
├── export default { fetch() }
├── validateInput()
└── mastra workflow call
```

### New: NestJS Module Structure

```
src/nutrition/
├── dto/
│   ├── nutrition-request.input.ts     # GraphQL input type
│   └── nutrition-response.dto.ts      # GraphQL response type
├── mastra/
│   ├── agents/
│   ├── workflows/
│   ├── tools/
│   └── index.ts
├── nutrition.module.ts                # Module definition
├── nutrition.resolver.ts              # GraphQL resolver (controller)
└── nutrition.service.ts               # Business logic
```

## Key Differences

### 1. Input Validation

**Old (Cloudflare Worker):**
```typescript
function validateInput(body: any): { valid: boolean; error?: string } {
  if (!body.gender || !['男', '女'].includes(body.gender)) {
    return { valid: false, error: '性别必须是"男"或"女"' };
  }
  // ...
}
```

**New (NestJS):**
```typescript
// In DTO
@InputType()
export class NutritionRequestInput {
  @Field(() => String)
  gender: '男' | '女';
  // ...
}

// In Service
private validateInput(input: NutritionRequestInput): void {
  if (!['男', '女'].includes(input.gender)) {
    throw new BadRequestException('性别必须是"男"或"女"');
  }
  // ...
}
```

### 2. Environment Variables

**Old (Cloudflare Worker):**
```typescript
interface Env {
  OPENAI_API_KEY: string;
  USE_AGENT_FOR_ANALYSIS?: string;
}

// In fetch handler
if (env.OPENAI_API_KEY) {
  process.env.OPENAI_API_KEY = env.OPENAI_API_KEY;
}
```

**New (NestJS):**
```typescript
constructor(private configService: ConfigService) {
  const apiKey = this.configService.get<string>('OPENAI_API_KEY');
  if (apiKey) {
    process.env.OPENAI_API_KEY = apiKey;
  }
}
```

### 3. Workflow Execution

**Both implementations use the same Mastra workflow:**

```typescript
const workflow = mastra.getWorkflow('nutritionWorkflow');
const run = await workflow.createRunAsync();
const result = await run.start({
  inputData: { gender, age, height, weight }
});
```

### 4. Error Handling

**Old (Cloudflare Worker):**
```typescript
catch (error) {
  return Response.json({
    success: false,
    error: 'Internal Server Error',
    message: error.message
  }, { status: 500 });
}
```

**New (NestJS):**
```typescript
catch (error) {
  if (error instanceof BadRequestException) {
    throw error; // NestJS handles HTTP status
  }
  throw new InternalServerErrorException(error.message);
}
```

## Migration Checklist

- [x] Create DTOs for GraphQL input and output types
- [x] Implement GraphQL resolver with `@Mutation` decorator
- [x] Move business logic to service layer
- [x] Integrate ConfigService for environment variables
- [x] Implement validation in service
- [x] Use NestJS exception handling
- [x] Register module in AppModule
- [x] Test GraphQL endpoint

## Client Migration Examples

### Old Client (REST)

```javascript
const response = await fetch('https://api.example.com/api/analyze', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    gender: "男",
    age: 30,
    height: 175,
    weight: 70
  })
});

const result = await response.json();
console.log(result.data);
```

### New Client (GraphQL)

```javascript
const response = await fetch('http://localhost:3111/graphql', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({
    query: `
      mutation AnalyzeNutrition($input: NutritionRequestInput!) {
        analyzeNutrition(input: $input) {
          success
          data
          error
          message
        }
      }
    `,
    variables: {
      input: {
        gender: "男",
        age: 30,
        height: 175,
        weight: 70
      }
    }
  })
});

const result = await response.json();
console.log(result.data.analyzeNutrition);
```

## Benefits of New Architecture

1. **Type Safety**: GraphQL schema provides strong typing
2. **Introspection**: Automatic API documentation via GraphQL schema
3. **Modularity**: Clear separation of concerns (resolver, service, DTOs)
4. **Scalability**: Easy to add more queries/mutations
5. **Testing**: Better testability with NestJS dependency injection
6. **Flexibility**: Can query exactly the fields needed
7. **Development Tools**: GraphQL Playground for testing

## Running the Application

### Development
```bash
npm run start:dev
```

### Production
```bash
npm run build
npm run start:prod
```

### Testing GraphQL API
Access GraphQL Playground at: `http://localhost:3111/graphql` (if enabled)

Or use curl:
```bash
curl -X POST http://localhost:3111/graphql \
  -H "Content-Type: application/json" \
  -d '{"query":"mutation { analyzeNutrition(input: { gender: \"男\", age: 30, height: 175, weight: 70 }) { success data } }"}'
```

## Next Steps

1. Enable GraphQL Playground for development (set `playground: true` in GraphQLModule)
2. Add authentication/authorization if needed
3. Implement GraphQL subscriptions for real-time updates (optional)
4. Add more queries/mutations as needed
5. Implement rate limiting
6. Add request logging and monitoring
