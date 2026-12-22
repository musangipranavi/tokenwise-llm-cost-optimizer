
import {
  MODEL_PRICING,
  ModelPrice,
  SupportedTask,
  getModelByName,
} from "./model-pricing";

import {
  calculateMonthlyCost,
  calculateSavings,
  CostBreakdown,
} from "./cost-engine";

export type QualityRequirement = "strict" | "balanced" | "flexible";

export type OptimizationStrategy = "model-switch" | "routing";

export type Workload = {
  name: string;
  provider: string;
  currentModel: string;
  task?: string;
  monthlyRequests: number;
  averageInputTokens: number;
  averageOutputTokens: number;
  qualityRequirement: QualityRequirement;
  repeatedPrefixPercent?: number;
  batchEligiblePercent?: number;
  committedCapacityPercent?: number;
  routingSharePercent?: number;
};

export type OptimizationBreakdown = {
  modelSwitchingSavings: number;
  routingSavings: number;
  cachingSavings: number;
  batchSavings: number;
  committedCapacitySavings: number;
  totalSavings: number;
};

export type ModelRecommendation = {
  model: ModelPrice;
  strategy: OptimizationStrategy;
  monthlyCost: number;
  monthlySavings: number;
  annualSavings: number;
  savingsPercentage: number;
  costBreakdown: CostBreakdown;
  optimizationBreakdown: OptimizationBreakdown;
  reason: string;
};

const QUALITY_TIERS: Record<
  QualityRequirement,
  ModelPrice["tier"][]
> = {
  strict: ["flagship"],
  balanced: ["flagship", "mid"],
  flexible: ["flagship", "mid", "small"],
};

const DEFAULT_ROUTING_SHARE = 30;

