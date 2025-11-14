# Nutrition Module - Quick Start Guide

## 1. Start the Server

```bash
npm run start:dev
```

Server will start at: `http://localhost:3111`

## 2. GraphQL Endpoint

**URL:** `http://localhost:3111/graphql`

## 3. Quick Test

### Using cURL

```bash
curl -X POST http://localhost:3111/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { analyzeNutrition(input: { gender: \"男\", age: 30, height: 175, weight: 70 }) { success data error message } }"
  }'
```

### Using JavaScript

```javascript
const analyzeNutrition = async (gender, age, height, weight) => {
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
        input: { gender, age, height, weight }
      }
    })
  });

  const result = await response.json();
  return result.data.analyzeNutrition;
};

// Usage
const result = await analyzeNutrition("男", 30, 175, 70);
console.log(JSON.parse(result.data));
```

### Using GraphQL Playground

1. Enable playground in `app.module.ts`:
   ```typescript
   GraphQLModule.forRoot<ApolloDriverConfig>({
     // ...
     playground: true,  // Change this to true
   })
   ```

2. Open browser: `http://localhost:3111/graphql`

3. Run mutation:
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

## 4. Input Parameters

| Field | Type | Range | Description |
|-------|------|-------|-------------|
| gender | String | "男" or "女" | Gender |
| age | Int | 1-120 | Age in years |
| height | Float | 50-250 | Height in cm |
| weight | Float | 10-300 | Weight in kg |

## 5. Response Format

```json
{
  "data": {
    "analyzeNutrition": {
      "success": true,
      "data": "{...}",     // JSON string with analysis results
      "error": null,
      "message": null
    }
  }
}
```

## 6. Example Response Data (Parsed)

```json
{
  "userInfo": {
    "gender": "男",
    "age": 30,
    "height": 175,
    "weight": 70
  },
  "healthAnalysis": {
    "status": "0",
    "isFat": "0",
    "target": [56.7, 79.3],
    "suggestions": "您的体重处于健康范围，请保持良好的生活习惯。",
    "basis": "根据 WHO BMI 标准..."
  },
  "dietPlan": {
    "breakfast": {
      "foods": ["燕麦粥", "鸡蛋", "香蕉", "坚果"],
      "calories": 500,
      "notes": "..."
    },
    "lunch": { ... },
    "dinner": { ... }
  },
  "exercisePlan": {
    "type": "有氧运动与力量训练",
    "activities": ["慢跑", "哑铃训练", "瑜伽"],
    "duration": "每天30-60分钟",
    "intensity": "中等强度",
    "notes": "..."
  },
  "summary": "...",
  "generatedAt": "2025-11-13T16:05:45.827Z",
  "analysisMode": "快速计算"
}
```

## 7. Error Handling

### Validation Error (400)
```json
{
  "errors": [{
    "message": "年龄必须是 1-120 之间的数字",
    "extensions": {
      "code": "BAD_USER_INPUT"
    }
  }]
}
```

### Server Error (500)
```json
{
  "data": {
    "analyzeNutrition": {
      "success": false,
      "data": null,
      "error": "Workflow Error",
      "message": "Workflow execution failed"
    }
  }
}
```

## 8. Environment Setup

Create `.env` file:
```env
OPENAI_API_KEY=your_openai_api_key
USE_AGENT_FOR_ANALYSIS=true
```

## 9. File Structure

```
src/nutrition/
├── dto/
│   ├── nutrition-request.input.ts
│   └── nutrition-response.dto.ts
├── mastra/
│   └── ... (workflow implementation)
├── nutrition.module.ts
├── nutrition.resolver.ts
├── nutrition.service.ts
└── README.md
```

## 10. Common Issues

### Issue: "OPENAI_API_KEY is not set"
**Solution:** Add `OPENAI_API_KEY` to `.env` file

### Issue: "Workflow not found"
**Solution:** Check that `mastra/index.ts` exports the workflow correctly

### Issue: GraphQL validation errors
**Solution:** Ensure all required fields are provided and within valid ranges

## Need More Help?

- See `README.md` for detailed documentation
- See `MIGRATION_GUIDE.md` for migration from Cloudflare Worker
- Check `test-query.graphql` for example queries
