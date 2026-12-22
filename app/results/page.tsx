"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  getCurrentModelCost,
  getRecommendations,
  Workload as EngineWorkload,
  ModelRecommendation,
} from "../../lib/recommendations";

type InputWorkload = {
  id: number;
  name: string;
  provider: string;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
  task: string;
  quality: string;
  cache: number;
  batch: number;
  committedCapacity?: number;
};

type Result = {
  id: number;
  name: string;
  provider: string;
  model: string;
  currentCost: number | null;
  inputCost: number | null;
  outputCost: number | null;
  recommendations: ModelRecommendation[];
  error: string | null;
};

const qualityMap: Record<string, EngineWorkload["qualityRequirement"]> = {
  "Must stay frontier": "strict",
  "Good enough is fine": "balanced",
  "Cheapest that works": "flexible",
};

function formatMoney(value: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

function convertWorkload(item: InputWorkload): EngineWorkload {
  return {
    name: item.name,
    provider: item.provider,
    currentModel: item.model,
    monthlyRequests: Number(item.requests),
    averageInputTokens: Number(item.inputTokens),
    averageOutputTokens: Number(item.outputTokens),
    qualityRequirement: qualityMap[item.quality] ?? "balanced",
    repeatedPrefixPercent: Number(item.cache ?? 0),
    batchEligiblePercent: Number(item.batch ?? 0),
    committedCapacityPercent: Number(item.committedCapacity ?? 0),
  };
}

export default function ResultsPage() {
  const [results, setResults] = useState<Result[]>([]);
  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [saving, setSaving] = useState(false);
  const [isPublic, setIsPublic] = useState(true);
  const [shareUrl, setShareUrl] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveMessage, setSaveMessage] = useState("");

  // Lead capture state
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadRole, setLeadRole] = useState("");
  const [leadMonthlySpend, setLeadMonthlySpend] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadError, setLeadError] = useState("");
  const [leadSuccess, setLeadSuccess] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const saved = sessionStorage.getItem(
          "tokenwise-calculation-input"
        );

        if (!saved) {
          setPageError(
            "No workload data found. Please return to the home page and calculate again."
          );
          return;
        }

        const workloads: InputWorkload[] = JSON.parse(saved);

        if (!Array.isArray(workloads) || workloads.length === 0) {
          setPageError("No valid workloads were found.");
          return;
        }

        const calculated: Result[] = workloads.map((item) => {
          try {
            const workload = convertWorkload(item);
            const current = getCurrentModelCost(workload);

            if (!current) {
              throw new Error(
                `Pricing is unavailable for ${item.provider} ${item.model}. Please check the pricing catalog.`
              );
            }

            const recommendations = getRecommendations(workload);

            return {
              id: item.id,
              name: item.name,
              provider: item.provider,
              model: item.model,
              currentCost: current.totalCost,
              inputCost: current.inputCost,
              outputCost: current.outputCost,
              recommendations,
              error: null,
            };
          } catch (error) {
            return {
              id: item.id,
              name: item.name,
              provider: item.provider,
              model: item.model,
              currentCost: null,
              inputCost: null,
              outputCost: null,
              recommendations: [],
              error:
                error instanceof Error
                  ? error.message
                  : "Unable to calculate this workload.",
            };
          }
        });

        setResults(calculated);
      } catch (error) {
        console.error("Results calculation error:", error);
        setPageError("Unable to read workload data. Please try again.");
      } finally {
        setLoading(false);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  const validResults = results.filter(
    (item) => item.currentCost !== null
  );

  const totalCurrentCost = validResults.reduce(
    (sum, item) => sum + (item.currentCost ?? 0),
    0
  );

  const bestRecommendations = validResults.map((item) => ({
    ...item,
    best: item.recommendations[0] ?? null,
  }));

  const totalOptimizedCost = bestRecommendations.reduce(
    (sum, item) =>
      sum + (item.best?.monthlyCost ?? item.currentCost ?? 0),
    0
  );

  const totalSavings = totalCurrentCost - totalOptimizedCost;

  // Aggregate the breakdown from the best recommendation selected for each workload.
  const savingsContributions = [
    {
      label: "Model switching",
      value: bestRecommendations.reduce(
        (sum, item) => sum + (item.best?.optimizationBreakdown.modelSwitchingSavings ?? 0),
        0
      ),
    },
    {
      label: "Intelligent routing",
      value: bestRecommendations.reduce(
        (sum, item) => sum + (item.best?.optimizationBreakdown.routingSavings ?? 0),
        0
      ),
    },
    {
      label: "Prompt caching",
      value: bestRecommendations.reduce(
        (sum, item) => sum + (item.best?.optimizationBreakdown.cachingSavings ?? 0),
        0
      ),
    },
    {
      label: "Batch processing",
      value: bestRecommendations.reduce(
        (sum, item) => sum + (item.best?.optimizationBreakdown.batchSavings ?? 0),
        0
      ),
    },
    {
      label: "Committed capacity",
      value: bestRecommendations.reduce(
        (sum, item) => sum + (item.best?.optimizationBreakdown.committedCapacitySavings ?? 0),
        0
      ),
    },
  ];

  const maxContribution = Math.max(
    1,
    ...savingsContributions.map((item) => Math.abs(item.value))
  );

  const savingsPercentage =
    totalCurrentCost > 0
      ? (totalSavings / totalCurrentCost) * 100
      : 0;

  // Save report
  const handleSaveReport = async () => {
    setSaving(true);
    setSaveError("");
    setSaveMessage("");
    setShareUrl("");

    try {
      const reportData = {
        title: "TokenWise Optimization Report",
        generatedAt: new Date().toISOString(),
        summary: {
          workloadsAnalyzed: results.length,
          currentMonthlyCost: totalCurrentCost,
          optimizedMonthlyCost: totalOptimizedCost,
          monthlySavings: totalSavings,
          savingsPercentage,
          annualSavings: totalSavings * 12,
        },
        workloads: validResults.map((item) => ({
          name: item.name,
          provider: item.provider,
          currentModel: item.model,
          currentCost: item.currentCost,
          inputCost: item.inputCost,
          outputCost: item.outputCost,
          recommendations: item.recommendations.slice(0, 3).map((rec) => ({
            model: rec.model.model,
            provider: rec.model.provider,
            tier: rec.model.tier,
            strategy: rec.strategy,
            monthlyCost: rec.monthlyCost,
            monthlySavings: rec.monthlySavings,
            annualSavings: rec.annualSavings,
            savingsPercentage: rec.savingsPercentage,
            reason: rec.reason,
            optimizationBreakdown: rec.optimizationBreakdown,
          })),
        })),
        assumptions: [
          "Costs are estimates in USD.",
          "Calculations use the local pricing catalog.",
          "Cache and batch savings depend on workload assumptions.",
          "Committed-capacity savings use an illustrative discount assumption and depend on provider-specific eligibility and contract terms.",
          "Quality tiers do not guarantee equivalent output quality.",
        ],
      };

      const response = await fetch("/api/reports", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          reportData,
          isPublic,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to save report.");
      }

      if (data.shareUrl) {
        setShareUrl(data.shareUrl);
        setSaveMessage("Report saved successfully!");
      } else {
        setSaveMessage("Report saved privately. No public link was created.");
      }
    } catch (error) {
      setSaveError(
        error instanceof Error
          ? error.message
          : "Something went wrong while saving."
      );
    } finally {
      setSaving(false);
    }
  };

  // Submit lead
  const handleLeadSubmit = async (
    event: React.FormEvent<HTMLFormElement>
  ) => {
    event.preventDefault();

    setLeadSubmitting(true);
    setLeadError("");
    setLeadSuccess("");

    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
  email: leadEmail,
  company: leadCompany,
  role: leadRole,
  monthlySpend: leadMonthlySpend,
}),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to submit your details.");
      }

      setLeadSuccess(
        data.message || "Thank you! Your details have been received."
      );

      setLeadEmail("");
      setLeadCompany("");
      setLeadRole("");
