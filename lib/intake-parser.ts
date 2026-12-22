
export type IntakeDefaults = {
  name: string;
  provider: string;
  model: string;
  requests: number;
  inputTokens: number;
  outputTokens: number;
};

export type ParsedIntake = Partial<IntakeDefaults> & {
  task?: string;
  quality?: string;
  cache?: number;
  batch?: number;
};

function parseNumericValue(value: string): number | undefined {
  const normalized = value.replace(/,/g, "").trim().toLowerCase();
  const match = normalized.match(/^(\d+(?:\.\d+)?)\s*(k|m)?$/);

  if (!match) return undefined;

  const number = Number(match[1]);
  const multiplier =
    match[2] === "k" ? 1_000 : match[2] === "m" ? 1_000_000 : 1;

  const result = number * multiplier;
  return Number.isFinite(result) ? result : undefined;
}

function extractNumber(
  text: string,
  patterns: RegExp[]
): number | undefined {
  for (const pattern of patterns) {
    const match = text.match(pattern);

    if (match?.[1]) {
      const value = parseNumericValue(match[1]);
      if (value !== undefined) return value;
    }
  }

  return undefined;
}

const models = [
  { name: "GPT-5.2", provider: "OpenAI" },
  { name: "GPT-5.1", provider: "OpenAI" },
  { name: "GPT-5 Mini", provider: "OpenAI" },
  { name: "Claude Opus 4.5", provider: "Anthropic" },
  { name: "Claude Sonnet 4.5", provider: "Anthropic" },
  { name: "Claude Haiku 4.5", provider: "Anthropic" },
  { name: "Gemini 3 Pro", provider: "Google" },
  { name: "Gemini 2.5 Pro", provider: "Google" },
  { name: "Gemini 2.5 Flash", provider: "Google" },
  { name: "Mistral Large", provider: "Mistral" },
  { name: "DeepSeek V3", provider: "DeepSeek" },
  { name: "DeepSeek R1", provider: "DeepSeek" },
  { name: "DeepSeek Chat", provider: "DeepSeek" },
  { name: "Llama 4 Maverick", provider: "Groq" },
  { name: "Llama 3.3 70B", provider: "Groq" },
  { name: "Llama 3.1 8B", provider: "Groq" },
];

const providers = [
  "OpenAI",
  "Anthropic",
  "Google",
  "Mistral",
  "DeepSeek",
  "Groq",
];

function extractWorkloadName(text: string): string | undefined {
  // Split at actual sentence boundaries, not decimal points in model names.
  const firstSentence =
    text.split(/(?<=[.!?])\s+(?=[A-Z])|\n+/)[0]?.trim() ?? "";

  const patterns = [
    /\bfor\s+(?:a|an|the|my)\s+(.+?)(?=\s+with\s+|\s+using\s+|$)/i,
    /\b(?:called|named)\s+(.+?)(?=\s+with\s+|\s+using\s+|$)/i,
  ];

  for (const pattern of patterns) {
    const match = firstSentence.match(pattern);

    if (match?.[1]) {
      const name = match[1].replace(/[,:;]+$/, "").trim();

      if (name.length > 2) {
        return name;
      }
    }
  }

  return undefined;
}

