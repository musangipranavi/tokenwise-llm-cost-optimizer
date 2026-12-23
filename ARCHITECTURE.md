# ARCHITECTURE.md
# TokenWise – LLM Cost Optimizer

## 1. System Overview

TokenWise is a web-based LLM cost intelligence platform designed to help businesses understand, compare, and optimize their Large Language Model (LLM) spending.

Users can describe their AI workloads in plain English or enter workload details manually. The application converts these inputs into structured workload configurations, evaluates available models, calculates estimated monthly costs, and generates optimization recommendations.

The application follows a modular architecture that separates user interaction, AI-powered intake, pricing data, deterministic cost calculations, model recommendations, and report persistence.

A key architectural principle is that **LLMs are used for understanding user input, not for calculating financial results.** All pricing calculations and savings estimates are handled by deterministic TypeScript logic.

### Core architectural principles

- Separation of concerns between frontend, API routes, and business logic.
- Deterministic and testable cost calculations.
- Server-side handling of external AI API requests.
- Centralized model pricing and provider information.
- Structured validation of user inputs and AI-generated outputs.
- Persistent report storage with Supabase.
- Privacy-conscious report sharing.

## 2. System Architecture Diagram

The following diagram represents the application architecture.

```mermaid
flowchart TD
    A[User] --> B[Next.js Frontend]

    B --> C[Workload Input]
    C --> D{Input Method}

    D -->|Plain English| E[/api/intake]
    D -->|Manual Entry| F[Structured Workload]

    E --> G[LLM Intake Parser]
    G --> H[Output Validation]
    H --> F

    F --> I[Recommendations Engine]

    I --> J[Model Pricing Catalog]
    I --> K[Cost Calculation Engine]

    J --> K
    K --> L[Baseline Cost]
    K --> M[Optimized Cost]

    L --> N[Savings Analysis]
    M --> N

    N --> O[Results Dashboard]
    O --> P[/api/reports]

    P --> Q[(Supabase Database)]
    Q --> R[Shareable Report]

    B --> S[/api/leads]
    S --> Q
```

## 3. Technology Stack

The technology stack was selected to support rapid development, maintainability, type safety, and reliable application performance.

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | Next.js | Application framework and routing |
| UI | React | Component-based interface |
| Language | TypeScript | Type safety and maintainability |
| Styling | Tailwind CSS | Responsive interface styling |
| Backend | Next.js API Routes | Server-side application logic |
| Database | Supabase | Persistent reports and lead storage |
| AI Integration | LLM API | Natural-language workload extraction |
| Email | Resend | Email communication |
| Deployment | Vercel | Application hosting and deployment |
| Testing | Automated test suite | Business logic and validation testing |
| Version Control | Git and GitHub | Source control and collaboration |

### Why Next.js?

Next.js provides frontend rendering and server-side API functionality within a single application.

This reduces the need to maintain separate frontend and backend projects. Its App Router also provides a structured way to organize application pages and API endpoints.

### Why TypeScript?

TypeScript helps identify invalid data structures and type mismatches during development.

It is particularly useful in TokenWise because the pricing engine handles multiple providers, model configurations, workload inputs, and financial calculations.

### Why Supabase?

Supabase provides PostgreSQL-based persistent storage for reports and leads.

It allows the application to retain report information and support shareable report pages without maintaining a separate database server.

## 4. Application Structure

The application is organized around Next.js App Router conventions.

### Frontend pages

| Route | Responsibility |
|---|---|
| `/` | Main landing page and workload input |
| `/results` | Cost analysis and optimization results |
| `/reports/[id]` | Individual shareable report |

### Backend API routes

| API route | Responsibility |
|---|---|
| `/api/intake` | Processes natural-language workload descriptions |
| `/api/leads` | Handles lead-related submissions |
| `/api/reports` | Handles report persistence and retrieval |

### Core business logic modules

| Module | Responsibility |
|---|---|
| `cost-engine.ts` | Calculates baseline and optimized monthly costs |
| `intake-parser.ts` | Converts natural-language input into structured workload information |
| `intake-validation.ts` | Validates AI-generated and user-provided workload data |
| `model-pricing.ts` | Maintains provider and model pricing information |
| `recommendations.ts` | Evaluates workload requirements and recommends suitable models |
| `supabase.ts` | Manages database integration |

