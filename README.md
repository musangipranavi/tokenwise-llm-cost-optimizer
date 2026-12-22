
# TokenWise — LLM Cost Intelligence & Optimization

TokenWise is an LLM cost intelligence application designed to help teams understand, analyze, and optimize their monthly AI spending.

It allows users to describe their AI workloads, estimate current model expenses, compare eligible alternatives, and identify potential savings through model switching, prompt caching, and batch processing.

## 1. Problem Statement

Organizations increasingly integrate large language models into their applications. However, choosing models, managing token consumption, and understanding provider-specific pricing can become difficult as usage scales.

Teams may continue using expensive models for simple tasks, overlook prompt caching opportunities, or lack visibility into their monthly AI spending.

TokenWise addresses this problem by providing a structured way to estimate workload costs and identify potential optimization opportunities.

## 2. Solution

TokenWise provides:

- Multi-provider workload configuration.
- Natural-language AI workload intake.
- Deterministic monthly cost calculations.
- Model cost comparisons.
- Prompt caching and batch optimization estimates.
- Model recommendations based on configured quality requirements.
- Shareable optimization reports.
- Lead capture for interested businesses.

## 3. Supported Providers

The application catalog includes:

| Provider | Model family examples |
|---|---|
| OpenAI | GPT |
| Anthropic | Claude |
| Google | Gemini |
| Mistral | Mistral and Ministral |
| DeepSeek | DeepSeek |
| Groq | Hosted open-weight models |

Model availability and pricing depend on the provider's current API documentation. Unverified models must not be treated as confirmed recommendations.

## 4. Core Features

### Workload Configuration

Users can configure workloads using:
- Workload name.
- Provider.
- Current model.
- Monthly request volume.
- Average input tokens.
- Average output tokens.
- Quality requirement.
- Repeated prompt prefix percentage.
- Batch-eligible traffic percentage.

### AI Intake

Users can describe their AI usage in plain English.

The intake endpoint attempts to convert the description into structured workload data.

Extracted values must be validated and reviewed by the user before cost calculation.

Manual entry remains available when AI intake is unavailable.

### Cost Engine

The deterministic cost engine calculates:
- Monthly input token cost.
- Monthly output token cost.
- Cached input cost, when supported.
- Batch processing savings, when supported.
- Total estimated monthly cost.

### Model Recommendations

The recommendation engine evaluates eligible models based on:
- Available pricing.
- Model tier.
- User-selected quality requirement.
- Estimated monthly cost.

It returns up to three cost-saving alternatives.

A lower estimated price does not guarantee equivalent output quality.

### Optimization Breakdown

The application separates estimated savings into:
- Model switching.
- Prompt caching.
- Batch processing.

The components must reconcile with the total estimated savings without double-counting.

### Reports and Lead Capture

Users can save and share optimization reports.

Lead information can include:
- Email.
- Company.
- Role.
- Monthly AI spending range.

Private lead information must not be exposed in public report URLs.

## 5. Technology Stack

| Technology | Purpose |
|---|---|
| Next.js 16 | Application framework |
| React 19 | User interface |
| TypeScript | Type safety |
| Tailwind CSS | Styling |
| Zod | Input validation |
| Vitest | Automated testing |
| Supabase | Database and persistence |
| OpenAI API | Natural-language intake |
| Resend | Email delivery |

## 6. Project Structure

```text
tokenwise/
├── app/
│   ├── page.tsx
│   ├── results/
│   │   └── page.tsx
│   ├── api/
│   │   ├── intake/
│   │   ├── reports/
│   │   └── leads/
│   └── reports/
│       └── [id]/
├── lib/
│   ├── model-pricing.ts
│   ├── cost-engine.ts
│   ├── recommendations.ts
│   ├── intake-parser.ts
│   ├── intake-validation.ts
│   └── supabase.ts
├── tests/
│   ├── cost-engine.test.ts
│   ├── intake-validation.test.ts
│   └── recommendations.test.ts
├── ARCHITECTURE.md
├── MODEL_TIERS.md
├── PRICING_SOURCES.md
├── PROMPTS.md
└── README.md
```

## 7. Installation

### Prerequisites

- Node.js
- npm
- Supabase project, if using persistent reports and leads
- API credentials for optional integrations

### Clone the repository

```bash
git clone <your-github-repository-url>
cd tokenwise
```

### Install dependencies

```bash
npm install
```

### Configure environment variables

Create a `.env.local` file in the project root.

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SECRET_KEY=

NEXT_PUBLIC_SITE_URL=http://localhost:3002

OPENAI_API_KEY=

RESEND_API_KEY=
RESEND_FROM_EMAIL=
```

Use your own credentials. Never commit `.env.local` or expose server-side secrets in browser code.

### Start the development server

```bash
npm run dev -- --webpack --port 3002
```

Open:

http://localhost:3002

## 8. Available Commands

| Command | Purpose |
|---|---|
| `npm run dev` | Start development server |
| `npm run build` | Build the application |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript checks |
| `npm run test:run` | Run automated tests |
| `npm run test` | Run tests in watch mode |

## 9. Testing

The current automated test suite contains three test groups:

| Test file | Focus |
|---|---|
| `cost-engine.test.ts` | Cost calculations |
| `recommendations.test.ts` | Recommendation logic and savings |
| `intake-validation.test.ts` | Workload input validation |

Latest verified local test result:

- TypeScript: Passed
- ESLint: Passed
- Test files: 3 passed
- Tests: 22 passed

These results represent the local checks run on December 21, 2026. They do not establish production readiness.

## 10. Security

TokenWise follows these security principles:

- Keep API secrets server-side.
- Validate all incoming data.
- Apply request rate limits.
- Enforce AI usage spending limits.
- Protect database operations.
- Avoid exposing private lead information.
- Use safe error handling.
- Treat AI-generated output as untrusted until validated.

## 11. Documentation

| File | Description |
|---|---|
| `ARCHITECTURE.md` | System architecture |
| `MODEL_TIERS.md` | Model tier definitions |
| `PRICING_SOURCES.md` | Provider pricing references |
| `PROMPTS.md` | AI intake prompts |
| `BUILD_LOG.md` | Development progress |
| `TESTS.md` | Test coverage and results |
| `RETRO.md` | Project retrospective |

## 12. Limitations

TokenWise provides estimates based on configured model prices and workload assumptions.

Results may differ from actual provider invoices due to:
- Pricing changes.
- Context-length tiers.
- Cache-write charges.
- Regional differences.
- Batch eligibility.
- Time-dependent pricing.
- Tool calls and additional billable features.

Model recommendations are cost-oriented suggestions, not guarantees of equivalent quality.

## 13. Future Scope

- Benchmark-backed model quality comparisons.
- Task-aware model routing.
- Provider-specific caching support.
- Time-dependent pricing calculations.
- Automated model availability checks.
- Advanced analytics and cost monitoring.
- Production monitoring and observability.

## 14. Project Objective

The objective of TokenWise is to make LLM spending more transparent and actionable by combining workload analysis, deterministic cost estimation, and explainable optimization recommendations.

---

**TokenWise — Understand your AI costs. Optimize your AI spend.**
