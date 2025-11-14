# Nutrition Analysis Module

This module provides nutrition analysis functionality using GraphQL API and Mastra workflow integration.

## GraphQL Mutation

### `analyzeNutrition`

Analyze nutrition requirements based on user's physical characteristics.

**Input:**
```graphql
input NutritionRequestInput {
  gender: String!    # "男" or "女"
  age: Int!          # 1-120
  height: Float!     # 50-250 (cm)
  weight: Float!     # 10-300 (kg)
}
```

**Output:**
```graphql
type NutritionResponse {
  success: Boolean!
  data: String       # JSON string containing analysis results
  error: String
  message: String
}
```

## Usage Examples

### Using GraphQL Query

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

### Using JavaScript/TypeScript Fetch

```javascript
const response = await fetch('http://localhost:3000/graphql', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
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

### Using cURL

```bash
curl -X POST http://localhost:3000/graphql \
  -H "Content-Type: application/json" \
  -d '{
    "query": "mutation { analyzeNutrition(input: { gender: \"男\", age: 30, height: 175, weight: 70 }) { success data error message } }"
  }'
```

## Validation Rules

- **gender**: Must be "男" or "女"
- **age**: Must be between 1 and 120
- **height**: Must be between 50 and 250 (cm)
- **weight**: Must be between 10 and 300 (kg)

## Environment Variables

Make sure the following environment variables are set in your `.env` file:

```
OPENAI_API_KEY=your_openai_api_key
USE_AGENT_FOR_ANALYSIS=true  # optional
```

## Module Structure

```
src/nutrition/
├── dto/
│   ├── nutrition-request.input.ts    # GraphQL input type
│   └── nutrition-response.dto.ts     # GraphQL response type
├── mastra/
│   ├── agents/                       # Mastra agents
│   ├── workflows/                    # Mastra workflows
│   ├── tools/                        # Mastra tools
│   └── index.ts                      # Mastra instance
├── nutrition.module.ts               # NestJS module
├── nutrition.resolver.ts             # GraphQL resolver
├── nutrition.service.ts              # Business logic
└── README.md                         # This file
```

## Error Handling

The API returns appropriate error messages for:
- Invalid input validation
- Workflow execution failures
- Internal server errors

Example error response:
```json
{
  "success": false,
  "error": "Validation Error",
  "message": "年龄必须是 1-120 之间的数字"
}
```

## Testing with GraphQL Playground

If GraphQL Playground is enabled, you can access it at:
```
http://localhost:3000/graphql
```

Use the interactive interface to test the mutation and view the schema documentation.
