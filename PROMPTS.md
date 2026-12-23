# TokenWise — AI Intake Prompts

**Last reviewed:** 2026-12-23

## 1. Purpose

TokenWise converts a user's natural-language description of AI usage into structured workload data.

The intake endpoint supports two modes:

- **Live mode:** Sends the workload description to an OpenAI-compatible chat completions API.
- **Mock mode:** Uses deterministic keyword-based extraction without calling an external AI provider.

The LLM is responsible only for structured data extraction. Cost calculations and model recommendations are handled by application code.

## 2. Live AI configuration

The intake endpoint uses these configuration values:

| Setting | Implementation |
|---|---|
| Default model | `gpt-5.4-mini` |
| Environment variable for model | `OPENAI_MODEL` |
| API key | `OPENAI_API_KEY` |
| Optional API base URL | `OPENAI_BASE_URL` |
| Maximum description length | 5,000 characters |
| Maximum output tokens | 1,500 |
| Request timeout | 15 seconds |
| Response format | JSON object |
| Temperature | 0 |

The API key is accessed server-side and is not intended to be exposed to browser code.

## 3. Actual system prompt

The following is the system prompt currently defined in `app/api/intake/route.ts`.

```text
Convert the user's description into structured JSON.

Return:
{
  "workloads": [{
    "name": "string",
    "provider": "OpenAI | Anthropic | Google | Mistral | DeepSeek | Groq",
    "model": "string",
    "requests": 1000,
    "inputTokens": 1000,
    "outputTokens": 500,
    "task": "chat | classification_extraction | summarization | code_generation | rag_qa | agentic",
    "quality": "frontier | good_enough | cheapest",
    "repeatedPrefixPercent": 0,
    "batchEligiblePercent": 0
  }]
}

Rules:
- Extract up to 20 workloads.
- Never invent numerical values.
- Missing numerical values use 0, except requests must be positive.
- Missing provider uses OpenAI.
- Missing model uses GPT-5.2.
- Missing workload name uses Unnamed workload.
- Use only allowed enum values.
- Return JSON only.
```

**Implementation note:** The prompt's instruction to use zero for missing numerical values is a fallback convention. It does not establish that the user's actual usage is zero. The application should require users to review and correct extracted values before relying on estimates.

## 4. Expected output structure

The live endpoint expects this structure:

```json
{
  "workloads": [
    {
      "name": "Customer support chatbot",
      "provider": "OpenAI",
      "model": "GPT-5.2",
      "requests": 40000,
      "inputTokens": 2000,
      "outputTokens": 500,
      "task": "chat",
      "quality": "good_enough",
      "repeatedPrefixPercent": 60,
      "batchEligiblePercent": 20
    }
  ]
}
```

This is an illustrative example, not a guaranteed output from every LLM request.

## 5. Supported values

### Providers

- OpenAI
- Anthropic
- Google
- Mistral
- DeepSeek
- Groq

### Task types

| Value | Meaning |
|---|---|
| `chat` | General-purpose conversational workloads |
| `classification_extraction` | Classification and structured extraction |
| `summarization` | Text summarization |
| `code_generation` | Code generation |
| `rag_qa` | Retrieval-augmented generation and question answering |
| `agentic` | Agentic and multi-step workflows |

### Quality requirements

| Value | Meaning |
|---|---|
| `frontier` | Highest capability requirement |
| `good_enough` | Balanced quality and cost |
| `cheapest` | Cost-sensitive workloads |

These are application-level categories, not guarantees of equivalent model performance.

## 6. Output validation

The endpoint validates the AI response through `validateIntakeOutput()` in `lib/intake-validation.ts`.

The Zod schema checks:

- Workload name is a non-empty string.
- Provider belongs to the supported provider list.
- Model is a non-empty string.
- Request count is a positive integer.
- Input and output token counts are non-negative integers.
- Task type belongs to the supported enum.
- Quality requirement belongs to the supported enum.
- Repeated-prefix percentage is between 0 and 100.
- Batch-eligible percentage is between 0 and 100.
- The response contains between 1 and 20 workloads.
- Unexpected object properties are rejected.

The endpoint also rejects malformed JSON before schema validation.

Invalid AI output is not returned as a successful intake result.

## 7. Mock mode

Mock mode is enabled through:

```env
AI_INTAKE_MODE=mock
```

When enabled:

1. The endpoint does not call the external AI provider.
2. It identifies likely task types using keyword matching.
3. It identifies providers using provider-name keywords.
4. It selects a representative model name based on the detected provider.
5. It generates a demonstration workload with fixed sample values.
6. It validates the generated result using the same Zod validation function.
7. It returns a response marked with `mode: "mock"`.

Mock mode is useful for local development and demonstrations when live API credentials or billing access are unavailable.

**Important:** Mock output is demonstration data. It must not be represented as a real extraction of the user's usage.

## 8. Error handling and fallback behavior

| Condition | Endpoint behavior |
|---|---|
| Request body is invalid JSON | Returns HTTP 400 |
| Description is missing or invalid | Returns HTTP 400 |
| Request body exceeds the size limit | Returns HTTP 413 |
| Live API key is missing | Returns HTTP 503 |
| AI reservation is rejected | Returns HTTP 429 or 503 |
| Provider request fails | Returns HTTP 502 |
| Provider request times out | Returns HTTP 504 |
| Provider returns malformed JSON | Returns HTTP 502 |
| AI output fails schema validation | Returns HTTP 422 |
| Usage cannot be reconciled | Returns HTTP 503 |

Manual workload entry remains an alternative when AI intake is unavailable.

## 9. AI spending safeguards

The live intake endpoint implements server-side usage controls:

- Maximum request body size: 12,000 bytes.
- Maximum description length: 5,000 characters.
- Maximum generated output: 1,500 tokens.
- Request timeout: 15 seconds.
- A reservation is requested before calling the provider.
- Reservation and settlement are handled through Supabase RPC functions.
- A daily AI usage budget of $5 is enforced through the reservation system.
- Hourly request-limit failures return HTTP 429.
- Provider usage is reconciled against the reservation.

The mock path does not call the external provider and reports zero provider cost.

## 10. Financial calculation boundary

The LLM does not calculate:

- Monthly token usage.
- Model pricing.
- Current monthly spend.
- Potential savings.
- Cache savings.
- Batch savings.
- Model-switching savings.

These operations belong to deterministic application logic.

This separation makes cost calculations reproducible for the same validated workload and pricing data.

## 11. Known limitations

1. Mock mode uses keyword matching and fixed sample values; it is not equivalent to live AI extraction.
2. The live system prompt contains defaults for missing fields, which can produce assumptions that users need to review.
3. The prompt does not currently return an `inferredFields` array or a clarification-question structure.
4. Live provider behavior must be tested with valid API credentials and available billing.
5. Schema validation checks data structure and allowed values; it does not establish that extracted usage figures are factually correct.
6. The application must not treat a syntactically valid response as proof that its estimates are accurate.

## 12. Source files

| File | Responsibility |
|---|---|
| `app/api/intake/route.ts` | Live and mock intake, provider request, spending controls, response handling |
| `lib/intake-validation.ts` | Zod schemas and output validation |
| `app/components/IntakeAssistant.tsx` | Intake user interface |
| `tests/intake-validation.test.ts` | Automated intake validation tests |

