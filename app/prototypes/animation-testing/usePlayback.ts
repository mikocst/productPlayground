"use client";

// Playback state shared by both stage cells: a play token (bumped to replay), speed, and the scrub position
// for Hover and Scroll as a MotionValue so scrubbing never re-renders the cards.

import { useMotionValue, type MotionValue } from "motion/react";
import { useCallback, useState } from "react";
import { DEFAULT_SPEED, type Speed } from "./config";
import type { StateName } from "./types";

export type PlayToken = { state: StateName; n: number };

export type Playback = {
  token: PlayToken;
  play: (state: StateName) => void;
  speed: Speed;
  setSpeed: (speed: Speed) => void;
  scrub: number;
  setScrub: (progress: number) => void;
  progress: MotionValue<number>;
};

export function usePlayback(): Playback {
  const [token, setToken] = useState<PlayToken>({ state: "enter", n: 0 });
  const [speed, setSpeed] = useState<Speed>(DEFAULT_SPEED);
  const [scrub, setScrubState] = useState(0);
  const progress = useMotionValue(0);

  const play = useCallback((state: StateName) => setToken((t) => ({ state, n: t.n + 1 })), []);
  const setScrub = useCallback((p: number) => {
    setScrubState(p);
    progress.set(p);
  }, [progress]);

  return { token, play, speed, setSpeed, scrub, setScrub, progress };
}
