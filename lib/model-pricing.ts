export type SupportedTask =
  | "Chat"
  | "Classification / Extraction"
  | "Summarisation"
  | "Code generation"
  | "RAG / Q&A"
  | "Agentic / Multi-step";
export type ModelPrice = {
  id: string;
  apiModelId?: string;
  provider: string;
  model: string;
  tier: "flagship" | "mid" | "small";
  supportedTasks?: SupportedTask[];

  inputPerMillion: number | null;
  outputPerMillion: number | null;
  cachedInputPerMillion?: number;

  peakInputPerMillion?: number;
  peakOutputPerMillion?: number;
  peakCachedInputPerMillion?: number;

  offPeakInputPerMillion?: number;
  offPeakOutputPerMillion?: number;
  offPeakCachedInputPerMillion?: number;

  batchDiscount?: number;

  pricingSource: string;
  checkedOn: string;

  pricingStatus:
    | "verified"
    | "conditional"
    | "unverified"
    | "deprecated";

  pricingNote?: string;
};

const checkedOn = "2026-12-21";

const SOURCES = {
  openai: "https://developers.openai.com/api/docs/pricing",
  openaiGpt52: "https://developers.openai.com/api/docs/models/gpt-5.2",
  anthropic: "https://platform.claude.com/docs/en/about-claude/pricing",
  google: "https://ai.google.dev/gemini-api/docs/pricing",
  mistral: "https://docs.mistral.ai/inference/pricing",
  deepseek: "https://api-docs.deepseek.com/quick_start/pricing/",
  groq: "https://groq.com/pricing/",
};

