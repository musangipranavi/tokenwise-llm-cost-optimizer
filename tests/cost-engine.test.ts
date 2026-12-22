
import { describe, it, expect } from "vitest";

import {
  calculateMonthlyCost,
  calculateSavings,
} from "../lib/cost-engine";

describe("TokenWise Cost Engine", () => {
  const workload = {
    requests: 1000,
    inputTokens: 1000,
    outputTokens: 500,
    repeatedPrefixPercent: 0,
    batchEligiblePercent: 0,
  };

  const pricing = {
    inputPerMillion: 2,
    outputPerMillion: 4,
  };

  it("calculates normal monthly input and output costs", () => {
    const result = calculateMonthlyCost(workload, pricing);

    expect(result.inputCost).toBe(2);
    expect(result.outputCost).toBe(2);
    expect(result.totalCost).toBe(4);
  });

  it("calculates prompt caching savings correctly", () => {
    const result = calculateMonthlyCost(
      {
        ...workload,
        repeatedPrefixPercent: 50,
      },
      {
        ...pricing,
        cachedInputPerMillion: 0.5,
      }
    );

    expect(result.cacheSavings).toBe(0.75);
    expect(result.inputCost).toBe(1.25);
    expect(result.totalCost).toBe(3.25);
  });

  it("applies batch discounts only to eligible traffic", () => {
    const result = calculateMonthlyCost(
      {
        ...workload,
        batchEligiblePercent: 50,
      },
      {
        ...pricing,
        batchDiscount: 0.2,
      }
    );

    expect(result.preBatchCost).toBe(4);
    expect(result.batchSavings).toBe(0.4);
    expect(result.totalCost).toBe(3.6);
  });

  it("does not double-count caching and batch savings", () => {
    const result = calculateMonthlyCost(
      {
        ...workload,
        repeatedPrefixPercent: 50,
        batchEligiblePercent: 50,
      },
      {
        ...pricing,
        cachedInputPerMillion: 0.5,
        batchDiscount: 0.2,
      }
    );

    expect(result.cacheSavings).toBe(0.75);
    expect(result.preBatchCost).toBe(3.25);
    expect(result.batchSavings).toBe(0.33);
    expect(result.totalCost).toBe(2.93);
  });

  it("rejects invalid workload percentages", () => {
    expect(() =>
      calculateMonthlyCost(
        {
          ...workload,
          repeatedPrefixPercent: 120,
        },
        pricing
      )
    ).toThrow("Repeated prefix percentage must be between 0 and 100.");
  });

  it("rejects unavailable model pricing", () => {
    expect(() =>
      calculateMonthlyCost(workload, {
        inputPerMillion: null,
        outputPerMillion: 4,
      })
    ).toThrow("Pricing unavailable for this model.");
  });

  it("calculates monthly and annual savings correctly", () => {
    const result = calculateSavings(100, 75);

    expect(result.monthlySavings).toBe(25);
    expect(result.annualSavings).toBe(300);
    expect(result.savingsPercentage).toBe(25);
  });

  it("handles zero requests without producing costs", () => {
    const result = calculateMonthlyCost(
      { ...workload, requests: 0 },
      pricing
    );

    expect(result.totalCost).toBe(0);
    expect(result.cacheSavings).toBe(0);
    expect(result.batchSavings).toBe(0);
  });

  it("rejects negative token usage", () => {
    expect(() =>
      calculateMonthlyCost(
        { ...workload, inputTokens: -100 },
        pricing
      )
    ).toThrow("Workload and pricing values cannot be negative.");
  });

  it("rejects non-integer request and token counts", () => {
    expect(() =>
      calculateMonthlyCost(
        { ...workload, requests: 1.5 },
        pricing
      )
    ).toThrow("Requests and token counts must be non-negative integers.");

    expect(() =>
      calculateMonthlyCost(
        { ...workload, inputTokens: 100.5 },
        pricing
      )
    ).toThrow("Requests and token counts must be non-negative integers.");
  });

  it("rejects token usage that exceeds the safe integer range", () => {
    expect(() =>
      calculateMonthlyCost(
        {
          ...workload,
          requests: Number.MAX_SAFE_INTEGER + 1,
        },
        pricing
      )
    ).toThrow("Requests and token counts must be non-negative integers.");
  });
});
