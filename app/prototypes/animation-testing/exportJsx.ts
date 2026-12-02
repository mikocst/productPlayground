// Variant → Motion code, as a whole component or just the element (plus any hooks it needs).
// Reads only the spec; the stash is never exported.

import { changedKeys, endpoints, type Pose } from "./pose";
import type { StateName, Transition, ValueKey, Variant } from "./types";

export const EXPORT_FORMATS = ["component", "element"] as const;
export type ExportFormat = (typeof EXPORT_FORMATS)[number];
export const EXPORT_LABELS: Record<ExportFormat, string> = { component: "Component (.tsx)", element: "Element only" };
export const EXPORT_FILENAMES: Record<ExportFormat, string> = { component: "Animated.tsx", element: "animated-element.tsx" };

const num = (n: number) => String(Number(n.toFixed(3)));

function transitionLiteral(t: Transition): string {
  const parts = Object.entries(t).map(([k, v]) => `${k}: ${typeof v === "number" ? num(v) : JSON.stringify(v)}`);
  return `{ ${parts.join(", ")} }`;
}

function poseLiteral(pose: Pose, keys: readonly ValueKey[], transition?: Transition): string {
  const parts = keys.map((k) => `${k}: ${num(pose[k])}`);
  if (transition) parts.push(`transition: ${transitionLiteral(transition)}`);
  return `{ ${parts.join(", ")} }`;
}

type Parts = { imports: string[]; notes: string[]; hooks: string[]; element: string[] };

function build(variant: Variant): Parts {
  const { spec } = variant;
  const props: string[] = [];
  const keysOf = (state: StateName) => {
    const s = spec[state];
    return s ? changedKeys(state, s.values) : [];
  };

  const enterKeys = keysOf("enter");
  if (spec.enter && enterKeys.length) {
    const { from, to } = endpoints("enter", spec.enter.values);
    props.push(`initial={${poseLiteral(from, enterKeys)}}`);
    props.push(`animate={${poseLiteral(to, enterKeys, spec.enter.transition)}}`);
  }
  const gestures: [StateName, string][] = [["exit", "exit"], ["hover", "whileHover"], ["tap", "whileTap"]];
  for (const [state, prop] of gestures) {
    const s = spec[state];
    const keys = keysOf(state);
    if (s && keys.length) props.push(`${prop}={${poseLiteral(endpoints(state, s.values).to, keys, s.transition)}}`);
  }

  const hooks: string[] = [];
  const scrollKeys = keysOf("scroll");
  const scroll = spec.scroll && scrollKeys.length ? spec.scroll : null;
  if (scroll) {
    const { from, to } = endpoints("scroll", scroll.values);
    hooks.push("const ref = useRef<HTMLDivElement>(null);");
    hooks.push(`const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });`);
    for (const k of scrollKeys) hooks.push(`const ${k} = useTransform(scrollYProgress, [0, 1], [${num(from[k])}, ${num(to[k])}]);`);
    props.unshift(`style={{ ${scrollKeys.join(", ")} }}`);
    props.unshift("ref={ref}");
  }

  const element = props.length === 0
    ? ["<motion.div>{children}</motion.div>"]
    : ["<motion.div", ...props.map((p) => `  ${p}`), ">", "  {children}", "</motion.div>"];

  const imports = [`import { ${scroll ? "motion, useScroll, useTransform" : "motion"} } from "motion/react";`];
  imports.push(scroll ? `import { useRef, type ReactNode } from "react";` : `import type { ReactNode } from "react";`);
  const notes = spec.exit && keysOf("exit").length ? ["// Render inside <AnimatePresence> so the exit animation runs."] : [];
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