export function parseWorkloadDescription(
  description: string
): ParsedIntake {
  const text = description.trim();
  const normalized = text.toLowerCase();

  const result: ParsedIntake = {};

  if (!text) return result;

  // Monthly requests
  const requests = extractNumber(text, [
    /([\d,.]+\s*[km]?)\s*(?:monthly\s+)?requests?\s*(?:per\s+month|\/\s*month|monthly)?/i,
    /([\d,.]+\s*[km]?)\s*(?:reqs?|calls?)\s*(?:per\s+month|\/\s*month|monthly)/i,
    /(?:monthly\s+requests?|requests?\s*per\s*month)\s*[:=]?\s*([\d,.]+\s*[km]?)/i,
  ]);

  // Average input tokens
  const inputTokens = extractNumber(text, [
    /([\d,.]+\s*[km]?)\s*input\s+tokens?/i,
    /([\d,.]+\s*[km]?)\s*tokens?\s+of\s+input/i,
    /(?:input\s+tokens?)\s*[:=]\s*([\d,.]+\s*[km]?)/i,
  ]);

  // Average output tokens
  const outputTokens = extractNumber(text, [
    /([\d,.]+\s*[km]?)\s*output\s+tokens?/i,
    /([\d,.]+\s*[km]?)\s*tokens?\s+of\s+output/i,
    /(?:output\s+tokens?)\s*[:=]\s*([\d,.]+\s*[km]?)/i,
  ]);

  if (requests !== undefined) result.requests = requests;
  if (inputTokens !== undefined) result.inputTokens = inputTokens;
  if (outputTokens !== undefined) result.outputTokens = outputTokens;

  // Detect model and provider
  const detectedModel = models.find((model) =>
    normalized.includes(model.name.toLowerCase())
  );

  if (detectedModel) {
    result.model = detectedModel.name;
    result.provider = detectedModel.provider;
  } else {
    const detectedProvider = providers.find((provider) =>
      normalized.includes(provider.toLowerCase())
    );

    if (detectedProvider) result.provider = detectedProvider;
  }

  // Workload name
  const name = extractWorkloadName(text);
  if (name) result.name = name;

  // Task type
  if (/rag|retrieval|question answering|q&a/i.test(normalized)) {
    result.task = "RAG / Q&A";
  } else if (/classification|categorization|extraction/i.test(normalized)) {
    result.task = "Classification / Extraction";
  } else if (/summari[sz]/i.test(normalized)) {
    result.task = "Summarisation";
  } else if (/code generation|coding|programming/i.test(normalized)) {
    result.task = "Code generation";
  } else if (/agentic|multi.step|autonomous agent/i.test(normalized)) {
    result.task = "Agentic / Multi-step";
  } else if (/chatbot|conversation|chat/i.test(normalized)) {
    result.task = "Chat";
  }

  // Quality requirement
  if (/must stay frontier|frontier model|highest quality/i.test(normalized)) {
    result.quality = "Must stay frontier";
  } else if (/cheapest that works|lowest cost|minimum cost/i.test(normalized)) {
    result.quality = "Cheapest that works";
  } else if (/good enough|balanced quality/i.test(normalized)) {
    result.quality = "Good enough is fine";
  }

  // Repeated input prefix percentage
  const cache = extractNumber(text, [
    /([\d,.]+)\s*%\s*(?:repeated\s+prefix|shared\s+prefix)/i,
    /([\d,.]+)\s*%\s*(?:of\s+)?(?:the\s+)?(?:input\s+)?(?:prefix|prompt|context)(?:es)?\s+(?:is\s+)?(?:repeated|shared)/i,
    /(?:repeated|shared)\s+(?:input\s+)?(?:prefix|prompt|context)\s*(?:is\s*)?([\d,.]+)\s*%/i,
    /(?:cache|caching)\s*(?:rate)?\s*[:=]?\s*([\d,.]+)\s*%/i,
  ]);

  if (cache !== undefined && cache <= 100) {
    result.cache = cache;
  }

  // Batch-eligible percentage
  const batch = extractNumber(text, [
    /([\d,.]+)\s*%\s*batch(?:-eligible)?(?:\s+traffic|\s+requests)?/i,
    /([\d,.]+)\s*%\s*(?:of\s+)?(?:requests|traffic|workload)\s+(?:is\s+)?(?:batch|batch.eligible)/i,
    /(?:batch.eligible|batch)\s*(?:traffic|requests)?\s*[:=]?\s*([\d,.]+)\s*%/i,
  ]);

  if (batch !== undefined && batch <= 100) {
    result.batch = batch;
  }

  return result;
}

export function parseWorkloadDescriptions(
  description: string
): ParsedIntake[] {
  const sections = description
    .split(/\n\s*\n/)
    .map((section) => section.trim())
    .filter(Boolean);

  return sections
    .map(parseWorkloadDescription)
    .filter((workload) => Object.keys(workload).length > 0);
}
