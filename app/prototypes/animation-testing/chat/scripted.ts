// Scripted chat (Phase 7a): a few prompt shapes mapped to the same reducer actions a real agent would call.
// It only changes structure. There's no action that sets a number, so "you own the numbers" holds by construction.

import { STATE_LABELS, EASE_LABELS } from "../config";
import type { Action } from "../reducer";
import type { ChatTarget, EaseChoice, StateName } from "../types";

export type ChatContext = { activeState: StateName; target: ChatTarget; hasB: boolean };
export type ChatResult = { actions: Action[]; reply: string };

export const SUGGESTIONS = ["Make it springy", "Add a hover state", "Remove exit", "Make it 100ms faster"] as const;

const STATE_WORDS: [StateName, RegExp][] = [
  ["enter", /\b(enter|entrance|entry|appear\w*|mount\w*)\b/],
  ["exit", /\b(exit\w*|leav\w*|disappear\w*|unmount\w*)\b/],
  ["hover", /\bhover\w*\b/],
  ["tap", /\b(tap\w*|press\w*|click\w*)\b/],
  ["scroll", /\bscroll\w*\b/],
];

const EASE_WORDS: [EaseChoice, RegExp][] = [
  ["spring", /\b(spring\w*|bouncy|bounce)\b/],
  ["easeInOut", /\bease[ -]?in[ -]?out\b/],
  ["easeIn", /\bease[ -]?in\b/],
  ["linear", /\blinear\b/],
  ["easeOut", /\b(ease[ -]?out|tween|no bounce|not (springy|bouncy)|without bounce)\b/],
];

const NUMBER_WORDS = /\d|\b(faster|slower|quicker|longer|shorter|more|less|bigger|smaller|increase|decrease|higher|lower)\b/;
const ADD = /\b(add|new|create|give it)\b/;
const REMOVE = /\b(remove|delete|drop|get rid of|no)\b/;

function targetLabel(target: ChatTarget, hasB: boolean): string {
  if (!hasB) return "";
  return target === "both" ? " on A and B" : ` on ${target}`;
}

export function respond(text: string, ctx: ChatContext): ChatResult {
  const lower = text.toLowerCase().trim();
  const target: ChatTarget = ctx.hasB ? ctx.target : "A";
  const on = targetLabel(target, ctx.hasB);
  const mentioned = STATE_WORDS.find(([, re]) => re.test(lower))?.[0];
  const state = mentioned ?? ctx.activeState;
  const numberNote = NUMBER_WORDS.test(lower)
    ? "The numbers are yours: drag the sliders in the inspector, and use Flip to compare with your last value."
    : "";

  const actions: Action[] = [];
  const said: string[] = [];

  if (mentioned && ADD.test(lower)) {
    actions.push({ type: "addState", state: mentioned, target });
    said.push(`Added ${STATE_LABELS[mentioned]}${on}.`);
  } else if (mentioned && REMOVE.test(lower) && !EASE_WORDS.some(([, re]) => re.test(lower))) {
    actions.push({ type: "removeState", state: mentioned, target });
    said.push(`Removed ${STATE_LABELS[mentioned]}${on}. A variant always keeps at least one state.`);
  } else {
    const ease = EASE_WORDS.find(([, re]) => re.test(lower))?.[0];
    if (ease) {
      actions.push({ type: "setEase", state, ease, target });
      said.push(`${STATE_LABELS[state]} now uses ${EASE_LABELS[ease]}${on}.`);
    }
  }

  if (numberNote) said.push(numberNote);
  if (said.length === 0) {
    said.push("I can change structure: switch a state to Spring or a curve, or add and remove states. Try “make tap springy” or “add a hover state”.");
  }
  return { actions, reply: said.join(" ") };
}
