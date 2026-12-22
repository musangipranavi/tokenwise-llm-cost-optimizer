
# TokenWise — Testing Documentation

**Last verified:** 2026-12-21  
**Testing framework:** Vitest 4.1.12

## 1. Testing Objectives

The purpose of the TokenWise test suite is to verify:

- Correct monthly cost calculations.
- Correct application of caching and batch discounts.
- Accurate savings attribution.
- Recommendation eligibility and ranking.
- Workload input validation.
- Handling of invalid or unavailable data.

The cost engine and recommendation engine must produce deterministic results for identical inputs and pricing data.

## 2. Testing Tools

| Tool | Purpose |
|---|---|
| Vitest | Automated unit testing |
| TypeScript | Static type checking |
| ESLint | Code quality and lint checks |
| Zod | Runtime input validation |

## 3. Test Files

### 3.1 Cost Engine Tests

**File:** `tests/cost-engine.test.ts`

Total tests: 11

Coverage includes:
- Monthly token cost calculation.
- Input and output cost separation.
- Cached-input cost calculation.
- Batch discount calculation.
- Combined optimization calculations.
- Validation of invalid workload values.
- Savings calculation behavior.

### 3.2 Intake Validation Tests

**File:** `tests/intake-validation.test.ts`

Total tests: 4

Coverage includes:
- Valid workload data.
- Invalid workload data.
- Schema validation.
- Rejection of unsupported or invalid values.

### 3.3 Recommendation Tests

**File:** `tests/recommendations.test.ts`

Total tests: 7

Coverage includes:
- Positive monthly savings.
- Reconciliation of savings components.
- Exclusion of recommendations that do not reduce total cost.
- Zero batch savings when batch eligibility is zero.
- Maximum recommendation count.
- Recommendation sorting by monthly cost.
- Handling of an unavailable current model.

## 4. Test Execution

Run the following commands from the project root.

### TypeScript check

```bash
npm run typecheck
```

Expected result: no TypeScript errors.

### Lint check

```bash
npm run lint
```

Expected result: no ESLint errors.

### Automated tests

```bash
npm run test:run
```

Expected result: all test files and test cases pass.

## 5. Latest Verified Results

The following results were observed in the local development environment on December 21, 2026.

| Check | Result |
|---|---|
| TypeScript | Passed |
| ESLint | Passed |
| Cost engine tests | 11 passed |
| Intake validation tests | 4 passed |
| Recommendation tests | 7 passed |
| Total test files | 3 passed |
| Total test cases | 22 passed |

### Test summary

```text
Test Files  3 passed (3)
Tests       22 passed (22)
```

The Vite configuration displayed a warning concerning native configuration loading and ESM syntax in `vitest.config.ts`. This warning did not prevent the tests from passing.

## 6. Important Test Limitations

Passing unit tests does not establish that the complete application is production-ready.

Additional testing is required for:

- Real provider pricing accuracy.
- Current model availability.
- Provider-specific cache billing.
- Time-dependent pricing.
- AI intake behavior with a live API key.
- Supabase persistence and access control.
- Resend email delivery.
- Public report redaction.
- API rate limiting under concurrent requests.
- Browser compatibility and responsive layouts.
- Accessibility and performance.
- Production deployment.

## 7. Future Testing Improvements

1. Add integration tests for API endpoints.
2. Add tests for AI intake timeout and malformed responses.
3. Add tests for daily AI spending limits.
4. Add tests for report privacy and public access.
5. Add tests for lead submission rate limiting.
6. Add end-to-end browser tests.
7. Add CI execution on every pull request.
8. Add performance and accessibility testing.

## 8. Quality Assurance Policy

A code change should not be considered verified until:

1. TypeScript checks pass.
2. ESLint checks pass.
3. Automated tests pass.
4. Relevant integration behavior is tested.
5. Pricing changes are checked against official provider documentation.

Test results must reflect actual execution. Do not report planned or unexecuted tests as passed.
