
# TokenWise — Build Log

## Project: LLM Cost Intelligence and Optimization

This document tracks the development of TokenWise, including implementation decisions, testing, and remaining work.

---

## 21 December 2026 — Documentation and Quality Checks

### Completed
- Created and updated `README.md`.
- Documented the application architecture in `ARCHITECTURE.md`.
- Documented model tiers in `MODEL_TIERS.md`.
- Documented AI intake prompts in `PROMPTS.md`.
- Added pricing references and verification notes in `PRICING_SOURCES.md`.
- Documented the test suite in `TESTS.md`.
- Added the project retrospective in `RETRO.md`.
- Reviewed the model recommendation logic and its savings attribution.
- Added and reviewed automated recommendation tests.

### Verification
- TypeScript type checking: Passed.
- ESLint: Passed.
- Vitest: 22 tests passed across 3 test files.

### Notes
- Some model prices still require independent verification.
- The Vite configuration produced a warning, but it did not prevent the test suite from passing.

---

## Earlier Development — Core Application

### Workload Input
- Implemented workload entry for LLM cost estimation.
- Added provider and model selection.
- Added monthly request volume and token usage inputs.
- Added task type and quality requirement fields.
- Added cache and batch eligibility inputs.
- Implemented persistence of workload data across reloads.

### Cost Calculation
- Implemented monthly cost estimation.
- Added prompt caching and batch processing calculations.
- Added savings attribution to avoid double-counting.
- Added validation for workload values.

### Model Recommendations
- Implemented model recommendation logic.
- Added quality-tier filtering.
- Added monthly cost comparisons.
- Added savings explanations and recommendation limits.

### AI Intake
- Implemented plain-English workload extraction.
- Added structured output validation.
- Added a manual fallback for situations where AI intake is unavailable.
- Added input-length and output-token limits.

### Results and Lead Capture
- Implemented optimization results and report presentation.
- Added lead capture fields for email, role, company, and monthly AI spend.
- Integrated Supabase for persistence.
- Integrated Resend for email notifications.
- Added server-side validation and rate limiting.

### Security and Reliability
- Kept provider API credentials on the server.
- Added validation for user-submitted data.
- Added protection against excessive lead submissions.
- Added controls for AI intake usage and spending.

---

## Remaining Work

- [ ] Verify all model prices against official provider documentation.
- [ ] Confirm model availability and pricing eligibility.
- [ ] Complete end-to-end application testing.
- [ ] Verify report sharing and metadata generation.
- [ ] Test AI intake with a configured API key.
- [ ] Verify production database and email configuration.
- [ ] Run Lighthouse performance, accessibility, and best-practices audits.
- [ ] Complete deployment and production smoke testing.
- [ ] Set up GitHub Actions CI.
- [ ] Conduct genuine customer interviews and document findings.

---

## Development Notes

This log records the work completed or reported during development. Remaining tasks must be marked complete only after they have been implemented and verified.

No production deployment, customer interview, benchmark result, or Lighthouse score is claimed unless independently verified.
