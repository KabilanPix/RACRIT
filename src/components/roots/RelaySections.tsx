"use client";

import React, { useState } from "react";
import {
  ArrowRight,
  Award,
  Camera,
  Globe2,
  Handshake,
  Repeat,
  Send,
  Sprout,
  X,
} from "lucide-react";
import { RelayClub } from "./types";
import { getCountryFlag } from "./countries";

const STEPS = [
  { title: "PLANT", desc: "Plant native saplings with your club", icon: Sprout },
  { title: "DOCUMENT", desc: "Capture 1–5 photos of the drive", icon: Camera },
  { title: "NOMINATE", desc: "Pass the baton to a global club", icon: Send },
  { title: "CONNECT", desc: "Become an official co-host", icon: Handshake },
  { title: "REPEAT", desc: "Keep the green relay growing", icon: Repeat },
];

const BENEFITS = [
  {
    title: "Official Co-Host Recognition",
    desc: "Every verified club is featured on the live interactive tree and recognized as a global co-host.",
    icon: Award,
  },
  {
    title: "Cross-Border Fellowship",
    desc: "Build lasting international Rotaract partnerships through shared environmental action.",
    icon: Globe2,
  },
  {
    title: "Measurable Climate Impact",
    desc: "Contribute to a year-long, transparent ledger of saplings planted across continents.",
    icon: Sprout,
  },
];

export default function RelaySections({ clubs }: { clubs: RelayClub[] }) {
  const [lightboxPhoto, setLightboxPhoto] = useState<string | null>(null);

  return (
    <div className="space-y-16">
      {/* 5-Step Relay Strip */}
      <section aria-labelledby="how-it-works-heading">
        <div className="mb-6 text-center">
          <h2
            id="how-it-works-heading"
            className="text-2xl font-bold text-white sm:text-3xl"
          >
            How the Relay Works
          </h2>
          <p className="mt-2 text-sm text-text-light">
            Five simple steps to grow the global canopy together.
          </p>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          {STEPS.map((step, i) => {
            const Icon = step.icon;
            return (
              <div
                key={step.title}
                className="relative flex flex-col items-center rounded-2xl border border-white/10 bg-surface/75 p-5 text-center transition-all hover:border-accent/40"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <span className="mt-3 text-xs font-bold tracking-widest text-accent">
                  0{i + 1}. {step.title}
                </span>
                <p className="mt-1 text-xs text-text-light">{step.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Why Co-Host */}
      <section aria-labelledby="why-cohost-heading">
        <h2
          id="why-cohost-heading"
          className="mb-6 text-center text-2xl font-bold text-white sm:text-3xl"
        >
          Why Co-Host With Us
        </h2>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          {BENEFITS.map((b) => {
            const Icon = b.icon;
            return (
              <div
                key={b.title}
                className="rounded-2xl border border-white/10 bg-surface/75 p-6 backdrop-blur-sm"
              >
                <Icon className="h-6 w-6 text-accent" />
                <h3 className="mt-4 text-lg font-semibold text-white">
                  {b.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-text-light">
                  {b.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Relay Log */}
      <section aria-labelledby="relay-log-heading">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2
              id="relay-log-heading"
              className="text-2xl font-bold text-white sm:text-3xl"
            >
              Global Relay Log
            </h2>
            <p className="mt-1 text-sm text-text-light">
              Verified planting drives and club-to-club nominations.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          {clubs.map((club) => (
            <article
              key={club.id}
              className="rounded-2xl border border-white/10 bg-surface/80 p-5 transition-colors hover:border-accent/30"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-accent font-semibold">
                    <span>
                      {getCountryFlag(club.country)} {club.country}
                    </span>
                    <span className="text-white/30">•</span>
                    <span className="text-text-light">{club.city}</span>
                    <span className="text-white/30">•</span>
                    <span className="text-text-light">{club.activityDate}</span>
                  </div>
                  <h3 className="mt-1 text-lg font-bold text-white">
                    {club.clubName}
                  </h3>
                  {club.description && (
                    <p className="mt-1.5 text-sm text-text-light max-w-2xl">
                      {club.description}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-accent/30 bg-accent/10 px-3.5 py-2 text-right">
                  <span className="block text-lg font-bold text-accent">
                    {club.saplingsCount}
                  </span>
                  <span className="text-[11px] uppercase tracking-wider text-text-light">
                    Saplings
                  </span>
                </div>
              </div>

              {/* Nomination chain */}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-text-light">
                <span className="rounded-lg bg-white/5 px-2.5 py-1">
                  Nominated by: <strong className="text-white">{club.nominatedBy}</strong>
                </span>
                {club.nextNominee && (
                  <>
                    <ArrowRight className="h-3.5 w-3.5 text-accent" />
                    <span className="rounded-lg bg-accent/10 px-2.5 py-1 text-accent">
                      Next: <strong>{club.nextNominee}</strong>
                    </span>
                  </>
                )}
              </div>

              {/* Photo thumbnails */}
              {club.photos && club.photos.length > 0 && (
                <div className="mt-4 flex flex-wrap gap-2.5">
                  {club.photos.map((src, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setLightboxPhoto(src)}
                      className="group relative h-20 w-24 overflow-hidden rounded-xl border border-white/10 focus:outline-none focus:ring-2 focus:ring-accent"
                      aria-label={`View photo ${idx + 1} from ${club.clubName}`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={src}
                        alt={`${club.clubName} planting ${idx + 1}`}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                    </button>
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      </section>

      {/* Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          onClick={() => setLightboxPhoto(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxPhoto(null)}
            className="absolute top-5 right-5 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
            aria-label="Close photo preview"
          >
            <X className="h-6 w-6" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightboxPhoto}
            alt="Planting drive photo"
            className="max-h-[85vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}
    </div>
  );
}
