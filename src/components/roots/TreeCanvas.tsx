"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Plus, Sprout } from "lucide-react";
import { RelayClub } from "./types";
import { getCountryFlag } from "./countries";

interface BranchSegment {
  id: string;
  d: string;
  grainD?: string;
  depth: number;
  delayMs: number;
}

interface TreeSlot {
  nodeId: number;
  x: number;
  y: number;
  angle: number;
}

interface TreeCanvasProps {
  clubs: RelayClub[];
  onSelectEmptyNode: (nodeId: number) => void;
  selectedNodeId: number | null;
  celebrateNodeId: number | null;
}

function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Builds a tapered organic limb path between (x1,y1) and (x2,y2)
function taperedBranchPath(
  x1: number,
  y1: number,
  cx: number,
  cy: number,
  x2: number,
  y2: number,
  w1: number,
  w2: number
): string {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const nx = -dy / len;
  const ny = dx / len;

  const p1x = x1 + nx * (w1 / 2);
  const p1y = y1 + ny * (w1 / 2);
  const p2x = x2 + nx * (w2 / 2);
  const p2y = y2 + ny * (w2 / 2);
  const p3x = x2 - nx * (w2 / 2);
  const p3y = y2 - ny * (w2 / 2);
  const p4x = x1 - nx * (w1 / 2);
  const p4y = y1 - ny * (w1 / 2);

  const c1x = cx + nx * ((w1 + w2) / 4);
  const c1y = cy + ny * ((w1 + w2) / 4);
  const c2x = cx - nx * ((w1 + w2) / 4);
  const c2y = cy - ny * ((w1 + w2) / 4);

  return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} Q ${c1x.toFixed(1)} ${c1y.toFixed(1)} ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)} Q ${c2x.toFixed(1)} ${c2y.toFixed(1)} ${p4x.toFixed(1)} ${p4y.toFixed(1)} Z`;
}

function generateTree(minSlots: number) {
  const rand = mulberry32(202607);
  const branches: BranchSegment[] = [];
  const slots: TreeSlot[] = [];

  // Sturdy, gracefully flared trunk sweeping into the ground (inspired by reference)
  branches.push({
    id: "trunk-main",
    d: "M 420 626 Q 470 612 474 530 Q 476 460 472 405 L 528 405 Q 524 460 526 530 Q 530 612 580 626 Z",
    grainD: "M 490 610 Q 492 530 490 430 M 510 610 Q 508 530 510 430",
    depth: 0,
    delayMs: 100,
  });

  // Host club at the heart of the crown
  slots.push({ nodeId: 0, x: 500, y: 392, angle: -Math.PI / 2 });

  interface Tip {
    x: number;
    y: number;
    angle: number;
    length: number;
    width: number;
    depth: number;
    delay: number;
  }

  // Balanced dome-crown primary limbs (left, center-left, center-right, right)
  const queue: Tip[] = [
    { x: 478, y: 418, angle: -Math.PI / 2 - 0.92, length: 125, width: 24, depth: 1, delay: 380 },
    { x: 490, y: 408, angle: -Math.PI / 2 - 0.34, length: 128, width: 22, depth: 1, delay: 440 },
    { x: 510, y: 408, angle: -Math.PI / 2 + 0.34, length: 128, width: 22, depth: 1, delay: 480 },
    { x: 522, y: 418, angle: -Math.PI / 2 + 0.92, length: 125, width: 24, depth: 1, delay: 540 },
  ];

  let nodeCounter = 1;
  let branchCounter = 1;
  const targetSlots = Math.max(16, minSlots + 6);
  const maxDepth = minSlots > 16 ? 4 : 3;

  while (queue.length > 0) {
    const cur = queue.shift()!;
    const endX = cur.x + Math.cos(cur.angle) * cur.length;
    const endY = cur.y + Math.sin(cur.angle) * cur.length;
    // Gentle upward arc for dome silhouette
    const ctrlX = (cur.x + endX) / 2 + (rand() - 0.5) * 18;
    const ctrlY = (cur.y + endY) / 2 - 12 - rand() * 10;
    const nextW = Math.max(2.2, cur.width * 0.56);

    branches.push({
      id: `b-${branchCounter++}`,
      d: taperedBranchPath(cur.x, cur.y, ctrlX, ctrlY, endX, endY, cur.width, nextW),
      depth: cur.depth,
      delayMs: cur.delay,
    });

    if (cur.depth >= 2 && slots.length < targetSlots) {
      slots.push({
        nodeId: nodeCounter++,
        x: endX,
        y: endY,
        angle: cur.angle,
      });
    }

    if (cur.depth < maxDepth) {
      const spread = 0.34 + rand() * 0.14;
      const nextLen = cur.length * (0.72 + rand() * 0.08);
      queue.push({
        x: endX,
        y: endY,
        angle: cur.angle - spread,
        length: nextLen,
        width: nextW,
        depth: cur.depth + 1,
        delay: cur.delay + 220,
      });
      queue.push({
        x: endX,
        y: endY,
        angle: cur.angle + spread,
        length: nextLen,
        width: nextW,
        depth: cur.depth + 1,
        delay: cur.delay + 260,
      });
    }
  }

  return { branches, slots };
}

function getInitials(name: string): string {
  const words = name
    .replace(/Rotaract Club of/i, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "RC";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export default function TreeCanvas({
  clubs,
  onSelectEmptyNode,
  selectedNodeId,
  celebrateNodeId,
}: TreeCanvasProps) {
  const canopyRef = useRef<SVGGElement>(null);
  const [grown, setGrown] = useState(false);
  const [hoveredClub, setHoveredClub] = useState<{
    club: RelayClub;
    x: number;
    y: number;
  } | null>(null);
  const [hoveredEmptyId, setHoveredEmptyId] = useState<number | null>(null);
  const [reducedMotion, setReducedMotion] = useState(false);

  const { branches, slots } = useMemo(
    () => generateTree(clubs.length),
    [clubs.length]
  );

  const slotClubMap = useMemo(() => {
    const map = new Map<number, RelayClub>();
    clubs.forEach((club, idx) => {
      const targetId = club.nodeId !== null && club.nodeId < slots.length ? club.nodeId : idx;
      if (!map.has(targetId)) {
        map.set(targetId, club);
      } else {
        const free = slots.find((s) => !map.has(s.nodeId));
        if (free) map.set(free.nodeId, club);
      }
    });
    return map;
  }, [clubs, slots]);

  useEffect(() => {
    const rm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    setReducedMotion(rm);
    const timer = setTimeout(() => setGrown(true), rm ? 50 : 80);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;
    let targetOffsetX = 0;
    let targetOffsetY = 0;
    let currentX = 0;
    let currentY = 0;

    const onMouseMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetOffsetX = nx * 7;
      targetOffsetY = ny * 4;
    };
    window.addEventListener("mousemove", onMouseMove, { passive: true });

    const start = performance.now();
    const animate = (now: number) => {
      if (!document.hidden && canopyRef.current) {
        const t = (now - start) / 1000;
        const sway = Math.sin(t * 0.65) * 0.8;
        currentX += (targetOffsetX - currentX) * 0.05;
        currentY += (targetOffsetY - currentY) * 0.05;
        canopyRef.current.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) rotate(${sway}deg)`;
        canopyRef.current.style.transformOrigin = "500px 620px";
      }
      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("mousemove", onMouseMove);
    };
  }, [reducedMotion]);

  const zoomStyle = useMemo(() => {
    if (selectedNodeId === null || reducedMotion) {
      return { transform: "scale(1) translate3d(0, 0, 0)" };
    }
    const slot = slots.find((s) => s.nodeId === selectedNodeId);
    if (!slot) return { transform: "scale(1) translate3d(0, 0, 0)" };
    const dx = ((500 - slot.x) / 1000) * 35;
    const dy = ((330 - slot.y) / 660) * 35;
    return {
      transform: `scale(1.18) translate3d(${dx}%, ${dy}%, 0)`,
    };
  }, [selectedNodeId, slots, reducedMotion]);

  return (
    <div className="relative w-full overflow-hidden rounded-3xl border border-white/5 bg-gradient-to-b from-[#0a0a0a] via-[#060b18] to-[#0a0a0a]">
      {/* Subtle user hint */}
      <div className="pointer-events-none absolute top-4 left-1/2 z-10 -translate-x-1/2">
        <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-black/60 px-3.5 py-1.5 text-xs font-medium text-white/90 backdrop-blur-md shadow-lg">
          <span className="h-2 w-2 rounded-full bg-accent animate-ping" />
          <span>Tap any glowing bud on a branch to upload your club</span>
        </div>
      </div>
      {/* Subtle night-sky nebula & moonlit aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-12 h-72 w-72 rounded-full bg-indigo-400/8 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/3 left-1/2 h-80 w-96 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/6 blur-[120px]"
      />

      {/* Starry night sky */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {[
          { left: "6%", top: "12%", size: "h-1 w-1", opacity: "opacity-80", delay: "0s" },
          { left: "12%", top: "28%", size: "h-0.5 w-0.5", opacity: "opacity-60", delay: "1.1s" },
          { left: "18%", top: "8%", size: "h-1 w-1", opacity: "opacity-90", delay: "2.3s" },
          { left: "24%", top: "22%", size: "h-0.5 w-0.5", opacity: "opacity-50", delay: "0.7s" },
          { left: "29%", top: "45%", size: "h-1 w-1", opacity: "opacity-70", delay: "1.8s" },
          { left: "35%", top: "14%", size: "h-1.5 w-1.5", opacity: "opacity-90", delay: "0.4s" },
          { left: "42%", top: "6%", size: "h-0.5 w-0.5", opacity: "opacity-65", delay: "2.9s" },
          { left: "48%", top: "19%", size: "h-1 w-1", opacity: "opacity-75", delay: "1.5s" },
          { left: "55%", top: "9%", size: "h-0.5 w-0.5", opacity: "opacity-60", delay: "0.9s" },
          { left: "61%", top: "26%", size: "h-1 w-1", opacity: "opacity-85", delay: "2.1s" },
          { left: "68%", top: "13%", size: "h-0.5 w-0.5", opacity: "opacity-55", delay: "1.3s" },
          { left: "74%", top: "36%", size: "h-1 w-1", opacity: "opacity-75", delay: "0.5s" },
          { left: "79%", top: "17%", size: "h-1.5 w-1.5", opacity: "opacity-95", delay: "2.6s" },
          { left: "85%", top: "8%", size: "h-0.5 w-0.5", opacity: "opacity-60", delay: "1.7s" },
          { left: "91%", top: "29%", size: "h-1 w-1", opacity: "opacity-80", delay: "0.2s" },
          { left: "94%", top: "48%", size: "h-0.5 w-0.5", opacity: "opacity-50", delay: "2.0s" },
          { left: "10%", top: "54%", size: "h-0.5 w-0.5", opacity: "opacity-55", delay: "1.4s" },
          { left: "88%", top: "62%", size: "h-1 w-1", opacity: "opacity-70", delay: "2.8s" },
        ].map((s, i) => (
          <span
            key={i}
            style={{ left: s.left, top: s.top, animationDelay: s.delay }}
            className={`absolute rounded-full bg-white ${s.size} ${s.opacity} ${
              !reducedMotion ? "animate-pulse" : ""
            }`}
          />
        ))}
      </div>

      <div
        className="relative w-full transition-transform duration-700 ease-out"
        style={zoomStyle}
      >
        <svg
          viewBox="0 0 1000 660"
          className="h-auto w-full min-h-[380px] sm:min-h-[500px] lg:min-h-[560px] select-none"
          role="img"
          aria-label="Interactive Roots Across Borders Submission Tree"
        >
          <defs>
            <linearGradient id="barkGrad" x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#2e1d13" />
              <stop offset="50%" stopColor="#5b3e2b" />
              <stop offset="100%" stopColor="#7c583e" />
            </linearGradient>
            <radialGradient id="groundGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#2BEE34" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#2BEE34" stopOpacity="0" />
            </radialGradient>
            <filter id="nodeGlow" x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Misty ground */}
          <ellipse cx="500" cy="624" rx="360" ry="26" fill="url(#groundGlow)" />
          <path
            d="M 100 624 Q 500 612 900 624"
            fill="none"
            stroke="#243827"
            strokeWidth="1.5"
            strokeLinecap="round"
          />

          {/* Tree Trunk & Tapered Branches */}
          <g ref={canopyRef}>
            {branches.map((b) => (
              <g key={b.id}>
                <path
                  d={b.d}
                  fill="url(#barkGrad)"
                  style={{
                    opacity: grown ? 1 : 0,
                    transition: reducedMotion
                      ? "none"
                      : `opacity 1s cubic-bezier(0.22, 1, 0.36, 1) ${b.delayMs}ms`,
                  }}
                />
                {b.grainD && (
                  <path
                    d={b.grainD}
                    fill="none"
                    stroke="#24150d"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    style={{
                      opacity: grown ? 0.55 : 0,
                      transition: reducedMotion ? "none" : "opacity 1s ease 0.4s",
                    }}
                  />
                )}
              </g>
            ))}

            {/* Interactive Nodes */}
            {slots.map((slot) => {
              const club = slotClubMap.get(slot.nodeId);
              const isSelected = selectedNodeId === slot.nodeId;
              const isCelebrating = celebrateNodeId === slot.nodeId;
              const isHoveredEmpty = hoveredEmptyId === slot.nodeId;

              if (club) {
                return (
                  <g
                    key={slot.nodeId}
                    transform={`translate(${slot.x}, ${slot.y})`}
                    className="cursor-pointer focus:outline-none"
                    role="button"
                    tabIndex={0}
                    data-cursor="node"
                    aria-label={`${club.clubName}, ${club.country} — ${club.saplingsCount} saplings planted`}
                    onMouseEnter={() =>
                      setHoveredClub({ club, x: slot.x, y: slot.y })
                    }
                    onMouseLeave={() => setHoveredClub(null)}
                    onFocus={() =>
                      setHoveredClub({ club, x: slot.x, y: slot.y })
                    }
                    onBlur={() => setHoveredClub(null)}
                    onClick={() =>
                      setHoveredClub({ club, x: slot.x, y: slot.y })
                    }
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        setHoveredClub({ club, x: slot.x, y: slot.y });
                      }
                    }}
                  >
                    <circle r="24" fill="transparent" />

                    {/* Organic leaf cluster */}
                    <g
                      style={{
                        opacity: grown ? 1 : 0,
                        transform: grown ? "scale(1)" : "scale(0.3)",
                        transition: reducedMotion
                          ? "none"
                          : "opacity 0.6s ease 1.8s, transform 0.6s cubic-bezier(0.22, 1, 0.36, 1) 1.8s",
                      }}
                    >
                      <circle
                        r={slot.nodeId === 0 ? 25 : 19}
                        fill="#2BEE34"
                        fillOpacity="0.16"
                        filter="url(#nodeGlow)"
                      />
                      {/* Surrounding botanical leaves */}
                      <ellipse cx="-11" cy="-6" rx="8" ry="4.5" transform="rotate(-35 -11 -6)" fill="#22c729" fillOpacity="0.75" />
                      <ellipse cx="11" cy="-6" rx="8" ry="4.5" transform="rotate(35 11 -6)" fill="#4ade80" fillOpacity="0.7" />
                      <ellipse cx="0" cy="-14" rx="5" ry="9" fill="#2BEE34" fillOpacity="0.8" />

                      <circle
                        r={slot.nodeId === 0 ? 15 : 12}
                        fill="#0f2914"
                        stroke="#2BEE34"
                        strokeWidth="2"
                      />
                      <text
                        textAnchor="middle"
                        dy="0.35em"
                        fill="#ffffff"
                        fontSize={slot.nodeId === 0 ? "9.5" : "8.5"}
                        fontWeight="700"
                      >
                        {getInitials(club.clubName)}
                      </text>
                    </g>

                    {isCelebrating && !reducedMotion && (
                      <circle
                        r="34"
                        fill="none"
                        stroke="#2BEE34"
                        strokeWidth="2.5"
                        className="animate-ping"
                      />
                    )}
                  </g>
                );
              }

              // Empty node: delicate glowing botanical bud
              return (
                <g
                  key={slot.nodeId}
                  transform={`translate(${slot.x}, ${slot.y})`}
                  className="cursor-pointer focus:outline-none group"
                  role="button"
                  tabIndex={0}
                  data-cursor="node"
                  aria-label="Add your club to this branch"
                  onMouseEnter={() => setHoveredEmptyId(slot.nodeId)}
                  onMouseLeave={() => setHoveredEmptyId(null)}
                  onClick={() => onSelectEmptyNode(slot.nodeId)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectEmptyNode(slot.nodeId);
                    }
                  }}
                >
                  <circle r="24" fill="transparent" />
                  <g
                    style={{
                      opacity: grown ? 1 : 0,
                      transition: reducedMotion ? "none" : "opacity 0.6s ease 2s",
                    }}
                  >
                    <circle
                      r={isHoveredEmpty || isSelected ? 14 : 9}
                      fill="#2BEE34"
                      fillOpacity={isHoveredEmpty || isSelected ? 0.22 : 0.12}
                      className={`transition-all duration-300 ${!reducedMotion ? "animate-pulse" : ""}`}
                    />
                    {/* Bud teardrop */}
                    <path
                      d="M 0 -9 C 5 -3 5 5 0 7 C -5 5 -5 -3 0 -9 Z"
                      fill={isHoveredEmpty || isSelected ? "#2BEE34" : "#153d1b"}
                      stroke="#2BEE34"
                      strokeWidth="1.4"
                      className="transition-colors duration-300"
                    />
                  </g>
                </g>
              );
            })}
          </g>
        </svg>

        {/* Hover / Focus Club Info Card */}
        {hoveredClub && (
          <div
            className="pointer-events-none absolute z-20 w-64 -translate-x-1/2 -translate-y-full rounded-2xl border border-accent/30 bg-surface/95 p-4 shadow-xl backdrop-blur-md"
            style={{
              left: `${(hoveredClub.x / 1000) * 100}%`,
              top: `${Math.max(18, (hoveredClub.y / 660) * 100 - 4)}%`,
            }}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-accent">
                {getCountryFlag(hoveredClub.club.country)} {hoveredClub.club.country}
              </span>
              <span className="text-[11px] text-text-light">
                {hoveredClub.club.activityDate}
              </span>
            </div>
            <h4 className="mt-1 text-sm font-bold text-white leading-snug">
              {hoveredClub.club.clubName}
            </h4>
            <p className="mt-0.5 text-xs text-text-light">{hoveredClub.club.city}</p>
            <div className="mt-2 flex items-center gap-1.5 text-xs font-semibold text-accent">
              <Sprout className="h-3.5 w-3.5" />
              <span>{hoveredClub.club.saplingsCount} saplings planted</span>
            </div>
          </div>
        )}
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/10 bg-surface/70 px-5 py-3 text-xs text-text-light backdrop-blur-sm">
        <div className="flex items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-accent shadow-[0_0_8px_#2BEE34]" />
            Verified Co-Host Club
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-flex h-4 w-4 items-center justify-center rounded-full border border-accent/60 text-accent">
              <Plus className="h-2.5 w-2.5" />
            </span>
            Open Bud (Click to Join)
          </span>
        </div>
        <span>Hover or tap a node to inspect</span>
      </div>
    </div>
  );
}
