// Messages between the page and the sandbox frame. The frame has an opaque origin (sandbox="allow-scripts" only), so
// both sides check the sender's window rather than its origin, and every message carries FRAME_TAG.

import type { PlayMode } from "../usePlayback";
import type { PlayToken } from "../PreviewSubject";
import type { StateName, Variant } from "../types";

export const FRAME_TAG = "animation-testing:frame:v1";

/** Served from public/. Built by scripts/build-animation-frame.ts; the check script fails if it's stale. */
export const FRAME_RUNTIME_URL = "/runtime/motion-frame.js";

export type FrameSource =
  | { kind: "html"; html: string; css: string }
  | { kind: "react"; code: string; css: string; props: Record<string, unknown> };

export type FrameView = {
  variant: Variant;
  state: StateName;
  token: PlayToken;
  speed: number;
  scrub: number;
  mode: PlayMode;
  shown: boolean;
};

export type ToFrame =
  | { tag: typeof FRAME_TAG; type: "source"; source: FrameSource }
  | { tag: typeof FRAME_TAG; type: "view"; view: FrameView };

export type FromFrame =
  | { tag: typeof FRAME_TAG; type: "ready" }
  | { tag: typeof FRAME_TAG; type: "rendered" }
  | { tag: typeof FRAME_TAG; type: "error"; message: string };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function isFromFrame(data: unknown): data is FromFrame {
  if (!isRecord(data) || data.tag !== FRAME_TAG) return false;
  if (data.type === "ready" || data.type === "rendered") return true;
  return data.type === "error" && typeof data.message === "string";
}

export function isToFrame(data: unknown): data is ToFrame {
  if (!isRecord(data) || data.tag !== FRAME_TAG) return false;
  return (data.type === "source" && isRecord(data.source)) || (data.type === "view" && isRecord(data.view));
}

/**
 * The frame document. The CSP allows inline scripts and eval (to run the compiled component) and https styles,
 * fonts and images, but no network requests from script (connect-src falls back to 'none').
 */
export function frameDocument(runtime: string, dark: boolean): string {
  const csp = "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; style-src 'unsafe-inline' https:; img-src data: blob: https:; font-src data: https:; media-src data: blob: https:";
  const safeRuntime = runtime.replace(/<\/script/gi, "<\\/script");
  return `<!doctype html><html><head><meta charset="utf-8"><meta name="color-scheme" content="${dark ? "dark" : "light"}">`
    + `<meta http-equiv="Content-Security-Policy" content="${csp}">`
    + `<style>html,body{margin:0;height:100%;background:transparent;overflow:hidden}</style></head>`
    + `<body><div id="root"></div><script>${safeRuntime}</script></body></html>`;
}
