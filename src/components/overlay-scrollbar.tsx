"use client";

import { useEffect, useRef } from "react";

const MIN_THUMB = 40;
const IDLE_MS = 1500;

/** How far the page scrolls, and the thumb that shows it. */
function measure() {
  const { scrollHeight } = document.documentElement;
  const range = scrollHeight - window.innerHeight;
  const size = Math.max(window.innerHeight ** 2 / scrollHeight, MIN_THUMB);
  return { range, size, track: window.innerHeight - size };
}

/**
 * The page's scrollbar: a thin bar over the content that shows while scrolling or when
 * pointed at. The styles hide the browser's own where this one is used. It looks like the
 * one in the pastebin.
 */
export function OverlayScrollbar() {
  const bar = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLDivElement>(null);
  /** Where the pointer and the page were when dragging began. */
  const drag = useRef<{ pointer: number; scroll: number }>(null);

  useEffect(() => {
    let frame = 0;
    let idle: ReturnType<typeof setTimeout>;

    const draw = () => {
      if (!bar.current || !thumb.current) return;
      const { range, size, track } = measure();
      bar.current.hidden = range <= 0;
      if (range <= 0) return;
      const at = Math.min(Math.max(window.scrollY / range, 0), 1);
      thumb.current.style.height = `${size}px`;
      thumb.current.style.transform = `translateY(${at * track}px)`;
    };
    const redraw = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(draw);
    };
    const show = () => {
      redraw();
      if (bar.current) bar.current.dataset.active = "";
      clearTimeout(idle);
      idle = setTimeout(() => delete bar.current?.dataset.active, IDLE_MS);
    };

    show();
    // Pages also grow and shrink without being scrolled
    const observer = new ResizeObserver(redraw);
    observer.observe(document.body);
    window.addEventListener("scroll", show, { passive: true });
    window.addEventListener("resize", redraw);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", show);
      window.removeEventListener("resize", redraw);
      cancelAnimationFrame(frame);
      clearTimeout(idle);
    };
  }, []);

  return (
    // Keyboards and screen readers scroll the page itself
    <div
      ref={bar}
      hidden
      aria-hidden
      onPointerDown={(event) => {
        if (event.button !== 0) return;
        event.preventDefault();
        if (event.target === thumb.current) {
          event.currentTarget.setPointerCapture(event.pointerId);
          event.currentTarget.dataset.dragging = "";
          drag.current = { pointer: event.clientY, scroll: window.scrollY };
          return;
        }
        const { range, size, track } = measure();
        window.scrollTo({
          top: ((event.clientY - size / 2) / track) * range,
          behavior: "smooth",
        });
      }}
      onPointerMove={(event) => {
        if (!drag.current) return;
        const { range, track } = measure();
        const moved = (event.clientY - drag.current.pointer) / track;
        window.scrollTo({
          top: drag.current.scroll + moved * range,
          behavior: "instant",
        });
      }}
      onLostPointerCapture={(event) => {
        drag.current = null;
        delete event.currentTarget.dataset.dragging;
      }}
      className="group fixed inset-y-0 right-0 z-50 w-1.5 touch-none transition-[width,background-color] duration-200 hover:w-2.5 hover:bg-secondary/30 data-dragging:w-2.5 data-dragging:bg-secondary/30 max-md:hidden print:hidden"
    >
      <div
        ref={thumb}
        className="w-full cursor-grab rounded-full bg-foreground/30 opacity-0 transition-opacity duration-200 group-hover:opacity-100 group-data-active:opacity-100 group-data-dragging:cursor-grabbing group-data-dragging:bg-foreground/70 group-data-dragging:opacity-100 hover:bg-foreground/50"
      />
    </div>
  );
}
