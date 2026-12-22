
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { createHash, randomUUID } from "crypto";
import { validateIntakeOutput } from "@/lib/intake-validation";

type RpcError = { message: string };

type IntakeRpcClient = {
  rpc(
    fn: "release_ai_intake",
    args: { p_reservation_id: string }
  ): Promise<{ data: boolean | null; error: RpcError | null }>;

  rpc(
    fn: "settle_ai_intake",
    args: { p_reservation_id: string; p_actual_micros: number }
  ): Promise<{ data: boolean | null; error: RpcError | null }>;

  rpc(
    fn: "reserve_ai_intake",
    args: {
      p_ip_hash: string;
      p_reservation_id: string;
      p_reserved_micros: number;
    }
  ): Promise<{
    data: Array<{ allowed: boolean; reason: string }> | null;
    error: RpcError | null;
  }>;
};

const MAX_INPUT_LENGTH = 5000;
const MAX_BODY_BYTES = 12000;
const MAX_OUTPUT_TOKENS = 1500;
const REQUEST_TIMEOUT_MS = 15000;

const AI_MODEL = process.env.OPENAI_MODEL || "gpt-5.4-mini";
const AI_URL =
  process.env.OPENAI_BASE_URL?.replace(/\/$/, "") + "/chat/completions" ||
  "https://api.openai.com/v1/chat/completions";

const RESERVATION_MICROS = 20000;
const INPUT_MICROS_PER_TOKEN = 0.75;
const OUTPUT_MICROS_PER_TOKEN = 4.5;

const MOCK_MODE = process.env.AI_INTAKE_MODE === "mock";

const SYSTEM_PROMPT = `
Convert the user's description into structured JSON.

Return:
{
  "workloads": [{
    "name": "string",
    "provider": "OpenAI | Anthropic | Google | Mistral | DeepSeek | Groq",
    "model": "string",
    "requests": 1000,
    "inputTokens": 1000,
    "outputTokens": 500,
    "task": "chat | classification_extraction | summarization | code_generation | rag_qa | agentic",
    "quality": "frontier | good_enough | cheapest",
    "repeatedPrefixPercent": 0,
    "batchEligiblePercent": 0
  }]
}

Rules:
- Extract up to 20 workloads.
- Never invent numerical values.
- Missing numerical values use 0, except requests must be positive.
- Missing provider uses OpenAI.
- Missing model uses GPT-5.2.
- Missing workload name uses Unnamed workload.
- Use only allowed enum values.
- Return JSON only.
`;

type SupabaseAdmin = ReturnType<typeof createClient>;

function getSupabaseAdmin(): SupabaseAdmin {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey = process.env.SUPABASE_SECRET_KEY;

  if (!url || !secretKey) {
    throw new Error("Supabase server configuration is missing.");
  }

  return createClient(url, secretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function getRpcClient(supabase: SupabaseAdmin): IntakeRpcClient {
  return supabase as unknown as IntakeRpcClient;
}

function getClientIp(request: NextRequest): string {
  return (
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    "local-development"
  );
}

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex");
}

async function readLimitedBody(request: NextRequest) {
  const lengthHeader = request.headers.get("content-length");

  if (lengthHeader !== null) {
    const length = Number(lengthHeader);

    if (!Number.isSafeInteger(length) || length < 0) {
      return { success: false as const, status: 400, error: "Invalid content length." };
    }

    if (length > MAX_BODY_BYTES) {
      return { success: false as const, status: 413, error: "Request body is too large." };
    }
  }

  if (!request.body) {
    return { success: false as const, status: 400, error: "Request body is required." };
  }

  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      total += value.byteLength;

      if (total > MAX_BODY_BYTES) {
        await reader.cancel();
        return { success: false as const, status: 413, error: "Request body is too large." };
      }

      chunks.push(value);
    }
  } catch {
    return { success: false as const, status: 400, error: "Unable to read request body." };
  } finally {
    reader.releaseLock();
  }

  const combined = new Uint8Array(total);
  let offset = 0;

  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  try {
    return {
      success: true as const,
      body: new TextDecoder("utf-8", { fatal: true }).decode(combined),
    };
  } catch {
    return { success: false as const, status: 400, error: "Invalid request encoding." };
  }
}

