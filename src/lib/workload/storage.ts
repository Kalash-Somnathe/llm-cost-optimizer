import { parseStored, type StoredWorkload } from "./schema";

const KEY = "rebill.workload.v1";

// Browser storage can be missing, full or blocked (private windows, strict settings).
// Every access is wrapped so the app still works with nothing saved.
export function loadWorkload(): StoredWorkload | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    return parseStored(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function saveWorkload(value: StoredWorkload): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify(value));
  } catch {
    // Nothing to do: the in-memory state still drives the page.
  }
}