export const MODEL_PRICING: ModelPrice[] = [
  // OPENAI
  {
    id: "gpt-5-2",
    apiModelId: "gpt-5.2-2025-12-11",
    provider: "OpenAI",
    model: "GPT-5.2",
    tier: "flagship",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.openaiGpt52,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "The model-specific page and general pricing table show different rates. Do not calculate or recommend this model until the applicable rate is reconciled.",
  },
  {
    id: "gpt-5-1",
    provider: "OpenAI",
    model: "GPT-5.1",
    tier: "mid",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.openai,
    checkedOn,
    pricingStatus: "deprecated",
    pricingNote:
      "The current pricing table marks GPT-5.1 as deprecated. Retained for historical workload compatibility only.",
  },
  {
    id: "gpt-5-4-mini",
    apiModelId: "gpt-5.4-mini",
    provider: "OpenAI",
    model: "GPT-5.4 mini",
    tier: "small",
    supportedTasks: [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
],
    inputPerMillion: 0.75,
    outputPerMillion: 4.5,  
    cachedInputPerMillion: 0.075,
    pricingSource: SOURCES.openai,
    checkedOn,
    pricingStatus: "verified",
    pricingNote:
      "Standard text-token rates per million tokens. Confirm model availability before production use.",
  },

  // ANTHROPIC
  {
    id: "claude-opus-4-5",
    provider: "Anthropic",
    model: "Claude Opus 4.5",
    tier: "flagship",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.anthropic,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Exact current model-specific API rates and cache pricing have not been verified.",
  },
  {
    id: "claude-sonnet-4-5",
    provider: "Anthropic",
    model: "Claude Sonnet 4.5",
    tier: "mid",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.anthropic,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Exact current model-specific API rates and cache pricing have not been verified.",
  },
  {
    id: "claude-haiku-4-5",
    provider: "Anthropic",
    model: "Claude Haiku 4.5",
    tier: "small",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.anthropic,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Exact current model-specific API rates and cache pricing have not been verified.",
  },

  // GOOGLE GEMINI
  {
    id: "gemini-3-pro",
    provider: "Google",
    model: "Gemini 3 Pro",
    tier: "flagship",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.google,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Exact current Gemini API rates and model ID need verification.",
  },
  {
    id: "gemini-2-5-pro",
    provider: "Google",
    model: "Gemini 2.5 Pro",
    tier: "mid",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.google,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Exact current Gemini API rates and model availability need verification.",
  },
  {
    id: "gemini-2-5-flash",
    provider: "Google",
    model: "Gemini 2.5 Flash",
    tier: "small",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.google,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Exact current Gemini API rates and model availability need verification.",
  },

  // MISTRAL
  {
    id: "mistral-large-4",
    apiModelId: "mistral-large-4",
    provider: "Mistral",
    model: "Mistral Large 4",
    tier: "flagship",
    supportedTasks: [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
],
    inputPerMillion: 0.7,
    outputPerMillion: 2.1,
    cachedInputPerMillion: 0.07,
    pricingSource: SOURCES.mistral,
    checkedOn,
    pricingStatus: "verified",
    pricingNote:
      "Published standard API rates per million tokens.",
  },
  {
    id: "mistral-small-4",
    apiModelId: "mistral-small-4",
    provider: "Mistral",
    model: "Mistral Small 4",
    tier: "mid",
    supportedTasks: [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "Code generation",
  "RAG / Q&A",
  "Agentic / Multi-step",
],
    inputPerMillion: 0.15,
    outputPerMillion: 0.6,
    cachedInputPerMillion: 0.015,
    pricingSource: SOURCES.mistral,
    checkedOn,
    pricingStatus: "verified",
    pricingNote:
      "Published standard API rates per million tokens.",
  },
  {
    id: "ministral-3-14b",
    apiModelId: "ministral-3-14b",
    provider: "Mistral",
    model: "Ministral 3 14B",
    tier: "small",
    supportedTasks: [
  "Chat",
  "Classification / Extraction",
  "Summarisation",
  "RAG / Q&A",
],
    inputPerMillion: 0.2,
    outputPerMillion: 0.2,
    cachedInputPerMillion: 0.02,
    pricingSource: SOURCES.mistral,
    checkedOn,
    pricingStatus: "verified",
    pricingNote:
      "Published standard API rates per million tokens.",
  },

  // DEEPSEEK
  {
    id: "deepseek-v4-pro",
    apiModelId: "deepseek-v4-pro",
    provider: "DeepSeek",
    model: "DeepSeek V4 Pro",
    tier: "flagship",
    inputPerMillion: null,
    outputPerMillion: null,
    peakInputPerMillion: 1.32,
    peakOutputPerMillion: 3.96,
    peakCachedInputPerMillion: 0.044,
    offPeakInputPerMillion: 0.66,
    offPeakOutputPerMillion: 1.98,
    offPeakCachedInputPerMillion: 0.022,
    pricingSource: SOURCES.deepseek,
    checkedOn,
    pricingStatus: "conditional",
    pricingNote:
      "Rates vary by peak and off-peak UTC schedule. The calculator does not yet select rates by time.",
  },
  {
    id: "deepseek-v4-flash",
    apiModelId: "deepseek-flash",
    provider: "DeepSeek",
    model: "DeepSeek V4.1 Flash",
    tier: "mid",
    inputPerMillion: null,
    outputPerMillion: null,
    peakInputPerMillion: 0.3,
    peakOutputPerMillion: 1.2,
    peakCachedInputPerMillion: 0.006,
    offPeakInputPerMillion: 0.15,
    offPeakOutputPerMillion: 0.6,
    offPeakCachedInputPerMillion: 0.003,
    pricingSource: SOURCES.deepseek,
    checkedOn,
    pricingStatus: "conditional",
    pricingNote:
      "Rates vary by peak and off-peak UTC schedule. The calculator does not yet select rates by time.",
  },
  {
    id: "deepseek-r1",
    provider: "DeepSeek",
    model: "DeepSeek R1",
    tier: "small",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.deepseek,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Current API model ID and pricing have not been verified.",
  },

  // GROQ
  {
    id: "gpt-oss-120b-groq",
    apiModelId: "openai/gpt-oss-120b",
    provider: "Groq",
    model: "GPT OSS 120B",
    tier: "flagship",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.groq,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Current public production pricing has not been verified.",
  },
  {
    id: "llama-3-3-70b",
    apiModelId: "llama-3.3-70b-versatile",
    provider: "Groq",
    model: "Llama 3.3 70B",
    tier: "mid",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.groq,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Current public production pricing has not been verified.",
  },
  {
    id: "llama-3-1-8b",
    apiModelId: "llama-3.1-8b-instant",
    provider: "Groq",
    model: "Llama 3.1 8B",
    tier: "small",
    inputPerMillion: null,
    outputPerMillion: null,
    pricingSource: SOURCES.groq,
    checkedOn,
    pricingStatus: "unverified",
    pricingNote:
      "Current public production pricing has not been verified.",
  },
];

export function getModelPrice(id: string): ModelPrice | undefined {
  return MODEL_PRICING.find((item) => item.id === id);
}

export function getProviderModels(provider: string): ModelPrice[] {
  return MODEL_PRICING.filter((item) => item.provider === provider);
}

export function getPricedModels(): ModelPrice[] {
  return MODEL_PRICING.filter(
    (item) =>
      item.pricingStatus === "verified" &&
      item.inputPerMillion !== null &&
      item.outputPerMillion !== null
  );
}

export function getAvailableProviders(): string[] {
  return [...new Set(MODEL_PRICING.map((item) => item.provider))];
}

export function getModelByName(
  provider: string,
  model: string
): ModelPrice | undefined {
  return MODEL_PRICING.find(
    (item) => item.provider === provider && item.model === model
  );
}