setLeadMonthlySpend("");
    } catch (error) {
      setLeadError(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLeadSubmitting(false);
    }
  };

  if (loading) {
    return (
      <main className="min-h-screen bg-[#07131c] text-white flex items-center justify-center">
        <p className="text-lg text-cyan-300">
          Calculating your AI costs...
        </p>
      </main>
    );
  }

  if (pageError) {
    return (
      <main className="min-h-screen bg-[#07131c] text-white flex items-center justify-center p-6">
        <div className="max-w-lg rounded-2xl border border-white/10 bg-[#101f2b] p-8 text-center">
          <h1 className="text-2xl font-bold mb-3">
            Results unavailable
          </h1>

          <p className="text-gray-400 mb-6">{pageError}</p>

          <Link
            href="/"
            className="inline-block rounded-lg bg-cyan-400 px-6 py-3 font-semibold text-[#07131c]"
          >
            Back to workloads
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07131c] text-white px-5 py-10 md:px-10">
      <div className="max-w-7xl mx-auto">

        {/* Header */}
        <header className="flex flex-wrap justify-between items-center gap-4 mb-10">
          <div>
            <Link
              href="/"
              className="text-2xl font-bold tracking-tight"
            >
              Token<span className="text-cyan-400">Wise</span>
            </Link>

            <p className="text-gray-400 mt-2">
              Your LLM cost optimization report
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <select
              value={isPublic ? "public" : "private"}
              onChange={(event) => {
                setIsPublic(event.target.value === "public");
              }}
              disabled={saving}
              aria-label="Report visibility"
              className="rounded-lg border border-white/15 bg-[#10212d] px-4 py-3 text-sm text-white"
            >
              <option value="public">Public report</option>
              <option value="private">Private report</option>
            </select>

            <button
              type="button"
              onClick={handleSaveReport}
              disabled={saving}
              className="rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#07131c] hover:bg-cyan-300 disabled:opacity-50"
            >
              {saving ? "Saving..." : "Save & Share Report"}
            </button>

            <Link
              href="/"
              className="rounded-lg border border-white/15 px-5 py-3 text-sm hover:bg-white/10 transition"
            >
              ← Edit workloads
            </Link>
          </div>
        </header>

        {(saveMessage || saveError) && (
          <div className="mb-8 rounded-xl border border-white/10 bg-[#10212d] p-5">
            {saveMessage && (
              <p className="text-green-400 font-medium">
                {saveMessage}
              </p>
            )}

            {saveError && (
              <p className="text-red-400 font-medium">
                {saveError}
              </p>
            )}

            {shareUrl && (
              <div className="mt-4">
                <p className="text-sm text-gray-400 mb-2">
                  Your public report link:
                </p>

                <div className="flex flex-wrap gap-3">
                  <input
                    readOnly
                    value={shareUrl}
                    aria-label="Shareable report URL"
                    className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#07131c] px-4 py-3 text-sm text-cyan-300"
                  />

                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await navigator.clipboard.writeText(shareUrl);
                        setSaveMessage("Report link copied!");
                      } catch {
                        setSaveError(
                          "Unable to copy the link. Please copy it manually."
                        );
                      }
                    }}
                    className="rounded-lg bg-cyan-400 px-5 py-3 text-sm font-semibold text-[#07131c]"
                  >
                    Copy link
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Summary */}
        <section className="mb-10">
          <h1 className="text-3xl md:text-4xl font-bold mb-2">
            Cost optimization overview
          </h1>

          <p className="text-gray-400">
            Estimated monthly costs based on your workload assumptions.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mt-7">
            <div className="rounded-2xl border border-white/10 bg-[#10212d] p-6">
              <p className="text-gray-400 text-sm">Workloads analyzed</p>
              <p className="text-3xl font-bold mt-3">
                {results.length}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#10212d] p-6">
              <p className="text-gray-400 text-sm">Current monthly cost</p>
              <p className="text-2xl font-bold mt-3">
                {formatMoney(totalCurrentCost)}
              </p>
            </div>

            <div className="rounded-2xl border border-white/10 bg-[#10212d] p-6">
              <p className="text-gray-400 text-sm">Optimized monthly estimate</p>
              <p className="text-2xl font-bold mt-3 text-cyan-300">
                {formatMoney(totalOptimizedCost)}
              </p>
            </div>

            <div className="rounded-2xl border border-cyan-400/30 bg-cyan-400/10 p-6">
              <p className="text-cyan-200 text-sm">Estimated monthly savings</p>
              <p className="text-2xl font-bold mt-3 text-cyan-300">
                {formatMoney(totalSavings)}
              </p>
              <p className="text-sm text-gray-400 mt-2">
                {savingsPercentage.toFixed(1)}% estimated reduction
              </p>
            </div>
          </div>
        </section>

        {/* Annual estimate */}
        <section className="rounded-2xl border border-white/10 bg-gradient-to-r from-[#102b38] to-[#10212d] p-7 mb-10">
          <p className="text-gray-400 text-sm">
            Potential annual savings
          </p>

          <h2 className="text-4xl font-bold text-cyan-300 mt-2">
            {formatMoney(totalSavings * 12)}
          </h2>

          <p className="text-gray-400 text-sm mt-2">
            Assumes the same monthly workload and pricing for 12 months.
          </p>
        </section>

        {/* Monthly cost comparison chart */}
        <section className="rounded-2xl border border-white/10 bg-[#10212d] p-6 md:p-8 mb-10">
          <div className="flex flex-wrap justify-between items-start gap-3 mb-7">
            <div>
              <h2 className="text-2xl font-bold">
                Monthly cost comparison
              </h2>
              <p className="text-sm text-gray-400 mt-2">
                Current spending compared with the lowest-cost eligible optimization strategy.
              </p>
            </div>

            <span className="text-xs rounded-full border border-white/10 px-3 py-2 text-gray-400">
              Estimated · USD
            </span>
          </div>

          <div className="space-y-7">
            <div>
              <div className="flex justify-between gap-4 mb-3">
                <span className="text-sm text-gray-300">
                  Current monthly cost
                </span>
                <span className="font-semibold">
                  {formatMoney(totalCurrentCost)}
                </span>
              </div>

              <div
                className="h-5 rounded-full bg-[#07131c] overflow-hidden"
                role="img"
                aria-label={`Current monthly cost: ${formatMoney(totalCurrentCost)}`}
              >
                <div
                  className="h-full rounded-full bg-sky-500 transition-all duration-700"
                  style={{
                    width: `${
                      totalCurrentCost > 0
                        ? (totalCurrentCost /
                            Math.max(totalCurrentCost, totalOptimizedCost, 1)) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between gap-4 mb-3">
                <span className="text-sm text-gray-300">
                  Optimized monthly estimate
                </span>
                <span className="font-semibold text-cyan-300">
                  {formatMoney(totalOptimizedCost)}
                </span>
              </div>

              <div
                className="h-5 rounded-full bg-[#07131c] overflow-hidden"
                role="img"
                aria-label={`Optimized monthly estimate: ${formatMoney(totalOptimizedCost)}`}
              >
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-700"
                  style={{
                    width: `${
                      totalOptimizedCost > 0
                        ? (totalOptimizedCost /
                            Math.max(totalCurrentCost, totalOptimizedCost, 1)) *
                          100
                        : 0
                    }%`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-8 pt-6 border-t border-white/10">
            <div>
              <p className="text-xs text-gray-400">Monthly savings</p>
              <p className="text-xl font-bold text-green-400 mt-2">
                {formatMoney(totalSavings)}
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-400">Cost reduction</p>
              <p className="text-xl font-bold text-cyan-300 mt-2">
                {savingsPercentage.toFixed(1)}%
              </p>
            </div>

            <div>
              <p className="text-xs text-gray-400">Annual savings estimate</p>
              <p className="text-xl font-bold mt-2">
                {formatMoney(totalSavings * 12)}
              </p>
            </div>
          </div>
        </section>

        {/* Optimization savings contribution chart */}
        <section
          className="rounded-2xl border border-white/10 bg-[#10212d] p-6 md:p-8 mb-10"
          aria-labelledby="savings-contribution-heading"
        >
          <div className="mb-7">
            <h2 id="savings-contribution-heading" className="text-2xl font-bold">
              Optimization savings contribution
            </h2>
            <p className="mt-2 text-sm text-gray-400">
              Estimated contribution of each optimization lever across the best recommendation for every workload.
            </p>
          </div>

          <div className="space-y-5">
            {savingsContributions.map((item) => (
              <div key={item.label}>
                <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm text-gray-300">{item.label}</span>
                  <span
                    className={`text-sm font-semibold ${
                      item.value < 0 ? "text-amber-300" : "text-cyan-300"
                    }`}
                  >
                    {formatMoney(item.value)}
                  </span>
                </div>
                <div
                  className="h-3 overflow-hidden rounded-full bg-[#07131c]"
                  role="img"
                  aria-label={`${item.label}: ${formatMoney(item.value)}`}
                >
                  <div
                    className={`h-full rounded-full transition-all duration-700 ${
                      item.value < 0 ? "bg-amber-400" : "bg-cyan-400"
                    }`}
                    style={{
                      width: `${(Math.abs(item.value) / maxContribution) * 100}%`,
                    }}
                  />
                </div>
              </div>
            ))}
          </div>

          <p className="mt-6 border-t border-white/10 pt-4 text-xs text-gray-500">
            Contributions use the sequential savings attribution in the recommendation engine. Negative values indicate that a lever increases cost in the modeled scenario.
          </p>
        </section>

        {/* Workload results */}
        <section>
          <h2 className="text-2xl font-bold mb-6">
            Workload breakdown
          </h2>

          <div className="space-y-7">
            {results.map((item) => (
              <article
                key={item.id}
                className="rounded-2xl border border-white/10 bg-[#10212d] p-6 md:p-8"
              >
                <div className="flex flex-wrap justify-between gap-4 mb-6">
                  <div>
                    <p className="text-cyan-300 text-sm">
                      {item.provider}
                    </p>

                    <h3 className="text-xl font-bold mt-1">
                      {item.name}
                    </h3>

                    <p className="text-gray-400 text-sm mt-1">
                      Current model: {item.model}
                    </p>
                  </div>

                  {item.currentCost !== null && (
                    <div className="text-left sm:text-right">
                      <p className="text-gray-400 text-sm">
                        Current monthly cost
                      </p>

                      <p className="text-2xl font-bold">
                        {formatMoney(item.currentCost)}
                      </p>
                    </div>
                  )}
                </div>

                {item.error ? (
                  <div className="rounded-xl border border-amber-400/20 bg-amber-400/10 p-5">
                    <p className="font-semibold text-amber-300">
                      Pricing unavailable
                    </p>

                    <p className="text-sm text-gray-300 mt-2">
                      {item.error}
                    </p>

                    <p className="text-sm text-gray-400 mt-2">
                      Check the model pricing catalog before comparing costs.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-7">
                      <div className="rounded-xl bg-[#172c39] p-5">
                        <p className="text-gray-400 text-sm">
                          Input token cost
                        </p>

                        <p className="text-xl font-semibold mt-2">
                          {formatMoney(item.inputCost ?? 0)}
                        </p>
                      </div>

                      <div className="rounded-xl bg-[#172c39] p-5">
                        <p className="text-gray-400 text-sm">
                          Output token cost
                        </p>

                        <p className="text-xl font-semibold mt-2">
                          {formatMoney(item.outputCost ?? 0)}
                        </p>
                      </div>
                    </div>

                    <h4 className="font-semibold text-lg mb-4">
                      Recommended alternatives
                    </h4>

                    {item.recommendations.length === 0 ? (
                      <p className="text-gray-400 text-sm rounded-xl bg-[#172c39] p-5">
                        No cheaper priced alternatives were found within the selected quality tier.
                      </p>
                    ) : (
                      <div className="space-y-4">
                        {item.recommendations.slice(0, 3).map((rec) => (
                          <div
                            key={`${rec.model.id}-${rec.strategy}`}
                            className="rounded-xl border border-white/10 bg-[#172c39] p-5"
                          >
                            <div className="flex flex-wrap justify-between gap-4">
                              <div>
                                <p className="font-semibold">
                                  {rec.model.model}
                                </p>

                                <p className="text-gray-400 text-sm mt-1">
                                  {rec.model.provider} · {rec.model.tier} tier
                                </p>

                                <span className="inline-flex mt-3 rounded-full border border-cyan-400/20 bg-cyan-400/10 px-3 py-1 text-xs font-medium text-cyan-300">
                                  {rec.strategy === "routing"
                                    ? "Intelligent routing"
                                    : "Full model switch"}
                                </span>
                              </div>

                              <div className="sm:text-right">
                                <p className="text-xl font-bold text-cyan-300">
                                  {formatMoney(rec.monthlyCost)}
                                </p>

                                <p className="text-green-400 text-sm mt-1">
                                  Save {formatMoney(rec.monthlySavings)}/month
                                </p>
                              </div>
                            </div>

                            <div className="mt-4 pt-4 border-t border-white/10 flex flex-wrap justify-between gap-2 text-sm">
                              <span className="text-gray-400">
                                Annual savings: {formatMoney(rec.annualSavings)}
                              </span>

                              <span className="text-cyan-300">
                                {rec.savingsPercentage.toFixed(1)}% lower cost
                              </span>
                            </div>

                            <p className="text-gray-400 text-sm mt-3">
                              {rec.reason}
                            </p>

                            <div className="mt-5 rounded-xl border border-white/10 bg-[#10212d] p-5">
                              <h5 className="font-semibold text-sm mb-4">
                                Optimization savings breakdown
                              </h5>

                              <div className="space-y-3 text-sm">
                                <div className="flex justify-between gap-3">
                                  <span className="text-gray-400">
                                    Model switching impact
                                  </span>
                                  <span className="font-medium">
                                    {formatMoney(rec.optimizationBreakdown.modelSwitchingSavings)}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                  <span className="text-gray-400">
                                    Routing
                                  </span>
                                  <span className="font-medium text-cyan-300">
                                    {formatMoney(rec.optimizationBreakdown.routingSavings)}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                  <span className="text-gray-400">
                                    Prompt caching
                                  </span>
                                  <span className="font-medium text-cyan-300">
                                    {formatMoney(rec.optimizationBreakdown.cachingSavings)}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                  <span className="text-gray-400">
                                    Batch processing
                                  </span>
                                  <span className="font-medium text-cyan-300">
                                    {formatMoney(rec.optimizationBreakdown.batchSavings)}
                                  </span>
                                </div>

                                <div className="flex justify-between gap-3">
                                  <span className="text-gray-400">
                                    Committed capacity
                                  </span>
                                  <span className="font-medium text-cyan-300">
                                    {formatMoney(rec.optimizationBreakdown.committedCapacitySavings)}
                                  </span>
                                </div>

                                <div className="border-t border-white/10 pt-3 flex justify-between gap-3">
                                  <span className="font-semibold">
                                    Total estimated savings
                                  </span>
                                  <span className="font-bold text-green-400">
                                    {formatMoney(rec.optimizationBreakdown.totalSavings)}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Methodology note */}
        <section className="mt-10 rounded-xl border border-amber-400/20 bg-amber-400/5 p-6">
          <h3 className="font-semibold text-amber-300">
            Important pricing assumptions
          </h3>

          <ul className="list-disc pl-5 text-sm text-gray-400 mt-3 space-y-2">
            <li>All displayed costs are estimates in USD.</li>
            <li>Calculations use the rates currently entered in your local pricing catalog.</li>
            <li>Cache and batch savings depend on the assumptions entered in the workload form.</li>
            <li>Committed-capacity savings are illustrative; actual discounts depend on provider eligibility and contract terms.</li>
            <li>Model quality tiers are classifications, not proof of equivalent output quality.</li>
            <li>Actual bills may differ due to provider-specific pricing, usage rules, and other charges.</li>
          </ul>
        </section>

        {/* Lead capture */}
        <section className="mt-10 rounded-2xl border border-cyan-400/20 bg-gradient-to-br from-[#102b38] to-[#10212d] p-7 md:p-9">
          <div className="max-w-2xl">
            <p className="text-cyan-300 text-sm font-semibold mb-2">
              METERLINE · EARLY ACCESS
            </p>

            <h2 className="text-2xl md:text-3xl font-bold">
              Want to optimize your AI infrastructure?
            </h2>

            <p className="text-gray-400 mt-3 mb-7">
              Share your details to express interest in Meterline.
              We will use your information to follow up about the product.
            </p>

            <form onSubmit={handleLeadSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="lead-email"
                  className="block text-sm text-gray-300 mb-2"
                >
                  Work email
                </label>

                <input
                  id="lead-email"
                  type="email"
                  required
                  maxLength={254}
                  value={leadEmail}
                  onChange={(event) => setLeadEmail(event.target.value)}
                  placeholder="you@company.com"
                  disabled={leadSubmitting}
                  className="w-full rounded-lg border border-white/15 bg-[#07131c] px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-cyan-400"
                />
              </div>

              <div>
                <label
                  htmlFor="lead-company"
                  className="block text-sm text-gray-300 mb-2"
                >
                  Company name (optional)
                </label>

                <input
                  id="lead-company"
                  type="text"
                  maxLength={200}
                  value={leadCompany}
                  onChange={(event) => setLeadCompany(event.target.value)}
                  placeholder="Your company"
                  disabled={leadSubmitting}
                  className="w-full rounded-lg border border-white/15 bg-[#07131c] px-4 py-3 text-white placeholder-gray-500 outline-none focus:border-cyan-400"
                />
              </div>
              <div>
  <label htmlFor="lead-role" className="mb-2 block text-sm font-medium">
    Your role
  </label>
  <select
    id="lead-role"
    required
    value={leadRole}
    onChange={(e) => setLeadRole(e.target.value)}
    className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-white"
  >
    <option value="">Select your role</option>
    <option value="Founder / Co-founder">Founder / Co-founder</option>
    <option value="Engineering / CTO">Engineering / CTO</option>
    <option value="Developer / Engineer">Developer / Engineer</option>
    <option value="Product">Product</option>
    <option value="Finance / Operations">Finance / Operations</option>
    <option value="Other">Other</option>
  </select>
</div>

<div>
  <label htmlFor="lead-monthly-spend" className="mb-2 block text-sm font-medium">
    Monthly AI spend
  </label>
  <select
    id="lead-monthly-spend"
    required
    value={leadMonthlySpend}
    onChange={(e) => setLeadMonthlySpend(e.target.value)}
    className="w-full rounded-lg border border-white/10 bg-black/30 px-4 py-3 text-white"
  >
    <option value="">Select monthly spend</option>
    <option value="Under $50">Under $50</option>
    <option value="$50–$500">$50–$500</option>
    <option value="$500–$1,000">$500–$1,000</option>
    <option value="$1,000–$5,000">$1,000–$5,000</option>
    <option value="$5,000–$20,000">$5,000–$20,000</option>
    <option value="Over $20,000">Over $20,000</option>
    <option value="Not sure">Not sure</option>
  </select>
</div>

              <button
                type="submit"
                disabled={leadSubmitting}
                className="w-full sm:w-auto rounded-lg bg-cyan-400 px-7 py-3 font-semibold text-[#07131c] hover:bg-cyan-300 disabled:opacity-50"
              >
                {leadSubmitting ? "Submitting..." : "Request early access"}
              </button>

              {leadError && (
                <p role="alert" className="text-sm text-red-400">
                  {leadError}
                </p>
              )}

              {leadSuccess && (
                <p role="status" className="text-sm text-green-400">
                  {leadSuccess}
                </p>
              )}

              <p className="text-xs text-gray-500">
                Your details will be used to respond to your early-access request.
              </p>
            </form>
          </div>
        </section>

        <footer className="text-center text-gray-500 text-sm mt-12 pb-5">
          TokenWise · LLM Cost Optimization
        </footer>
      </div>
    </main>
  );
}