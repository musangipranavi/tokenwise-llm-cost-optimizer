
import { z } from "zod";

const providers = [
  "OpenAI",
  "Anthropic",
  "Google",
  "Mistral",
  "DeepSeek",
  "Groq",
] as const;

export const workloadSchema = z.object({
  name: z.string().trim().min(1),
  provider: z.enum(providers),
  model: z.string().trim().min(1),

  requests: z.number().finite().int().positive(),
  inputTokens: z.number().finite().int().nonnegative(),
  outputTokens: z.number().finite().int().nonnegative(),

  task: z.enum([
    "chat",
    "classification_extraction",
    "summarization",
    "code_generation",
    "rag_qa",
    "agentic",
  ]),

  quality: z.enum([
    "frontier",
    "good_enough",
    "cheapest",
  ]),

  repeatedPrefixPercent: z.number().finite().min(0).max(100),
  batchEligiblePercent: z.number().finite().min(0).max(100),
}).strict();

export const intakeSchema = z.object({
  workloads: z.array(workloadSchema).min(1).max(20),
}).strict();

export function validateIntakeOutput(input: unknown) {
  return intakeSchema.safeParse(input);
}
