
# Pricing Sources and Verification

**Last reviewed:** 2026-12-21  
**Currency:** USD  
**Pricing unit:** USD per 1 million tokens unless stated otherwise.

## 1. Purpose

This document records the official pricing references used by TokenWise.

The application must distinguish between:
- Verified: model-specific pricing has been checked against an official provider source.
- Conditional: pricing depends on time, context length, region, service tier, or another condition not yet handled by the calculator.
- Unverified: the exact model price or availability has not been confirmed.
- Deprecated: the model should not be offered as an active recommendation.

A model must not be treated as verified merely because a price appears in an old example, third-party article, or previous catalog entry.

## 2. OpenAI

Official pricing:
https://developers.openai.com/api/docs/pricing

Model-specific reference:
https://developers.openai.com/api/docs/models/gpt-5.2

| Model | Input | Cached input | Output | Verification |
|---|---:|---:|---:|---|
| GPT-5.2 | $1.75 | $0.175 | $14.00 | Model-specific source |
| GPT-5.1 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| GPT-5.4 mini | Not confirmed | Not confirmed | Not confirmed | Unverified |

**Implementation note:** The GPT-5.2 model-specific reference and the general pricing catalog must be reconciled before production use. Confirm the applicable model version and standard pricing tier.

## 3. Anthropic

Official pricing:
https://platform.claude.com/docs/en/about-claude/pricing

| Model | Input | Cached input | Output | Verification |
|---|---:|---:|---:|---|
| Claude Opus 5.5 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Claude Sonnet 5.5 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Claude Haiku 5.5 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Claude Opus 4.5 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Claude Sonnet 4.5 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Claude Haiku 4.5 | Not confirmed | Not confirmed | Not confirmed | Unverified |

**Implementation note:** Verify exact model IDs, current availability, standard input/output prices, cache-read prices, and cache-write prices. Cache-write and cache-read rates must not be treated as interchangeable.

## 4. Google Gemini

Official pricing:
https://ai.google.dev/gemini-api/docs/pricing

| Model | Input | Cached input | Output | Verification |
|---|---:|---:|---:|---|
| Gemini 3 Pro | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Gemini 2.5 Pro | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Gemini 2.5 Flash | Not confirmed | Not confirmed | Not confirmed | Unverified |

**Implementation note:** Use Gemini API pricing for Gemini API integrations. Do not substitute Vertex AI, Google Cloud Model Garden, or other platform pricing.

## 5. Mistral

Official pricing:
https://docs.mistral.ai/inference/pricing

| Model | Input | Cached input | Output | Verification |
|---|---:|---:|---:|---|
| Mistral Large 4 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Mistral Small 4 | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Ministral 3 14B | Not confirmed | Not confirmed | Not confirmed | Unverified |

**Implementation note:** Confirm the exact model identifier and whether cached-input pricing is explicitly supported. Do not assume a cache discount.

## 6. DeepSeek

Official pricing:
https://api-docs.deepseek.com/quick_start/pricing/

| Model | Input | Cached input | Output | Verification |
|---|---:|---:|---:|---|
| DeepSeek V4 Pro | Time-dependent | Time-dependent | Time-dependent | Conditional |
| DeepSeek V4.1 Flash | Time-dependent | Time-dependent | Time-dependent | Conditional |
| DeepSeek R1 | Not confirmed | Not confirmed | Not confirmed | Unverified |

**Implementation note:** DeepSeek may publish different rates for peak and off-peak periods. The current calculator does not select rates based on UTC time. These models must remain excluded from ordinary fixed-rate recommendations until time-dependent pricing is implemented and tested.

## 7. Groq

Official model documentation:
https://console.groq.com/docs/models

Official pricing:
https://groq.com/pricing/

| Model | Input | Cached input | Output | Verification |
|---|---:|---:|---:|---|
| GPT OSS 120B | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Llama 3.3 70B | Not confirmed | Not confirmed | Not confirmed | Unverified |
| Llama 3.1 8B | Not confirmed | Not confirmed | Not confirmed | Unverified |

**Implementation note:** Verify model availability and public token pricing. If the provider requires contacting sales, do not invent a per-token rate.

## 8. Pricing calculation rules

TokenWise must follow these rules:

1. Store prices in USD per million tokens.
2. Calculate input and output costs separately.
3. Apply cached-input pricing only to the eligible repeated-prefix portion.
4. Apply batch discounts only when supported by the provider and model.
5. Do not apply the same discount twice.
6. Do not treat cache-write pricing as cache-hit pricing.
7. Do not use time-dependent rates as fixed rates.
8. Exclude models without usable, verified prices from recommendations.
9. Record the official source URL and review date for every model.
10. Recheck model availability and pricing before production deployment.

## 9. Recommendation safeguards

- A cheaper model is not automatically equivalent in quality.
- Model tiers are TokenWise classifications, not independent benchmark results.
- Recommendations must disclose relevant quality and migration trade-offs.
- Models with unverified pricing must not appear as confirmed cost-saving recommendations.
- A model with conditional pricing must remain excluded until the required pricing conditions are supported by the cost engine.

## 10. Estimate limitations

TokenWise estimates are not guaranteed provider invoices.

Actual costs can differ because of:

- Model version changes.
- Input and output token counts.
- Context-length pricing tiers.
- Prompt caching and cache-write operations.
- Batch processing eligibility.
- Tool calls and other billable features.
- Regional pricing.
- Peak and off-peak rates.
- Provider-specific billing rules.

All displayed estimates must identify the pricing assumptions used.

## 11. Maintenance

Whenever the model catalog changes:

1. Check the provider's official pricing page.
2. Confirm the exact API model identifier.
3. Confirm model availability.
4. Verify input, output, and cached-input rates separately.
5. Update `lib/model-pricing.ts`.
6. Update this document.
7. Run TypeScript, lint, and automated tests.
8. Record the date of the review.
