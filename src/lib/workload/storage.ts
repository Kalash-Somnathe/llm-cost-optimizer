import { EXAMPLE_LINES, parseStored, type StoredWorkload } from "./schema";

const KEY = "rebill.workload.v1";

// What the server renders, and what a first-time visitor sees: the Meterline example workload.
export const EXAMPLE_STORED: StoredWorkload = {
  version: 1,
  isExample: true,
  lines: EXAMPLE_LINES,
};

const listeners = new Set<() => void>();
let cacheRaw: string | null | undefined;
let cacheValue: StoredWorkload = EXAMPLE_STORED;
// Set only when a write to browser storage failed, so edits still show in this tab.
let memory: StoredWorkload | null = null;

function readRaw(): string | null {
  try {
    return window.localStorage.getItem(KEY);
  } catch {
    return null;
  }
}

// useSyncExternalStore needs the same object back until the data really changes,
// so the parsed value is cached against the raw string.
export function getWorkloadSnapshot(): StoredWorkload {
  if (memory) return memory;
  const raw = readRaw();
  if (raw === cacheRaw) return cacheValue;
  cacheRaw = raw;
  if (!raw) {
    cacheValue = EXAMPLE_STORED;
    return cacheValue;
  }
  try {
    cacheValue = parseStored(JSON.parse(raw)) ?? EXAMPLE_STORED;
  } catch {
    cacheValue = EXAMPLE_STORED;
  }
  return cacheValue;
}

export function getServerSnapshot(): StoredWorkload {
  return EXAMPLE_STORED;
}

export function subscribeWorkload(onChange: () => void): () => void {
  listeners.add(onChange);
  const onStorage = (e: StorageEvent) => {
    if (e.key === KEY || e.key === null) onChange();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onStorage);
  };
}

export function saveWorkload(value: StoredWorkload): void {
  // Browser storage can be missing, full or blocked. If a write fails the in-memory
  // copy still drives this tab, and the page keeps working with nothing saved.
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
    memory = null;
  } catch {
    memory = value;
  }
  listeners.forEach((l) => l());
}

export function resetWorkload(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // nothing saved, nothing to remove
  }
  memory = null;
  cacheRaw = undefined;
  cacheValue = EXAMPLE_STORED;
  listeners.forEach((l) => l());
}