function calculateActualCostMicros(input: number, output: number): number {
  return Math.ceil(
    input * INPUT_MICROS_PER_TOKEN + output * OUTPUT_MICROS_PER_TOKEN
  );
}

async function releaseReservation(
  supabase: SupabaseAdmin,
  id: string
): Promise<boolean> {
  const { data, error } = await getRpcClient(supabase).rpc(
    "release_ai_intake",
    { p_reservation_id: id }
  );

  if (error) console.error("Reservation release failed:", error.message);
  return !error && data === true;
}

async function settleReservation(
  supabase: SupabaseAdmin,
  id: string,
  cost: number
): Promise<boolean> {
  const { data, error } = await getRpcClient(supabase).rpc(
    "settle_ai_intake",
    { p_reservation_id: id, p_actual_micros: cost }
  );

  if (error) console.error("Reservation settlement failed:", error.message);
  return !error && data === true;
}

function mockWorkload(description: string) {
  const lower = description.toLowerCase();

  const task =
    lower.includes("code") || lower.includes("developer")
      ? "code_generation"
      : lower.includes("summar")
        ? "summarization"
        : lower.includes("rag") || lower.includes("knowledge base")
          ? "rag_qa"
          : lower.includes("classif") || lower.includes("extract")
            ? "classification_extraction"
            : lower.includes("agent")
              ? "agentic"
              : "chat";

  const provider = lower.includes("anthropic")
    ? "Anthropic"
    : lower.includes("google")
      ? "Google"
      : lower.includes("mistral")
        ? "Mistral"
        : lower.includes("deepseek")
          ? "DeepSeek"
          : lower.includes("groq")
            ? "Groq"
            : "OpenAI";

  const model =
    provider === "Anthropic"
      ? "Claude Sonnet"
      : provider === "Google"
        ? "Gemini"
        : provider === "Mistral"
          ? "Mistral Large"
          : provider === "DeepSeek"
            ? "DeepSeek Chat"
            : provider === "Groq"
              ? "Llama"
              : "GPT-5.2";

  return {
    workloads: [
      {
        name:
          description.slice(0, 60).trim() || "Demo workload",
        provider,
        model,
        requests: 1000,
        inputTokens: 1000,
        outputTokens: 500,
        task,
        quality: "good_enough",
        repeatedPrefixPercent: 0,
        batchEligiblePercent: 0,
      },
    ],
  };
}

