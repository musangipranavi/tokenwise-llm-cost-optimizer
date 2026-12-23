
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
    args: {
      p_reservation_id: string;
      p_actual_micros: number;
    }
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

// Request limits
const MAX_INPUT_LENGTH = 5000;
const MAX_BODY_BYTES = 12000;
const MAX_OUTPUT_TOKENS = 1500;
const REQUEST_TIMEOUT_MS = 15000;

// Extraction model
const AI_MODEL = process.env.OPENAI_MODEL || "gpt-4o-mini";

const OPENAI_BASE_URL = (
  process.env.OPENAI_BASE_URL || "https://api.openai.com/v1"
).replace(/\/+$/, "");

const AI_URL = `${OPENAI_BASE_URL}/chat/completions`;

// Monetary values are USD micro-units.
// 1 USD = 1,000,000 micro-units.
const MODEL_PRICING: Record<
  string,
  { inputMicrosPerToken: number; outputMicrosPerToken: number }
> = {
  "gpt-4o-mini": {
    inputMicrosPerToken: 0.15,
    outputMicrosPerToken: 0.60,
  },
};

// Maximum reservation per request: $0.02.
const RESERVATION_MICROS = 20000;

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
- Do not invent numerical values.
- Missing numerical values use 0, except requests must be positive.
- Missing provider uses OpenAI.
- Missing model uses GPT-5.4 mini.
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
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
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
      return {
        success: false as const,
        status: 400,
        error: "Invalid content length.",
      };
    }

    if (length > MAX_BODY_BYTES) {
      return {
        success: false as const,
        status: 413,
        error: "Request body is too large.",
      };
    }
  }

  if (!request.body) {
    return {
      success: false as const,
      status: 400,
      error: "Request body is required.",
    };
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

        return {
          success: false as const,
          status: 413,
          error: "Request body is too large.",
        };
      }

      chunks.push(value);
    }
  } catch {
    return {
      success: false as const,
      status: 400,
      error: "Unable to read request body.",
    };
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
      body: new TextDecoder("utf-8", {
        fatal: true,
      }).decode(combined),
    };
  } catch {
    return {
      success: false as const,
      status: 400,
      error: "Invalid request encoding.",
    };
  }
}

function calculateActualCostMicros(
  input: number,
  output: number
): number | null {
  const pricing = MODEL_PRICING[AI_MODEL];

  if (!pricing) {
    return null;
  }

  const cost =
    input * pricing.inputMicrosPerToken +
    output * pricing.outputMicrosPerToken;

  if (!Number.isFinite(cost) || cost < 0) {
    return null;
  }

  return Math.ceil(cost);
}

async function releaseReservation(
  supabase: SupabaseAdmin,
  id: string
): Promise<boolean> {
  const { data, error } = await getRpcClient(supabase).rpc(
    "release_ai_intake",
    {
      p_reservation_id: id,
    }
  );

  if (error) {
    console.error("Reservation release failed:", error.message);
  }

  return !error && data === true;
}

async function settleReservation(
  supabase: SupabaseAdmin,
  id: string,
  cost: number
): Promise<boolean> {
  const { data, error } = await getRpcClient(supabase).rpc(
    "settle_ai_intake",
    {
      p_reservation_id: id,
      p_actual_micros: cost,
    }
  );

  if (error) {
    console.error("Reservation settlement failed:", error.message);
  }

  return !error && data === true;
}

// Converts values such as 40,000, 40k and 1.5m into numbers.
function parseNumericValue(value: string): number {
  const normalized = value
    .replace(/,/g, "")
    .replace(/\s+/g, "")
    .toLowerCase();

  const multiplier = normalized.endsWith("k")
    ? 1000
    : normalized.endsWith("m")
      ? 1000000
      : 1;

  const numeric = Number(normalized.replace(/[km]$/, ""));

  if (!Number.isFinite(numeric) || numeric < 0) {
    return 0;
  }

  return Math.round(numeric * multiplier);
}

function extractNumber(
  description: string,
  patterns: RegExp[]
): number | null {
  for (const pattern of patterns) {
    const match = description.match(pattern);

    if (match?.[1]) {
      return parseNumericValue(match[1]);
    }
  }

  return null;
}

