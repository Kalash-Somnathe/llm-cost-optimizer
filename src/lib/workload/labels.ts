import type { LeverKey } from "@/lib/engine/costEngine";
import type { QualityRequirement, TaskType } from "@/lib/types";

export const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat assistant",
  classification: "Classification or extraction",
  summarisation: "Summarisation",
  code: "Code generation",
  rag: "RAG or Q&A",
  agentic: "Agentic or multi-step",
};

export const TASK_ORDER: TaskType[] = [
  "chat",
  "classification",
  "summarisation",
  "code",
  "rag",
  "agentic",
];

export const QUALITY_LABELS: Record<QualityRequirement, string> = {
  frontier: "Must stay frontier",
  good_enough: "Good enough is fine",
  cheapest: "Cheapest that works",
};

export const QUALITY_ORDER: QualityRequirement[] = ["frontier", "good_enough", "cheapest"];

export interface LeverMeta {
  key: LeverKey;
  name: string;
  why: string;
  // Shown when the lever is worth $0, so a zero row explains itself instead of looking broken.
  zero: string;
}

// Order = the order the engine applies the levers. Each is measured after the one before it.
export const LEVERS: LeverMeta[] = [
  {
    key: "downgrade",
    name: "Switch models",
    why: "Each line moves to the cheapest model that still meets its quality bar. This comes first because every other lever prices against the model you end up on.",
    zero: "Your current models already fit. Nothing cheaper meets the quality bar.",
  },
  {
    key: "routing",
    name: "Route easy requests",
    why: "A share of easy requests goes to the cheapest small model. We assume 30% when good enough is fine, 50% when cheapest works, and none when you must stay frontier.",
    zero: "No easy traffic to route: the lines are frontier-only or already on a small model.",
  },
  {
    key: "batch",
    name: "Batch what can wait",
    why: "Requests that can wait up to 24 hours run at the provider's batch price.",
    zero: "Nothing is marked as able to wait 24 hours.",
  },
  {
    key: "caching",
    name: "Cache repeated prompts",
    why: "The repeated prefix is billed at the provider's cache-read price. It runs after batch so the same request is never discounted twice.",
    zero: "No repeated prefix, or the models involved have no cache price.",
  },
  {
    key: "committed",
    name: "Committed-use discount",
    why: "Meterline's flat 20% off list price, an assumption we state rather than hide. It is applied last, on what is left.",
    zero: "No spend left to discount.",
  },
];
