import type { ChallengeMode } from "./types";

export const STORAGE_KEY = "design-training:practice-log:v1";

export const DEFAULT_MODE: ChallengeMode = "design";

export const MODE_LABELS: Record<ChallengeMode, string> = { design: "Design", strategy: "Strategy" };

/** What the second friction is called in each mode: a UI pattern in design, a lever in strategy. */
export const BANNED_LABELS: Record<ChallengeMode, string> = { design: "Banned pattern", strategy: "Banned move" };

export const TASK_VERBS: Record<ChallengeMode, string> = { design: "Design", strategy: "Set the strategy for" };

const DAY_MS = 24 * 60 * 60 * 1000;

/** A fundamental never practiced in the current mode. Above the recovered weight, so new ones come first. */
export const NEVER_WEIGHT = 1.25;
/** Weight just after practicing. Never zero: a fundamental can always come back. */
export const FLOOR_WEIGHT = 0.1;
/** Days for a practiced fundamental to recover to full weight (1). */
export const RECOVERY_MS = 14 * DAY_MS;

/** Friction weight = shared domain tags + this × shared fundamental tags, so the most specific constraint usually wins. */
export const FUNDAMENTAL_TAG_BONUS = 2;

/** The practice log keeps the most recent entries only. */
export const MAX_LOG_ENTRIES = 500;