// Deterministic mock extraction: does not call an AI provider.
function mockWorkload(description: string) {
  const lower = description.toLowerCase();

  const requests = extractNumber(description, [
    /(\d[\d,]*(?:\.\d+)?\s*[km]?)\s+(?:requests|calls|queries)\s+(?:per month|monthly)/i,
    /(?:monthly requests|requests per month|monthly volume)\s*(?:of|:|=)?\s*(\d[\d,]*(?:\.\d+)?\s*[km]?)/i,
    /handles?\s+(\d[\d,]*(?:\.\d+)?\s*[km]?)\s+(?:requests|calls|queries)/i,
    /(\d[\d,]*(?:\.\d+)?\s*[km]?)\s+monthly\s+(?:requests|calls|queries)/i,
  ]);

  const inputTokens = extractNumber(description, [
    /(\d[\d,]*(?:\.\d+)?\s*[km]?)\s+input\s+tokens?/i,
    /input\s+tokens?\s*(?:of|:|=)?\s*(\d[\d,]*(?:\.\d+)?\s*[km]?)/i,
  ]);

  const outputTokens = extractNumber(description, [
    /(\d[\d,]*(?:\.\d+)?\s*[km]?)\s+output\s+tokens?/i,
    /output\s+tokens?\s*(?:of|:|=)?\s*(\d[\d,]*(?:\.\d+)?\s*[km]?)/i,
  ]);

  // Provider identification
  const provider = lower.includes("anthropic")
    ? "Anthropic"
    : lower.includes("google") || lower.includes("gemini")
      ? "Google"
      : lower.includes("mistral")
        ? "Mistral"
        : lower.includes("deepseek")
          ? "DeepSeek"
          : lower.includes("groq")
            ? "Groq"
            : "OpenAI";

  // Model identification
  const modelMatch = description.match(
    /\b(GPT[-\s]?\d+(?:\.\d+)?(?:\s*(?:mini|nano))?|Claude\s+[\w.-]+|Gemini\s+[\w.-]+|Mistral\s+[\w.-]+|DeepSeek\s+[\w.-]+|Llama\s+[\w.-]+)\b/i
  );

  const defaultModels: Record<string, string> = {
    OpenAI: "GPT-5.4 mini",
    Anthropic: "Claude Sonnet",
    Google: "Gemini",
    Mistral: "Mistral Large",
    DeepSeek: "DeepSeek Chat",
    Groq: "Llama",
  };

  const model = modelMatch?.[0] ?? defaultModels[provider];

  // Task identification
  const task =
    lower.includes("code generation") ||
    lower.includes("coding") ||
    lower.includes("developer")
      ? "code_generation"
      : lower.includes("summar")
        ? "summarization"
        : lower.includes("rag") ||
            lower.includes("knowledge base") ||
            lower.includes("question answering")
          ? "rag_qa"
          : lower.includes("classif") ||
              lower.includes("extract")
            ? "classification_extraction"
            : lower.includes("agent")
              ? "agentic"
              : "chat";

  // Quality identification
  const quality = lower.includes("cheapest") ||
    lower.includes("lowest cost") ||
    lower.includes("budget")
      ? "cheapest"
      : lower.includes("frontier") ||
          lower.includes("highest quality") ||
          lower.includes("best quality")
        ? "frontier"
        : "good_enough";

  return {
    workloads: [
      {
        name: description.slice(0, 60).trim() || "Demo workload",
        provider,
        model,
        requests: requests !== null && requests > 0 ? requests : 1000,
        inputTokens: inputTokens ?? 0,
        outputTokens: outputTokens ?? 0,
        task,
        quality,
        repeatedPrefixPercent: 0,
        batchEligiblePercent: 0,
      },
    ],
  };
}

function jsonError(message: string, status: number) {
  return NextResponse.json(
    { error: message },
    { status }
  );
}

