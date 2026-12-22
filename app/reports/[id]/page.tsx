
import Link from "next/link";
import type { Metadata } from "next";

export const instant = false;

type ReportData = {
  title?: string;
  generatedAt?: string;
  summary: {
    workloadsAnalyzed: number;
    currentMonthlyCost: number;
    optimizedMonthlyCost: number;
    monthlySavings: number;
    savingsPercentage: number;
    annualSavings: number;
  };
  workloads: {
    name: string;
    provider: string;
    currentModel: string;
    currentCost: number | null;
    inputCost: number | null;
    outputCost: number | null;
    recommendations: {
      model: string;
      provider: string;
      tier: string;
      monthlyCost: number;
      monthlySavings: number;
      annualSavings: number;
      savingsPercentage: number;
      reason: string;
    }[];
  }[];
  assumptions?: string[];
};

type ApiResponse = {
  id?: string;
  reportData?: ReportData;
  createdAt?: string;
  error?: string;
};

function formatMoney(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(value);
}

async function getReport(id: string): Promise<ApiResponse | null> {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL;

  if (!baseUrl) {
    console.error("NEXT_PUBLIC_SITE_URL is not configured.");
    return null;
  }

  try {
    const response = await fetch(
      `${baseUrl.replace(/\/$/, "")}/api/reports?id=${encodeURIComponent(id)}`,
      {
        cache: "no-store",
      }
    );

    if (!response.ok) {
      return null;
    }

    return (await response.json()) as ApiResponse;
  } catch (error) {
    console.error("Unable to fetch shared report:", error);
    return null;
  }
}

