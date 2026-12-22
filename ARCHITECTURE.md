
# TokenWise — System Architecture

**Last updated:** 2026-12-21

## 1. Project Overview

TokenWise is an LLM cost intelligence application that helps users understand their AI workload expenses and identify potential cost optimization opportunities.

The application accepts workload information, estimates current monthly spending, evaluates eligible model alternatives, and generates an optimization report.

The architecture separates user input, validation, pricing data, deterministic calculations, recommendations, and report delivery.

## 2. Technology Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 |
| UI | React 19 |
| Language | TypeScript |
| Styling | Tailwind CSS |
| Input validation | Zod |
| Testing | Vitest |
| Database | Supabase |
| AI intake | OpenAI API |
| Email delivery | Resend |
| Deployment target | Next.js-compatible hosting |

## 3. High-Level Architecture

```text
                 USER
                   |
                   v
          NEXT.JS APPLICATION
                   |
          +--------+--------+
          |                 |
          v                 v
    WORKLOAD INPUT      AI INTAKE
          |                 |
          |             OpenAI API
          |                 |
          |             JSON Output
          |                 |
          +--------+--------+
                   |
                   v
           INPUT VALIDATION
                   |
                   v
          DETERMINISTIC ENGINE
                   |
          +--------+---------+
          |        |         |
          v        v         v
       PRICING   COST     RECOMMENDATION
       CATALOG   ENGINE      ENGINE
          |        |         |
          +--------+---------+
                   |
                   v
           OPTIMIZATION REPORT
                   |
          +--------+--------+
          |                 |
          v                 v
       SUPABASE          RESULTS UI
          |                 |
          v                 v
      REPORT DATA       USER REVIEW
                            |
                            v
                      LEAD CAPTURE
                            |
                            v
                          RESEND
```

## 4. Application Structure

```text
tokenwise/
|
|-- app/
|   |-- page.tsx
|   |-- results/
|   |   |-- page.tsx
|   |
|   |-- api/
|   |   |-- intake/
|   |   |   |-- route.ts
|   |   |
|   |   |-- reports/
|   |   |   |-- route.ts
|   |   |
|   |   |-- leads/
|   |       |-- route.ts
|   |
|   |-- reports/
|       |-- [id]/
|           |-- page.tsx
|           |-- opengraph-image.tsx
|
|-- lib/
|   |-- model-pricing.ts
|   |-- cost-engine.ts
|   |-- recommendations.ts
|   |-- intake-parser.ts
|   |-- intake-validation.ts
|   |-- supabase.ts
|
|-- tests/
|   |-- cost-engine.test.ts
|   |-- intake-validation.test.ts
|   |-- recommendations.test.ts
|
|-- .github/
|   |-- workflows/
|
|-- ARCHITECTURE.md
|-- BUILD_LOG.md
|-- MODEL_TIERS.md
|-- PRICING_SOURCES.md
|-- PROMPTS.md
|-- README.md
```

## 5. Frontend Layer

The frontend is responsible for:

- Collecting workload information.
- Supporting multiple workload entries.
- Displaying workload details.
- Allowing users to review extracted AI intake values.
- Showing cost and optimization results.
- Collecting lead information.
- Displaying shareable reports.

The frontend must not contain private API keys or server-side credentials.

## 6. AI Intake Layer

**File:** `app/api/intake/route.ts`

The intake endpoint accepts natural-language descriptions of AI usage.

Processing flow:

1. Receive the user's description.
2. Check input length.
3. Apply request and spending controls.
4. Send the request to the LLM when API access is configured.
5. Parse the response.
6. Validate the extracted workload data.
7. Return structured data to the frontend.
8. Allow the user to review and correct extracted values.

If the AI service is unavailable, the application should retain manual workload entry.

The LLM is not responsible for calculating costs or choosing final recommendations.

## 7. Validation Layer

**File:** `lib/intake-validation.ts`

Validation is responsible for ensuring that workload data is usable.

Important validation rules:

- Supported providers only.
- Valid model names.
- Positive monthly request counts.
- Non-negative token counts.
- Valid quality requirements.
- Percentages between 0 and 100.
- Required workload information.

Invalid data must be rejected before cost calculation.

