"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Loader2, Trash2, Upload, X } from "lucide-react";
import { COUNTRIES } from "./countries";
import { RelayClub } from "./types";

interface SubmissionModalProps {
  isOpen: boolean;
  nodeId: number | null;
  existingClubs: RelayClub[];
  onClose: () => void;
  onSuccess: (nodeId: number | null) => void;
}

async function compressImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        const MAX_DIM = 1400;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.82));
      };
      img.onerror = () => reject(new Error("Invalid image"));
      img.src = String(e.target?.result || "");
    };
    reader.onerror = () => reject(new Error("Failed to read file"));
    reader.readAsDataURL(file);
  });
}

export default function SubmissionModal({
  isOpen,
  nodeId,
  existingClubs,
  onClose,
  onSuccess,
}: SubmissionModalProps) {
  const [clubName, setClubName] = useState("");
  const [country, setCountry] = useState("India");
  const [countryQuery, setCountryQuery] = useState("");
  const [countryDropdownOpen, setCountryDropdownOpen] = useState(false);
  const [city, setCity] = useState("");
  const [contactName, setContactName] = useState("");
  const [contactEmail, setContactEmail] = useState("");
  const [activityDate, setActivityDate] = useState("");
  const [saplingsCount, setSaplingsCount] = useState("10");
  const [description, setDescription] = useState("");
  const [nominatedBy, setNominatedBy] = useState(
    "Rotaract Club of Rajalakshmi Institute of Technology"
  );
  const [nextNominee, setNextNominee] = useState("");
  const [coordinateWithTeam, setCoordinateWithTeam] = useState(false);
  const [socialHandle, setSocialHandle] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(""); // honeypot

  const [photos, setPhotos] = useState<string[]>([]);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredCountries = useMemo(() => {
    const q = countryQuery.trim().toLowerCase();
    if (!q) return COUNTRIES;
    return COUNTRIES.filter((c) => c.name.toLowerCase().includes(q));
  }, [countryQuery]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleFiles = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    const remaining = 5 - photos.length;
    if (remaining <= 0) {
      setError("You can upload a maximum of 5 photos.");
      return;
    }

    const selected = Array.from(files).slice(0, remaining);
    setCompressing(true);
    try {
      const compressed: string[] = [];
      for (const file of selected) {
        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
          throw new Error("Only JPG, PNG, and WebP images are supported.");
        }
        if (file.size > 5 * 1024 * 1024) {
          throw new Error(`"${file.name}" exceeds the 5MB limit.`);
        }
        compressed.push(await compressImage(file));
      }
      setPhotos((prev) => [...prev, ...compressed]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to process image.");
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!clubName.trim() || !country.trim() || !city.trim()) {
      setError("Please fill in your club name, country, and city.");
      return;
    }
    if (!contactName.trim() || !contactEmail.trim()) {
      setError("Contact person name and email are required.");
      return;
    }
    if (!activityDate || new Date(activityDate) > new Date()) {
      setError("Please enter a valid planting date (not in the future).");
      return;
    }
    if (Number(saplingsCount) < 1) {
      setError("Please enter at least 1 sapling planted.");
      return;
    }
    if (photos.length < 1) {
      setError("Please upload at least 1 photo of your planting activity.");
      return;
    }
    if (!consent) {
      setError("Please agree to the photo publication consent.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/roots-relay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          clubName,
          country,
          city,
          contactName,
          contactEmail,
          activityDate,
          saplingsCount: Number(saplingsCount),
          photos,
          description,
          nominatedBy,
          nextNominee,
          coordinateWithTeam,
          socialHandle,
          consent,
          website,
          nodeId,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Submission failed. Please check your details.");
        return;
      }
      setSubmitted(true);
      onSuccess(nodeId);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[95] flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="submission-modal-title"
      onClick={onClose}
    >
      <div
        className="relative max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-t-3xl border border-white/15 bg-surface p-6 shadow-2xl sm:rounded-3xl sm:p-8"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 rounded-full bg-white/5 p-2 text-text-light hover:bg-white/10 hover:text-white"
          aria-label="Close submission form"
        >
          <X className="h-5 w-5" />
        </button>

        {submitted ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-accent" />
            <h3 className="mt-4 text-2xl font-bold text-white">
              Your Branch Is Planted!
            </h3>
            <p className="mx-auto mt-2 max-w-md text-sm text-text-light">
              Thank you for joining Roots Across Borders. Your submission is now{" "}
              <strong className="text-white">pending verification</strong> and will
              bloom on the public tree once approved.
            </p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 rounded-xl bg-accent px-6 py-2.5 text-sm font-semibold text-black hover:bg-accent-hover"
            >
              Back to the Tree
            </button>
          </div>
        ) : (
          <>
            <h2
              id="submission-modal-title"
              className="text-xl font-bold text-white sm:text-2xl"
            >
              Add Your Club to the Relay
            </h2>
            <p className="mt-1 text-xs text-text-light sm:text-sm">
              Document your tree-planting drive and nominate the next Rotaract club.
            </p>

            {error && (
              <div
                role="alert"
                className="mt-4 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-xs text-red-200"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-5 space-y-4">
              {/* Honeypot */}
              <input
                type="text"
                name="website"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
                tabIndex={-1}
                autoComplete="off"
                className="hidden"
                aria-hidden="true"
              />

              <div>
                <label className="block text-xs font-medium text-text-light">
                  Rotaract Club Name *
                </label>
                <input
                  type="text"
                  required
                  value={clubName}
                  onChange={(e) => setClubName(e.target.value)}
                  placeholder="e.g. Rotaract Club of Colombo"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="relative">
                  <label className="block text-xs font-medium text-text-light">
                    Country *
                  </label>
                  <button
                    type="button"
                    onClick={() => setCountryDropdownOpen((o) => !o)}
                    className="mt-1 flex w-full items-center justify-between rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-left text-sm text-white focus:border-accent focus:outline-none"
                  >
                    <span>
                      {COUNTRIES.find((c) => c.name === country)?.flag || "🌍"}{" "}
                      {country}
                    </span>
                    <span className="text-xs text-text-light">▼</span>
                  </button>
                  {countryDropdownOpen && (
                    <div className="absolute z-30 mt-1 w-full rounded-xl border border-white/15 bg-surface p-2 shadow-xl">
                      <input
                        type="text"
                        value={countryQuery}
                        onChange={(e) => setCountryQuery(e.target.value)}
                        placeholder="Search country..."
                        className="mb-2 w-full rounded-lg border border-white/10 bg-background px-2.5 py-1.5 text-xs text-white focus:border-accent focus:outline-none"
                      />
                      <div className="max-h-40 overflow-y-auto space-y-0.5">
                        {filteredCountries.map((c) => (
                          <button
                            key={c.name}
                            type="button"
                            onClick={() => {
                              setCountry(c.name);
                              setCountryDropdownOpen(false);
                              setCountryQuery("");
                            }}
                            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-white hover:bg-white/10"
                          >
                            <span>{c.flag}</span>
                            <span>{c.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-light">
                    City / Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="e.g. Colombo"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-text-light">
                    Contact Person Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={contactName}
                    onChange={(e) => setContactName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-light">
                    Contact Email (kept private) *
                  </label>
                  <input
                    type="email"
                    required
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-text-light">
                    Date of Planting Activity *
                  </label>
                  <input
                    type="date"
                    required
                    max={new Date().toISOString().split("T")[0]}
                    value={activityDate}
                    onChange={(e) => setActivityDate(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-text-light">
                    Saplings Planted *
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={saplingsCount}
                    onChange={(e) => setSaplingsCount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-text-light">
                  Tree Species / Planting Location (optional)
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="e.g. Native neem and banyan saplings along the riverfront"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2 text-sm text-white focus:border-accent focus:outline-none"
                />
              </div>

              {/* Photo Upload */}
              <div>
                <label className="block text-xs font-medium text-text-light">
                  Photos (1–5 images, JPG/PNG/WebP, max 5MB each) *
                </label>
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    handleFiles(e.dataTransfer.files);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1 flex cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed border-white/20 bg-background/60 p-5 text-center transition-colors hover:border-accent"
                >
                  {compressing ? (
                    <Loader2 className="h-6 w-6 animate-spin text-accent" />
                  ) : (
                    <Upload className="h-6 w-6 text-accent" />
                  )}
                  <span className="mt-2 text-xs text-text-light">
                    {compressing
                      ? "Compressing & optimizing photos..."
                      : "Drag & drop photos here, or click to browse"}
                  </span>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    multiple
                    onChange={(e) => handleFiles(e.target.files)}
                    className="hidden"
                  />
                </div>

                {photos.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2.5">
                    {photos.map((src, i) => (
                      <div key={i} className="relative h-16 w-20 overflow-hidden rounded-xl border border-white/15">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={src} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
                        <button
                          type="button"
                          onClick={() => setPhotos((p) => p.filter((_, idx) => idx !== i))}
                          className="absolute top-1 right-1 rounded-full bg-black/70 p-1 text-white hover:text-red-400"
                          aria-label={`Remove photo ${i + 1}`}
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-text-light">
                    Nominated By *
                  </label>
                  <select
                    value={nominatedBy}
                    onChange={(e) => setNominatedBy(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  >
                    <option value="Rotaract Club of Rajalakshmi Institute of Technology">
                      Rajalakshmi Institute of Technology
                    </option>
                    {existingClubs
                      .filter((c) => c.id !== 0)
                      .map((c) => (
                        <option key={c.id} value={c.clubName}>
                          {c.clubName}
                        </option>
                      ))}
                    <option value="Other">Other</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-text-light">
                    Next Club Nominated (optional)
                  </label>
                  <input
                    type="text"
                    value={nextNominee}
                    onChange={(e) => setNextNominee(e.target.value)}
                    placeholder="e.g. Rotaract Club of Tokyo"
                    className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <label className="flex items-center gap-2.5 text-xs text-text-light">
                <input
                  type="checkbox"
                  checked={coordinateWithTeam}
                  onChange={(e) => setCoordinateWithTeam(e.target.checked)}
                  className="h-4 w-4 rounded border-white/20 accent-accent"
                />
                I&apos;ll coordinate with the organizing team for the next nomination
              </label>

              <div>
                <label className="block text-xs font-medium text-text-light">
                  Official Email / Contact No. / Social Media (optional)
                </label>
                <input
                  type="text"
                  value={socialHandle}
                  onChange={(e) => setSocialHandle(e.target.value)}
                  placeholder="e.g. club@rotaract.org, +91 98765 43210, or @yourclub"
                  className="mt-1 w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
                />
              </div>

              <label className="flex items-start gap-2.5 text-xs text-text-light">
                <input
                  type="checkbox"
                  required
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-white/20 accent-accent"
                />
                <span>
                  I confirm that these photos may be published on the Roots Across Borders
                  event page and Rotaract social media channels. *
                </span>
              </label>

              <button
                type="submit"
                disabled={submitting || compressing}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3 text-sm font-bold text-black transition-colors hover:bg-accent-hover disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? "Submitting..." : "Submit Planting Drive"}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
