
# Project Retrospective — TokenWise

## 1. Project Overview

TokenWise is an LLM cost intelligence application designed to help teams understand their current language-model spending and identify potential cost optimizations.

The project focuses on workload-based cost estimation, model recommendations, prompt caching, batch processing, and routing workloads to more cost-effective models.

The objective is to provide transparent, explainable recommendations rather than simply suggesting the cheapest available model.

## 2. Key Technical Decisions

### Deterministic Cost Engine

Cost calculations are handled by application code instead of an LLM. This makes calculations reproducible, testable, and easier to audit.

### Separate AI Intake and Cost Calculation

The AI intake feature converts plain-English descriptions into structured workload information. The application validates the extracted data before passing it to the cost engine.

### Schema Validation

Zod is used to validate workload inputs and AI-generated structured output. Invalid or incomplete data should not be used for cost calculations.

### Savings Attribution

Optimization savings are separated into individual components:

- Model switching
- Prompt caching
- Batch processing

The calculation order is designed to prevent the same savings from being counted more than once.

### Pricing Transparency

Model pricing is maintained separately from calculation logic. Pricing information needs an official provider source and verification date before being treated as confirmed.

## 3. Challenges Encountered

### Provider Pricing Changes

Model pricing can change, and providers use different pricing structures. Some models also have conditional pricing.

**Lesson:** Pricing should be verified against official provider documentation. Unverified prices must not be presented as confirmed.

### Model Quality Comparison

A smaller model is not automatically suitable for every task. Model recommendations depend on task requirements and quality expectations.

**Lesson:** Model tiers are useful as an initial heuristic, but recommendations should eventually be supported by task-specific benchmark evidence.

### Avoiding Double-Counting

Caching and batch discounts can overlap if applied incorrectly.

**Lesson:** Each optimization must be calculated in a defined order, with savings attributed separately.

### AI Intake Reliability

AI-generated workload extraction can be incomplete or invalid. API availability and configuration can also affect the feature.

**Lesson:** The application needs schema validation and a manual fallback so users can still enter workloads without AI assistance.

## 4. What Worked

- TypeScript type checking completed successfully.
- ESLint completed successfully.
- Automated tests passed across three test files.
- The current test suite contains 22 passing tests.
- Cost-engine calculations have dedicated test coverage.
- Recommendation logic has dedicated test coverage.
- Intake validation has dedicated test coverage.

**Verification date:** 21 December 2026.

These results represent local development checks, not production deployment or external performance validation.

## 5. Current Limitations

- Not every model's pricing has been independently verified against current official provider documentation.
- Model quality tiers are heuristic and are not a substitute for independent benchmarks.
- AI intake requires a configured API key; manual workload entry remains the fallback.
- Production reliability, load handling, and real-world cost savings have not yet been established.
- Lighthouse performance and accessibility scores have not yet been verified.
- Customer interviews and user-research findings have not yet been documented.

## 6. What I Would Improve Next

1. Verify every supported model's pricing against official provider sources.
2. Add pricing verification dates and a process for updating stale prices.
3. Introduce benchmark-backed model recommendations for each task category.
4. Expand tests for API failures, pricing edge cases, and overlapping optimization scenarios.
5. Complete end-to-end testing of the full user journey.
6. Run Lighthouse audits and address performance and accessibility issues.
7. Conduct genuine user interviews and use the findings to improve the product.
8. Validate the application under realistic workloads before making production claims.

## 7. Key Takeaway

The most important lesson from building TokenWise is that cost optimization must be explainable and reliable. A useful recommendation should show not only how much money a user could save, but also which assumptions, pricing data, and optimization steps produced that estimate.
