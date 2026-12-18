"use client";

import React, { useEffect, useRef, useState } from "react";
import { Sprout } from "lucide-react";

interface Particle {
  x: number;
  y: number;
  alpha: number;
  size: number;
}

export default function CustomCursor() {
  const dotRef = useRef<HTMLDivElement>(null);
  const ringRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [enabled, setEnabled] = useState(false);
  const [hoverType, setHoverType] = useState<"default" | "node" | "interactive">("default");

  useEffect(() => {
    const isTouch = window.matchMedia("(pointer: coarse)").matches;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (isTouch || reducedMotion) return;

    setEnabled(true);

    let mouseX = -100;
    let mouseY = -100;
    let ringX = -100;
    let ringY = -100;
    const particles: Particle[] = [];
    let rafId = 0;

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");

    const resize = () => {
      if (canvas) {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
      }
    };
    resize();
    window.addEventListener("resize", resize);

    const onMouseMove = (e: MouseEvent) => {
      mouseX = e.clientX;
      mouseY = e.clientY;

      if (Math.random() > 0.45) {
        particles.push({
          x: mouseX + (Math.random() - 0.5) * 8,
          y: mouseY + (Math.random() - 0.5) * 8,
          alpha: 0.55,
          size: Math.random() * 2.5 + 1,
        });
        if (particles.length > 24) particles.shift();
      }

      const target = e.target as HTMLElement | null;
      if (target?.closest('[data-cursor="node"]')) {
        setHoverType("node");
      } else if (target?.closest('a, button, [data-cursor="interactive"]')) {
        setHoverType("interactive");
      } else {
        setHoverType("default");
      }
    };

    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const tick = () => {
      if (!document.hidden) {
        ringX += (mouseX - ringX) * 0.16;
        ringY += (mouseY - ringY) * 0.16;

        if (dotRef.current) {
          dotRef.current.style.transform = `translate3d(${mouseX}px, ${mouseY}px, 0) translate(-50%, -50%)`;
        }
        if (ringRef.current) {
          ringRef.current.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
        }

        if (ctx && canvas) {
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.alpha -= 0.025;
            p.y -= 0.35;
            if (p.alpha <= 0) {
              particles.splice(i, 1);
              continue;
            }
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(43, 238, 52, ${p.alpha})`;
            ctx.fill();
          }
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("resize", resize);
    };
  }, []);

  if (!enabled) return null;

  return (
    <>
      <canvas
        ref={canvasRef}
        className="pointer-events-none fixed inset-0 z-[90]"
        aria-hidden="true"
      />
      <div
        ref={dotRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[92] rounded-full bg-accent transition-opacity duration-200 ${
          hoverType === "node" ? "opacity-0" : "h-2 w-2 opacity-90"
        }`}
      />
      <div
        ref={ringRef}
        aria-hidden="true"
        className={`pointer-events-none fixed top-0 left-0 z-[91] flex items-center justify-center rounded-full border transition-[width,height,background-color,border-color] duration-200 ${
          hoverType === "node"
            ? "h-11 w-11 border-accent bg-accent/15 text-accent shadow-[0_0_20px_rgba(43,238,52,0.4)]"
            : hoverType === "interactive"
            ? "h-9 w-9 border-accent/70 bg-accent/5"
            : "h-7 w-7 border-white/35"
        }`}
      >
        {hoverType === "node" && <Sprout className="h-4 w-4" />}
      </div>
    </>
  );
}
