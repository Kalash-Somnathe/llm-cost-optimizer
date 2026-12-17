import type { WorkloadLine } from "@/lib/types";

export type LineField = "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens";
export type LineErrors = Partial<Record<LineField, string>>;

const MAX_REQUESTS = 10_000_000_000;
const MAX_TOKENS = 2_000_000;

function whole(n: number): boolean {
  return Number.isFinite(n) && Number.isInteger(n);
}

export function validateLine(line: WorkloadLine): LineErrors {
  const errors: LineErrors = {};

  if (!whole(line.requestsPerMonth) || line.requestsPerMonth < 1) {
    errors.requestsPerMonth = "Enter a whole number of requests, 1 or more.";
  } else if (line.requestsPerMonth > MAX_REQUESTS) {
    errors.requestsPerMonth = "Enter a number under 10 billion.";
  }

  if (!whole(line.avgInputTokens) || line.avgInputTokens < 1) {
    errors.avgInputTokens = "Enter a whole number of tokens, 1 or more.";
  } else if (line.avgInputTokens > MAX_TOKENS) {
    errors.avgInputTokens = "Enter 2 million tokens or fewer per request.";
  }

  if (!whole(line.avgOutputTokens) || line.avgOutputTokens < 1) {
    errors.avgOutputTokens = "Enter a whole number of tokens, 1 or more.";
  } else if (line.avgOutputTokens > MAX_TOKENS) {
    errors.avgOutputTokens = "Enter 2 million tokens or fewer per request.";
  }

  return errors;
}

export function countErrors(lines: WorkloadLine[]): number {
  return lines.reduce((n, l) => n + Object.keys(validateLine(l)).length, 0);
}

export function isValid(line: WorkloadLine): boolean {
  return Object.keys(validateLine(line)).length === 0;
}
