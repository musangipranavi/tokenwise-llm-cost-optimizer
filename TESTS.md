# TESTS.md

## Overview

TokenWise uses **Vitest** for automated testing. The test suite currently contains 28 tests across three test files.

The tests cover cost calculations, optimization recommendations, and validation of structured AI intake output.

## Test Environment

- **Test framework:** Vitest
- **Language:** TypeScript
- **Command:** `npm test`

### How to Run

Run the following command from the project root:

```bash
npm test
```

Vitest currently runs in watch mode. Press `q` to exit after the test results appear.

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

These tests validate the structured output validation layer; they do not represent live LLM API integration tests.

## Test Results

Latest observed test execution:

| Test file | Tests | Result |
|---|---:|---|
| `cost-engine.test.ts` | 11 | Passed |
| `recommendations.test.ts` | 13 | Passed |
| `intake-validation.test.ts` | 4 | Passed |
| **Total** | **28** | **All passed** |

**Result:** 3 test files passed, with 28 of 28 tests passing.

## Quality and Reliability

The automated suite checks:

- Correct token-based cost calculations.
- Prompt caching and batch discount calculations.
- Prevention of double-counting optimization savings.
- Consistency between individual savings components and total savings.
- Model recommendation validity and ordering.
- Input validation and rejection of unsupported data.
- Safe handling of invalid numeric values.

## Future Test Improvements

Potential additions include:

- Tests for API route error handling.
- Tests for LLM response parsing and malformed responses.
- Tests for pricing data completeness and freshness.
- Tests for API rate limits and daily spending limits.
- Integration tests for report creation and persistence.

