
export type TokenPricing = {
  inputPerMillion: number | null;
  outputPerMillion: number | null;
  cachedInputPerMillion?: number;
  batchDiscount?: number;
};

export type CostWorkload = {
  requests: number;
  inputTokens: number;
  outputTokens: number;
  repeatedPrefixPercent: number;
  batchEligiblePercent: number;
  committedCapacityPercent?: number;
};

export type CostBreakdown = {
  inputCost: number;
  outputCost: number;
  cacheSavings: number;
  preBatchCost: number;
  batchSavings: number;
  committedCapacitySavings: number;
  totalCost: number;
};

const MILLION = 1_000_000;

function round(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function validatePercentage(value: number, fieldName: string): void {
  if (!Number.isFinite(value) || value < 0 || value > 100) {
    throw new Error(`${fieldName} must be between 0 and 100.`);
  }
}

function validateTokenCount(value: number): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(
      "Requests and token counts must be non-negative integers."
    );
  }
}

function ensureFiniteCost(value: number): void {
  if (!Number.isFinite(value)) {
    throw new Error(
      "Calculated cost exceeds the supported numeric range."
    );
  }
}

export function calculateMonthlyCost(
  workload: CostWorkload,
  pricing: TokenPricing
): CostBreakdown {
  if (!workload || !pricing) {
    throw new Error("Workload and pricing information are required.");
  }

  const {
    requests,
    inputTokens,
    outputTokens,
    repeatedPrefixPercent,
    batchEligiblePercent,
   committedCapacityPercent = 0,
  } = workload;

  const {
    inputPerMillion,
    outputPerMillion,
    cachedInputPerMillion,
    batchDiscount = 0,
  } = pricing;

  // Validate pricing availability.
  if (inputPerMillion === null || outputPerMillion === null) {
    throw new Error("Pricing unavailable for this model.");
  }

  // Validate numeric inputs.
  const values = [
    requests,
    inputTokens,
    outputTokens,
    repeatedPrefixPercent,
    batchEligiblePercent,
    inputPerMillion,
    outputPerMillion,
    cachedInputPerMillion ?? inputPerMillion,
    batchDiscount,
  ];

  if (values.some((value) => !Number.isFinite(value))) {
    throw new Error("All workload and pricing inputs must be finite numbers.");
  }

  // Validate non-negative values.
  if (
    requests < 0 ||
    inputTokens < 0 ||
    outputTokens < 0 ||
    inputPerMillion < 0 ||
    outputPerMillion < 0 ||
    (cachedInputPerMillion !== undefined && cachedInputPerMillion < 0)
  ) {
    throw new Error("Workload and pricing values cannot be negative.");
  }

  // Request and token counts must be safe integers.
  validateTokenCount(requests);
  validateTokenCount(inputTokens);
  validateTokenCount(outputTokens);

  validatePercentage(repeatedPrefixPercent, "Repeated prefix percentage");
  validatePercentage(batchEligiblePercent, "Batch eligible percentage");

  if (batchDiscount < 0 || batchDiscount > 1) {
    throw new Error("Batch discount must be between 0 and 1.");
  }

  // Step 1: Calculate total monthly token consumption.
  const totalInputTokens = requests * inputTokens;
  const totalOutputTokens = requests * outputTokens;

  if (
    !Number.isSafeInteger(totalInputTokens) ||
    !Number.isSafeInteger(totalOutputTokens)
  ) {
    throw new Error(
      "Calculated token usage exceeds the supported numeric range."
    );
  }

  // Step 2: Calculate normal input cost before caching.
  const normalInputCost =
    (totalInputTokens * inputPerMillion) / MILLION;

  ensureFiniteCost(normalInputCost);

  // Step 3: Apply prompt caching to repeated input tokens.
  const cachedRate = cachedInputPerMillion ?? inputPerMillion;

  const cachedInputTokens =
    totalInputTokens * (repeatedPrefixPercent / 100);

  const uncachedInputTokens =
    totalInputTokens - cachedInputTokens;

  const inputCost =
    (
      uncachedInputTokens * inputPerMillion +
      cachedInputTokens * cachedRate
    ) / MILLION;

  ensureFiniteCost(inputCost);

  // Actual caching impact. Negative savings are allowed.
  const cacheSavings = normalInputCost - inputCost;

  ensureFiniteCost(cacheSavings);

  // Step 4: Calculate output cost.
  const outputCost =
    (totalOutputTokens * outputPerMillion) / MILLION;

  ensureFiniteCost(outputCost);

  // Cost after caching, before batch discounts.
  const preBatchCost = inputCost + outputCost;

  ensureFiniteCost(preBatchCost);

  // Step 5: Apply batch discount only to eligible traffic.
  // Assumption: eligible requests have the same average token usage.
  // Batch discount is applied after caching.
  const eligibleBatchCost =
    preBatchCost * (batchEligiblePercent / 100);

  const batchSavings = eligibleBatchCost * batchDiscount;

  ensureFiniteCost(batchSavings);



validatePercentage(
  committedCapacityPercent,
  "Committed capacity percentage"
);

// Apply committed capacity only to traffic outside the batch-eligible portion.
const nonBatchCost = preBatchCost * (1 - batchEligiblePercent / 100);

const committedCapacitySavings =
  nonBatchCost * (committedCapacityPercent / 100) * 0.2;

const totalCost =
  preBatchCost - batchSavings - committedCapacitySavings;
  ensureFiniteCost(totalCost);

  return {
    inputCost: round(inputCost),
    outputCost: round(outputCost),
    cacheSavings: round(cacheSavings),
    preBatchCost: round(preBatchCost),
    batchSavings: round(batchSavings),
committedCapacitySavings: round(committedCapacitySavings),
totalCost: round(totalCost),
  };
}

export function calculateSavings(
  currentCost: number,
  optimizedCost: number
) {
  if (
    !Number.isFinite(currentCost) ||
    !Number.isFinite(optimizedCost) ||
    currentCost < 0 ||
    optimizedCost < 0
  ) {
    throw new Error("Costs must be valid non-negative numbers.");
  }

  const monthlySavings = currentCost - optimizedCost;

  ensureFiniteCost(monthlySavings);

  const annualSavings = monthlySavings * 12;

  ensureFiniteCost(annualSavings);

  const savingsPercentage =
    currentCost === 0
      ? 0
      : (monthlySavings / currentCost) * 100;

  ensureFiniteCost(savingsPercentage);

  return {
    monthlySavings: round(monthlySavings),
    annualSavings: round(annualSavings),
    savingsPercentage: round(savingsPercentage),
  };
}
