// The sandbox frame's entry point (bundled to public/runtime/motion-frame.js; never imported by the page).
// It receives a source and a view from the page, renders the user's component inside the same Preview/Live subjects
// the page uses, and reports "rendered" or a readable error back. Inline layout styles only: no page classes here.

import { useMotionValue } from "motion/react";
import { Component, useEffect, useState, type ReactNode } from "react";
import { createRoot } from "react-dom/client";
import { LiveSubject } from "../LiveSubject";
import { PreviewSubject } from "../PreviewSubject";
import { buildCss, compileComponent, type AnyComponent } from "./compile";
import { FRAME_TAG, isToFrame, type FromFrame, type FrameView } from "./protocol";

type Content = { kind: "html"; html: string } | { kind: "react"; Comp: AnyComponent; props: Record<string, unknown> };

type Outgoing = FromFrame extends infer M ? (M extends { tag: string } ? Omit<M, "tag"> : never) : never;

function post(message: Outgoing) {
  // The parent's origin can't be named from an opaque-origin frame; the payload is the user's own content.
  window.parent.postMessage({ tag: FRAME_TAG, ...message }, "*");
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error)).slice(0, 400);

class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error) {
    post({ type: "error", message: errorText(error) });
  }
  render() {
    return this.state.failed ? null : this.props.children;
  }
}

function Host() {
  const [content, setContent] = useState<Content | null>(null);
  const [css, setCss] = useState("");
  const [view, setView] = useState<FrameView | null>(null);
  const [version, setVersion] = useState(0);
  const progress = useMotionValue(0);

  useEffect(() => {
    const onMessage = async (event: MessageEvent) => {
      if (event.source !== window.parent || !isToFrame(event.data)) return;
      const message = event.data;
      if (message.type === "view") {
        setView(message.view);
        progress.set(message.view.scrub);
        return;
      }
      const { source } = message;
      try {
        const next: Content = source.kind === "html"
          ? { kind: "html", html: source.html }
          : { kind: "react", Comp: compileComponent(source.code), props: source.props };
        const built = await buildCss(source.css, source.kind === "html" ? source.html : source.code);
        setCss(built);
        setContent(next);
        setVersion((v) => v + 1);
        post({ type: "rendered" });
      } catch (error) {
        setContent(null);
        post({ type: "error", message: errorText(error) });
      }
    };
    window.addEventListener("message", onMessage);
    post({ type: "ready" });
    return () => window.removeEventListener("message", onMessage);
  }, [progress]);

  if (!view || !content) return null;
  const inner = content.kind === "html"
    ? <div dangerouslySetInnerHTML={{ __html: content.html }} />
    : <content.Comp {...content.props} />;
  const body = <Boundary key={version}>{inner}</Boundary>;

  return (
    <>
      <style>{css}</style>
      <div style={{ position: "fixed", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: 12, boxSizing: "border-box" }}>
        {view.mode === "live"
          ? <LiveSubject variant={view.variant} speed={view.speed} shown={view.shown}>{body}</LiveSubject>
          : <PreviewSubject variant={view.variant} state={view.state} token={view.token} speed={view.speed} progress={progress}>{body}</PreviewSubject>}
      </div>
    </>
  );
}

const root = document.getElementById("root");
if (root) createRoot(root).render(<Host />);
