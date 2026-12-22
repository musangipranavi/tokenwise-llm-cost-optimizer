
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";
import { createHash } from "crypto";

const MAX_REPORT_SIZE = 100_000;
const RATE_LIMIT = 10;
const RATE_WINDOW_SECONDS = 600;

function getClientIp(request: NextRequest): string {
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim();

  // Only trust forwarded headers when your hosting proxy overwrites them.
  return ip || "local-development";
}

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

async function readLimitedJson(
  request: NextRequest
): Promise<
  | { success: true; data: unknown }
  | { success: false; status: number; error: string }
> {
  const contentLength = request.headers.get("content-length");

  if (contentLength !== null) {
    const length = Number(contentLength);

    if (!Number.isFinite(length) || length < 0) {
      return {
        success: false,
        status: 400,
        error: "Invalid content length.",
      };
    }

    if (length > MAX_REPORT_SIZE) {
      return {
        success: false,
        status: 413,
        error: "Report is too large.",
      };
    }
  }

  if (!request.body) {
    return {
      success: false,
      status: 400,
      error: "Request body is required.",
    };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();

      if (done) break;

      totalBytes += value.byteLength;

      if (totalBytes > MAX_REPORT_SIZE) {
        await reader.cancel();

        return {
          success: false,
          status: 413,
          error: "Report is too large.",
        };
      }

      chunks.push(value);
    }
  } catch {
    return {
      success: false,
      status: 400,
      error: "Unable to read request body.",
    };
  }

  const combined = new Uint8Array(totalBytes);
  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    const text = new TextDecoder("utf-8", { fatal: true }).decode(combined);
    return { success: true, data: JSON.parse(text) };
  } catch {
    return {
      success: false,
      status: 400,
      error: "Invalid JSON request body.",
    };
  }
}

const optimizationBreakdownSchema = z.object({
  modelSwitchingSavings: z.number().finite(),
  routingSavings: z.number().finite(),
  cachingSavings: z.number().finite(),
  batchSavings: z.number().finite(),
  committedCapacitySavings: z.number().finite(),
  totalSavings: z.number().finite(),
});

const recommendationSchema = z.object({
  model: z.string().min(1).max(200),
  provider: z.string().min(1).max(100),
  tier: z.string().min(1).max(100),

  strategy: z.enum(["model-switch", "routing"]).optional(),

  monthlyCost: z.number().finite().nonnegative(),
  monthlySavings: z.number().finite(),
  annualSavings: z.number().finite(),
  savingsPercentage: z.number().finite(),

  reason: z.string().min(1).max(2000),

  optimizationBreakdown: optimizationBreakdownSchema,
});

const reportSchema = z.object({
  title: z.string().min(1).max(200),
  generatedAt: z.string().datetime(),

  summary: z.object({
    workloadsAnalyzed: z.number().int().nonnegative(),
    currentMonthlyCost: z.number().finite().nonnegative(),
    optimizedMonthlyCost: z.number().finite().nonnegative(),
    monthlySavings: z.number().finite(),
    savingsPercentage: z.number().finite(),
    annualSavings: z.number().finite(),
  }),

  workloads: z
    .array(
      z.object({
        name: z.string().min(1).max(200),
        provider: z.string().min(1).max(100),
        currentModel: z.string().min(1).max(200),
        currentCost: z.number().finite().nonnegative(),
        inputCost: z.number().finite().nonnegative(),
        outputCost: z.number().finite().nonnegative(),
        recommendations: z.array(recommendationSchema).max(3),
      })
    )
    .min(1)
    .max(50),

  assumptions: z.array(z.string().max(500)).max(30),
});

const requestSchema = z.object({
  reportData: reportSchema,
  isPublic: z.boolean().default(false),
});

function getSupabaseAdmin() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createClient(url, secretKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}

function isValidReportId(id: string | null): id is string {
  return (
    !!id &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id
    )
  );
}

// Save a new optimization report
export async function POST(request: NextRequest) {
  try {
    const bodyResult = await readLimitedJson(request);

    if (!bodyResult.success) {
      return NextResponse.json(
        { error: bodyResult.error },
        { status: bodyResult.status }
      );
    }

    const parsed = requestSchema.safeParse(bodyResult.data);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error: "Report data is invalid.",
          details: parsed.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        },
        { status: 400 }
      );
    }

    const reportJson = JSON.stringify(parsed.data.reportData);

    if (Buffer.byteLength(reportJson, "utf8") > MAX_REPORT_SIZE) {
      return NextResponse.json(
        { error: "Report is too large." },
        { status: 413 }
      );
    }

    const clientIp = getClientIp(request);
    const hashedIp = hashIp(clientIp);
    const supabase = getSupabaseAdmin();

    const { data: allowed, error: rateLimitError } = await supabase.rpc(
      "consume_report_rate_limit",
      {
        p_key_hash: hashedIp,
        p_limit: RATE_LIMIT,
        p_window_seconds: RATE_WINDOW_SECONDS,
      }
    );

    if (rateLimitError) {
      console.error("Rate limit check failed:", rateLimitError.message);

      return NextResponse.json(
        {
          error:
            "Unable to process report request. Please try again later.",
        },
        { status: 503 }
      );
    }

    if (allowed !== true) {
      return NextResponse.json(
        {
          error:
            "Too many report requests. Please try again in 10 minutes.",
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(RATE_WINDOW_SECONDS),
          },
        }
      );
    }

    const { data, error } = await supabase
      .from("optimization_reports")
      .insert({
        report_data: parsed.data.reportData,
        is_public: parsed.data.isPublic,
      })
      .select("id, is_public, created_at")
      .single();

    if (error) {
      console.error("Report save failed:", error.message);

      return NextResponse.json(
        { error: "Unable to save report." },
        { status: 500 }
      );
    }

    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "");

    return NextResponse.json(
      {
        id: data.id,
        isPublic: data.is_public,
        createdAt: data.created_at,
        shareUrl:
          data.is_public && siteUrl
            ? `${siteUrl}/reports/${data.id}`
            : null,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Report API error:", error);

    return NextResponse.json(
      { error: "Unable to process report request." },
      { status: 500 }
    );
  }
}

// Retrieve a public report by ID
export async function GET(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!isValidReportId(id)) {
      return NextResponse.json(
        { error: "A valid report ID is required." },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from("optimization_reports")
      .select("id, report_data, created_at")
      .eq("id", id)
      .eq("is_public", true)
      .maybeSingle();

    if (error) {
      console.error("Report retrieval failed:", error.message);

      return NextResponse.json(
        { error: "Unable to retrieve report." },
        { status: 500 }
      );
    }

    if (!data) {
      return NextResponse.json(
        { error: "Report not found or is private." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      id: data.id,
      reportData: data.report_data,
      createdAt: data.created_at,
    });
  } catch (error) {
    console.error("Report retrieval error:", error);

    return NextResponse.json(
      { error: "Unable to retrieve report." },
      { status: 500 }
    );
  }
}
