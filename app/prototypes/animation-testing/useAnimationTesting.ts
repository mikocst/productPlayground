"use client";

// Page state: the session reducer, storage after mount, playback, and the status line. The server render and the
// first client render both use the default session; the stored one loads after mount.

import { useReducedMotion } from "motion/react";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";
import { useHydrated } from "@/lib/hydration";
import { SCRUBBED } from "./config";
import { EXPORT_FILENAMES, exportCode, type ExportFormat } from "./exportJsx";
import { getAt } from "./paths";
import { initialSession, reducer, variantOf, type Action } from "./reducer";
import { loadSession, saveSession } from "./storage";
import type { ComponentSource } from "./source";
import type { ChatTarget, EaseChoice, ParamPath, StateName, VariantId } from "./types";
import { usePlayback } from "./usePlayback";

function freshSeed(): number {
  try {
    return crypto.getRandomValues(new Uint32Array(1))[0];
  } catch {
    return Math.floor(Math.random() * 2 ** 32);
  }
}

export type AnimationTesting = ReturnType<typeof useAnimationTesting>;

export function useAnimationTesting() {
  const [session, dispatch] = useReducer(reducer, undefined, initialSession);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const saveWarned = useRef(false);
  // Reduced motion is unknown on the server; read it only once hydrated so the first render matches.
  const hydrated = useHydrated();
  const prefersReduced = useReducedMotion() ?? false;
  const reduced = hydrated && prefersReduced;
  const playback = usePlayback();
  const { play, mode } = playback;

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const saved = loadSession();
      if (saved) dispatch({ type: "load", session: saved });
      setReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!ready || session.gesture) return;
    if (saveSession(session) || saveWarned.current) return;
    saveWarned.current = true;
    const timer = window.setTimeout(() => setMessage("Your browser blocked saving, so changes last for this visit only."), 0);
    return () => window.clearTimeout(timer);
  }, [ready, session]);

  /** Replays the active state after an edit, so you see the change. Preview only; never automatic under reduced motion. */
  const replay = useCallback(() => {
    if (mode === "preview" && !reduced && !SCRUBBED[session.activeState]) play(session.activeState);
  }, [mode, reduced, session.activeState, play]);

  const editing = variantOf(session, session.editTarget) ?? session.variants.A;

  // Window pointerup listeners are attached at pointerdown, before the gesture exists, so endGesture reads the
  // latest session from a ref rather than its closure.
  const latest = useRef(session);
  useEffect(() => { latest.current = session; }, [session]);

  const endGesture = useCallback(() => {
    const current = latest.current;
    const g = current.gesture;
    if (!g) return;
    const v = variantOf(current, g.target);
    const changed = v !== null && getAt(v.spec, g.path) !== g.start;
    dispatch({ type: "endGesture" });
    if (changed) replay();
  }, [replay]);

  const act = useCallback((action: Action) => dispatch(action), []);

  const [exportFormat, setExportFormat] = useState<ExportFormat>("component");
  const [chatOpen, setChatOpen] = useState(false);

  const copyExport = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(exportCode(editing, exportFormat));
      setMessage(`Copied variant ${session.editTarget}.`);
    } catch {
      setMessage("Couldn't copy. Your browser blocked clipboard access.");
    }
  }, [editing, exportFormat, session.editTarget]);

  const downloadExport = useCallback(() => {
    try {
      const url = URL.createObjectURL(new Blob([exportCode(editing, exportFormat)], { type: "text/plain" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = EXPORT_FILENAMES[exportFormat];
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
      setMessage(`Downloaded ${EXPORT_FILENAMES[exportFormat]}.`);
    } catch {
      setMessage("Couldn't download. Try Copy instead.");
    }
  }, [editing, exportFormat]);

  return {
    ready,
    session,
    editing,
    hasB: session.variants.B !== null,
    message,
    reduced,
    playback,
    apply: useCallback((actions: Action[]) => actions.forEach((a) => dispatch(a)), []),
    setEditTarget: useCallback((target: VariantId) => act({ type: "setEditTarget", target }), [act]),
    setActiveState: useCallback((state: StateName) => act({ type: "setActiveState", state }), [act]),
    beginGesture: useCallback((path: ParamPath) => act({ type: "beginGesture", path }), [act]),
    setValue: useCallback((path: ParamPath, value: number) => act({ type: "setValue", path, value }), [act]),
    endGesture,
    flip: useCallback((path: ParamPath) => { act({ type: "flip", path }); replay(); }, [act, replay]),
    setEase: useCallback((state: StateName, ease: EaseChoice) => { act({ type: "setEase", state, ease, target: session.editTarget }); replay(); }, [act, replay, session.editTarget]),
    setAdvanced: useCallback((state: StateName, advanced: boolean) => act({ type: "setAdvanced", state, advanced }), [act]),
    addState: useCallback((state: StateName, target: ChatTarget) => act({ type: "addState", state, target }), [act]),
    removeState: useCallback((state: StateName, target: ChatTarget) => act({ type: "removeState", state, target }), [act]),
    duplicate: useCallback(() => act({ type: "duplicate" }), [act]),
    keep: useCallback((id: VariantId) => act({ type: "keep", id }), [act]),
    setSource: useCallback((source: ComponentSource) => act({ type: "setSource", source }), [act]),
    reset: useCallback(() => { act({ type: "reset" }); setMessage(""); }, [act]),
    randomize: useCallback(() => { act({ type: "randomize", seed: freshSeed() }); replay(); }, [act, replay]),
    exportFormat,
    setExportFormat,
    copyExport,
    downloadExport,
    chatOpen,
    setChatOpen,
  };
}
