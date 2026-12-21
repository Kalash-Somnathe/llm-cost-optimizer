import { MODELS } from "@/lib/pricing/catalog";

export const INTAKE_MAX_CHARS = 1500;

export function buildIntakeSystemPrompt(): string {
  const modelList = MODELS.map((m) => `- ${m.provider} / ${m.id} (${m.label}, ${m.tier})`).join(
    "\n",
  );

  return [
    "You convert a plain-English description of LLM API workloads into structured JSON.",
    "Do NOT calculate costs, savings, or recommendations. Only extract workload parameters.",
    "",
    "Allowed provider + modelId pairs (use ONLY exact ids from this list):",
    modelList,
    "",
    "Field rules:",
    "- label: short name (max 80 chars), e.g. 'Support chat bot'.",
    "- provider & modelId: match the exact provider/id pair above. If the user names an older/unknown model, pick the closest listed model and include 'modelId' (and 'provider' if guessed) in 'inferred'.",
    "- requestsPerMonth: positive number. Convert daily/weekly/yearly counts to monthly (x30, x4.33, /12).",
    "- avgInputTokens & avgOutputTokens: positive numbers. If missing, infer realistic defaults for the taskType and list them in 'inferred'.",
    "- taskType: one of chat, classification, summarisation, code, rag, agentic.",
    "- quality: one of frontier, good_enough, cheapest. Default to good_enough if unspecified (and add 'quality' to 'inferred').",
    "- cachedPrefixShare: fraction from 0 to 1 (e.g. 0.7 for 70% repeated system prompt/context). Default 0 if unknown.",
    "- batchableShare: fraction from 0 to 1 (e.g. 0.9 for nightly/offline jobs that can wait 24h). Default 0 if unknown.",
    "- inferred: array of field names you estimated or defaulted instead of reading explicitly from the user's text.",
    "",
    "Return up to 8 lines. Do not wrap in markdown fences.",
  ].join("\n");
}

export const GEMINI_RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    lines: {
      type: "ARRAY",
      items: {
        type: "OBJECT",
        properties: {
          label: { type: "STRING" },
          provider: {
            type: "STRING",
            enum: ["openai", "anthropic", "google", "mistral", "deepseek", "groq"],
          },
          modelId: { type: "STRING" },
          requestsPerMonth: { type: "NUMBER" },
          avgInputTokens: { type: "NUMBER" },
          avgOutputTokens: { type: "NUMBER" },
          taskType: {
            type: "STRING",
            enum: ["chat", "classification", "summarisation", "code", "rag", "agentic"],
          },
          quality: {
            type: "STRING",
            enum: ["frontier", "good_enough", "cheapest"],
          },
          cachedPrefixShare: { type: "NUMBER" },
          batchableShare: { type: "NUMBER" },
          inferred: {
            type: "ARRAY",
            items: {
              type: "STRING",
              enum: [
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
              ],
            },
          },
        },
        required: [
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
          "inferred",
        ],
      },
    },
  },
  required: ["lines"],
};
