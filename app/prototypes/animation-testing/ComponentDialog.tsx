"use client";

// Choose what to animate: the sample, pasted HTML & CSS, a pasted React component, or a Storybook story.
// A native <dialog> (focus trap, Esc, inert page). The form only renders while open, so each open starts from the
// current source. Pinned near the top rather than centered, so switching tabs grows and shrinks it downward and the
// tabs stay under the pointer.

import { motion, useReducedMotion } from "motion/react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import {
  HTML_STARTER, MAX_SOURCE_CHARS, parseProps, REACT_STARTER, SAMPLE_SOURCE, SOURCE_KINDS, SOURCE_LABELS, STORY_SIZE, storyFrameUrl,
  type ComponentSource, type SourceKind,
} from "./source";
import { dense, focusRing, panelButton } from "./styles";
import { useElementSize } from "./useElementSize";

const MotionDiv = motion.create("div");

const field = "w-full rounded-lg border border-border bg-background p-3 font-mono text-xs! leading-relaxed text-foreground";
const input = "min-h-11 w-full rounded-lg border border-border bg-background px-3 text-base! text-foreground sm:text-sm!";

type Props = { open: boolean; source: ComponentSource; onApply: (source: ComponentSource) => void; onClose: () => void };

export function ComponentDialog({ open, source, onApply, onClose }: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="component-dialog-title"
      onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}
      className="mx-auto mt-3 mb-auto max-h-[calc(100dvh-1.5rem)] w-[min(42rem,calc(100vw-1.5rem))] sm:mt-[10dvh] sm:max-h-[calc(90dvh-0.75rem)] rounded-xl border border-border bg-card p-0 text-foreground backdrop:bg-background/80"
    >
      {open && <ComponentForm source={source} onApply={(s) => { onApply(s); onClose(); }} onCancel={onClose} />}
    </dialog>
  );
}

