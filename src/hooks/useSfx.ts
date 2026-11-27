/**
 * useSfx – Lightweight sound effect hook.
 * Preloads audio on first call, then plays on demand.
 * Volume is kept low to feel subtle, not jarring.
 */

import { useCallback, useRef } from "react";

type SfxKey = "click" | "delete" | "save" | "toggle_on" | "toggle_off" | "success";

const SFX_PATHS: Record<SfxKey, string> = {
  click:      "/assets/sfx/click.mp3",
  delete:     "/assets/sfx/delete.mp3",
  save:       "/assets/sfx/save.mp3",
  toggle_on:  "/assets/sfx/toggle_on.mp3",
  toggle_off: "/assets/sfx/toggle_off.mp3",
  success:    "/assets/sfx/success.mp3",  // tìm thêm nếu cần
};

const VOLUMES: Record<SfxKey, number> = {
  click:      0.35,
  delete:     0.5,
  save:       0.4,
  toggle_on:  0.35,
  toggle_off: 0.35,
  success:    0.4,
};

export function useSfx() {
  const cache = useRef<Partial<Record<SfxKey, HTMLAudioElement>>>({});

  const play = useCallback((key: SfxKey) => {
    try {
      // Reuse preloaded instance if available
      if (!cache.current[key]) {
        const audio = new Audio(SFX_PATHS[key]);
        audio.volume = VOLUMES[key];
        audio.preload = "auto";
        cache.current[key] = audio;
      }

      const audio = cache.current[key]!;
      // Reset to start so rapid clicks replay immediately
      audio.currentTime = 0;
      audio.play().catch(() => {
        // Browser may block autoplay – silently ignore
      });
    } catch {
      // Never crash the UI over a sound effect
    }
  }, []);

  return { play };
}