This modular structure makes it possible to modify pricing information, introduce new models, or improve recommendation logic without rewriting the entire application.

## 5. Data Flow: Plain-English Input to Final Report

The application follows a structured processing pipeline.

### Step 1: User input

The user enters a workload description in natural language.

Example:

"We operate a customer support chatbot with 40,000 monthly requests, 2,000 input tokens and 500 output tokens per request. We use OpenAI and approximately 60% of input traffic can be cached."

Users can also provide workload information through manual input fields.

### Step 2: AI-powered intake

When natural-language input is selected, the frontend sends the description to:

`POST /api/intake`

The server-side intake handler processes the request using the configured LLM integration.

The AI extracts relevant workload attributes, including:

- Workload name
- Provider
- Model
- Monthly requests
- Input tokens
- Output tokens
- Task category
- Quality requirements
- Cache percentage
- Batch percentage

The AI is responsible for extracting and structuring information, not determining financial costs.

### Step 3: Output validation

The generated response is validated before it enters the cost calculation pipeline.

Validation checks include:

- Required workload fields.
- Valid provider and model identifiers.
- Positive request counts.
- Non-negative token quantities.
- Valid cache and batch percentages.
- Expected data structure and types.

Invalid or incomplete information must be corrected or handled through the application's fallback flow instead of being blindly accepted.

### Step 4: Model recommendation

The structured workload is passed to `recommendations.ts`.

The recommendation engine evaluates available models using:

- Task category.
- Quality requirements.
- Supported provider and model information.
- Pricing availability.
- Model eligibility.

It filters unsuitable or deprecated models and calculates the estimated cost for eligible alternatives.

The results are sorted by cost, with up to three recommendations returned.

### Step 5: Cost calculation

The `cost-engine.ts` module performs deterministic financial calculations.

It uses the model pricing catalog to calculate:

1. Baseline monthly expenditure.
2. Optimized monthly expenditure.
3. Potential monthly savings.
4. Savings percentage.
5. Cost breakdowns.

The calculation engine evaluates applicable optimization levers, including prompt caching and batch processing, without allowing the same savings to be counted twice.

### Step 6: Results presentation

The results are displayed on the `/results` page.

Users can compare the baseline and optimized scenarios, examine alternative models, and understand the potential financial impact of different optimization decisions.

### Step 7: Report persistence and sharing

The application uses `/api/reports` to persist reports in Supabase.

Each shareable report is associated with a UUID-based public identifier and can be accessed through:

`/reports/[id]`

The report experience also includes privacy-conscious handling of shared information and dynamic social-sharing metadata.

## 6. Cost and Latency Management

Cost control is a fundamental requirement because TokenWise itself uses an external LLM API.

The application follows several architectural safeguards.

### 6.1 Server-side API execution

LLM requests are processed through the server-side `/api/intake` route.

The API key must remain in server-side environment variables and must never be exposed through frontend code or public configuration.

### 6.2 Deterministic calculations

Cost calculations are performed locally using TypeScript business logic.

The application does not make an additional LLM request to calculate token expenditure or savings.

This reduces API usage, latency, and the possibility of inconsistent financial results.

### 6.3 Input validation

The intake validation layer checks the structure and values of incoming data.

This prevents malformed workload information from unnecessarily progressing through the application.

### 6.4 Request and spending limits

The production intake endpoint must enforce:

- A maximum daily LLM expenditure of $5.
- Request-rate limits.
- Maximum input size.
- Maximum output token limits.
- A bounded timeout for external API requests.
- Rejection of additional paid requests after the daily spending budget is exhausted.

The spending limit must be enforced on the server, using shared persistent accounting rather than browser-side counters.

This is important because frontend-only limits can be bypassed by sending requests directly to the API endpoint.

### 6.5 Reduced external dependencies

The pricing catalog and cost calculation engine operate independently of the LLM API.

Once workload information is structured, the remaining calculation and recommendation workflow does not need additional AI calls.

This keeps the main analysis pipeline predictable and reduces unnecessary external API requests.

## 7. Scaling to 10,000 Reports per Day

