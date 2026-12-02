"use client";

// The challenge card. Each new card reveals with a short ease-out fade and lift; reduced motion shows it at once.

import { motion, useReducedMotion } from "motion/react";
import { useId } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BANNED_LABELS, MODE_LABELS } from "./config";
import { briefFor } from "./markdown";
import { focusRing, label, panel, secondaryButton } from "./styles";
import type { ChallengeCard } from "./types";
import type { DesignTraining } from "./useDesignTraining";

const MotionArticle = motion.create("article");

export function ChallengeCardView({ t }: { t: DesignTraining }) {
  if (!t.ready) return <CardSkeleton />;
  if (!t.card) {
    return (
      <div className={cn(panel, "p-5 text-sm text-muted-foreground")} role="alert">
        Couldn&apos;t build a challenge from that combination. Press Generate to try again.
      </div>
    );
  }
  return <Card key={`${t.card.mode}:${t.card.seed}`} card={t.card} t={t} />;
}

function Card({ card, t }: { card: ChallengeCard; t: DesignTraining }) {
  const titleId = useId();
  const reduced = useReducedMotion() ?? false;
  const rows: { term: string; detail: string; note?: string }[] = [
    { term: "Domain", detail: card.domain.name },
    { term: "Persona", detail: card.persona.name, note: card.persona.description },
    { term: "Edge case", detail: card.edgeCase.text },
    { term: BANNED_LABELS[card.mode], detail: card.bannedPattern.text },
  ];

  return (
    <MotionArticle
      aria-labelledby={titleId}
      initial={reduced ? false : { opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className={cn(panel, "p-5")}
    >
      <p className={label}>{MODE_LABELS[card.mode]} challenge</p>
      <h2 id={titleId} className="mt-1 text-xl font-semibold tracking-tight">{card.fundamental.name}</h2>
      <p className="mt-1 text-sm text-muted-foreground">{card.fundamental.focus}</p>

      <p className="mt-4 rounded-lg bg-muted px-3 py-2.5 text-sm">{briefFor(card)}</p>

      <dl className="mt-4 space-y-3">
        {rows.map((row) => (
          <div key={row.term}>
            <dt className={label}>{row.term}</dt>
            <dd className="mt-0.5 text-sm">
              {row.detail}
              {row.note && <span className="block text-muted-foreground">{row.note}</span>}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button onClick={t.copyMarkdown} className={cn(secondaryButton, focusRing, "flex-1 whitespace-nowrap")}>Copy as Markdown</Button>
        <Button onClick={t.markComplete} disabled={t.completed} className={cn(focusRing, "flex-1 whitespace-nowrap")}>
          {t.completed ? "Completed" : "Mark complete"}
        </Button>
      </div>
    </MotionArticle>
  );
}

function CardSkeleton() {
  return (
    <div aria-hidden className={cn(panel, "space-y-3 p-5")}>
      <div className="h-3 w-24 rounded bg-muted" />
      <div className="h-6 w-48 rounded bg-muted" />
      <div className="h-4 w-full rounded bg-muted" />
      <div className="h-12 w-full rounded-lg bg-muted" />
      <div className="h-24 w-full rounded bg-muted" />
    </div>
  );
}