function ComponentForm({ source, onApply, onCancel }: { source: ComponentSource; onApply: (s: ComponentSource) => void; onCancel: () => void }) {
  const reduced = useReducedMotion() ?? false;
  const ids = useId();
  const [kind, setKind] = useState<SourceKind>(source.kind);
  const [html, setHtml] = useState(source.kind === "html" ? source.html : HTML_STARTER);
  const [htmlCss, setHtmlCss] = useState(source.kind === "html" ? source.css : "");
  const [code, setCode] = useState(source.kind === "react" ? source.code : REACT_STARTER);
  const [reactCss, setReactCss] = useState(source.kind === "react" ? source.css : "");
  const [props, setProps] = useState(source.kind === "react" ? source.props : "");
  const [url, setUrl] = useState(source.kind === "storybook" ? source.url : "");
  const [width, setWidth] = useState(source.kind === "storybook" ? source.width : 320);
  const [height, setHeight] = useState(source.kind === "storybook" ? source.height : 120);
  const [error, setError] = useState("");
  // Each tab is a different height: the body follows the measured content instead of jumping.
  const content = useRef<HTMLDivElement>(null);
  const { height: bodyHeight } = useElementSize(content);

  const tooLong = (...texts: string[]) => texts.some((t) => t.length > MAX_SOURCE_CHARS);
  const apply = () => {
    if (kind === "sample") return onApply(SAMPLE_SOURCE);
    if (kind === "html") {
      if (!html.trim()) return setError("Paste some HTML.");
      if (tooLong(html, htmlCss)) return setError(`Each field holds up to ${MAX_SOURCE_CHARS.toLocaleString()} characters.`);
      return onApply({ kind: "html", html, css: htmlCss });
    }
    if (kind === "react") {
      if (!code.trim()) return setError("Paste a component.");
      if (tooLong(code, reactCss, props)) return setError(`Each field holds up to ${MAX_SOURCE_CHARS.toLocaleString()} characters.`);
      const parsed = parseProps(props);
      if ("error" in parsed) return setError(parsed.error);
      return onApply({ kind: "react", code, css: reactCss, props });
    }
    const checked = storyFrameUrl(url, window.location.origin);
    if ("error" in checked) return setError(checked.error);
    const clampSize = (n: number) => Math.round(Math.min(STORY_SIZE.max, Math.max(STORY_SIZE.min, Number.isFinite(n) ? n : STORY_SIZE.min)));
    return onApply({ kind: "storybook", url: checked.url, width: clampSize(width), height: clampSize(height) });
  };

  const tabs = SOURCE_KINDS.map((k) => ({
    id: k,
    title: SOURCE_LABELS[k],
    content: (
      <div className="space-y-3 pt-3">
        {k === "sample" && <Note>The built-in notification card.</Note>}
        {k === "html" && (
          <>
            <Field id={`${ids}-html`} label="HTML"><textarea id={`${ids}-html`} value={html} onChange={(e) => setHtml(e.target.value)} rows={8} spellCheck={false} wrap="off" className={cn(field, focusRing)} /></Field>
            <Field id={`${ids}-hcss`} label="CSS (optional)"><textarea id={`${ids}-hcss`} value={htmlCss} onChange={(e) => setHtmlCss(e.target.value)} rows={4} spellCheck={false} wrap="off" placeholder=".card { … }" className={cn(field, focusRing)} /></Field>
            <Note>Tailwind classes work. Scripts don&apos;t run. It renders in a sandbox, isolated from this page.</Note>
          </>
        )}
        {k === "react" && (
          <>
            <Field id={`${ids}-code`} label="Component (TSX or JSX)"><textarea id={`${ids}-code`} value={code} onChange={(e) => setCode(e.target.value)} rows={12} spellCheck={false} wrap="off" className={cn(field, focusRing)} /></Field>
            <Field id={`${ids}-props`} label="Props (JSON, optional)"><input id={`${ids}-props`} value={props} onChange={(e) => setProps(e.target.value)} spellCheck={false} placeholder='{"label": "Hello"}' className={cn(input, "font-mono", focusRing)} /></Field>
            <Field id={`${ids}-rcss`} label="CSS (optional)"><textarea id={`${ids}-rcss`} value={reactCss} onChange={(e) => setReactCss(e.target.value)} rows={3} spellCheck={false} wrap="off" className={cn(field, focusRing)} /></Field>
            <Note>Export a default component. You can import react and motion/react, and Tailwind classes work. It runs in a sandbox with no network access.</Note>
          </>
        )}
        {k === "storybook" && (
          <>
            <Field id={`${ids}-url`} label="Story link"><input id={`${ids}-url`} value={url} onChange={(e) => setUrl(e.target.value)} type="url" inputMode="url" spellCheck={false} placeholder="https://storybook.example.com/?path=/story/button--primary" className={cn(input, focusRing)} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field id={`${ids}-w`} label="Width (px)"><input id={`${ids}-w`} type="number" min={STORY_SIZE.min} max={STORY_SIZE.max} value={width} onChange={(e) => setWidth(Number(e.target.value))} className={cn(input, focusRing)} /></Field>
              <Field id={`${ids}-h`} label="Height (px)"><input id={`${ids}-h`} type="number" min={STORY_SIZE.min} max={STORY_SIZE.max} value={height} onChange={(e) => setHeight(Number(e.target.value))} className={cn(input, focusRing)} /></Field>
            </div>
            <Note>Paste a story link from your design system&apos;s Storybook (http works for a local one on localhost). Size it to the story&apos;s content. Hover and press drive the animation rather than the story. If it stays blank, the host blocks embedding.</Note>
          </>
        )}
      </div>
    ),
  }));

  return (
    <MotionDiv
      initial={reduced ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: "easeOut" }}
      className="flex max-h-[inherit] flex-col"
    >
      <div className="min-h-0 flex-1 overflow-y-auto">
        <MotionDiv
          initial={false}
          animate={{ height: bodyHeight || "auto" }}
          transition={reduced ? { duration: 0 } : { duration: 0.25, ease: "easeOut" }}
          className="overflow-hidden"
        >
          <div ref={content}>
            <div className="p-5">
              <h2 id="component-dialog-title" className="text-base font-semibold">Component</h2>
              <Tabs tabs={tabs} value={kind} onValueChange={(id) => { const next = SOURCE_KINDS.find((k) => k === id); if (next) { setKind(next); setError(""); } }} />
              <p role="alert" className="min-h-5 pt-2 text-sm text-foreground">{error}</p>
            </div>
          </div>
        </MotionDiv>
      </div>
      <div className="flex justify-end gap-2 border-t border-border px-5 py-3">
        <Button onClick={onCancel} className={cn(panelButton, focusRing)}>Cancel</Button>
        <Button onClick={apply} className={cn(focusRing, dense)}>Use component</Button>
      </div>
    </MotionDiv>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-xs font-medium text-muted-foreground">{label}</label>
      {children}
    </div>
  );
}

function Note({ children }: { children: ReactNode }) {
  return <p className="text-xs text-muted-foreground">{children}</p>;
}
