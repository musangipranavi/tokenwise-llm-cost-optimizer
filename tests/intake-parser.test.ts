
import { describe, it, expect } from "vitest";
import { parseWorkloadDescription } from "../lib/intake-parser";

describe("Manual Intake Parser", () => {
  it("recognizes GPT-5.4 mini and assigns OpenAI", () => {
    const result = parseWorkloadDescription(
      "Use GPT-5.4 mini for a customer support chatbot with 40000 monthly requests, 2000 input tokens and 500 output tokens"
    );

    expect(result.model).toBe("GPT-5.4 mini");
    expect(result.provider).toBe("OpenAI");
    expect(result.requests).toBe(40000);
    expect(result.inputTokens).toBe(2000);
    expect(result.outputTokens).toBe(500);
  });

  it("recognizes a model from another provider", () => {
    const result = parseWorkloadDescription(
      "Use Mistral Large 4 for a chatbot"
    );

    expect(result.model).toBe("Mistral Large 4");
    expect(result.provider).toBe("Mistral");
  });

  it("recognizes a provider when no model is specified", () => {
    const result = parseWorkloadDescription(
      "Use Anthropic for a customer support chatbot"
    );

    expect(result.provider).toBe("Anthropic");
    expect(result.model).toBeUndefined();
  });

  it("does not invent a model when none is specified", () => {
    const result = parseWorkloadDescription(
      "Build a customer support chatbot with 40000 monthly requests"
    );

    expect(result.model).toBeUndefined();
    expect(result.provider).toBeUndefined();
  });

  it("returns an empty result for an empty description", () => {
    const result = parseWorkloadDescription("");

    expect(result).toEqual({});
  });
});
