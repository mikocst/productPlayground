// The practice log in localStorage. Call only after mount; every access is guarded.

import { MAX_LOG_ENTRIES, STORAGE_KEY } from "./config";
import { CHALLENGE_MODES, type ChallengeMode, type PracticeLogEntry } from "./types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isMode(value: unknown): value is ChallengeMode {
  return CHALLENGE_MODES.some((mode) => mode === value);
}

/** Keeps well-formed entries for fundamentals that still exist; drops everything else. */
export function parseLog(raw: unknown, knownIds: ReadonlySet<string>): PracticeLogEntry[] {
  if (!Array.isArray(raw)) return [];
  const entries: PracticeLogEntry[] = [];
  for (const item of raw) {
    if (!isRecord(item)) continue;
    const { fundamentalId, mode, completedAt } = item;
    if (typeof fundamentalId !== "string" || !knownIds.has(fundamentalId)) continue;
    if (!isMode(mode) || typeof completedAt !== "number" || !Number.isFinite(completedAt)) continue;
    entries.push({ fundamentalId, mode, completedAt });
  }
  return entries.slice(-MAX_LOG_ENTRIES);
}

export function loadLog(knownIds: ReadonlySet<string>): PracticeLogEntry[] {
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    return text ? parseLog(JSON.parse(text), knownIds) : [];
  } catch {
    return [];
  }
}

/** Returns false when storage is full or blocked; the log still applies for this visit. */
export function saveLog(log: readonly PracticeLogEntry[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(log.slice(-MAX_LOG_ENTRIES)));
    return true;
  } catch {
    return false;
  }
}

export function clearLog(): boolean {
  try {
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
