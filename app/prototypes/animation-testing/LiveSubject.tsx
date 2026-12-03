"use client";

// Live mode: the subject rendered with real Motion props from liveProps(), the same ones the export prints. Hover and
// press it for real; `shown` mounts and unmounts it through AnimatePresence for Enter and Exit; with a Scroll state,
// the area becomes a scroll container and the subject is scroll-linked within it.
// Inline layout styles only (no colors): this also runs inside the sandbox frame, which doesn't have the page's classes.

import { AnimatePresence, motion, useScroll, useTransform, type MotionValue } from "motion/react";
import { useMemo, useRef, type ReactNode } from "react";
import { REST } from "./config";
import { liveProps } from "./liveProps";
import type { ValueKey, Variant } from "./types";

const MotionDiv = motion.create("div");

type Props = { variant: Variant; speed: number; shown: boolean; children: ReactNode };

export function LiveSubject({ variant, speed, shown, children }: Props) {
  const props = useMemo(() => liveProps(variant, speed), [variant, speed]);
  const scroller = useRef<HTMLDivElement>(null);
  const target = useRef<HTMLDivElement>(null);
  // Refs only when the scroll container is rendered; Motion throws on a container ref that never attaches.
  const { scrollYProgress } = useScroll(props.scroll ? { container: scroller, target, offset: ["start end", "end end"] } : {});
  const from = props.scroll?.from ?? REST;
  const to = props.scroll?.to ?? REST;
  const opacity = useTransform(scrollYProgress, [0, 1], [from.opacity, to.opacity]);
  const x = useTransform(scrollYProgress, [0, 1], [from.x, to.x]);
  const y = useTransform(scrollYProgress, [0, 1], [from.y, to.y]);
  const scale = useTransform(scrollYProgress, [0, 1], [from.scale, to.scale]);
  const rotate = useTransform(scrollYProgress, [0, 1], [from.rotate, to.rotate]);
  const linked: Record<ValueKey, MotionValue<number>> = { opacity, x, y, scale, rotate };
  const scrollStyle = props.scroll ? Object.fromEntries(props.scroll.keys.map((k) => [k, linked[k]])) : {};

  const subject = (
    <AnimatePresence>
      {shown && (
        <MotionDiv
          key="subject"
          ref={target}
          initial={props.initial}
          animate={props.animate}
          exit={props.exit}
          whileHover={props.whileHover}
          whileTap={props.whileTap}
          style={{ ...scrollStyle, display: "inline-block", maxWidth: "100%", cursor: "pointer" }}
        >
          {children}
        </MotionDiv>
      )}
    </AnimatePresence>
  );

  if (!props.scroll) return subject;
  // Spacers above and below: the subject scrolls in from the bottom edge, as it would on a page.
  return (
    <div ref={scroller} style={{ position: "absolute", inset: 0, overflowY: "auto", overscrollBehavior: "contain" }}>
      <div style={{ height: "100%" }} />
      <div style={{ display: "flex", justifyContent: "center" }}>{subject}</div>
      <div style={{ height: "100%" }} />
    </div>
  );
}
