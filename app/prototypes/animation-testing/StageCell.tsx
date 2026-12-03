"use client";

// One variant on the stage. The subject depends on the source:
//   sample, Storybook → rendered here, inside PreviewSubject (Play/Scrub) or LiveSubject (real Motion props)
//   HTML, React       → rendered inside the sandbox frame, which uses the same subjects
// In compare mode the label chip selects the variant to edit (the cell itself holds interactive content in Live).

import { useMemo, useRef } from "react";
import { cn } from "@/lib/utils";
import { EASE_LABELS, SCRUBBED, STATE_LABELS } from "./config";
import { FrameView } from "./FrameView";
import type { FrameSource, FrameView as View } from "./frame/protocol";
import { LiveSubject } from "./LiveSubject";
import { NotificationCard } from "./NotificationCard";
import { PreviewSubject } from "./PreviewSubject";
import { parseProps, type ComponentSource } from "./source";
import { StorybookEmbed } from "./StorybookEmbed";
import { focusRing } from "./styles";
import { easeChoice } from "./transition";
import type { StateName, Transition, Variant, VariantId } from "./types";
import { useElementSize } from "./useElementSize";
import type { Playback } from "./usePlayback";

type Props = {
  id: VariantId;
  variant: Variant;
  state: StateName;
  source: ComponentSource;
  playback: Playback;
  compare: boolean;
  selected: boolean;
  onSelect: () => void;
};

/** Room the label chip and padding take inside a cell, for fitting a Storybook story. */
const CELL_INSET = { x: 24, y: 48 };

export function StageCell({ id, variant, state, source, playback, compare, selected, onSelect }: Props) {
  const box = useRef<HTMLDivElement>(null);
  const size = useElementSize(box);
  const { mode, token, speed, scrub, shown, progress } = playback;
  const live = mode === "live";

  const frameSource = useMemo<FrameSource | null>(() => {
    if (source.kind === "html") return source;
    if (source.kind !== "react") return null;
    const parsed = parseProps(source.props);
    return { kind: "react", code: source.code, css: source.css, props: "props" in parsed ? parsed.props : {} };
  }, [source]);
  const view = useMemo<View>(() => ({ variant, state, token, speed, scrub, mode, shown }), [variant, state, token, speed, scrub, mode, shown]);

  let content;
  if (frameSource) {
    content = <FrameView source={frameSource} view={view} />;
  } else {
    const fit = size.width ? Math.min((size.width - CELL_INSET.x) / (source.kind === "storybook" ? source.width : 1), (size.height - CELL_INSET.y) / (source.kind === "storybook" ? source.height : 1)) : 1;
    const subject = source.kind === "storybook"
      ? <StorybookEmbed url={source.url} width={source.width} height={source.height} fit={fit} />
      : <NotificationCard />;
    content = live
      ? <LiveSubject variant={variant} speed={speed} shown={shown}>{subject}</LiveSubject>
      : <PreviewSubject variant={variant} state={state} token={token} speed={speed} progress={progress}>{subject}</PreviewSubject>;
  }

  const stateSpec = variant.spec[state];
  const summary = live ? "Live" : stateSpec ? summarize(stateSpec.transition, state) : `No ${STATE_LABELS[state].toLowerCase()}`;
  const label = `${compare ? `${id} · ` : ""}${summary}`;

  return (
    <div
      ref={box}
      className={cn(
        "relative flex h-36 w-full items-center justify-center overflow-hidden rounded-xl border bg-background px-3 pt-5 sm:h-44 lg:h-[min(18rem,30dvh)]",
        compare && selected ? "border-primary ring-2 ring-primary" : "border-border",
      )}
    >
      {compare ? (
        <button
          type="button"
          aria-pressed={selected}
          aria-label={`Variant ${id}, ${summary}${selected ? ", editing" : ", select to edit"}`}
          onClick={onSelect}
          className={cn("absolute left-1 top-0 z-10 flex min-h-11 items-center rounded-md px-2 text-xs! font-medium transition-colors duration-150 ease-out lg:min-h-8", focusRing, selected ? "text-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {label}
        </button>
      ) : (
        <span className="pointer-events-none absolute left-3 top-2 z-10 text-xs font-medium text-muted-foreground">{label}</span>
      )}
      {content}
    </div>
  );
}

function summarize(t: Transition, state: StateName): string {
  const ease = EASE_LABELS[easeChoice(t)];
  if (SCRUBBED[state]) return `${STATE_LABELS[state]} · scrub`;
  if (t.type === "tween") return `${ease} · ${t.duration}s`;
  return "visualDuration" in t ? `${ease} · ${t.visualDuration}s` : `${ease} · physics`;
}
