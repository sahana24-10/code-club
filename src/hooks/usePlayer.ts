import { useCallback, useEffect, useState } from "react";

/**
 * Step-by-step player used by Visual Lab.
 * Play advances automatically; Pause stops immediately; Next/Previous/Reset/goTo
 * jump around. Stepping manually always pauses playback.
 */
export function usePlayer(stepCount: number, intervalMs: number) {
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = stepCount - 1;

  useEffect(() => {
    if (!playing) return;
    if (index >= last) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(
      () => setIndex((i) => Math.min(i + 1, last)),
      intervalMs,
    );
    return () => window.clearTimeout(timer);
  }, [playing, index, last, intervalMs]);

  const play = useCallback(() => {
    if (index >= last) setIndex(0); // replay from the start
    setPlaying(true);
  }, [index, last]);
  const pause = useCallback(() => setPlaying(false), []);
  const next = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.min(i + 1, last));
  }, [last]);
  const prev = useCallback(() => {
    setPlaying(false);
    setIndex((i) => Math.max(i - 1, 0));
  }, []);
  const reset = useCallback(() => {
    setPlaying(false);
    setIndex(0);
  }, []);
  const goTo = useCallback(
    (target: number) => {
      setPlaying(false);
      setIndex(Math.max(0, Math.min(target, last)));
    },
    [last],
  );

  return {
    index,
    playing,
    atStart: index === 0,
    atEnd: index >= last,
    play,
    pause,
    next,
    prev,
    reset,
    goTo,
  };
}
