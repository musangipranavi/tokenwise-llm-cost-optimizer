# CUSTOMER_CONVERSATIONS.md

# TokenWise — Customer and User Feedback Record

## Purpose and evidence standard

This document records the user feedback and product-validation observations available during development of TokenWise.

**Important:** The available project record does not establish that formal interviews with external customers were conducted. The observations below are therefore documented as developer-led product testing and internal user feedback, not as independent customer interviews, testimonials, or market research.

No customer names, companies, quotations, or outcomes have been invented.

## Conversation 1 — Natural-language workload intake

**Type:** Developer-led functional test  
**Feature tested:** Workload description parsing  
**Input used:**

> I need a customer support chatbot using OpenAI. It handles 40,000 requests per month. Each request uses 2,000 input tokens and 500 output tokens. I can accept good-enough quality.

**Observed result:**
- Provider was identified as OpenAI.
- Request volume and token quantities were extracted in the tested intake flow.
- The model and quality fields were presented with inferred/default status where applicable.

**Product learning:**
Natural-language intake should distinguish values explicitly supplied by the user from values inferred by the parser. Users must be able to review and correct inferred fields before relying on cost estimates.

**Evidence limitation:** This test used mock/deterministic intake behavior. It does not demonstrate a successful live LLM API call.

## Conversation 2 — Cost analysis and model recommendations

**Type:** Developer-led functional test  
**Feature tested:** Results dashboard, cost comparison, and recommendations

**Observed result:**
- The application displayed workload count, current monthly cost, optimized monthly estimate, estimated savings, and annualized savings.
- The tester reviewed the recommendation results and reported that the recommendations appeared correct for the tested workloads.

**Product learning:**
The results page should make the baseline, optimized estimate, savings percentage, and assumptions easy to distinguish. Cost figures should be described as estimates and depend on the accuracy and freshness of the pricing catalogue and workload inputs.

**Evidence limitation:** The review was a functional check by the project developer, not a benchmark study or independent customer evaluation.

## Conversation 3 — Public report sharing

**Type:** Developer-led functional test  
**Feature tested:** Save and share report

**Observed result:**
- Saving a report returned a successful creation response.
- A report identifier and share URL were generated.
- The report URL was opened in an incognito browser session and loaded without the original browser session.

**Product learning:**
A shareable report should be accessible to its intended audience without requiring the creator's existing browser session. Public reports should avoid exposing private lead information.

**Evidence limitation:** The recorded URL used localhost during testing. This validates the local report-sharing flow, not public accessibility of that specific localhost URL.

## Feedback themes and resulting product considerations

1. **Clarity of intake:** Separate user-provided values from inferred values.
2. **Trust in estimates:** Keep cost arithmetic deterministic and validate workload inputs.
3. **Explainability:** Show current cost, optimized estimate, savings, and optimization assumptions.
4. **Shareability:** Allow reports to be opened independently of the creator's session.
5. **Honest limitations:** Clearly distinguish mock intake from live provider execution and estimates from actual invoices.

## Future customer discovery

The next validation step should be to conduct and document genuine interviews or usability sessions with developers or teams that use LLM APIs.

Suggested questions:
- How do you currently track LLM usage and spend?
- Which providers and models do you use?
- How do you decide when to switch models or enable caching/batch processing?
- Which assumptions would you need to see before trusting an optimization estimate?
- Would a shareable cost report help with engineering or budget decisions?

Record participant consent, date, role/context, verbatim feedback where permitted, and resulting product decisions. Do not add hypothetical answers to this document as if they were real customer responses.
