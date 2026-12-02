"use client";

// Chat as a collapsible drawer under the canvas, like VS Code's panel: a header bar that's always there, and a body
// that fades in at 0.2s easeOut (instant under reduced motion); the layout change itself is immediate, as in VS Code. Messages persist while it's closed.
// Scripted for now (Phase 7a): replies change structure only.

import { ChevronUp } from "lucide-react";
import { AnimatePresence, motion } from "motion/react";
import { useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { respond, SUGGESTIONS } from "./chat/scripted";
import { Segmented } from "./Segmented";
import { dense, focusRing, panelButton } from "./styles";
import type { ChatTarget } from "./types";
import type { AnimationTesting } from "./useAnimationTesting";

const MotionDiv = motion.create("div");

type Message = { id: number; from: "you" | "agent"; text: string };

const TARGETS: { value: ChatTarget; label: string }[] = [
  { value: "A", label: "A" },
  { value: "B", label: "B" },
  { value: "both", label: "Both" },
];

export function ChatDrawer({ t, className }: { t: AnimationTesting; className?: string }) {
  const bodyId = useId();
  const inputId = useId();
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState("");
  const [target, setTarget] = useState<ChatTarget>("both");
  const nextId = useRef(1);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const open = t.chatOpen;

  const send = (text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const result = respond(trimmed, { activeState: t.session.activeState, target, hasB: t.hasB });
    t.apply(result.actions);
    const you: Message = { id: nextId.current++, from: "you", text: trimmed };
    const agent: Message = { id: nextId.current++, from: "agent", text: result.reply };
    setMessages((m) => [...m, you, agent].slice(-30));
    setDraft("");
  };
  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    send(draft);
  };
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key !== "Escape") return;
    t.setChatOpen(false);
    toggleRef.current?.focus();
  };

  return (
    // Below lg an open drawer takes the panel's space (the panel hides), like a bottom sheet; from lg it has a fixed height.
    <section aria-label="Chat" onKeyDown={onKeyDown} className={cn("border-t border-border bg-card", open && "max-lg:flex max-lg:min-h-0 max-lg:flex-1 max-lg:flex-col", className)}>
      <button
        ref={toggleRef}
        type="button"
        aria-expanded={open}
        aria-controls={bodyId}
        onClick={() => t.setChatOpen(!open)}
        className={cn("flex min-h-11 w-full cursor-pointer items-center gap-2 px-4 text-left transition-colors duration-150 ease-out hover:bg-muted lg:min-h-9", focusRing)}
      >
        <span className="text-xs font-semibold uppercase tracking-wide">Chat</span>
        <span className="truncate text-xs text-muted-foreground">
          {messages.length ? `${messages.length / 2} request${messages.length === 2 ? "" : "s"}` : "Changes structure, never numbers"}
        </span>
        <ChevronUp aria-hidden className={cn("ml-auto h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150 ease-out", open && "rotate-180")} />
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <MotionDiv
            id={bodyId}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={t.reduced ? { duration: 0 } : { duration: 0.2, ease: "easeOut" }}
            className="flex min-h-0 flex-col max-lg:flex-1"
          >
            <div className="flex min-h-0 flex-col gap-2 px-4 pb-3 max-lg:flex-1 lg:h-[min(40dvh,16rem)]">
              <div role="log" aria-live="polite" aria-label="Chat messages" className="min-h-0 flex-1 space-y-2 overflow-y-auto">
                {messages.length === 0 && <p className="text-sm text-muted-foreground lg:text-xs">Ask for a spring, a curve, or a new state.</p>}
                {messages.map((m) => (
                  <p key={m.id} className={cn("rounded-lg px-3 py-2 text-sm lg:text-xs", m.from === "you" ? "ml-8 bg-muted" : "mr-8 border border-border")}>
                    <span className="sr-only">{m.from === "you" ? "You: " : "Agent: "}</span>{m.text}
                  </p>
                ))}
              </div>

              <div className="flex gap-2 overflow-x-auto">
                {SUGGESTIONS.map((s) => (
                  <Button key={s} onClick={() => send(s)} className={cn(panelButton, focusRing, "shrink-0 px-3 text-xs!")}>{s}</Button>
                ))}
              </div>

              <form onSubmit={onSubmit} className="flex flex-col gap-2 lg:flex-row lg:items-center">
                {t.hasB && <Segmented legend="Apply to" hideLegend value={target} options={TARGETS} onChange={setTarget} className="shrink-0" />}
                <div className="flex min-w-0 flex-1 items-center gap-2">
                <label htmlFor={inputId} className="sr-only">Message</label>
                <input
                  id={inputId}
                  autoFocus
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  placeholder="Make tap springy"
                  autoComplete="off"
                  className={cn("min-h-11 min-w-0 flex-1 rounded-lg border border-border bg-background px-3 text-base text-foreground placeholder:text-muted-foreground sm:text-sm! lg:min-h-8 lg:rounded-md lg:text-xs!", focusRing)}
                />
                <Button type="submit" disabled={!draft.trim()} className={cn(focusRing, dense)}>Send</Button>
                </div>
              </form>
            </div>
          </MotionDiv>
        )}
      </AnimatePresence>
    </section>
  );
}
