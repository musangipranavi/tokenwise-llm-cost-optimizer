
import { describe, it, expect } from "vitest";
import { validateIntakeOutput } from "../lib/intake-validation";

describe("AI Intake Output Validation", () => {
  it("accepts valid structured workload output", () => {
    const result = validateIntakeOutput({
      workloads: [
        {
          name: "Customer Support",
          provider: "OpenAI",
          model: "GPT-5.2",
          requests: 40000,
          inputTokens: 2000,
          outputTokens: 500,
          task: "chat",
          quality: "good_enough",
          repeatedPrefixPercent: 60,
          batchEligiblePercent: 20,
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("accepts multiple valid workloads", () => {
    const result = validateIntakeOutput({
      workloads: [
        {
          name: "Customer Support",
          provider: "OpenAI",
          model: "GPT-5.2",
          requests: 40000,
          inputTokens: 2000,
          outputTokens: 500,
          task: "chat",
          quality: "good_enough",
          repeatedPrefixPercent: 60,
          batchEligiblePercent: 20,
        },
        {
          name: "Code Assistant",
          provider: "Anthropic",
          model: "Claude Sonnet 4.5",
          requests: 10000,
          inputTokens: 4000,
          outputTokens: 1500,
          task: "code_generation",
          quality: "frontier",
          repeatedPrefixPercent: 30,
          batchEligiblePercent: 10,
        },
      ],
    });

    expect(result.success).toBe(true);
  });

  it("rejects invalid workload values and unsupported fields", () => {
    const result = validateIntakeOutput({
      workloads: [
        {
          name: "Customer Support",
          provider: "Unknown Provider",
          model: "GPT-5.2",
          requests: -100,
          inputTokens: "2000",
          outputTokens: 500,
          task: "invalid_task",
          quality: "invalid_quality",
          repeatedPrefixPercent: 150,
          batchEligiblePercent: -10,
          unexpectedField: true,
        },
      ],
    });

    expect(result.success).toBe(false);
  });

  it("rejects an empty workload list", () => {
    const result = validateIntakeOutput({
      workloads: [],
    });

    expect(result.success).toBe(false);
  });
});
