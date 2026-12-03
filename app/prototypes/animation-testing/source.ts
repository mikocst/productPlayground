// What's being animated: the built-in sample, pasted HTML + CSS, pasted React, or a Storybook story. Pure; no React.
// Pasted code never runs in this page: HTML and React render in a sandboxed iframe (see frame/), and a Storybook
// story is its own cross-origin page.

export type ComponentSource =
  | { kind: "sample" }
  | { kind: "html"; html: string; css: string }
  | { kind: "react"; code: string; css: string; props: string }
  | { kind: "storybook"; url: string; width: number; height: number };

export type SourceKind = ComponentSource["kind"];
export const SOURCE_KINDS: readonly SourceKind[] = ["sample", "html", "react", "storybook"];
export const SOURCE_LABELS: Record<SourceKind, string> = { sample: "Sample", html: "HTML & CSS", react: "React", storybook: "Storybook" };

/** Per text field. Big enough for a component, small enough for localStorage. */
export const MAX_SOURCE_CHARS = 60_000;
export const STORY_SIZE = { min: 40, max: 1600 };

export const SAMPLE_SOURCE: ComponentSource = { kind: "sample" };

export const HTML_STARTER = `<button class="rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm">
  Save changes
</button>`;

export const REACT_STARTER = `import { useState } from "react";

export default function Toggle({ label = "Notifications" }) {
  const [on, setOn] = useState(true);
  return (
    <button
      onClick={() => setOn(!on)}
      className="flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-4 py-3 text-sm text-zinc-900 shadow-sm"
    >
      <span className={"h-5 w-9 rounded-full p-0.5 " + (on ? "bg-indigo-600" : "bg-zinc-300")}>
        <span className={"block h-4 w-4 rounded-full bg-white transition-transform " + (on ? "translate-x-4" : "")} />
      </span>
      {label}
    </button>
  );
}`;

export function describeSource(source: ComponentSource): string {
  switch (source.kind) {
    case "sample": return "Sample notification";
    case "html": return "Your HTML & CSS";
    case "react": return "Your React component";
    case "storybook": {
      try {
        return `Storybook · ${new URL(source.url).host}`;
      } catch {
        return "Storybook story";
      }
    }
  }
}

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Turns a Storybook link into the story's own iframe page. Accepts the manager URL (`…/?path=/story/button--primary`)
 * or an `iframe.html?id=…` URL. Requires https, except a local Storybook on localhost, and refuses this app's own
 * origin (an embedded same-origin page with scripts could reach back into the app).
 */
export function storyFrameUrl(input: string, ownOrigin: string): { url: string } | { error: string } {
  let url: URL;
  try {
    url = new URL(input.trim());
  } catch {
    return { error: "That isn't a valid link." };
  }
  const local = LOCAL_HOSTS.has(url.hostname);
  if (url.protocol !== "https:" && !(local && url.protocol === "http:")) return { error: "Use an https link (http is fine for a local Storybook on localhost)." };
  if (url.origin === ownOrigin) return { error: "Links to this app can't be embedded." };

  if (url.pathname.endsWith("/iframe.html")) {
    const id = url.searchParams.get("id");
    if (!id) return { error: "That iframe link has no story id." };
    return { url: `${url.origin}${url.pathname}?id=${encodeURIComponent(id)}&viewMode=story` };
  }
  const match = /^\/story\/([^/?#]+)/.exec(url.searchParams.get("path") ?? "");
  if (!match) return { error: "Paste a link to a single story (it contains ?path=/story/…)." };
  const base = url.pathname.endsWith("/") ? url.pathname : url.pathname.replace(/[^/]*$/, "");
  return { url: `${url.origin}${base}iframe.html?id=${encodeURIComponent(match[1])}&viewMode=story` };
}

/** Props for a pasted React component: a JSON object, or empty for none. */
export function parseProps(text: string): { props: Record<string, unknown> } | { error: string } {
  if (!text.trim()) return { props: {} };
  try {
    const value: unknown = JSON.parse(text);
    if (typeof value === "object" && value !== null && !Array.isArray(value)) return { props: Object.fromEntries(Object.entries(value)) };
    return { error: "Props must be a JSON object, like {\"label\": \"Hi\"}." };
  } catch {
    return { error: "Props aren't valid JSON." };
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const text = (value: unknown) => (typeof value === "string" && value.length <= MAX_SOURCE_CHARS ? value : null);
const size = (value: unknown) => (typeof value === "number" && Number.isFinite(value) ? Math.round(Math.min(STORY_SIZE.max, Math.max(STORY_SIZE.min, value))) : null);

/** Type-guarded parse for storage. A Storybook URL is re-validated, so a stored link can't bypass the rules. */
export function parseSource(raw: unknown, ownOrigin: string): ComponentSource | null {
  if (!isRecord(raw)) return null;
  if (raw.kind === "sample") return SAMPLE_SOURCE;
  if (raw.kind === "html") {
    const html = text(raw.html), css = text(raw.css);
    return html !== null && css !== null ? { kind: "html", html, css } : null;
  }
  if (raw.kind === "react") {
    const code = text(raw.code), css = text(raw.css), props = text(raw.props);
    return code !== null && css !== null && props !== null ? { kind: "react", code, css, props } : null;
  }
  if (raw.kind === "storybook" && typeof raw.url === "string") {
    const checked = storyFrameUrl(raw.url, ownOrigin);
    const width = size(raw.width), height = size(raw.height);
    return "url" in checked && width !== null && height !== null ? { kind: "storybook", url: checked.url, width, height } : null;
  }
  return null;
}
