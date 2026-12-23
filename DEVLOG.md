# DEVLOG.md

# TokenWise — Development Log

This log summarizes development milestones supported by the available Git history, test output, and project validation notes. It does not invent exact working hours or claim that unverified live-provider behavior was tested.

## 2026-12-19 — Initial project setup

**Commit evidence:** `234ceff` — Initial commit from Create Next App

- Started the Next.js application structure.
- Began implementing the LLM cost optimizer concept.
- Established the initial codebase for subsequent workload, pricing, and cost-analysis features.

**Notes:** The available Git history confirms the initial project commit on this date. Exact hours and a complete task-by-task record were not retained.

## 2026-12-22 — Core implementation and engineering improvements

**Commit evidence includes:**
- `5415553` — Build TokenWise LLM Cost Optimizer
- `ee8c29e` — Improve homepage accessibility
- `35116e5` — Fix root layout TypeScript type
- `547244a` — Add GitHub Actions CI workflow
- `c740be7` — Align AI intake documentation with implementation

**Work recorded:**
- Built the main workload entry and cost-analysis experience.
- Added model recommendations and optimization calculations.
- Improved homepage accessibility.
- Added GitHub Actions checks for linting, type-checking, and tests.
- Updated documentation to better reflect the implementation.

**Verification:** Subsequent CI runs for the corrected workflow and later commits passed. The initial workflow setup run failed; later runs were green.

## 2026-12-23 — Intake, safeguards, and submission readiness

**Commit evidence includes:**
- `a23eed6` — Align intake parser with model pricing catalogue
- `7d33302` — Improve AI intake parsing and budget safeguards
- `bfd662d` — Finalize project retrospective and build log
- `fcf8636` — Update test documentation for all 33 tests
- `3daa2f1` — Finalize README and project setup documentation

**Work recorded:**
- Updated natural-language intake parsing to use the model catalogue and avoid inventing unsupported provider/model details.
- Improved API intake parsing and budget-reservation safeguards.
- Updated the retrospective and build log.
- Updated `TESTS.md` to document all 33 tests across four test files.
- Updated the README setup instructions, environment variable names, verification results, and limitations.

**Verification recorded:**
- `npm run typecheck` — passed.
- `npm run lint` — passed.
- `npm run test:run` — 33 tests passed across four files.
- `npm run build` — passed.
- GitHub Actions screenshots showed green runs for the later commits.
- A local production Lighthouse run was reported as Performance 91, Accessibility 100, Best Practices 100, and SEO 100.

**Limitations:** The intake workflow was exercised in mock mode. A successful live OpenAI request and paid provider billing were not verified. The Lighthouse result was measured on the local production build, not proof of a separate production-hosted audit.

## Development and validation notes

- Git history available for this log shows commits on three distinct calendar dates: 2026-12-19, 2026-12-22, and 2026-12-23.
- Exact daily working hours were not recorded and are intentionally omitted.
- Do not interpret this log as evidence of customer interviews or live API billing tests.
