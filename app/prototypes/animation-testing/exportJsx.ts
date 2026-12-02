// Variant → a ready-to-paste Motion component. Reads only the spec; the stash is never exported.

import { endpoints, changedKeys, type Pose } from "./pose";
import type { StateName, Transition, ValueKey, Variant } from "./types";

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

export function exportJsx(variant: Variant): string {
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

  const scrollKeys = keysOf("scroll");
  const scroll = spec.scroll && scrollKeys.length ? spec.scroll : null;
  const imports = scroll ? "motion, useScroll, useTransform" : "motion";
  const lines: string[] = [`import { ${imports} } from "motion/react";`];
  if (scroll) lines.push(`import { useRef, type ReactNode } from "react";`);
  else lines.push(`import type { ReactNode } from "react";`);
  lines.push("");
  if (spec.exit && keysOf("exit").length) lines.push("// Render inside <AnimatePresence> so the exit animation runs.");
  lines.push("export function Animated({ children }: { children: ReactNode }) {");

  if (scroll) {
    const { from, to } = endpoints("scroll", scroll.values);
    lines.push("  const ref = useRef<HTMLDivElement>(null);");
    lines.push(`  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end end"] });`);
    for (const k of scrollKeys) lines.push(`  const ${k} = useTransform(scrollYProgress, [0, 1], [${num(from[k])}, ${num(to[k])}]);`);
    props.unshift(`style={{ ${scrollKeys.join(", ")} }}`);
    props.unshift("ref={ref}");
  }

  lines.push("  return (");
  if (props.length === 0) {
    lines.push("    <motion.div>{children}</motion.div>");
  } else {
    lines.push("    <motion.div");
    for (const p of props) lines.push(`      ${p}`);
    lines.push("    >");
    lines.push("      {children}");
    lines.push("    </motion.div>");
  }
  lines.push("  );");
  lines.push("}");
  return lines.join("\n");
}
