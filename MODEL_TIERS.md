
# Model Tiers and Recommendation Policy

**Project:** TokenWise  
**Last updated:** 2026-12-21

## 1. Purpose

TokenWise groups language models into three application-level tiers to simplify cost optimization:

1. Flagship
2. Mid-tier
3. Small

These tiers help organize candidate models. They do not guarantee equivalent accuracy, reasoning ability, latency, or output quality.

Recommendations must consider the user's workload and quality requirement rather than price alone.

## 2. Tier definitions

### Flagship

Designed for workloads where complex reasoning, reliability, or advanced capabilities are important.

Typical workloads:
- Complex reasoning
- Multi-step agentic workflows
- Advanced code generation
- Difficult technical questions
- High-complexity analysis

Trade-offs:
- Generally higher token costs.
- May offer stronger capabilities for demanding tasks.
- Should not automatically be selected for every request.

### Mid-tier

Designed for workloads requiring a balance between capability and cost.

Typical workloads:
- Customer support
- Summarization
- Retrieval-augmented generation
- General-purpose chat
- Standard code assistance

Trade-offs:
- May offer lower costs than flagship models.
- May not perform equally well on complex reasoning tasks.
- Requires workload-specific evaluation.

### Small

Designed for workloads where response complexity is limited and cost or throughput is important.

Typical workloads:
- Classification
- Entity extraction
- Simple text transformations
- Routing
- Basic FAQ responses
- Structured data extraction

Trade-offs:
- May be unsuitable for complex reasoning.
- Can require additional validation.
- Lower cost does not guarantee acceptable task quality.

## 3. Initial model catalog

The following assignments are provisional application classifications, not independent benchmark findings.

| Provider | Flagship | Mid-tier | Small |
|---|---|---|---|
| OpenAI | GPT-5.2 | GPT-5.1 | GPT-5.4 mini |
| Anthropic | Claude Opus family | Claude Sonnet family | Claude Haiku family |
| Google | Gemini Pro family | Gemini Pro family | Gemini Flash family |
| Mistral | Large family | Small family | Ministral family |
| DeepSeek | Pro / reasoning family | Flash family | To be evaluated |
| Groq | GPT OSS 120B | Llama 3.3 70B | Llama 3.1 8B |

Model availability, exact API identifiers, and pricing must be verified separately in `PRICING_SOURCES.md`.

A model's presence in this table does not mean it is currently eligible for recommendations.

## 4. Quality requirements

TokenWise uses three quality requirements.

### Strict

- Only flagship-tier models are considered.
- Intended for demanding workloads.
- Cost reduction must not override the user's quality requirement.

### Balanced

- Flagship and mid-tier models may be considered.
- Intended for general-purpose production workloads.
- Candidates still require task-specific quality validation.

### Flexible

- Flagship, mid-tier, and small models may be considered.
- Intended for workloads that tolerate simpler outputs.
- Classification and extraction tasks may be suitable candidates.

## 5. Task-aware recommendations

A tier alone is insufficient to select a model.

| Workload type | Initial evaluation approach |
|---|---|
| Chat | Compare response quality, latency, and cost |
| Classification | Evaluate accuracy and consistency |
| Extraction | Evaluate field-level precision and recall |
| Summarization | Evaluate factual coverage and omissions |
| Code generation | Evaluate correctness and test-pass rate |
| RAG / Q&A | Evaluate groundedness and retrieval accuracy |
| Agentic / multi-step | Evaluate task completion and tool-use reliability |

The application should eventually use task-specific evaluation results when ranking candidates.

## 6. Recommendation eligibility

A model can be recommended only when:

1. Its pricing is usable by the cost engine.
2. Its pricing status is verified.
3. It is not deprecated or discontinued.
4. Its tier satisfies the selected quality requirement.
5. Its estimated monthly cost is lower than the current model's cost.
6. Its API model identifier and provider availability have been checked.

Conditional and unverified pricing must not be treated as verified.

## 7. Evaluation methodology

Before claiming that a model is suitable for a workload, evaluate it using a representative test dataset.

Suggested metrics:

| Evaluation area | Suggested metric |
|---|---|
| Classification | Accuracy, precision, recall, F1 |
| Extraction | Exact-match accuracy, field-level F1 |
| Summarization | Human evaluation, factual consistency |
| Code generation | Unit-test pass rate |
| RAG / Q&A | Groundedness, answer relevance |
| Agentic workflows | Task completion rate |
| General performance | Latency and cost per successful task |

Use the same representative prompts, evaluation data, and output criteria when comparing models.

Do not claim benchmark superiority without measured results and documented sources.

## 8. Known limitations

The current tier system is a heuristic.

It does not yet:
- Run live benchmark tests.
- Guarantee equivalent output quality.
- Measure task completion for every provider.
- Account for every provider-specific feature.
- Automatically detect every model retirement.
- Validate model performance on a user's private workload.

Users should test recommended models before migrating production traffic.

## 9. Future improvements

Planned improvements:

1. Introduce task-specific benchmark datasets.
2. Record evaluation results for each model.
3. Add latency and reliability measurements.
4. Support configurable quality thresholds.
5. Introduce routing based on task complexity.
6. Revalidate model availability periodically.
7. Display confidence and quality trade-offs with recommendations.

## 10. Transparency statement

TokenWise provides estimated cost optimization suggestions based on model catalog data and user-provided workload assumptions.

A lower estimated price does not establish equivalent model quality. Users should validate recommendations against their own acceptance criteria before deploying a model change.
