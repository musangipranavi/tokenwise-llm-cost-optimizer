# TokenWise — LLM Cost Optimizer

TokenWise is an LLM cost intelligence tool that helps developers and teams estimate monthly AI usage costs, compare model pricing, and identify cost-saving opportunities. It provides workload-based cost analysis, model recommendations, optimization estimates, and shareable reports.

**Production application:** https://tokenwise-llm-cost-optimizer-tau.vercel.app  
**GitHub repository:** https://github.com/musangipranavi/tokenwise-llm-cost-optimizer

## Features

- **Workload analysis:** Estimate costs from request volume and token usage.
- **Multi-provider pricing:** Compare models across OpenAI, Anthropic, Google, Mistral, DeepSeek, and Groq.
- **Cost optimization:** Estimate potential savings through model selection, caching, and batch processing.
- **Model recommendations:** Recommend suitable models based on workload requirements.
- **Interactive dashboard:** View cost breakdowns and optimization results.
- **Shareable reports:** Generate public reports with private lead information excluded.
- **Dynamic social previews:** Generate report-specific Open Graph images and Twitter/X card metadata.
- **Abuse protection:** Validate request sizes, rate-limit endpoints, and use database-backed AI intake budget reservations.
- **Natural-language intake:** Convert workload descriptions into structured workload inputs.

## Screenshots and Demo

Add genuine screenshots of the running application before submission.

Suggested screenshots:

| Screenshot | Suggested file |
|---|---|
| Homepage and workload input | `docs/screenshots/homepage.png` |
| Cost analysis and recommendations | `docs/screenshots/results.png` |
| Public shareable report | `docs/screenshots/shareable-report.png` |

**Demo video:** Add a link to your recorded application walkthrough if available.

## Technology Stack

- Next.js 16
- React
- TypeScript
- Tailwind CSS
- Supabase
- OpenAI API integration
- Zod
- Vitest
- Vercel

## Getting Started

### Prerequisites

- Node.js (LTS)
- npm
- A Supabase project for database-backed functionality

### Installation

```bash
git clone https://github.com/musangipranavi/tokenwise-llm-cost-optimizer.git
cd tokenwise-llm-cost-optimizer
npm install
```

### Environment Variables

Create a `.env.local` file in the project root.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SECRET_KEY=

OPENAI_API_KEY=
OPENAI_MODEL=gpt-4o-mini
OPENAI_BASE_URL=https://api.openai.com/v1

AI_INTAKE_MODE=mock
```

Use `AI_INTAKE_MODE=mock` for demonstration mode. It uses deterministic mock parsing without making a live AI provider request.

For live AI intake, configure a valid provider API key and set the mode to the live configuration supported by the application.

Never commit `.env.local` or expose server-side secret keys in client-side code.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

### Quality Checks

Run the following commands:

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
```

Latest reported local verification:

- TypeScript type-checking: passed
- ESLint: passed
- Vitest: **33 tests passed across 4 files**
- Next.js production build: passed

## Security and Cost Controls

The application includes request validation, maximum input and body-size limits, IP-based hourly rate limiting, and database-backed daily reservation controls for live AI intake.

The configured daily reservation ceiling is $5. The database reservation and hourly rate-limit mechanisms were reviewed and tested at the database level.

The live implementation reserves a fixed amount per request and rejects settlement above that reservation. Consequently, the reservation mechanism is a budget-control safeguard, not a guarantee that actual third-party provider billing can never exceed $5.

Live provider execution and paid API billing have not been verified in the current test environment.

Mock mode does not call the provider and does not exercise the live AI reservation flow.

## Architecture and Engineering Decisions

1. **Next.js:** Keeps the user interface and server-side API routes within one application.
2. **TypeScript:** Improves type safety across workload, pricing, and report data.
3. **Supabase:** Provides persistent report storage and database-backed rate-limit and reservation operations.
4. **Mock AI mode:** Allows the intake workflow to be demonstrated without incurring provider API charges.
5. **Server-side validation:** Rejects invalid or oversized requests before processing.
6. **Deterministic cost engine:** Keeps financial calculations separate from AI-generated intake output.

## Deployment

- **Production application:** https://tokenwise-llm-cost-optimizer-tau.vercel.app
- **Source code:** https://github.com/musangipranavi/tokenwise-llm-cost-optimizer

The application is configured for deployment on Vercel. Verify the production URL before submission.

## Project Documentation

- `ARCHITECTURE.md` — System design, data flow, and scaling considerations.
- `BUILD_LOG.md` — Development activity and progress.
- `RETRO.md` — Engineering retrospective.
- `TESTS.md` — Automated test inventory and execution instructions.
- `PRICING_SOURCES.md` — Model pricing references and checked dates.
- `MODEL_TIERS.md` — Model quality tiers and recommendation rationale.
- `PROMPTS.md` — AI intake prompts and output schema.
- `GTM.md` — Go-to-market strategy.
- `UNIT_ECONOMICS.md` — Business and unit economics assumptions.

## Project Status

The application has passed the reported local TypeScript checks, linting, automated tests, and production build. The production Lighthouse audit previously reported 91 Performance, 100 Accessibility, 100 Best Practices, and 100 SEO.

Mock intake and report-sharing functionality have been exercised locally. Live provider execution and paid API billing remain unverified.