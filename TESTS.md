# TESTS.md

## Overview

TokenWise uses **Vitest** for automated testing. The current test suite contains **33 tests across four test files**.

The tests cover deterministic cost calculations, model recommendations, structured AI intake validation, and natural-language workload parsing.

## Test Environment

- **Test framework:** Vitest
- **Language:** TypeScript
- **Test files:** 4
- **Total automated tests:** 33
- **CI test command:** `npm run test:run`

## How to Run

Run the following commands from the project root:

```bash
npm install
npm run typecheck
npm run lint
npm run test:run
npm run build
```

Use `npm run test:run` for a single test execution suitable for local verification and CI. The `npm test` command starts Vitest in watch mode.

## Automated Test Files

### 1. `tests/cost-engine.test.ts`

**Tests: 11**

Tests the deterministic cost calculation and savings engine.

Coverage:

1. Calculates normal monthly input and output token costs.
2. Calculates prompt caching savings correctly.
3. Applies batch discounts only to eligible traffic.
4. Verifies caching and batch savings are not double-counted.
5. Rejects invalid workload percentages.
6. Rejects unavailable model pricing.
7. Calculates monthly and annual savings correctly.
8. Handles zero requests without producing costs.
9. Rejects negative token usage.
10. Rejects non-integer request and token counts.
11. Rejects token usage exceeding the safe integer range.

**Purpose:** Ensures that cost calculations are mathematically consistent and that invalid workload or pricing inputs are rejected.

### 2. `tests/recommendations.test.ts`

**Tests: 13**

Tests the model recommendation and optimization logic.

Coverage:

1. Returns recommendations with positive monthly savings.
2. Reconciles optimization savings components with total monthly savings.
3. Does not recommend a model that fails to reduce total cost.
4. Returns zero batch savings when batch eligibility is zero.
5. Limits recommendations to a maximum of three.
6. Sorts recommendations by monthly cost in ascending order.
7. Returns no recommendations when the current model is unavailable.
8. Recommends only models supporting the selected chat task.
9. Recommends only models supporting code generation.
10. Preserves recommendations when no task is selected.
11. Returns valid optimization strategies.
12. Calculates committed-capacity savings when enabled.
13. Supports a custom routing percentage.

**Purpose:** Ensures recommendations are relevant, cost-effective, correctly ranked, and consistent in their savings breakdown.

### 3. `tests/intake-validation.test.ts`

**Tests: 4**

Tests validation of structured workload data produced by the AI intake process.

Coverage:

1. Accepts valid structured workload output.
2. Accepts multiple valid workloads.
3. Rejects invalid workload values and unsupported fields.
4. Rejects an empty workload list.

**Purpose:** Ensures structured intake data is validated before it is used by the application's calculation and recommendation logic.

### 4. `tests/intake-parser.test.ts`

**Tests: 5**

Tests natural-language workload parsing and extraction.

Coverage:

1. Recognizes GPT-5.4 mini, assigns the OpenAI provider, and extracts request and token quantities.
2. Recognizes Mistral Large 4 and assigns the Mistral provider.
3. Recognizes the Anthropic provider when no specific model is provided.
4. Does not invent a model or provider when neither is specified.
5. Returns an empty object for an empty workload description.

**Purpose:** Ensures that workload descriptions can be converted into structured information and that the parser avoids inventing unsupported model or provider details.

## Test Results

Latest observed local test execution:

| Test file | Tests | Result |
|---|---:|---|
| `cost-engine.test.ts` | 11 | Passed |
| `recommendations.test.ts` | 13 | Passed |
| `intake-validation.test.ts` | 4 | Passed |
| `intake-parser.test.ts` | 5 | Passed |
| **Total** | **33** | **All passed** |

**Result:** 4 test files passed, with 33 of 33 tests passing.

The latest reported verification also passed TypeScript type-checking, ESLint, and the Next.js production build.

## Quality and Reliability

The automated suite checks:

- Correct token-based cost calculations.
- Prompt caching and batch discount calculations.
- Prevention of double-counting optimization savings.
- Consistency between individual savings components and total savings.
- Model recommendation validity and ordering.
- Structured workload output validation.
- Natural-language workload parsing.
- Rejection of invalid numeric values and unsupported data.
- Avoidance of unsupported model and provider assumptions.

## Testing Limitations

- The intake parser tests verify deterministic mock parsing, not live LLM extraction.
- The structured intake validation tests verify schema validation, not successful communication with an external AI provider.
- Live OpenAI API integration and actual provider billing have not been verified in the current submission.
- The test suite does not replace production integration testing.

## Future Test Improvements

Potential additions include:

- Tests for API route error handling.
- Tests for malformed and unexpected live LLM responses.
- Tests for pricing data completeness and freshness.
- Tests for API rate limits and daily spending limits.
- Integration tests for report creation and persistence.
- Integration tests for Supabase reservation, settlement, and release behavior.