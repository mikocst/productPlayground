// The parameter registry. The inspector is generated from these rows; nothing is hand-written per row.

import { STATE_KEYS } from "./config";
import { parsePath } from "./paths";
import { TRANSITION_KEYS, type ParamPath, type StateName, type TransitionKey, type ValueKey } from "./types";

export type Unit = "" | "px" | "×" | "°" | "s";
export type Range = { label: string; min: number; max: number; step: number; unit: Unit };

export type ParamRowDef = Range & { path: ParamPath; group: "values" | "transition" };

export const VALUE_RANGES: Record<ValueKey, Range> = {
  opacity: { label: "Opacity", min: 0, max: 1, step: 0.05, unit: "" },
  x: { label: "X", min: -80, max: 80, step: 1, unit: "px" },
  y: { label: "Y", min: -80, max: 80, step: 1, unit: "px" },
  scale: { label: "Scale", min: 0.5, max: 1.5, step: 0.01, unit: "×" },
  rotate: { label: "Rotate", min: -45, max: 45, step: 1, unit: "°" },
};

export const TRANSITION_RANGES: Record<TransitionKey, Range> = {
  duration: { label: "Duration", min: 0.05, max: 2, step: 0.05, unit: "s" },
  visualDuration: { label: "Visual duration", min: 0.15, max: 2, step: 0.05, unit: "s" },
  bounce: { label: "Bounce", min: 0, max: 0.9, step: 0.05, unit: "" },
  stiffness: { label: "Stiffness", min: 5, max: 1500, step: 5, unit: "" },
  damping: { label: "Damping", min: 0, max: 100, step: 0.5, unit: "" },
  mass: { label: "Mass", min: 0.1, max: 5, step: 0.1, unit: "" },
};

/** Every row a state can have, values first. The inspector shows the ones that resolve on the variant being edited. */
export function rowsForState(state: StateName): ParamRowDef[] {
  const values = STATE_KEYS[state].map((key): ParamRowDef => ({ ...VALUE_RANGES[key], path: `${state}.values.${key}`, group: "values" }));
  const transition = TRANSITION_KEYS.map((key): ParamRowDef => ({ ...TRANSITION_RANGES[key], path: `${state}.transition.${key}`, group: "transition" }));
  return [...values, ...transition];
}

export function rangeFor(path: ParamPath): Range | null {
  const p = parsePath(path);
  if (!p) return null;
  return p.group === "values" ? VALUE_RANGES[p.key] : TRANSITION_RANGES[p.key];
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Snaps to the row's step (avoiding float noise) and clamps to its range. */
export function snap(value: number, range: Range): number {
  const stepped = Math.round((value - range.min) / range.step) * range.step + range.min;
  const decimals = (range.step.toString().split(".")[1] ?? "").length;
  return clamp(Number(stepped.toFixed(decimals)), range.min, range.max);
}

export function formatValue(value: number, unit: Unit): string {
  const text = Number.isInteger(value) ? String(value) : String(Number(value.toFixed(2)));
  if (unit === "×") return `${text}×`;
  return unit ? `${text}${unit}` : text;
}
