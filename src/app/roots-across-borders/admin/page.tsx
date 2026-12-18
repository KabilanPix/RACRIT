"use client";

import React, { useState } from "react";
import { Check, Lock, X } from "lucide-react";
import { RelayClub } from "@/components/roots/types";

export default function RootsAdminPage() {
  const [password, setPassword] = useState("");
  const [authed, setAuthed] = useState(false);
  const [submissions, setSubmissions] = useState<RelayClub[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const loadSubmissions = async (pass: string) => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/roots-relay", {
        headers: { "x-admin-password": pass },
      });
      const data = await res.json();
      if (!res.ok) {
        setError("Invalid password or unauthorized.");
        return;
      }
      setSubmissions(data.submissions || []);
      setAuthed(true);
    } catch {
      setError("Failed to load submissions.");
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: number, status: "verified" | "rejected") => {
    const res = await fetch(`/api/roots-relay/${id}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "x-admin-password": password,
      },
      body: JSON.stringify({ status }),
    });
    if (res.ok) {
      setSubmissions((prev) =>
        prev.map((s) => (s.id === id ? { ...s, status } : s))
      );
    }
  };

  return (
    <div className="mx-auto min-h-screen max-w-5xl px-4 pt-28 pb-20 text-white">
      <h1 className="text-3xl font-bold">Roots Across Borders — Admin</h1>
      <p className="mt-1 text-sm text-text-light">
        Approve or reject club submissions before they appear on the public tree.
      </p>

      {!authed ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadSubmissions(password);
          }}
          className="mt-8 max-w-sm space-y-4 rounded-2xl border border-white/10 bg-surface p-6"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-accent">
            <Lock className="h-4 w-4" />
            <span>Admin Authentication</span>
          </div>
          {error && <p className="text-xs text-red-400">{error}</p>}
          <input
            type="password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter ADMIN_PASSWORD"
            className="w-full rounded-xl border border-white/15 bg-background px-3.5 py-2.5 text-sm text-white focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-accent py-2.5 text-sm font-bold text-black hover:bg-accent-hover"
          >
            {loading ? "Checking..." : "Unlock"}
          </button>
        </form>
      ) : (
        <div className="mt-8 space-y-4">
          {submissions.length === 0 && (
            <p className="text-sm text-text-light">No submissions yet.</p>
          )}
          {submissions.map((s) => (
            <div
              key={s.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-white/10 bg-surface p-5"
            >
              <div>
                <div className="flex items-center gap-2 text-xs">
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-semibold uppercase ${
                      s.status === "verified"
                        ? "bg-accent/20 text-accent"
                        : s.status === "rejected"
                        ? "bg-red-500/20 text-red-300"
                        : "bg-yellow-500/20 text-yellow-300"
                    }`}
                  >
                    {s.status}
                  </span>
                  <span className="text-text-light">
                    {s.city}, {s.country} • {s.saplingsCount} saplings
                  </span>
                </div>
                <h3 className="mt-1 text-lg font-bold">{s.clubName}</h3>
                <p className="text-xs text-text-light">
                  Contact: {s.contactName} ({s.contactEmail})
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateStatus(s.id, "verified")}
                  className="inline-flex items-center gap-1 rounded-xl bg-accent px-3.5 py-2 text-xs font-bold text-black hover:bg-accent-hover"
                >
                  <Check className="h-3.5 w-3.5" /> Approve
                </button>
                <button
                  type="button"
                  onClick={() => updateStatus(s.id, "rejected")}
                  className="inline-flex items-center gap-1 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2 text-xs font-semibold text-red-300 hover:bg-red-500/20"
                >
                  <X className="h-3.5 w-3.5" /> Reject
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
