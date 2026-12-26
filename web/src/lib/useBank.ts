import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { Bank, BankOptions, View } from "./bank";
import { prefersStill } from "./motion";

interface Setup extends Pick<BankOptions, "onFrame"> {
  views: readonly View[];
}

/** Loads the 3D boxes once their canvas is near the screen. "off" means this browser cannot draw them. */
export function useBank(setup: () => Setup, paused: boolean) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const bank = useRef<Bank>(null);
  const [state, setState] = useState<"loading" | "live" | "off">("loading");
  const prepare = useEffectEvent(setup);

  useEffect(() => {
    const target = canvas.current;
    if (!target) return;
    let left = false;
    const fail = () => setState("off");
    async function open(on: HTMLCanvasElement) {
      const { Bank: Scene, loadLabelFonts } = await import("./bank");
      await loadLabelFonts();
      if (left) return;
      const { views, onFrame } = prepare();
      bank.current = new Scene(on, views, { still: prefersStill(), onFrame });
      setState("live");
    }
    const watcher = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        watcher.disconnect();
        open(target).catch(fail);
      },
      { rootMargin: "1200px" },
    );
    watcher.observe(target);
    target.addEventListener("webglcontextlost", fail);
    return () => {
      left = true;
      watcher.disconnect();
      target.removeEventListener("webglcontextlost", fail);
      bank.current?.dispose();
      bank.current = null;
    };
  }, []);

  useEffect(() => {
    if (state === "live") bank.current?.pause(paused || prefersStill());
  }, [paused, state]);

  return { canvas, bank, state };
}
