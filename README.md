# TokenWise — LLM Cost Optimizer

TokenWise is an LLM cost intelligence tool that helps developers and teams estimate monthly AI usage costs, compare model pricing, and identify cost-saving opportunities. It provides workload-based cost analysis, model recommendations, optimization estimates, and shareable reports.

**Live application:** https://tokenwise-llm-cost-optimizer-tau.vercel.app  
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

## Screenshots and Demo

Add at least three actual screenshots before submission:

| Screenshot | File to add |
|---|---|
| Homepage and workload input | `docs/screenshots/homepage.png` |
| Cost analysis and recommendations | `docs/screenshots/results.png` |
| Public shareable report | `docs/screenshots/shareable-report.png` |

**Demo video:** Add your recorded demonstration link here.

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
SUPABASE_SERVICE_ROLE_KEY=

OPENAI_API_KEY=
OPENAI_MODEL=gpt-5.4-mini
OPENAI_BASE_URL=https://api.openai.com/v1

AI_INTAKE_MODE=mock
```

Use `AI_INTAKE_MODE=mock` for the demonstration mode. It returns a deterministic sample workload without calling a live AI provider.

For live AI intake, configure a valid provider API key and set the mode according to the application's live configuration. Never commit `.env.local` or expose service-role keys in client-side code.

### Run Locally

```bash
npm run dev
```

Open http://localhost:3000.

### Quality Checks

```bash
npm run typecheck
npm run lint
npm run test:run
npm run build
```

Latest locally reported checks:

- TypeScript: passed
- ESLint: passed
- Vitest: 28 tests passed across 3 files
- Production build: passed

## Security and Cost Controls

The application includes request validation, maximum input and body-size limits, IP-based hourly rate limiting, and database-backed daily reservation controls for live AI intake.

The configured daily reservation ceiling is $5. The database reservation and hourly rate-limit checks were tested successfully. The current live implementation reserves a fixed amount per request and rejects settlement above that reservation. Therefore, this is a reservation-level safeguard, not a guarantee that actual third-party provider billing can never exceed $5. Live provider billing behavior has not been verified with a paid API call.

Mock mode does not call the provider and does not exercise the live AI reservation flow.

## Architecture and Engineering Decisions

1. **Next.js:** Chosen to keep the user interface and server-side API routes in one application.
2. **TypeScript:** Used to improve type safety across workload, pricing, and report data.
3. **Supabase:** Used for persistent report storage and database-backed rate-limit and reservation operations.
4. **Mock AI mode:** Added so the intake workflow can be demonstrated without incurring provider API charges.
5. **Server-side validation:** Used to reject invalid or oversized requests before processing.

## Deployment

- **Production application:** https://tokenwise-llm-cost-optimizer-tau.vercel.app
- **Source code:** https://github.com/musangipranavi/tokenwise-llm-cost-optimizer

The application is deployed on Vercel.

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

## Status

The application is deployed, and the reported local quality checks and mobile Lighthouse audit passed. Live provider billing and paid API execution remain unverified. Screenshots and a demonstration video must be added before final submission.