The current architecture is suitable for the initial product and assignment scope. However, supporting 10,000 reports per day would require additional infrastructure and operational improvements.

The following improvements would be introduced.

### 7.1 Background processing

Long-running report-generation tasks should be moved into a background job queue.

The API would accept a request, create a job, and return a job identifier. Workers would process the workload asynchronously.

This prevents long-running requests from affecting frontend responsiveness.

### 7.2 Horizontal scaling

The application should run across multiple stateless application instances.

This would allow the system to distribute incoming requests and increase processing capacity based on demand.

### 7.3 Database optimization

Supabase PostgreSQL would require:

- Appropriate indexes on report identifiers and frequently queried fields.
- Connection pooling.
- Query optimization.
- Pagination for report listings.
- Retention policies for old reports.

### 7.4 Caching

Frequently accessed pricing information and reusable recommendation metadata could be cached.

A pricing version or effective-date identifier would be included to prevent stale pricing from affecting financial calculations.

### 7.5 Observability

Production monitoring should track:

- API response times.
- LLM request counts.
- Token consumption.
- Daily LLM expenditure.
- Failed intake requests.
- Report-generation failures.
- Database query performance.

Alerts should be triggered when API spending approaches its daily limit or when error rates increase.

### 7.6 Distributed rate limiting

A centralized rate-limiting mechanism would enforce usage limits across all application instances.

This would prevent users from bypassing limits by sending requests to different server instances.

### 7.7 Reliability and recovery

The system should introduce:

- Bounded retry policies.
- Idempotency for report creation.
- Failure handling for external API requests.
- Queue recovery for unsuccessful jobs.
- Database backups and recovery procedures.

### Proposed scaled architecture

```mermaid
flowchart TD
    A[Users] --> B[Load Balancer]
    B --> C[Next.js Application Instances]

    C --> D[API Gateway]
    D --> E[Distributed Rate Limiter]
    E --> F[Background Job Queue]

    F --> G[Worker Pool]
    G --> H[AI Intake Service]
    G --> I[Deterministic Cost Engine]

    H --> J[Validated Workload]
    J --> I

    I --> K[Model Pricing Cache]
    I --> L[(Supabase PostgreSQL)]

    L --> M[Report Service]
    M --> N[Shareable Reports]

    C --> O[Monitoring and Logging]
    G --> O
    D --> O
```

These are proposed scaling improvements, not claims that all these infrastructure components are already deployed.

## 8. Security and Privacy Considerations

TokenWise handles workload information and financial estimates, so the application should follow basic security practices.

Key considerations include:

- Keeping API keys and service credentials in environment variables.
- Processing LLM requests on the server.
- Validating incoming API requests.
- Avoiding unnecessary exposure of internal database information.
- Applying appropriate Supabase Row Level Security policies.
- Redacting sensitive information from publicly shared reports.
- Using non-guessable UUID identifiers for shareable reports.
- Applying request limits to prevent API abuse.

Database access policies and report-sharing permissions should be verified against the production configuration.

## 9. Architectural Trade-offs

| Decision | Advantage | Trade-off |
|---|---|---|
| Next.js full-stack architecture | One application for frontend and API routes | Less separation between frontend and backend deployment |
| TypeScript | Better type safety | Additional type definitions and development effort |
| Deterministic cost engine | Reliable and repeatable financial calculations | Requires manual maintenance of pricing data |
| Supabase | Faster database integration | Dependency on an external managed service |
| AI-powered intake | Easier workload configuration | External API cost and latency |
| Server-side LLM integration | Protects API credentials | Requires server-side usage controls |

## 10. Conclusion

TokenWise uses a modular full-stack architecture that combines natural-language processing with deterministic financial calculations.

The LLM simplifies workload configuration, while the recommendation and cost calculation engines provide predictable and verifiable financial results.

Next.js provides the application framework, TypeScript supports maintainable business logic, and Supabase provides persistent report storage.

The architecture prioritizes calculation accuracy, API cost control, modularity, and a clear user experience. It also provides a foundation for future improvements such as background processing, distributed rate limiting, and horizontal scaling.

The overall goal is to make LLM spending more transparent and help businesses identify practical opportunities to reduce AI infrastructure costs.