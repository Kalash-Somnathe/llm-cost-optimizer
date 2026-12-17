import { z } from "zod";
import { getModel } from "@/lib/pricing/catalog";
import type { WorkloadLine } from "@/lib/types";

const PROVIDERS = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
const TASKS = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
const QUALITIES = ["frontier", "good_enough", "cheapest"] as const;

export const MAX_LINES = 8;

const lineSchema = z.object({
  id: z.string().min(1),
  label: z.string().max(80),
  provider: z.enum(PROVIDERS),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().finite().min(0),
  avgInputTokens: z.number().finite().min(0),
  avgOutputTokens: z.number().finite().min(0),
  taskType: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const storedSchema = z.object({
  version: z.literal(1),
  isExample: z.boolean(),
  lines: z.array(lineSchema).min(1).max(MAX_LINES),
});

export type StoredWorkload = z.infer<typeof storedSchema>;

// The two workloads from the Meterline brief, so a cold visitor sees a real result at once.
export const EXAMPLE_LINES: WorkloadLine[] = [
  {
    id: "example-support",
    label: "Support chat bot",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 40000,
    avgInputTokens: 3500,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0.7,
    batchableShare: 0,
  },
  {
    id: "example-tagging",
    label: "Nightly ticket tagging",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 200000,
    avgInputTokens: 600,
    avgOutputTokens: 40,
    taskType: "classification",
    quality: "cheapest",
    cachedPrefixShare: 0.5,
    batchableShare: 0.9,
  },
];

let counter = 0;
export function newLineId(): string {
  counter += 1;
  const rand =
    typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID().slice(0, 8)
      : Math.random().toString(36).slice(2, 10);
  return `line-${rand}-${counter}`;
}

export function newLine(): WorkloadLine {
  return {
    id: newLineId(),
    label: "",
    provider: "openai",
    modelId: "gpt-4o",
    requestsPerMonth: 10000,
    avgInputTokens: 1000,
    avgOutputTokens: 300,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0,
    batchableShare: 0,
  };
}

/** Parse whatever came out of storage. Anything malformed or pointing at a model we no longer list is dropped. */
export function parseStored(raw: unknown): StoredWorkload | null {
  const result = storedSchema.safeParse(raw);
  if (!result.success) return null;
  const lines = result.data.lines.filter((l) => {
    const m = getModel(l.modelId);
    return m !== undefined && m.provider === l.provider;
  });
  if (lines.length === 0) return null;
  return { ...result.data, lines };
}
