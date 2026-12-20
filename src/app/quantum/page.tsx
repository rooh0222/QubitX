"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { Atom, Cpu } from "lucide-react";
import { Skeleton } from "@/components/ui/primitives";

const QuantumCircuitLab = dynamic(
  () => import("@/components/quantum/circuit-lab").then((m) => m.QuantumCircuitLab),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full rounded-2xl" /> }
);

const QuboPlayground = dynamic(
  () => import("@/components/quantum/qubo-playground").then((m) => m.QuboPlayground),
  { ssr: false, loading: () => <Skeleton className="h-96 w-full rounded-2xl" /> }
);

export default function QuantumHubPage() {
  const [tab, setTab] = useState<"lab" | "qubo">("lab");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Atom className="h-6 w-6 text-[#00D4AA]" />
            Quantum Hub
          </h1>
          <p className="text-sm text-[#A5B4C5]">
            Interactive local quantum circuit simulation &amp; QUBO optimization playground.
          </p>
        </div>

        <div className="inline-flex rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#101722] p-1">
          <button
            type="button"
            onClick={() => setTab("lab")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === "lab"
                ? "bg-quantum-btn text-[#061014]"
                : "text-[#A5B4C5] hover:text-white"
            }`}
          >
            <Atom className="h-3.5 w-3.5" />
            Quantum Lab
          </button>
          <button
            type="button"
            onClick={() => setTab("qubo")}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition-all ${
              tab === "qubo"
                ? "bg-quantum-btn text-[#061014]"
                : "text-[#A5B4C5] hover:text-white"
            }`}
          >
            <Cpu className="h-3.5 w-3.5" />
            QUBO Playground
          </button>
        </div>
      </div>

      {tab === "lab" ? <QuantumCircuitLab /> : <QuboPlayground />}
    </div>
  );
}
