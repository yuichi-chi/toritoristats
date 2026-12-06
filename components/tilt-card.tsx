"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const FLAT = "perspective(800px) rotateX(0deg) rotateY(0deg)";

export function TiltCard({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [reduced, setReduced] = useState(true);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduced(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  function onMove(event: React.PointerEvent<HTMLDivElement>) {
    const element = ref.current;
    if (!element || reduced) return;
    const bounds = element.getBoundingClientRect();
    const px = (event.clientX - bounds.left) / bounds.width - 0.5;
    const py = (event.clientY - bounds.top) / bounds.height - 0.5;
    element.style.transform = `perspective(800px) rotateX(${(-py * 8).toFixed(2)}deg) rotateY(${(px * 8).toFixed(2)}deg)`;
  }

  function onLeave() {
    const element = ref.current;
    if (element) element.style.transform = FLAT;
  }

  return (
    <div
      ref={ref}
      className={className}
      onPointerMove={reduced ? undefined : onMove}
      onPointerLeave={reduced ? undefined : onLeave}
      style={reduced ? undefined : { transform: FLAT, transition: "transform 120ms ease-out", transformStyle: "preserve-3d" }}
    >
      {children}
    </div>
  );
}
