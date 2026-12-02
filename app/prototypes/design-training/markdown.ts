// ChallengeCard → Markdown for pasting into notes and task tools. Pure.

import { BANNED_LABELS, MODE_LABELS, TASK_VERBS } from "./config";
import type { ChallengeCard } from "./types";

export function briefFor(card: ChallengeCard): string {
  return `${TASK_VERBS[card.mode]} ${card.domain.scenario}`;
}

export function toMarkdown(card: ChallengeCard): string {
  return [
    `## ${MODE_LABELS[card.mode]} challenge: ${card.fundamental.name}`,
    "",
    `**Brief:** ${briefFor(card)}`,
    "",
    `- **Fundamental:** ${card.fundamental.name}. ${card.fundamental.focus}`,
    `- **Domain:** ${card.domain.name}`,
    `- **Persona:** ${card.persona.name}. ${card.persona.description}`,
    `- **Edge case:** ${card.edgeCase.text}`,
    `- **${BANNED_LABELS[card.mode]}:** ${card.bannedPattern.text}`,
    "",
    "- [ ] Done",
    "",
  ].join("\n");
}