function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function POST(request: NextRequest) {
  let supabase: SupabaseAdmin | null = null;
  let reservationId: string | null = null;
  let reservationPending = false;
  let providerRequestStarted = false;

  try {
    const bodyResult = await readLimitedBody(request);

    if (!bodyResult.success) {
      return jsonError(bodyResult.error, bodyResult.status);
    }

    let body: unknown;

    try {
      body = JSON.parse(bodyResult.body);
    } catch {
      return jsonError("Invalid JSON request body.", 400);
    }

    if (
      typeof body !== "object" ||
      body === null ||
      !("description" in body) ||
      typeof body.description !== "string"
    ) {
      return jsonError("A workload description is required.", 400);
    }

    const description = body.description.trim();

    if (!description || description.length > MAX_INPUT_LENGTH) {
      return jsonError("Description must contain between 1 and 5000 characters.", 400);
    }

    // Mock mode is free and does not call the OpenAI provider.
    if (MOCK_MODE) {
      const validation = validateIntakeOutput(mockWorkload(description));

      if (!validation.success) {
        return jsonError("Mock workload validation failed.", 500);
      }

      return NextResponse.json({
        success: true,
        mode: "mock",
        notice: "Demo response. No live AI provider was called and no provider cost was incurred.",
        data: validation.data,
        usage: {
          inputTokens: null,
          outputTokens: null,
          costMicros: 0,
          estimated: true,
        },
      });
    }

    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json(
        {
          error: "AI intake is not configured. Use manual intake or enable mock mode.",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    supabase = getSupabaseAdmin();
    reservationId = randomUUID();

    const { data: reservation, error: reservationError } =
      await getRpcClient(supabase).rpc("reserve_ai_intake", {
        p_ip_hash: hashIp(getClientIp(request)),
        p_reservation_id: reservationId,
        p_reserved_micros: RESERVATION_MICROS,
      });

    if (reservationError) {
      console.error("AI reservation failed:", reservationError.message);
      return jsonError("AI intake security check is unavailable.", 503);
    }

    const result = reservation?.[0];

    if (!result?.allowed) {
      if (result?.reason === "hourly_limit") {
        return NextResponse.json(
          { error: "Too many AI intake requests. Try again in one hour." },
          { status: 429, headers: { "Retry-After": "3600" } }
        );
      }

      if (result?.reason === "daily_budget") {
        return NextResponse.json(
          {
            error: "The daily AI usage budget of $5 has been reached.",
            code: "DAILY_BUDGET_EXCEEDED",
          },
          { status: 429 }
        );
      }

      return jsonError("AI intake reservation was rejected.", 503);
    }

    reservationPending = true;
    providerRequestStarted = true;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    let response: Response;
    let data: unknown;

    try {
      response = await fetch(AI_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: AI_MODEL,
          temperature: 0,
          max_completion_tokens: MAX_OUTPUT_TOKENS,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: description },
          ],
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!response.ok) {
        console.error("OpenAI request failed:", response.status);
        return jsonError("AI provider request failed. Reservation retained for reconciliation.", 502);
      }

      data = await response.json();
    } finally {
      clearTimeout(timeout);
    }

    if (
      typeof data !== "object" ||
      data === null ||
      !("choices" in data) ||
      !Array.isArray(data.choices)
    ) {
      return jsonError("Invalid AI provider response. Reservation retained.", 502);
    }

    const choice = data.choices[0];

    if (
      typeof choice !== "object" ||
      choice === null ||
      !("message" in choice) ||
      typeof choice.message !== "object" ||
      choice.message === null ||
      !("content" in choice.message) ||
      typeof choice.message.content !== "string"
    ) {
      return jsonError("AI provider returned an empty response. Reservation retained.", 502);
    }

    const usage =
      "usage" in data &&
      typeof data.usage === "object" &&
      data.usage !== null
        ? data.usage
        : null;

    const inputTokens =
      usage && "prompt_tokens" in usage ? usage.prompt_tokens : null;

    const outputTokens =
      usage && "completion_tokens" in usage ? usage.completion_tokens : null;

    const usageIsValid =
      typeof inputTokens === "number" &&
      Number.isSafeInteger(inputTokens) &&
      inputTokens >= 0 &&
      typeof outputTokens === "number" &&
      Number.isSafeInteger(outputTokens) &&
      outputTokens >= 0;

    const actualCostMicros = usageIsValid
      ? calculateActualCostMicros(inputTokens, outputTokens)
      : RESERVATION_MICROS;

    let parsed: unknown;

    try {
      parsed = JSON.parse(choice.message.content);
    } catch {
      const settled = await settleReservation(supabase, reservationId, actualCostMicros);
      if (settled) reservationPending = false;
      return jsonError("AI provider returned invalid JSON.", 502);
    }

    const validation = validateIntakeOutput(parsed);

    if (!validation.success) {
      const settled = await settleReservation(supabase, reservationId, actualCostMicros);
      if (settled) reservationPending = false;
      return jsonError("AI output failed schema validation.", 422);
    }

    if (actualCostMicros > RESERVATION_MICROS) {
      console.error("AI cost exceeded reservation:", {
        reservationId,
        actualCostMicros,
      });
      return jsonError("AI usage exceeded its reserved budget and requires reconciliation.", 503);
    }

    const settled = await settleReservation(supabase, reservationId, actualCostMicros);

    if (!settled) {
      return jsonError("AI usage could not be reconciled.", 503);
    }

    reservationPending = false;

    return NextResponse.json({
      success: true,
      mode: "live",
      data: validation.data,
      usage: {
        inputTokens: usageIsValid ? inputTokens : null,
        outputTokens: usageIsValid ? outputTokens : null,
        costMicros: actualCostMicros,
        estimated: !usageIsValid,
      },
    });
  } catch (error) {
    console.error("AI intake error:", error);

    if (
      reservationPending &&
      !providerRequestStarted &&
      reservationId &&
      supabase
    ) {
      await releaseReservation(supabase, reservationId);
    }

    if (error instanceof Error && error.name === "AbortError") {
      return jsonError("AI intake timed out. Reservation retained for reconciliation.", 504);
    }

    return jsonError("Unable to process the workload description.", 500);
  }
}