## 8. Pricing Catalog

**File:** `lib/model-pricing.ts`

The pricing catalog stores:

- Provider name.
- Model name.
- Model identifier.
- Model tier.
- Input token price.
- Output token price.
- Cached input price, when available.
- Pricing source.
- Pricing review date.
- Pricing verification status.

The catalog distinguishes verified, conditional, unverified, and deprecated pricing.

Models without usable verified pricing must not be presented as confirmed cost-saving recommendations.

## 9. Cost Engine

**File:** `lib/cost-engine.ts`

The cost engine performs deterministic calculations.

The basic token cost formula is:

```text
Input Cost =
(Input Tokens / 1,000,000) * Input Price

Output Cost =
(Output Tokens / 1,000,000) * Output Price

Total Cost =
Input Cost + Output Cost
```

For monthly workloads:

```text
Monthly Input Tokens =
Monthly Requests * Average Input Tokens

Monthly Output Tokens =
Monthly Requests * Average Output Tokens
```

Eligible caching and batch discounts must be applied according to provider-specific pricing rules.

The engine must avoid double-counting savings.

## 10. Recommendation Engine

**File:** `lib/recommendations.ts`

The recommendation engine:

1. Identifies the current model.
2. Calculates the current workload cost.
3. Identifies eligible alternative models.
4. Applies the selected quality-tier restriction.
5. Calculates candidate monthly costs.
6. Excludes candidates that do not reduce total cost.
7. Calculates model-switching, caching, and batch savings.
8. Sorts candidates by estimated monthly cost.
9. Returns up to three recommendations.

Recommendations are deterministic for the same workload and pricing catalog.

Model tier classifications do not guarantee equivalent output quality.

## 11. Database Layer

**File:** `lib/supabase.ts`

Supabase is used for persistent report and lead data.

The application uses server-side credentials for protected database operations.

Sensitive lead information must not be exposed in public report URLs.

Database access must follow the configured Row Level Security policies.

## 12. API Endpoints

| Endpoint | Responsibility |
|---|---|
| `/api/intake` | Convert natural-language input into structured workload data |
| `/api/reports` | Save optimization reports |
| `/api/leads` | Validate and save lead submissions |

All endpoints must validate incoming data and handle failures without exposing internal credentials.

## 13. Report Sharing

The report route uses a unique report identifier.

A public report should expose optimization information while excluding:

- Email addresses.
- Company contact information.
- Private lead details.
- API credentials.
- Internal database secrets.

The Open Graph image provides a visual preview for shared report links.

## 14. Lead Capture and Email

Lead capture stores relevant business information, including:

- Email address.
- Company, when supplied.
- Role.
- Monthly AI spend band.

Resend is used for email delivery.

Lead endpoints must apply validation and abuse protection.

## 15. Security Architecture

Security controls include:

- Server-side API keys.
- Input validation.
- Request rate limiting.
- Maximum input length.
- AI usage spending limits.
- Supabase Row Level Security.
- Protected database operations.
- Public report data redaction.
- Safe error handling.

## 16. Testing Architecture

Vitest is used for automated testing.

Current test groups:

| Test file | Coverage |
|---|---|
| `cost-engine.test.ts` | Cost calculation and optimization discounts |
| `recommendations.test.ts` | Recommendation filtering and savings attribution |
| `intake-validation.test.ts` | Input schema validation |

Run the checks using:

```bash
npm run typecheck
npm run lint
npm run test:run
```

## 17. Known Limitations

The current implementation should not be interpreted as a fully validated production cost platform.

Areas requiring additional verification include:

- Current provider pricing and model availability.
- Provider-specific caching behavior.
- Time-dependent pricing.
- Model quality benchmarks.
- Task-aware model routing.
- Production deployment and monitoring.
- End-to-end validation of report sharing and metadata.
- Security testing of public endpoints.

These limitations should be addressed before making production cost-saving guarantees.

## 18. Future Improvements

1. Add benchmark-backed quality evaluation.
2. Implement task-aware model routing.
3. Support provider-specific cache-write and cache-read pricing.
4. Support time-dependent pricing.
5. Add model availability monitoring.
6. Improve report analytics.
7. Add production monitoring and observability.
8. Complete CI automation.
