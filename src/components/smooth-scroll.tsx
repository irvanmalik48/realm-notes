"use client";

import Lenis from "lenis";
import { useEffect } from "react";
import "lenis/dist/lenis.css";

/**
 * Smooth wheel scrolling for the page. Lenis turns itself off for people who prefer
 * reduced motion. It leaves the scroll position alone on navigation, so Next.js still
 * scrolls new pages to the top and restores the position on back and forward.
 */
export function SmoothScroll() {
  useEffect(() => {
    // It only smooths wheels, and its loop would keep a phone busy for nothing
    if (!window.matchMedia("(any-pointer: fine)").matches) return;

    const lenis = new Lenis({
      autoRaf: true,
      // Text areas, code blocks and tables keep their own scrolling
      allowNestedScroll: true,
      // In-page links honour the target's scroll margin, which clears the header
      anchors: true,
      stopInertiaOnNavigate: true,
    });
    // A page still gliding would work against a dragged scrollbar
    const settle = () => {
      lenis.stop();
      lenis.start();
    };
    window.addEventListener("pointerdown", settle, { capture: true });
    return () => {
      window.removeEventListener("pointerdown", settle, { capture: true });
      lenis.destroy();
    };
  }, []);

  return null;
}
