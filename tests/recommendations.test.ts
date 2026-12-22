
import { describe, expect, it } from "vitest";
import {
  getRecommendations,
  Workload,
} from "../lib/recommendations";

const testWorkload: Workload = {
  name: "Customer support chatbot",
  provider: "OpenAI",
  currentModel: "GPT-5.4 mini",
  monthlyRequests: 50000,
  averageInputTokens: 2000,
  averageOutputTokens: 500,
  qualityRequirement: "flexible",
  repeatedPrefixPercent: 60,
  batchEligiblePercent: 0,
};

describe("Optimization recommendations", () => {
  it("should return recommendations with positive monthly savings", () => {
    const recommendations = getRecommendations(testWorkload);

    expect(recommendations.length).toBeGreaterThan(0);

    for (const recommendation of recommendations) {
      expect(recommendation.monthlySavings).toBeGreaterThan(0);
      expect(recommendation.monthlyCost).toBeGreaterThanOrEqual(0);
      expect(recommendation.annualSavings).toBeCloseTo(
        recommendation.monthlySavings * 12,
        2
      );
    }
  });

  it("should reconcile all savings components with total monthly savings", () => {
    const recommendations = getRecommendations(testWorkload);

    for (const recommendation of recommendations) {
      const breakdown = recommendation.optimizationBreakdown;

      const componentTotal =
        breakdown.modelSwitchingSavings +
        breakdown.routingSavings +
        breakdown.cachingSavings +
        breakdown.batchSavings +
        breakdown.committedCapacitySavings;

      expect(componentTotal).toBeCloseTo(
        recommendation.monthlySavings,
        2
      );

      expect(breakdown.totalSavings).toBeCloseTo(
        recommendation.monthlySavings,
        2
      );
    }
  });

  it("should not recommend a model that does not reduce total cost", () => {
    const recommendations = getRecommendations(testWorkload);

    for (const recommendation of recommendations) {
      expect(recommendation.monthlySavings).toBeGreaterThan(0);
    }

    expect(
      recommendations.some(
        (recommendation) =>
          recommendation.model.model === "Claude Opus 4.5"
      )
    ).toBe(false);
  });

  it("should return zero batch savings when batch eligibility is zero", () => {
    const recommendations = getRecommendations(testWorkload);

    for (const recommendation of recommendations) {
      expect(
        recommendation.optimizationBreakdown.batchSavings
      ).toBeCloseTo(0, 2);
    }
  });

  it("should return no more than three recommendations", () => {
    const recommendations = getRecommendations(testWorkload);

    expect(recommendations.length).toBeLessThanOrEqual(3);
  });

  it("should sort recommendations by monthly cost in ascending order", () => {
    const recommendations = getRecommendations(testWorkload);

    for (let index = 1; index < recommendations.length; index++) {
      expect(recommendations[index].monthlyCost).toBeGreaterThanOrEqual(
        recommendations[index - 1].monthlyCost
      );
    }
  });

  it("should return no recommendations when the current model is unavailable", () => {
    const workload: Workload = {
      ...testWorkload,
      currentModel: "Unknown Model",
    };

    expect(getRecommendations(workload)).toEqual([]);
  });

  it("should recommend only models supporting the selected chat task", () => {
    const recommendations = getRecommendations({
      ...testWorkload,
      task: "Chat",
    });

    expect(recommendations.length).toBeGreaterThan(0);

    for (const recommendation of recommendations) {
      expect(recommendation.model.supportedTasks).toContain("Chat");
    }
  });

  it("should recommend only models supporting code generation", () => {
    const recommendations = getRecommendations({
      ...testWorkload,
      task: "Code generation",
    });

    expect(recommendations.length).toBeGreaterThan(0);

    for (const recommendation of recommendations) {
      expect(recommendation.model.supportedTasks).toContain(
        "Code generation"
      );
    }
  });

  it("should preserve recommendations when no task is selected", () => {
    const withoutTask = getRecommendations(testWorkload);

    const explicitlyUndefined = getRecommendations({
      ...testWorkload,
      task: undefined,
    });

    expect(explicitlyUndefined).toEqual(withoutTask);
  });

  it("should return valid optimization strategies", () => {
    const recommendations = getRecommendations(testWorkload);

    for (const recommendation of recommendations) {
      expect(["model-switch", "routing"]).toContain(
        recommendation.strategy
      );
    }
  });

  it("should calculate committed-capacity savings when enabled", () => {
    const recommendations = getRecommendations({
      ...testWorkload,
      committedCapacityPercent: 50,
    });

    expect(recommendations.length).toBeGreaterThan(0);

    for (const recommendation of recommendations) {
      expect(
        recommendation.optimizationBreakdown.committedCapacitySavings
      ).toBeGreaterThan(0);

      const breakdown = recommendation.optimizationBreakdown;

      const componentTotal =
        breakdown.modelSwitchingSavings +
        breakdown.routingSavings +
        breakdown.cachingSavings +
        breakdown.batchSavings +
        breakdown.committedCapacitySavings;

      expect(componentTotal).toBeCloseTo(
        recommendation.monthlySavings,
        2
      );
    }
  });

  it("should support a custom routing percentage", () => {
    const recommendations = getRecommendations({
      ...testWorkload,
      routingSharePercent: 40,
    });

    expect(recommendations.length).toBeGreaterThan(0);

    for (const recommendation of recommendations) {
      expect(["model-switch", "routing"]).toContain(
        recommendation.strategy
      );
    }
  });
});
