
import { ImageResponse } from "next/og";

export const alt = "TokenWise LLM Cost Optimization Report";

export const size = {
  width: 1200,
  height: 630,
};

export const contentType = "image/png";

type ReportData = {
  title?: string;
  summary: {
    currentMonthlyCost: number;
    optimizedMonthlyCost: number;
    monthlySavings: number;
    savingsPercentage: number;
    annualSavings: number;
  };
};

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const baseUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3002"
  ).replace(/\/$/, "");

  let report: ReportData | null = null;

  try {
    const response = await fetch(
      `${baseUrl}/api/reports?id=${encodeURIComponent(id)}`,
      { cache: "no-store" }
    );

    if (response.ok) {
      const result = await response.json();
      report = result.reportData ?? null;
    }
  } catch (error) {
    console.error("Unable to generate report preview:", error);
  }

  const money = (value: number) =>
    new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 2,
    }).format(value);

  const summary = report?.summary;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "55px",
          background: "#07131c",
          color: "#ffffff",
          fontFamily: "Arial",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: 34,
              fontWeight: 800,
              color: "#22d3ee",
            }}
          >
            TokenWise
          </div>

          <div
            style={{
              display: "flex",
              marginTop: 35,
              fontSize: 46,
              fontWeight: 700,
            }}
          >
            {report?.title || "LLM Cost Optimization Report"}
          </div>

          <div
            style={{
              display: "flex",
              marginTop: 15,
              fontSize: 24,
              color: "#94a3b8",
            }}
          >
            Intelligent LLM Cost Optimization
          </div>
        </div>

        {summary ? (
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              gap: 25,
            }}
          >
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: 24,
                background: "#10212d",
                borderRadius: 18,
              }}
            >
              <div style={{ display: "flex", fontSize: 20, color: "#94a3b8" }}>
                Current monthly cost
              </div>
              <div style={{ display: "flex", fontSize: 34, fontWeight: 700, marginTop: 15 }}>
                {money(summary.currentMonthlyCost)}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: 24,
                background: "#10212d",
                borderRadius: 18,
              }}
            >
              <div style={{ display: "flex", fontSize: 20, color: "#94a3b8" }}>
                Optimized monthly cost
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 34,
                  fontWeight: 700,
                  color: "#22d3ee",
                  marginTop: 15,
                }}
              >
                {money(summary.optimizedMonthlyCost)}
              </div>
            </div>

            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                padding: 24,
                background: "#10352f",
                borderRadius: 18,
              }}
            >
              <div style={{ display: "flex", fontSize: 20, color: "#a7f3d0" }}>
                Monthly savings
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 34,
                  fontWeight: 700,
                  color: "#34d399",
                  marginTop: 15,
                }}
              >
                {money(summary.monthlySavings)}
              </div>
              <div style={{ display: "flex", fontSize: 18, marginTop: 8, color: "#a7f3d0" }}>
                {summary.savingsPercentage.toFixed(1)}% reduction
              </div>
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              fontSize: 28,
              color: "#94a3b8",
            }}
          >
            View your LLM cost optimization insights.
          </div>
        )}

        <div
          style={{
            display: "flex",
            fontSize: 20,
            color: "#64748b",
          }}
        >
          TokenWise · Transparent pricing · Smarter AI infrastructure
        </div>
      </div>
    ),
    { ...size }
  );
}
