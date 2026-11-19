"use client";

import { useEffect } from "react";

/** One delegated listener also covers controls mounted by lessons and dialogs. */
export default function ActionMotion() {
  useEffect(() => {
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const active = new Set<Animation>();
    const owners = new WeakMap<HTMLElement, Animation>();
    function stop() {
      for (const animation of active) animation.cancel();
      active.clear();
    }
    function click(event: MouseEvent) {
      if (preference.matches || !(event.target instanceof Element)) return;
      const control = event.target.closest<HTMLElement>("button, summary");
      if (
        !control ||
        control.matches(":disabled, [aria-disabled='true']") ||
        !control.animate
      )
        return;
      owners.get(control)?.cancel();
      // An exterior ring leaves the control's size and hit area unchanged.
      const animation = control.animate(
        [
          { boxShadow: "0 0 0 0 rgba(190, 151, 244, .6)" },
          { boxShadow: "0 0 0 7px rgba(190, 151, 244, 0)" },
        ],
        { duration: 280, easing: "cubic-bezier(.2,.7,.3,1)" },
      );
      animation.id = "graph-wars-action";
      active.add(animation);
      owners.set(control, animation);
      const release = () => active.delete(animation);
      animation.addEventListener("finish", release, { once: true });
      animation.addEventListener("cancel", release, { once: true });
    }
    const changed = () => {
      if (preference.matches) stop();
    };
    document.addEventListener("click", click, true);
    preference.addEventListener("change", changed);
    return () => {
      document.removeEventListener("click", click, true);
      preference.removeEventListener("change", changed);
      stop();
    };
  }, []);
  return null;
}