// Dynamic metadata for each shared report
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const result = await getReport(id);
  const report = result?.reportData;

  const baseUrl = (
process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3002"  ).replace(/\/$/, "");

  const title = report?.title
    ? `${report.title} | TokenWise`
    : "LLM Cost Optimization Report | TokenWise";

  const description = report
    ? `Estimated monthly savings of ${formatMoney(
        report.summary.monthlySavings
      )} (${report.summary.savingsPercentage.toFixed(
        1
      )}% cost reduction) using TokenWise.`
    : "View this LLM cost optimization report from TokenWise.";

  const reportUrl = `${baseUrl}/reports/${id}`;
  const imageUrl = `${reportUrl}/opengraph-image`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      type: "article",
      url: reportUrl,
      siteName: "TokenWise",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: "TokenWise LLM cost optimization report",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const result = await getReport(id);
  const report = result?.reportData;

  if (!report) {
    return (
      <main className="min-h-screen bg-[#07131c] text-white flex items-center justify-center p-6">
        <div className="max-w-lg text-center rounded-2xl border border-white/10 bg-[#10212d] p-8">
          <h1 className="text-3xl font-bold mb-3">
            Report unavailable
          </h1>

          <p className="text-gray-400">
            This report does not exist, is private, or is temporarily unavailable.
          </p>

          <Link
            href="/"
            className="inline-block mt-6 text-cyan-300 hover:text-cyan-200"
          >
            Return to TokenWise
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[#07131c] text-white px-5 py-10 md:px-10">
      <div className="max-w-6xl mx-auto">

        {/* Header */}
        <header className="flex flex-wrap justify-between gap-4 items-center mb-10">
          <Link href="/" className="text-2xl font-bold">
            Token<span className="text-cyan-400">Wise</span>
          </Link>

          <span className="text-sm text-gray-400">
            Shared optimization report
          </span>
        </header>

        {/* Report title */}
        <section className="mb-10">
          <p className="text-cyan-300 text-sm mb-2">
            TOKENWISE REPORT
          </p>

          <h1 className="text-3xl md:text-4xl font-bold">
            {report.title || "LLM Cost Optimization Report"}
          </h1>

          <p className="text-gray-400 mt-3">
            Generated{" "}
            {report.generatedAt
              ? new Date(report.generatedAt).toLocaleString()
              : "on an unknown date"}
          </p>
        </section>

        {/* Summary cards */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-10">
          {[
            [
              "Workloads analyzed",
              String(report.summary.workloadsAnalyzed),
            ],
            [
              "Current monthly cost",
              formatMoney(report.summary.currentMonthlyCost),
            ],
            [
              "Optimized monthly cost",
              formatMoney(report.summary.optimizedMonthlyCost),
            ],
            [
              "Estimated monthly savings",
              formatMoney(report.summary.monthlySavings),
            ],
          ].map(([label, value]) => (
            <div
              key={label}
              className="rounded-2xl border border-white/10 bg-[#10212d] p-6"
            >
              <p className="text-sm text-gray-400">{label}</p>
              <p className="text-2xl font-bold mt-3">{value}</p>
            </div>
          ))}
        </section>

        {/* Annual savings */}
        <section className="rounded-2xl border border-cyan-400/20 bg-cyan-400/5 p-7 mb-10">
          <p className="text-gray-300">
            Estimated annual savings
          </p>

          <h2 className="text-4xl font-bold text-cyan-300 mt-2">
            {formatMoney(report.summary.annualSavings)}
          </h2>

          <p className="text-gray-400 mt-2">
            {report.summary.savingsPercentage.toFixed(1)}% estimated cost reduction
          </p>
        </section>

        {/* Workload breakdown */}
        <section>
          <h2 className="text-2xl font-bold mb-6">
            Workload breakdown
          </h2>

          <div className="space-y-6">
            {report.workloads.map((workload, index) => (
              <article
                key={`${workload.name}-${index}`}
                className="rounded-2xl border border-white/10 bg-[#10212d] p-6"
              >
                <p className="text-cyan-300 text-sm">
                  {workload.provider}
                </p>

                <h3 className="text-xl font-bold mt-1">
                  {workload.name}
                </h3>

                <p className="text-gray-400 text-sm mt-2">
                  Current model: {workload.currentModel}
                </p>

                <p className="mt-3">
                  Current cost: {formatMoney(workload.currentCost ?? 0)}/month
                </p>

                <h4 className="font-semibold mt-6 mb-3">
                  Recommended alternatives
                </h4>

                {workload.recommendations.length === 0 ? (
                  <p className="text-gray-400 text-sm">
                    No eligible alternatives were found.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {workload.recommendations.map((recommendation) => (
                      <div
                        key={`${recommendation.provider}-${recommendation.model}`}
                        className="rounded-xl bg-[#172c39] p-5"
                      >
                        <div className="flex flex-wrap justify-between gap-3">
                          <div>
                            <p className="font-semibold">
                              {recommendation.model}
                            </p>

                            <p className="text-gray-400 text-sm">
                              {recommendation.provider} · {recommendation.tier}
                            </p>
                          </div>

                          <p className="text-xl font-bold text-cyan-300">
                            {formatMoney(recommendation.monthlyCost)}/month
                          </p>
                        </div>

                        <p className="text-green-400 text-sm mt-3">
                          Estimated savings:{" "}
                          {formatMoney(recommendation.monthlySavings)}/month
                        </p>

                        <p className="text-gray-400 text-sm mt-2">
                          {recommendation.reason}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>

        {/* Assumptions */}
        {report.assumptions && (
          <section className="mt-10 rounded-xl border border-white/10 bg-[#10212d] p-6">
            <h2 className="font-semibold mb-3">
              Important assumptions
            </h2>

            <ul className="list-disc pl-5 space-y-2 text-sm text-gray-400">
              {report.assumptions.map((assumption) => (
                <li key={assumption}>{assumption}</li>
              ))}
            </ul>
          </section>
        )}

        {/* Footer */}
        <footer className="text-center text-gray-500 text-sm mt-12 pb-6">
          TokenWise · LLM Cost Optimization
        </footer>

      </div>
    </main>
  );
}
