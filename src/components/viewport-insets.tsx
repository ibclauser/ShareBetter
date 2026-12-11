"use client";

import { useEffect } from "react";

/** Publish how much of the layout viewport is covered by browser chrome. */
export function ViewportInsets() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const update = () => {
      const covered = Math.max(
        0,
        Math.round(window.innerHeight - viewport.offsetTop - viewport.height),
      );
      document.documentElement.style.setProperty("--vv-bottom", `${covered}px`);
    };

    update();
    viewport.addEventListener("resize", update);
    viewport.addEventListener("scroll", update);
    window.addEventListener("orientationchange", update);
    return () => {
      viewport.removeEventListener("resize", update);
      viewport.removeEventListener("scroll", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return null;
}