function round(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function validateWorkload(workload: Workload): void {
  if (!workload || typeof workload !== "object") {
    throw new Error("A valid workload is required.");
  }

  if (!workload.name?.trim()) {
    throw new Error("Workload name is required.");
  }

  if (!workload.provider?.trim() || !workload.currentModel?.trim()) {
    throw new Error("Provider and current model are required.");
  }

  if (
    !Number.isSafeInteger(workload.monthlyRequests) ||
    workload.monthlyRequests <= 0
  ) {
    throw new Error("Monthly requests must be a positive safe integer.");
  }

  if (
    !Number.isSafeInteger(workload.averageInputTokens) ||
    workload.averageInputTokens < 0 ||
    !Number.isSafeInteger(workload.averageOutputTokens) ||
    workload.averageOutputTokens < 0
  ) {
    throw new Error("Token counts must be non-negative safe integers.");
  }

  const percentages = [
    workload.repeatedPrefixPercent ?? 0,
    workload.batchEligiblePercent ?? 0,
    workload.committedCapacityPercent ?? 0,
  ];

  if (
    percentages.some(
      (value) => !Number.isFinite(value) || value < 0 || value > 100
    )
  ) {
    throw new Error("Optimization percentages must be between 0 and 100.");
  }

  const routingShare = workload.routingSharePercent ?? DEFAULT_ROUTING_SHARE;

  if (
    !Number.isFinite(routingShare) ||
    routingShare <= 0 ||
    routingShare >= 100
  ) {
    throw new Error("Routing share must be greater than 0 and less than 100.");
  }

  if (
    !["strict", "balanced", "flexible"].includes(
      workload.qualityRequirement
    )
  ) {
    throw new Error("Invalid quality requirement.");
  }
}

function hasUsablePricing(model: ModelPrice): boolean {
  return (
    model.pricingStatus === "verified" &&
    model.inputPerMillion !== null &&
    model.outputPerMillion !== null &&
    Number.isFinite(model.inputPerMillion) &&
    Number.isFinite(model.outputPerMillion) &&
    model.inputPerMillion >= 0 &&
    model.outputPerMillion >= 0 &&
    !/deprecated|retired|discontinued/i.test(model.pricingNote ?? "")
  );
}

function supportsTask(model: ModelPrice, task?: string): boolean {
  if (!task) return true;

  return (
    model.supportedTasks?.includes(task as SupportedTask) ?? false
  );
}

function calculateModelCost(
  model: ModelPrice,
  workload: Workload,
  options?: {
    requests?: number;
    useCache?: boolean;
    useBatch?: boolean;
    useCommittedCapacity?: boolean;
  }
): CostBreakdown {
  if (!hasUsablePricing(model)) {
    throw new Error(`Verified pricing is unavailable for ${model.model}.`);
  }

  const useCache = options?.useCache ?? true;
  const useBatch = options?.useBatch ?? true;
  const useCommittedCapacity =
    options?.useCommittedCapacity ?? true;

  return calculateMonthlyCost(
    {
      requests: options?.requests ?? workload.monthlyRequests,
      inputTokens: workload.averageInputTokens,
      outputTokens: workload.averageOutputTokens,
      repeatedPrefixPercent: useCache
        ? workload.repeatedPrefixPercent ?? 0
        : 0,
      batchEligiblePercent: useBatch
        ? workload.batchEligiblePercent ?? 0
        : 0,
      committedCapacityPercent: useCommittedCapacity
        ? workload.committedCapacityPercent ?? 0
        : 0,
    },
    {
      inputPerMillion: model.inputPerMillion!,
      outputPerMillion: model.outputPerMillion!,
      cachedInputPerMillion: model.cachedInputPerMillion,
      batchDiscount: model.batchDiscount ?? 0,
    }
  );
}

function addBreakdowns(
  first: CostBreakdown,
  second: CostBreakdown
): CostBreakdown {
  return {
    inputCost: round(first.inputCost + second.inputCost),
    outputCost: round(first.outputCost + second.outputCost),
    cacheSavings: round(first.cacheSavings + second.cacheSavings),
    preBatchCost: round(first.preBatchCost + second.preBatchCost),
    batchSavings: round(first.batchSavings + second.batchSavings),
    committedCapacitySavings: round(
      first.committedCapacitySavings +
      second.committedCapacitySavings
    ),
    totalCost: round(first.totalCost + second.totalCost),
  };
}

function getRecommendationReason(
  model: ModelPrice,
  currentProvider: string,
  savingsPercentage: number,
  strategy: OptimizationStrategy,
  workload: Workload
): string {
  const reasons = [
    `Estimated ${savingsPercentage.toFixed(1)}% lower monthly cost.`,
    `Classified in the ${model.tier} tier; this classification does not prove equivalent output quality.`,
  ];

  if (model.provider !== currentProvider) {
    reasons.push(
      `Uses ${model.provider} instead of ${currentProvider}.`
    );
  }

  if (strategy === "routing") {
    reasons.push(
      `Routes ${workload.routingSharePercent ?? DEFAULT_ROUTING_SHARE}% of requests to ${model.model}; remaining requests stay on the current model.`
    );
    reasons.push(
      "Routing assumes the selected traffic is suitable for the lower-cost model and requires workload validation."
    );
  } else {
    reasons.push("Replaces the current model for the full workload.");
  }

  if (model.cachedInputPerMillion !== undefined) {
    reasons.push("Uses the catalog's cached-input pricing assumption.");
  }

  if ((model.batchDiscount ?? 0) > 0) {
    reasons.push("Uses the catalog's batch discount assumption.");
  }

  if ((workload.committedCapacityPercent ?? 0) > 0) {
    reasons.push(
      "Committed-capacity savings use an illustrative 20% discount assumption; actual eligibility depends on provider contract terms."
    );
  }

  if (savingsPercentage < 5) {
    reasons.push(
      "Estimated savings are small and may not justify migration effort."
    );
  }

  return reasons.join(" ");
}

function createBreakdown(
  baselineCost: number,
  baseCost: number,
  afterCacheCost: number,
  afterBatchCost: number,
  finalCost: number,
  strategy: OptimizationStrategy
): OptimizationBreakdown {
  const switchingOrRoutingSavings = round(
    baselineCost - baseCost
  );

  const cachingSavings = round(
    baseCost - afterCacheCost
  );

  const batchSavings = round(
    afterCacheCost - afterBatchCost
  );

  const committedCapacitySavings = round(
    afterBatchCost - finalCost
  );

  const breakdown: OptimizationBreakdown = {
    modelSwitchingSavings:
      strategy === "model-switch" ? switchingOrRoutingSavings : 0,
    routingSavings:
      strategy === "routing" ? switchingOrRoutingSavings : 0,
    cachingSavings,
    batchSavings,
    committedCapacitySavings,
    totalSavings: round(baselineCost - finalCost),
  };

  return breakdown;
}

function createRecommendation(
  model: ModelPrice,
  workload: Workload,
  baselineCost: number,
  baseCost: number,
  afterCacheCost: number,
  afterBatchCost: number,
  costBreakdown: CostBreakdown,
  strategy: OptimizationStrategy
): ModelRecommendation | null {
  const savings = calculateSavings(
    baselineCost,
    costBreakdown.totalCost
  );

  if (savings.monthlySavings <= 0) {
    return null;
  }

  const optimizationBreakdown = createBreakdown(
    baselineCost,
    baseCost,
    afterCacheCost,
    afterBatchCost,
    costBreakdown.totalCost,
    strategy
  );

  return {
    model,
    strategy,
    monthlyCost: costBreakdown.totalCost,
    monthlySavings: savings.monthlySavings,
    annualSavings: savings.annualSavings,
    savingsPercentage: savings.savingsPercentage,
    costBreakdown,
    optimizationBreakdown,
    reason: getRecommendationReason(
      model,
      workload.provider,
      savings.savingsPercentage,
      strategy,
      workload
    ),
  };
}

export function getCurrentModelCost(
  workload: Workload
): CostBreakdown | null {
  validateWorkload(workload);

  const currentModel = getModelByName(
    workload.provider,
    workload.currentModel
  );

  if (!currentModel || !hasUsablePricing(currentModel)) {
    return null;
  }

  return calculateModelCost(currentModel, workload);
}

export function getRecommendations(
  workload: Workload
): ModelRecommendation[] {
  validateWorkload(workload);

  const currentModel = getModelByName(
    workload.provider,
    workload.currentModel
  );

  if (!currentModel || !hasUsablePricing(currentModel)) {
    return [];
  }

  const baselineCost = calculateModelCost(
    currentModel,
    workload
  ).totalCost;

  const allowedTiers = QUALITY_TIERS[workload.qualityRequirement];

  const eligibleModels = MODEL_PRICING.filter((model) => {
    const isCurrentModel =
      model.provider === workload.provider &&
      model.model === workload.currentModel;

    return (
      !isCurrentModel &&
      allowedTiers.includes(model.tier) &&
      hasUsablePricing(model) &&
      supportsTask(model, workload.task)
    );
  });

  const recommendations: ModelRecommendation[] = [];

  for (const model of eligibleModels) {
    try {
      // Strategy 1: Replace the entire workload with the candidate model.
      const switchBase = calculateModelCost(model, workload, {
        useCache: false,
        useBatch: false,
        useCommittedCapacity: false,
      }).totalCost;

      const switchAfterCache = calculateModelCost(model, workload, {
        useCache: true,
        useBatch: false,
        useCommittedCapacity: false,
      }).totalCost;

      const switchAfterBatch = calculateModelCost(model, workload, {
        useCache: true,
        useBatch: true,
        useCommittedCapacity: false,
      }).totalCost;

      const switchFinal = calculateModelCost(model, workload);

      const switchRecommendation = createRecommendation(
        model,
        workload,
        baselineCost,
        switchBase,
        switchAfterCache,
        switchAfterBatch,
        switchFinal,
        "model-switch"
      );

      if (switchRecommendation) {
        recommendations.push(switchRecommendation);
      }

      // Strategy 2: Route a portion of requests to a small model.
      // The remaining requests continue using the current model.
      if (model.tier !== "small") {
        continue;
      }

      const routingShare =
        workload.routingSharePercent ?? DEFAULT_ROUTING_SHARE;

      const routedRequests = Math.max(
        1,
        Math.floor(workload.monthlyRequests * routingShare / 100)
      );

      const retainedRequests =
        workload.monthlyRequests - routedRequests;

      if (retainedRequests <= 0) {
        continue;
      }

      const routeCost = (
        useCache: boolean,
        useBatch: boolean,
        useCommittedCapacity: boolean
      ): CostBreakdown => {
        const retained = calculateModelCost(
          currentModel,
          workload,
          {
            requests: retainedRequests,
            useCache,
            useBatch,
            useCommittedCapacity,
          }
        );

        const routed = calculateModelCost(
          model,
          workload,
          {
            requests: routedRequests,
            useCache,
            useBatch,
            useCommittedCapacity,
          }
        );

        return addBreakdowns(retained, routed);
      };

      const routeBase = routeCost(false, false, false);
      const routeAfterCache = routeCost(true, false, false);
      const routeAfterBatch = routeCost(true, true, false);
      const routeFinal = routeCost(true, true, true);

      const routingRecommendation = createRecommendation(
        model,
        workload,
        baselineCost,
        routeBase.totalCost,
        routeAfterCache.totalCost,
        routeAfterBatch.totalCost,
        routeFinal,
        "routing"
      );

      if (routingRecommendation) {
        recommendations.push(routingRecommendation);
      }
    } catch {
      // Skip candidates whose pricing cannot be calculated safely.
    }
  }

  return recommendations
    .sort((a, b) => a.monthlyCost - b.monthlyCost)
    .slice(0, 3);
}
