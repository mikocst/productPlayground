"use client";

// Hosts the sandbox frame for pasted HTML and React. The frame is a srcdoc iframe with sandbox="allow-scripts" only
// (an opaque origin: no access to this page, its cookies or storage) and a CSP that blocks network requests from
// script. The runtime is fetched once from public/ and inlined. Messages are accepted only from this cell's own frame.

import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useHydrated } from "@/lib/hydration";
import { FRAME_RUNTIME_URL, FRAME_TAG, frameDocument, isFromFrame, type FrameSource, type FrameView as View, type ToFrame } from "./frame/protocol";

let runtimeRequest: Promise<string> | null = null;

function loadRuntime(): Promise<string> {
  runtimeRequest ??= fetch(FRAME_RUNTIME_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`runtime ${response.status}`);
      return response.text();
    })
    .catch((error: unknown) => {
      runtimeRequest = null;
      throw error;
    });
  return runtimeRequest;
}

type Status = { kind: "rendering" } | { kind: "ok" } | { kind: "error"; message: string };
type Outgoing = ToFrame extends infer M ? (M extends { tag: string } ? Omit<M, "tag"> : never) : never;

export function FrameView({ source, view }: { source: FrameSource; view: View }) {
  const hydrated = useHydrated();
  const { resolvedTheme } = useTheme();
  const dark = !hydrated || resolvedTheme !== "light";
  const frameKey = dark ? "dark" : "light";
  const [runtime, setRuntime] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [readyKey, setReadyKey] = useState<string | null>(null);
  const [status, setStatus] = useState<Status>({ kind: "rendering" });
  const frameRef = useRef<HTMLIFrameElement>(null);
  const ready = readyKey === frameKey;

  useEffect(() => {
    let alive = true;
    loadRuntime().then((text) => { if (alive) setRuntime(text); }, () => { if (alive) setLoadFailed(true); });
    return () => { alive = false; };
  }, []);

  const doc = useMemo(() => (runtime ? frameDocument(runtime, dark) : null), [runtime, dark]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (!frameRef.current || event.source !== frameRef.current.contentWindow || !isFromFrame(event.data)) return;
      const message = event.data;
      if (message.type === "ready") setReadyKey(frameKey);
      else if (message.type === "rendered") setStatus({ kind: "ok" });
      else setStatus({ kind: "error", message: message.message });
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [frameKey]);

  // The frame has an opaque origin, so it can't be named as the target; the payload is the user's own content.
  const post = useCallback((message: Outgoing) => {
    frameRef.current?.contentWindow?.postMessage({ tag: FRAME_TAG, ...message }, "*");
  }, []);

  useEffect(() => { if (ready) post({ type: "source", source }); }, [ready, source, post]);
  useEffect(() => { if (ready) post({ type: "view", view }); }, [ready, view, post]);

  return (
    <div className="absolute inset-0">
      {doc && <iframe key={frameKey} ref={frameRef} title="Component preview" sandbox="allow-scripts" srcDoc={doc} className="h-full w-full border-0" />}
      {!loadFailed && (!doc || !ready || status.kind === "rendering") && (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">Loading component…</p>
      )}
      {loadFailed && (
        <p role="alert" className="absolute inset-0 flex items-center justify-center p-4 text-center text-xs text-muted-foreground">Couldn&apos;t load the sandbox. Reload to try again.</p>
      )}
      {status.kind === "error" && (
        <p role="alert" className="absolute inset-x-2 bottom-2 max-h-[60%] overflow-auto rounded-lg border border-border bg-card p-2 text-xs text-foreground">
          Couldn&apos;t render: {status.message}
        </p>
      )}
    </div>
  );
}
