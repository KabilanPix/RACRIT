"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Sprout } from "lucide-react";
import CustomCursor from "@/components/roots/CustomCursor";
import TreeCanvas from "@/components/roots/TreeCanvas";
import StatsBar from "@/components/roots/StatsBar";
import RelaySections from "@/components/roots/RelaySections";
import SubmissionModal from "@/components/roots/SubmissionModal";
import { RelayClub } from "@/components/roots/types";

export default function RootsAcrossBordersPage() {
  const [clubs, setClubs] = useState<RelayClub[]>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<number | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [celebrateNodeId, setCelebrateNodeId] = useState<number | null>(null);

  const fetchVerifiedClubs = useCallback(async () => {
    try {
      const res = await fetch("/api/roots-relay");
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data.submissions)) {
        setClubs(data.submissions);
      }
    } catch {
      // Keep host club if offline/unavailable
    }
  }, []);

  useEffect(() => {
    fetchVerifiedClubs();
  }, [fetchVerifiedClubs]);

  const handleSelectEmptyNode = (nodeId: number) => {
    setSelectedNodeId(nodeId);
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    setModalOpen(false);
    setSelectedNodeId(null);
  };

  const handleSuccess = (nodeId: number | null) => {
    if (nodeId !== null) {
      setCelebrateNodeId(nodeId);
      setTimeout(() => setCelebrateNodeId(null), 2500);
    }
    fetchVerifiedClubs();
  };

  return (
    <div className="relative min-h-screen bg-background text-white">
      <CustomCursor />

      <div className="mx-auto max-w-6xl px-4 pt-16 pb-20 sm:px-6 sm:pt-20 lg:px-8 space-y-8">
        {/* Hero */}
        <header className="text-center space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent/10 px-4 py-1 text-xs font-semibold tracking-wider text-accent">
            <Sprout className="h-3.5 w-3.5" />
            <span>THE GLOBAL GREEN SERVICE RELAY</span>
          </div>

          <h1 className="font-perandory text-4xl tracking-wide text-white sm:text-6xl">
            ROOTS ACROSS BORDERS
          </h1>

          <p className="mx-auto max-w-2xl text-sm text-text-light sm:text-base">
            &ldquo;ONE CLUB STARTS. THE WORLD CONTINUES.&rdquo;
          </p>
        </header>

        {/* Main Interactive Tree */}
        <TreeCanvas
          clubs={clubs}
          onSelectEmptyNode={handleSelectEmptyNode}
          selectedNodeId={selectedNodeId}
          celebrateNodeId={celebrateNodeId}
        />

        {/* Live Stats */}
        <StatsBar clubs={clubs} />

        {/* How it works, Why co-host, Relay Log */}
        <RelaySections clubs={clubs} />
      </div>

      {/* Submission Modal / Mobile Bottom Sheet */}
      <SubmissionModal
        isOpen={modalOpen}
        nodeId={selectedNodeId}
        existingClubs={clubs}
        onClose={handleCloseModal}
        onSuccess={handleSuccess}
      />
    </div>
  );
}
