"use client";

// Playback state shared by both stage cells: Preview or Live mode, a play token (bumped to replay), speed, the scrub
// position for Hover and Scroll (a MotionValue, so scrubbing never re-renders the cards), and Live's Show/Hide.

import { useMotionValue, type MotionValue } from "motion/react";
import { useCallback, useState } from "react";
import { DEFAULT_SPEED, type Speed } from "./config";
import type { PlayToken } from "./PreviewSubject";
import type { StateName } from "./types";

export type { PlayToken };
export type PlayMode = "preview" | "live";

export type Playback = {
  mode: PlayMode;
  setMode: (mode: PlayMode) => void;
  token: PlayToken;
  play: (state: StateName) => void;
  speed: Speed;
  setSpeed: (speed: Speed) => void;
  scrub: number;
  setScrub: (progress: number) => void;
  progress: MotionValue<number>;
  shown: boolean;
  setShown: (shown: boolean) => void;
};

export function usePlayback(): Playback {
  const [mode, setModeState] = useState<PlayMode>("preview");
  const [token, setToken] = useState<PlayToken>({ state: "enter", n: 0 });
  const [speed, setSpeed] = useState<Speed>(DEFAULT_SPEED);
  const [scrub, setScrubState] = useState(0);
  const [shown, setShown] = useState(true);
  const progress = useMotionValue(0);

  const play = useCallback((state: StateName) => setToken((t) => ({ state, n: t.n + 1 })), []);
  const setScrub = useCallback((p: number) => {
    setScrubState(p);
    progress.set(p);
  }, [progress]);
  const setMode = useCallback((next: PlayMode) => {
    setModeState(next);
    setShown(true);
  }, []);

  return { mode, setMode, token, play, speed, setSpeed, scrub, setScrub, progress, shown, setShown };
}
