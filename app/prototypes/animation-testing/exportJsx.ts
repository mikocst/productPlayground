// Variant → Motion code, as a whole component or just the element (plus any hooks it needs).
// Prints liveProps(), the same props Live mode renders with. Reads only the spec; the stash is never exported.

import { liveProps, type Target } from "./liveProps";
import type { Transition, Variant } from "./types";

export const EXPORT_FORMATS = ["component", "element"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];
export const EXPORT_LABELS: Record<ExportFormat, string> = { component: "Component (.tsx)", element: "Element only" };
export const EXPORT_FILENAMES: Record<ExportFormat, string> = { component: "Animated.tsx", element: "animated-element.tsx" };

const num = (n: number) => String(Number(n.toFixed(3)));

function transitionLiteral(t: Transition): string {
  const parts = Object.entries(t).map(([k, v]) => `${k}: ${typeof v === "number" ? num(v) : JSON.stringify(v)}`);
  return `{ ${parts.join(", ")} }`;
}

function targetLiteral(target: Target): string {
  const parts = Object.entries(target).map(([k, v]) => {
    if (typeof v === "number") return `${k}: ${num(v)}`;
    return v ? `${k}: ${transitionLiteral(v)}` : "";
  });
  return `{ ${parts.filter(Boolean).join(", ")} }`;
}

type Parts = { imports: string[]; notes: string[]; hooks: string[]; element: string[] };

function build(variant: Variant): Parts {
  const live = liveProps(variant);
  const props: string[] = [];
  for (const prop of ["initial", "animate", "exit", "whileHover", "whileTap"] as const) {
    const target = live[prop];
    if (target) props.push(`${prop}={${targetLiteral(target)}}`);
  }

  const hooks: string[] = [];
  const { scroll } = live;
  if (scroll) {
    hooks.push("const ref = useRef<HTMLDivElement>(null);");
    hooks.push(`const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });`);
    for (const k of scroll.keys) hooks.push(`const ${k} = useTransform(scrollYProgress, [0, 1], [${num(scroll.from[k])}, ${num(scroll.to[k])}]);`);
    props.unshift(`style={{ ${scroll.keys.join(", ")} }}`);
    props.unshift("ref={ref}");
  }

  const element = props.length === 0
    ? ["<motion.div>{children}</motion.div>"]
    : ["<motion.div", ...props.map((p) => `  ${p}`), ">", "  {children}", "</motion.div>"];

  const imports = [`import { ${scroll ? "motion, useScroll, useTransform" : "motion"} } from "motion/react";`];
  imports.push(scroll ? `import { useRef, type ReactNode } from "react";` : `import type { ReactNode } from "react";`);
  const notes = live.exit ? ["// Render inside <AnimatePresence> so the exit animation runs."] : [];
  return { imports, notes, hooks, element };
}

const indent = (lines: string[], by: string) => lines.map((l) => by + l);

export function exportCode(variant: Variant, format: ExportFormat): string {
  const { imports, notes, hooks, element } = build(variant);
  if (format === "element") return [...notes, ...hooks, ...(hooks.length ? [""] : []), ...element].join("\n");
  return [
    ...imports,
    "",
    ...notes,
    "export function Animated({ children }: { children: ReactNode }) {",
    ...indent(hooks, "  "),
    "  return (",
    ...indent(element, "    "),
    "  );",
    "}",
  ].join("\n");
}

export function exportJsx(variant: Variant): string {
  return exportCode(variant, "component");
}