export async function POST(request: NextRequest) {
  let supabase: SupabaseAdmin | null = null;
  let reservationId: string | null = null;
  let reservationPending = false;
  let providerRequestStarted = false;

  try {
    if (!MOCK_MODE && !MODEL_PRICING[AI_MODEL]) {
      console.error("Unsupported AI extraction model:", AI_MODEL);

      return jsonError(
        "AI extraction model has no configured pricing. Update the server configuration.",
        503
      );
    }

    const bodyResult = await readLimitedBody(request);

    if (!bodyResult.success) {
      return jsonError(
        bodyResult.error,
        bodyResult.status
      );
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

    if (
      !description ||
      description.length > MAX_INPUT_LENGTH
    ) {
      return jsonError(
        "Description must contain between 1 and 5000 characters.",
        400
      );
    }

    // Mock mode: no OpenAI or Supabase request.
    if (MOCK_MODE) {
      const validation = validateIntakeOutput(
        mockWorkload(description)
      );

      if (!validation.success) {
        return jsonError("Mock workload validation failed.", 500);
      }

      return NextResponse.json({
        success: true,
        mode: "mock",
        notice:
          "Demo response. No live AI provider was called and no provider cost was incurred.",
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
          error:
            "AI intake is not configured. Use manual intake or enable mock mode.",
          code: "AI_NOT_CONFIGURED",
        },
        { status: 503 }
      );
    }

    supabase = getSupabaseAdmin();
    reservationId = randomUUID();

    // Reserve budget before calling the AI provider.
    const {
      data: reservation,
      error: reservationError,
    } = await getRpcClient(supabase).rpc(
      "reserve_ai_intake",
      {
        p_ip_hash: hashIp(getClientIp(request)),
        p_reservation_id: reservationId,
        p_reserved_micros: RESERVATION_MICROS,
      }
    );

    if (reservationError) {
      console.error(
        "AI reservation failed:",
        reservationError.message
      );

      return jsonError(
        "AI intake security check is unavailable.",
        503
      );
    }

    const result = reservation?.[0];

    if (!result?.allowed) {
      if (result?.reason === "hourly_limit") {
        return NextResponse.json(
          {
            error:
              "Too many AI intake requests. Try again in one hour.",
          },
          {
            status: 429,
            headers: {
              "Retry-After": "3600",
            },
          }
        );
      }

      if (result?.reason === "daily_budget") {
        return NextResponse.json(
          {
            error:
              "The daily AI usage budget of $5 has been reached.",
            code: "DAILY_BUDGET_EXCEEDED",
          },
          { status: 429 }
        );
      }

      return jsonError(
        "AI intake reservation was rejected.",
        503
      );
    }

    reservationPending = true;
    providerRequestStarted = true;

    const controller = new AbortController();

    const timeout = setTimeout(
      () => controller.abort(),
      REQUEST_TIMEOUT_MS
    );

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
          response_format: {
            type: "json_object",
          },
          messages: [
            {
              role: "system",
              content: SYSTEM_PROMPT,
            },
            {
              role: "user",
              content: description,
            },
          ],
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!response.ok) {
        console.error(
          "OpenAI request failed:",
          response.status
        );

        return jsonError(
          "AI provider request failed. Reservation retained for reconciliation.",
          502
        );
      }

      data = await response.json();
    } finally {
      clearTimeout(timeout);
    }

    // Validate provider response structure.
    if (
      typeof data !== "object" ||
      data === null ||
      !("choices" in data) ||
      !Array.isArray(data.choices)
    ) {
      return jsonError(
        "Invalid AI provider response. Reservation retained.",
        502
      );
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
      return jsonError(
        "AI provider returned an empty response. Reservation retained.",
        502
      );
    }

    // Read provider token usage.
    const usage =
      "usage" in data &&
      typeof data.usage === "object" &&
      data.usage !== null
        ? data.usage
        : null;

    const inputTokens =
      usage && "prompt_tokens" in usage
        ? usage.prompt_tokens
        : null;

    const outputTokens =
      usage && "completion_tokens" in usage
        ? usage.completion_tokens
        : null;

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

    if (actualCostMicros === null) {
      return jsonError(
        "Unable to calculate AI provider usage cost. Reservation retained for reconciliation.",
        503
      );
    }

    if (actualCostMicros > RESERVATION_MICROS) {
      console.error("AI cost exceeded reservation:", {
        reservationId,
        actualCostMicros,
        reservedMicros: RESERVATION_MICROS,
      });

      return jsonError(
        "AI usage exceeded its reserved budget and requires reconciliation.",
        503
      );
    }

    // Parse AI-generated JSON.
    let parsed: unknown;

    try {
      parsed = JSON.parse(choice.message.content);
    } catch {
      const settled = await settleReservation(
        supabase,
        reservationId,
        actualCostMicros
      );

      if (settled) {
        reservationPending = false;
      }

      return jsonError("AI provider returned invalid JSON.", 502);
    }

    // Validate structured output.
    const validation = validateIntakeOutput(parsed);

    if (!validation.success) {
      const settled = await settleReservation(
        supabase,
        reservationId,
        actualCostMicros
      );

      if (settled) {
        reservationPending = false;
      }

      return jsonError(
        "AI output failed schema validation.",
        422
      );
    }

    // Settle actual usage in Supabase.
    const settled = await settleReservation(
      supabase,
      reservationId,
      actualCostMicros
    );

    if (!settled) {
      return jsonError(
        "AI usage could not be reconciled. Reservation retained.",
        503
      );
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

    if (
      error instanceof Error &&
      error.name === "AbortError"
    ) {
      return jsonError(
        "AI intake timed out. Reservation retained for reconciliation.",
        504
      );
    }

    return jsonError(
      "Unable to process the workload description.",
      500
    );
  }
}
