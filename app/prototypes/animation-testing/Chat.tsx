"use client";

// Scripted chat (Phase 7a). The target pill says which variant a request applies to; replies change structure only.

import { useId, useRef, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { respond, SUGGESTIONS } from "./chat/scripted";
import { Segmented } from "./Segmented";
import { focusRing, panel, secondaryButton } from "./styles";
import type { ChatTarget } from "./types";
import type { AnimationTesting } from "./useAnimationTesting";

type Message = { id: number; from: "you" | "agent"; text: string };

const TARGETS: { value: ChatTarget; label: string }[] = [
  { value: "A", label: "A" },
  { value: "B", label: "B" },
  { value: "both", label: "Both" },
];

export function Chat({ t }: { t: AnimationTesting }) {
  const inputId = useId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [target, setTarget] = useState<ChatTarget>("both");
  const nextId = useRef(1);

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const result = respond(trimmed, { activeState: t.session.activeState, target, hasB: t.hasB });
    t.apply(result.actions);
    const you = { id: nextId.current++, from: "you" as const, text: trimmed };
    const agent = { id: nextId.current++, from: "agent" as const, text: result.reply };
    setMessages((m) => [...m, you, agent].slice(-20));
    setDraft("");
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
  };

  return (
    <section aria-labelledby="chat-title" className={cn(panel, "flex min-w-0 flex-col gap-3 p-4")}>
      <div className="flex items-center justify-between gap-3">
        <h2 id="chat-title" className="text-base font-semibold">Chat</h2>
        <span className="text-xs text-muted-foreground">Changes structure, never numbers</span>
      </div>

      <div role="log" aria-live="polite" aria-label="Chat messages" className="max-h-64 min-h-16 space-y-2 overflow-y-auto">
        {messages.length === 0 && <p className="text-sm text-muted-foreground">Ask for a spring, a curve, or a new state.</p>}
        {messages.map((m) => (
          <p key={m.id} className={cn("rounded-lg px-3 py-2 text-sm", m.from === "you" ? "ml-8 bg-muted" : "mr-8 border border-border")}>
            <span className="sr-only">{m.from === "you" ? "You: " : "Agent: "}</span>{m.text}
          </p>
        ))}
      </div>

      <div className="flex flex-wrap gap-2">
        {SUGGESTIONS.map((s) => (
          <Button key={s} onClick={() => send(s)} className={cn(secondaryButton, focusRing, "px-3 text-xs")}>{s}</Button>
        ))}
      </div>

      <form onSubmit={onSubmit} className="space-y-2">
        {t.hasB && <Segmented legend="Apply to" value={target} options={TARGETS} onChange={setTarget} />}
        <div className="flex gap-2">
          <label htmlFor={inputId} className="sr-only">Message</label>
          <input
            id={inputId}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Make tap springy"
            autoComplete="off"
            className={cn("min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-card px-3 text-base text-foreground placeholder:text-muted-foreground sm:text-sm", focusRing)}
          />
          <Button type="submit" disabled={!draft.trim()} className={focusRing}>Send</Button>
        </div>
      </form>
    </section>
  );
}
