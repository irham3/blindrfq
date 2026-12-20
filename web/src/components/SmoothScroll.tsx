import { useEffect, useRef } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { ReactLenis, useLenis, type LenisRef } from "lenis/react";

gsap.registerPlugin(ScrollTrigger);

function ScrollTriggerSync() {
  useLenis(ScrollTrigger.update);
  return null;
}

/** One frame loop: GSAP's ticker drives Lenis. Lenis itself honors reduced motion. */
export function SmoothScroll() {
  const lenis = useRef<LenisRef>(null);

  useEffect(() => {
    const update = (time: number) => lenis.current?.lenis?.raf(time * 1000);
    gsap.ticker.add(update);
    gsap.ticker.lagSmoothing(0);
    return () => gsap.ticker.remove(update);
  }, []);

  return (
    <ReactLenis root ref={lenis} options={{ autoRaf: false, anchors: true }}>
      <ScrollTriggerSync />
    </ReactLenis>
  );
}
