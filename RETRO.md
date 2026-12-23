# RETRO.md
# TokenWise – LLM Cost Optimizer

## 1. The hardest bug I hit, and how I found it

One of the hardest bugs I encountered was in the mock AI intake functionality. When I entered a workload description, the application returned hardcoded values instead of extracting the actual numbers from the user's description.

For example, I tested the intake with a description specifying 40,000 monthly requests, 2,000 input tokens per request, and 500 output tokens per request. However, the initial mock implementation returned 1,000 requests, 1,000 input tokens, and 500 output tokens. This made the intake results inaccurate even though the interface appeared to work.

I initially investigated whether the issue was in the results page or the cost calculation engine. After tracing the data flow, I identified that the mock response itself was using fixed values. The problem was not in the calculation engine; it was in the extraction logic.

I replaced the hardcoded response with deterministic parsing logic using regular expressions and numeric extraction. I also added support for comma-separated numbers and suffixes such as k and m, along with detection of provider, model, task, and quality requirements.

I tested the updated implementation with the same workload description and confirmed that it extracted the requested values correctly. The final project verification passed TypeScript checks, linting, production build, and all 33 automated tests.

This experience taught me to trace incorrect results through the complete data flow rather than assuming that a calculation or UI component is responsible for every incorrect output.

## 2. A decision I reversed during the week, and what changed my mind

One important architectural decision I reconsidered was how much responsibility to give the LLM in the cost optimization process.

My initial approach was to use AI for understanding workload descriptions and assisting with recommendations. As development progressed, I realized that allowing an LLM to determine actual token costs or calculate savings would introduce unnecessary uncertainty. LLM responses can vary, and even a small numerical error could make financial recommendations misleading.

I therefore moved toward a separation-of-responsibilities architecture. The AI intake component is responsible for interpreting natural-language workload descriptions and producing structured input. The deterministic calculation engine handles pricing, baseline costs, optimization scenarios, and savings calculations. A separate recommendation layer evaluates workload requirements and identifies suitable models based on quality and cost considerations.

I also retained a fallback approach for situations where AI intake is unavailable or returns invalid information. The application includes mock mode, which allows the intake workflow to be demonstrated without depending on a live external API call.

This decision made the application easier to test, debug, and maintain. More importantly, it improved the reliability of financial calculations by keeping arithmetic outside the LLM.

I learned that AI should be used where language understanding adds value, while deterministic application logic should handle calculations that require accuracy and consistency.

## 3. How my intake prompt evolved

The intake experience evolved from a basic workload description parser into a structured extraction process. The initial mock implementation used fixed example values, which meant it could not accurately represent different user inputs.

One test input that exposed the problem was:

> I need a customer support chatbot using OpenAI. It handles 40,000 requests per month. Each request uses 2,000 input tokens and 500 output tokens.

The early implementation returned hardcoded values instead of the numbers in this description. I corrected this by introducing deterministic parsing logic that identifies numeric values and their surrounding context, including monthly requests, input tokens, and output tokens. I also improved provider, model, task, and quality detection.

For the AI-powered intake path, I structured the expected output around fields such as provider, model, requests, input tokens, output tokens, task category, quality requirement, cache percentage, and batch percentage. I used schema validation to prevent malformed or unexpected output from entering the calculation engine.

The application also supports mock mode so that the intake workflow can be demonstrated without making a live provider request. The mock parser and live AI extraction are separate paths, and the live provider integration has not yet been verified in this submission.

This evolution taught me that reliable intake requires more than a well-written prompt: it needs structured output, validation, clear fallback behavior, and testing against realistic user descriptions.

## 4. How I used AI coding tools

I used ChatGPT as an AI-assisted development and problem-solving tool throughout the TokenWise project. I used it to understand technical concepts, discuss application architecture, review implementation approaches, troubleshoot errors, and improve parts of the React, Next.js, and TypeScript codebase.

AI assistance was particularly useful when working on the pricing model, deterministic cost calculations, model recommendation logic, input validation, and application documentation. I used it to explore implementation alternatives and understand unfamiliar technical issues, but I did not treat generated code as automatically correct.

One important issue I learned to watch for was double-counting optimization savings. A suggested calculation approach could treat batch processing and committed-capacity discounts as independent reductions against the same original cost. Applying both without accounting for their overlap could overstate savings. I checked the calculation logic and ensured that committed-capacity savings apply only to the non-batch portion of the workload.

I also did not trust AI-generated pricing information without checking provider documentation. Model names, pricing structures, and cached-token rates can change, so these details require independent verification.

I used TypeScript, ESLint, the production build, and automated tests to validate the implementation. The final local verification passed type-checking, linting, production compilation, and 33 automated tests across four test files.

My main takeaway is that AI coding tools can accelerate development, but the developer remains responsible for architecture, technical decisions, security, and correctness.

## 5. Self-rating

**Discipline – 8/10:** I maintained focus across implementation, debugging, testing, and documentation, although I could improve my daily planning and progress tracking.

**Code Quality – 8/10:** I separated pricing definitions, calculation logic, and recommendation logic while using TypeScript, validation, and automated tests to improve maintainability.

**Design Sense – 8/10:** I developed a professional dark-themed interface with clear workload inputs, cost comparisons, optimization insights, and attention to accessibility.

**Problem-Solving – 9/10:** I investigated issues by tracing data flow, isolating the underlying causes, and verifying fixes through repeatable tests.

**Product Thinking – 9/10:** I approached TokenWise as a product by considering user needs, LLM expenditure, optimization opportunities, report sharing, cost safeguards, and actionable recommendations.

Overall, building TokenWise strengthened my understanding of full-stack development, AI integration, deterministic financial calculations, software testing, and translating a business problem into a working product.