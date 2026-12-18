"use client";

import React, { useEffect, useState } from "react";
import { Globe, Link2, Sprout, Users } from "lucide-react";
import { RelayClub } from "./types";

function useCountUp(target: number, duration = 1200) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      setValue(target);
      return;
    }
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const progress = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(target * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);

  return value;
}

export default function StatsBar({ clubs }: { clubs: RelayClub[] }) {
  const uniqueClubs = clubs.length;
  const uniqueCountries = new Set(clubs.map((c) => c.country.trim().toLowerCase())).size;
  const totalSaplings = clubs.reduce((sum, c) => sum + (c.saplingsCount || 0), 0);
  const relayLinks = Math.max(0, uniqueClubs - 1);

  const cClubs = useCountUp(uniqueClubs);
  const cCountries = useCountUp(uniqueCountries);
  const cSaplings = useCountUp(totalSaplings);
  const cLinks = useCountUp(relayLinks);

  const stats = [
    { label: "Co-Host Clubs", value: cClubs, icon: Users },
    { label: "Countries", value: cCountries, icon: Globe },
    { label: "Saplings Planted", value: cSaplings, icon: Sprout },
    { label: "Relay Links", value: cLinks, icon: Link2 },
  ];

  return (
    <section
      aria-label="Relay Impact Statistics"
      className="grid grid-cols-2 gap-4 md:grid-cols-4"
    >
      {stats.map((s) => {
        const Icon = s.icon;
        return (
          <div
            key={s.label}
            className="rounded-2xl border border-white/10 bg-surface/80 p-5 backdrop-blur-sm transition-colors hover:border-accent/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-text-light">
                {s.label}
              </span>
              <Icon className="h-4 w-4 text-accent" />
            </div>
            <p className="mt-2 text-3xl font-bold text-white tabular-nums">
              {s.value.toLocaleString()}
            </p>
          </div>
        );
      })}
    </section>
  );
}
