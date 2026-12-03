// Runs only inside the sandbox frame. Compiles pasted TSX/JSX with Sucrase and evaluates it against a fixed set of
// modules; builds Tailwind CSS for the classes the pasted code uses.

import * as React from "react";
import * as ReactDOM from "react-dom";
import * as JsxRuntime from "react/jsx-runtime";
import * as MotionReact from "motion/react";
import { transform } from "sucrase";
import { compile } from "tailwindcss";
import tailwindIndexCss from "virtual:tailwind-index-css";

export type AnyComponent = React.ComponentType<Record<string, unknown>>;

const MODULES: Record<string, unknown> = {
  react: React,
  "react/jsx-runtime": JsxRuntime,
  "react-dom": ReactDOM,
  "motion/react": MotionReact,
  "framer-motion": MotionReact,
};

function isComponent(value: unknown): value is AnyComponent {
  // A function component, or a memo/forwardRef/lazy object.
  return typeof value === "function" || (typeof value === "object" && value !== null && "$$typeof" in value);
}

/** Returns the module's default export (or its first component export). Throws a readable Error otherwise. */
export function compileComponent(code: string): AnyComponent {
  const out = transform(code, { transforms: ["typescript", "jsx", "imports"], jsxRuntime: "automatic", production: true, filePath: "Component.tsx" }).code;
  const cjsModule: { exports: Record<string, unknown> } = { exports: {} };
  const require = (id: string) => {
    if (id in MODULES) return MODULES[id];
    throw new Error(`"${id}" isn't available here. You can import react and motion/react.`);
  };
  new Function("require", "module", "exports", out)(require, cjsModule, cjsModule.exports);
  const exported = cjsModule.exports.default ?? Object.values(cjsModule.exports).find(isComponent);
  if (!isComponent(exported)) throw new Error("Export a component, like: export default function Card() { … }");
  return exported;
}

const REMOTE_IMPORT = /@import\s+(?:url\()?\s*["']?(https?:[^"')\s;]+)["']?\s*\)?[^;]*;/g;
const TAILWIND_IMPORT = /@import\s+["']tailwindcss["'][^;]*;/g;

/**
 * Tailwind (preflight, theme, and utilities for every token in `source` that's a valid class) plus the user's CSS.
 * Remote @imports (e.g. web fonts) are hoisted to the top; other imports can't be resolved here.
 */
export async function buildCss(css: string, source: string): Promise<string> {
  const remote = css.match(REMOTE_IMPORT) ?? [];
  const local = css.replace(REMOTE_IMPORT, "").replace(TAILWIND_IMPORT, "");
  const compiler = await compile(`@import "tailwindcss";\n${local}`, {
    base: "/",
    loadStylesheet: async (id, base) => {
      if (id === "tailwindcss") return { path: "tailwindcss", base, content: tailwindIndexCss };
      throw new Error(`Can't load "${id}" in the sandbox. Paste that CSS inline instead.`);
    },
  });
  const candidates = [...new Set(source.split(/[\s"'`{}()<>=;,]+/).filter((t) => t.length > 0 && t.length < 120))];
  return `${remote.join("\n")}\n${compiler.build(candidates)}`;
}
