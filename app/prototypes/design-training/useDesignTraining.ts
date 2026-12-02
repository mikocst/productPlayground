"use client";

// State for the page: mode, lock, current card and the practice log. Browser-only state (the log, the
// first random draw) loads after mount, so the server render and the first client render match.

import { useCallback, useEffect, useState } from "react";
import { assemble } from "./assemble";
import { DEFAULT_MODE, MODE_LABELS } from "./config";
import { DATASET, FUNDAMENTAL_IDS } from "./data";
import { toMarkdown } from "./markdown";
import { clearLog, loadLog, saveLog } from "./storage";
import type { ChallengeCard, ChallengeMode, PracticeLogEntry } from "./types";

function freshSeed(): number {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    return Math.floor(Math.random() * 2 ** 32);
  }
}

function draw(mode: ChallengeMode, lockedId: string | null, log: readonly PracticeLogEntry[]): ChallengeCard | null {
  return assemble(DATASET, { mode, lockedId, log, seed: freshSeed(), now: Date.now() });
}

function cardKey(card: ChallengeCard): string {
  return `${card.mode}:${card.seed}`;
}

export type DesignTraining = ReturnType<typeof useDesignTraining>;

export function useDesignTraining() {
  const [ready, setReady] = useState(false);
  const [mode, setModeState] = useState<ChallengeMode>(DEFAULT_MODE);
  const [lockedId, setLockedId] = useState<string | null>(null);
  const [card, setCard] = useState<ChallengeCard | null>(null);
  const [log, setLog] = useState<PracticeLogEntry[]>([]);
  const [completedKey, setCompletedKey] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = loadLog(FUNDAMENTAL_IDS);
      setLog(saved);
      setCard(draw(DEFAULT_MODE, null, saved));
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const showCard = useCallback((next: ChallengeCard | null) => {
    setCard(next);
    setCompletedKey(null);
    setMessage("");
  }, []);

  const generate = useCallback(() => showCard(draw(mode, lockedId, log)), [showCard, mode, lockedId, log]);

  const setMode = useCallback((next: ChallengeMode) => {
    if (next === mode) return;
    const stillValid = lockedId !== null && DATASET.fundamentals.some((f) => f.id === lockedId && f.modes.includes(next));
    const lock = stillValid ? lockedId : null;
    setModeState(next);
    setLockedId(lock);
    showCard(draw(next, lock, log));
  }, [mode, lockedId, log, showCard]);

  const setLock = useCallback((id: string | null) => {
    setLockedId(id);
    if (id !== null && card?.fundamental.id !== id) showCard(draw(mode, id, log));
  }, [card, mode, log, showCard]);

  const reset = useCallback(() => {
    setModeState(DEFAULT_MODE);
    setLockedId(null);
    showCard(draw(DEFAULT_MODE, null, log));
  }, [log, showCard]);

  const markComplete = useCallback(() => {
    if (!card || completedKey === cardKey(card)) return;
    const next = [...log, { fundamentalId: card.fundamental.id, mode: card.mode, completedAt: Date.now() }];
    setLog(next);
    setCompletedKey(cardKey(card));
    const saved = saveLog(next);
    setMessage(saved
      ? `${card.fundamental.name} marked complete in ${MODE_LABELS[card.mode]} mode.`
      : `${card.fundamental.name} marked complete for this visit. Your browser blocked saving it.`);
  }, [card, completedKey, log]);

  const copyMarkdown = useCallback(async () => {
    if (!card) return;
    try {
      await navigator.clipboard.writeText(toMarkdown(card));
      setMessage("Copied as Markdown.");
    } catch {
      setMessage("Couldn't copy. Your browser blocked clipboard access.");
    }
  }, [card]);

  const clearHistory = useCallback(() => {
    setLog([]);
    setCompletedKey(null);
    setMessage(clearLog() ? "Practice history cleared." : "History cleared for this visit. Your browser blocked updating storage.");
  }, []);

  return {
    ready,
    mode,
    lockedId,
    card,
    log,
    message,
    completed: card !== null && completedKey === cardKey(card),
    generate,
    setMode,
    setLock,
    reset,
    markComplete,
    copyMarkdown,
    clearHistory,
  };
}
