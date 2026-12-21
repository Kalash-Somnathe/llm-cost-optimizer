import { z } from "zod";
import { getModel } from "@/lib/pricing/catalog";
import type { InferredFlags, WorkloadLine } from "@/lib/types";
import { MAX_LINES, newLineId } from "@/lib/workload/schema";

const PROVIDERS = ["openai", "anthropic", "google", "mistral", "deepseek", "groq"] as const;
const TASKS = ["chat", "classification", "summarisation", "code", "rag", "agentic"] as const;
const QUALITIES = ["frontier", "good_enough", "cheapest"] as const;

const inferredFieldNames = [
  "label",
  "provider",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
] as const;

export const intakeLineSchema = z.object({
  label: z.string().trim().min(1).max(80),
  provider: z.enum(PROVIDERS),
  modelId: z.string().trim().min(1),
  requestsPerMonth: z.number().finite().positive().max(1_000_000_000),
  avgInputTokens: z.number().finite().positive().max(2_000_000),
  avgOutputTokens: z.number().finite().positive().max(200_000),
  taskType: z.enum(TASKS),
  quality: z.enum(QUALITIES),
  cachedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
  inferred: z.array(z.enum(inferredFieldNames)).default([]),
});

export const intakeResponseSchema = z.object({
  lines: z.array(intakeLineSchema).min(1).max(MAX_LINES),
});

export type RawIntakeResponse = z.infer<typeof intakeResponseSchema>;

export interface ParsedIntakeLine {
  line: WorkloadLine;
  inferred: InferredFlags;
}

export interface IntakeValidationResult {
  ok: true;
  items: ParsedIntakeLine[];
}

export interface IntakeValidationFailure {
  ok: false;
  error: string;
}

/**
 * Validates raw JSON returned by the intake LLM.
 * Rejects unknown models, provider/model mismatches, missing fields, bad types,
 * and out-of-range shares so nothing invalid ever reaches the cost engine.
 */
export function validateIntakeOutput(
  raw: unknown,
): IntakeValidationResult | IntakeValidationFailure {
  const parsed = intakeResponseSchema.safeParse(raw);
  if (!parsed.success) {
    const first = parsed.error.issues[0];
    const path = first?.path.join(".") || "response";
    return {
      ok: false,
      error: `Invalid extracted workload at ${path}: ${first?.message ?? "unexpected format"}.`,
    };
  }

  const items: ParsedIntakeLine[] = [];
  for (let i = 0; i < parsed.data.lines.length; i += 1) {
    const rawLine = parsed.data.lines[i];
    if (!rawLine) continue;
    const model = getModel(rawLine.modelId);
    if (!model) {
      return {
        ok: false,
        error: `Line ${i + 1} references unknown model "${rawLine.modelId}".`,
      };
    }
    if (model.provider !== rawLine.provider) {
      return {
        ok: false,
        error: `Line ${i + 1} pairs provider "${rawLine.provider}" with model "${rawLine.modelId}" (${model.provider}).`,
      };
    }

    const inferred: InferredFlags = {};
    for (const key of rawLine.inferred) {
      inferred[key] = true;
    }

    items.push({
      line: {
        id: newLineId(),
        label: rawLine.label,
        provider: rawLine.provider,
        modelId: rawLine.modelId,
        requestsPerMonth: Math.round(rawLine.requestsPerMonth),
        avgInputTokens: Math.round(rawLine.avgInputTokens),
        avgOutputTokens: Math.round(rawLine.avgOutputTokens),
        taskType: rawLine.taskType,
        quality: rawLine.quality,
        cachedPrefixShare: rawLine.cachedPrefixShare,
        batchableShare: rawLine.batchableShare,
      },
      inferred,
    });
  }

  return { ok: true, items };
}
