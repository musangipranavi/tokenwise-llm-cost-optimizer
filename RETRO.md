# RETRO.md
# TokenWise – LLM Cost Optimizer

## 1. The hardest bug I hit, and how I found it

One of the most challenging parts of building this project was ensuring that the cost calculation engine produced reliable and consistent results across different AI providers, models, and workload configurations.

Initially, I focused on connecting workload inputs with model pricing and calculating estimated monthly costs. However, I had to account for different pricing structures, including input tokens, output tokens, cached input tokens, batch discounts, and workload-level settings. The challenge was ensuring that multiple optimization options did not incorrectly reduce the estimated cost more than once.

I approached this by separating pricing data from the calculation logic. I introduced structured pricing definitions for supported providers and created a deterministic cost engine to calculate the baseline cost and optimized cost independently. I also added validation for request counts, token quantities, caching percentages, and batch percentages.

Another integration challenge was testing the AI intake functionality. Mock AI responses worked successfully, but live API testing was blocked because the API account had insufficient billing credit. I kept the calculation engine independent of the live AI service so that the core application could still be tested.

I verified the implementation through TypeScript checks, linting, production builds, and automated tests. The final test run passed all 28 tests. This experience taught me that financial calculations should be predictable, independently testable, and not dependent on an LLM generating correct arithmetic.

## 2. A decision I reversed during the week, and what changed my mind

One important architectural decision I reconsidered was how much responsibility to give the LLM in the cost optimization process.

My initial approach was to use AI for understanding workload descriptions and assisting with recommendations. As development progressed, I realized that allowing an LLM to determine actual token costs or calculate savings would introduce unnecessary uncertainty. LLM responses can vary, and even a small numerical error could make the financial recommendations misleading.

I therefore moved toward a separation-of-responsibilities architecture. The LLM is used to interpret natural-language workload descriptions and help structure the input. The deterministic calculation engine handles pricing, baseline costs, optimization scenarios, and savings calculations. A separate recommendation layer evaluates workload requirements and identifies suitable models based on quality and cost considerations.

I also retained a fallback approach for situations where AI intake is unavailable or returns invalid information. This allows users to continue using the core functionality without depending entirely on an external API.

The change made the application easier to test, debug, and maintain. More importantly, it improved trust in the financial results. I learned that AI should be used where language understanding adds value, while deterministic logic should handle calculations that require accuracy.

## 3. How my intake prompt evolved

The intake experience was an important part of TokenWise because users should be able to describe their AI workloads in ordinary language instead of manually understanding every technical pricing parameter.

My early approach focused on extracting basic information such as the workload name, provider, model, request volume, and token usage. However, a simple description could omit important information or combine several requirements in one sentence.

For example, consider this input:

> We run a customer support chatbot with around 40,000 requests every month, approximately 2,000 input tokens and 500 output tokens per request. We use OpenAI, and around 60% of the input traffic may be cached. We are also interested in batch processing where applicable.

An intake system that only extracts the provider and request count would miss important optimization parameters. I therefore refined the intake approach to identify workload characteristics and map them into structured fields.

The structured output needs to capture provider, model, requests, input tokens, output tokens, task category, quality requirements, cache percentage, and batch percentage. I also emphasized validation rather than blindly trusting generated values.

The application uses fallback handling when AI-generated intake is unavailable or unsuitable, allowing users to correct their workload information. This evolution taught me that a good prompt is not simply about obtaining a fluent response. It must produce consistent, structured, and verifiable information that downstream application logic can safely consume.

## 4. How I used AI coding tools

I used ChatGPT as an AI-assisted development and problem-solving tool throughout the TokenWise project. I used it to understand technical concepts, discuss application architecture, review implementation approaches, troubleshoot errors, and improve parts of the React, Next.js, and TypeScript codebase.

AI assistance was particularly useful when working on the pricing model, deterministic cost calculations, model recommendation logic, input validation, and application documentation. Instead of blindly accepting generated code, I reviewed the suggested changes and checked whether they matched the existing project structure and requirements.

One important lesson was that AI-generated code should never be treated as automatically correct. For example, a proposed calculation can appear reasonable while overlooking interactions between caching, batch processing, and other optimization levers. I treated these calculations as something that needed independent verification rather than relying on an explanation from an AI assistant.

I also did not trust AI-generated pricing information without checking official provider documentation. Model names, pricing structures, and cached-token rates can change, so these details need independent verification.

I used the TypeScript compiler, ESLint, production build, and automated test suite to validate the implementation. The final verification showed successful type-checking, linting, and production compilation, with 28 out of 28 tests passing.

My main takeaway is that AI coding tools accelerate development, but the developer remains responsible for architecture, technical decisions, security, and correctness.

## 5. Self-rating

I evaluated myself across five areas based on the work completed, the technical challenges encountered, and the quality of the final implementation.

**Discipline – 8/10**

I maintained focus throughout the development process and worked across implementation, testing, debugging, and documentation. I could improve further by maintaining more consistent daily progress records and allocating time more systematically.

**Code Quality – 8/10**

I separated pricing definitions, calculation logic, and recommendation logic rather than combining everything into one component. I also used TypeScript, input validation, and automated testing. Further improvements could include more extensive integration testing and production monitoring.

**Design Sense – 8/10**

I focused on building a professional, responsive interface with a consistent dark visual theme, understandable workload inputs, cost comparison sections, and clear optimization insights. I would continue improving accessibility and usability through additional real-user feedback.

**Problem-Solving – 9/10**

I worked through challenges involving pricing structures, calculation accuracy, workload validation, AI integration, and application behavior. I also learned to isolate problems and verify solutions instead of assuming that the first implementation was correct.

**Product Thinking – 9/10**

I approached TokenWise as a product rather than just a technical assignment. I considered the target user, the problem of increasing LLM expenditure, optimization opportunities, report sharing, cost safety, and how the application could communicate actionable recommendations.

Overall, I would rate my performance positively while recognizing that there is room for improvement. Building TokenWise strengthened my understanding of full-stack development, AI integration, software testing, and translating a business problem into a working product.