"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import {
  Play,
  RotateCcw,
  Plus,
  Minus,
  Trash2,
  Save,
  FolderOpen,
  Info,
} from "lucide-react";
import {
  CIRCUIT_PRESETS,
  GATE_INFO,
  MAX_SIMULATOR_QUBITS,
  formatAmplitude,
  sampleMeasurements,
  simulateCircuit,
} from "@/lib/quantum/simulator";
import type { GateType, QuantumGateOp } from "@/types";
import { useAppStore } from "@/stores/app-store";
import { createId } from "@/lib/utils";
import { BlochSphere } from "./bloch-sphere";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Input } from "@/components/ui/primitives";

const SINGLE_GATES: GateType[] = ["H", "X", "Y", "Z", "S", "T"];
const STEPS = 6;

export function QuantumCircuitLab() {
  const savedCircuits = useAppStore((s) => s.savedCircuits);
  const saveCircuit = useAppStore((s) => s.saveCircuit);
  const deleteCircuit = useAppStore((s) => s.deleteCircuit);

  const [numQubits, setNumQubits] = useState(2);
  const [gates, setGates] = useState<QuantumGateOp[]>(CIRCUIT_PRESETS[1].gates);
  const [selectedGate, setSelectedGate] = useState<GateType>("H");
  const [cnotControl, setCnotControl] = useState(0);
  const [selectedBlochQubit, setSelectedBlochQubit] = useState(0);
  const [shots, setShots] = useState(1024);
  const [measurement, setMeasurement] = useState<Array<{
    label: string;
    count: number;
    frequency: number;
    theoretical: number;
  }> | null>(null);
  const [circuitName, setCircuitName] = useState("");
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [gateError, setGateError] = useState<string | null>(null);

  const simResult = useMemo(() => {
    const safeGates = gates.filter(
      (g) =>
        g.target < numQubits &&
        (g.control === undefined || g.control < numQubits)
    );
    return simulateCircuit(numQubits, safeGates);
  }, [numQubits, gates]);

  const handlePlaceGate = (qubit: number, step: number) => {
    setGateError(null);
    const existing = gates.find(
      (g) =>
        g.step === step &&
        (g.target === qubit || g.control === qubit)
    );
    if (existing) {
      setGates((prev) => prev.filter((g) => g.id !== existing.id));
      setMeasurement(null);
      return;
    }

    if (selectedGate === "CNOT") {
      if (numQubits < 2) {
        setGateError("CNOT requires at least 2 qubits.");
        return;
      }
      const ctrl = cnotControl < numQubits && cnotControl !== qubit
        ? cnotControl
        : qubit === 0
          ? 1
          : 0;
      const busyControl = gates.find(
        (g) => g.step === step && (g.target === ctrl || g.control === ctrl)
      );
      if (busyControl) {
        setGateError(`Control qubit q${ctrl} is occupied at step ${step + 1}.`);
        return;
      }
      setGates((prev) => [
        ...prev,
        { id: createId("g"), type: "CNOT", control: ctrl, target: qubit, step },
      ]);
    } else {
      setGates((prev) => [
        ...prev,
        { id: createId("g"), type: selectedGate, target: qubit, step },
      ]);
    }
    setMeasurement(null);
  };

  const handleAddQubit = () => {
    if (numQubits >= MAX_SIMULATOR_QUBITS) return;
    setNumQubits((n) => n + 1);
    setMeasurement(null);
  };

  const handleRemoveQubit = () => {
    if (numQubits <= 1) return;
    const nextN = numQubits - 1;
    setNumQubits(nextN);
    setGates((prev) =>
      prev.filter(
        (g) =>
          g.target < nextN &&
          (g.control === undefined || g.control < nextN)
      )
    );
    if (selectedBlochQubit >= nextN) setSelectedBlochQubit(nextN - 1);
    if (cnotControl >= nextN) setCnotControl(0);
    setMeasurement(null);
  };

  const handleLoadPreset = (presetId: string) => {
    const preset = CIRCUIT_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    setNumQubits(preset.numQubits);
    setGates(preset.gates.map((g) => ({ ...g, id: createId("g") })));
    setSelectedBlochQubit(0);
    setMeasurement(null);
    setGateError(null);
  };

  const handleRunMeasurement = () => {
    const results = sampleMeasurements(simResult.probabilities, shots);
    setMeasurement(results);
  };

  const handleReset = () => {
    setGates([]);
    setMeasurement(null);
    setGateError(null);
  };

  const handleSave = () => {
    const name = circuitName.trim() || `${numQubits}-Qubit Circuit`;
    const res = saveCircuit({ name, numQubits, gates });
    if (res.ok) {
      setSaveFeedback(`Saved "${name}" locally.`);
      setCircuitName("");
    } else {
      setSaveFeedback(res.error ?? "Failed to save circuit.");
    }
    setTimeout(() => setSaveFeedback(null), 2500);
  };

  const chartData = useMemo(() => {
    const base = measurement
      ? measurement.map((m) => ({
          state: m.label,
          theoretical: Number((m.theoretical * 100).toFixed(2)),
          measured: Number((m.frequency * 100).toFixed(2)),
          count: m.count,
        }))
      : simResult.probabilities.map((p) => ({
          state: p.label,
          theoretical: Number((p.probability * 100).toFixed(2)),
        }));
    // Cap displayed states at 16 for clean readability on 5-qubit circuits
    if (base.length > 16) {
      return [...base]
        .sort((a, b) => b.theoretical - a.theoretical)
        .slice(0, 16);
    }
    return base;
  }, [measurement, simResult.probabilities]);

  const activeBloch =
    simResult.blochVectors[Math.min(selectedBlochQubit, simResult.blochVectors.length - 1)];

  return (
    <div className="space-y-6">
      {/* Honest simulation notice */}
      <div className="rounded-2xl border border-[#6366F1]/30 bg-[#6366F1]/10 p-3.5 flex items-start gap-2.5 text-xs text-[#C7D2FE]">
        <Info className="h-4 w-4 text-[#818CF8] shrink-0 mt-0.5" />
        <span>
          <strong>Local Classical State-Vector Simulator:</strong> All amplitudes, Bloch vectors, and measurement shots are computed mathematically in your browser using exact complex linear algebra (up to {MAX_SIMULATOR_QUBITS} qubits). This is an educational simulation — not real quantum hardware.
        </span>
      </div>

      {/* Presets Row */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-[#7589A6] mr-1">Presets:</span>
        {CIRCUIT_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            onClick={() => handleLoadPreset(preset.id)}
            className="rounded-xl border border-[rgba(148,163,184,0.16)] bg-[#070F1F] px-3 py-1.5 text-xs text-[#9FB2CC] hover:border-[#60A5FA]/45 hover:text-white transition-colors"
          >
            {preset.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {/* Circuit Builder */}
        <Card className="xl:col-span-2">
          <CardHeader className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <CardTitle>Interactive Circuit Builder</CardTitle>
              <CardDescription>
                Select a gate, then click any wire slot to place or remove it.
              </CardDescription>
            </div>
            <div className="flex items-center gap-1.5">
              <Button size="sm" variant="secondary" onClick={handleRemoveQubit} disabled={numQubits <= 1} aria-label="Remove qubit">
                <Minus className="h-3.5 w-3.5" />
              </Button>
              <Badge variant="emerald">{numQubits} Qubit{numQubits > 1 ? "s" : ""}</Badge>
              <Button size="sm" variant="secondary" onClick={handleAddQubit} disabled={numQubits >= MAX_SIMULATOR_QUBITS} aria-label="Add qubit">
                <Plus className="h-3.5 w-3.5" />
              </Button>
              <Button size="sm" variant="ghost" onClick={handleReset} aria-label="Reset circuit">
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </Button>
            </div>
          </CardHeader>

          <CardContent className="space-y-5">
            {/* Gate palette */}
            <div className="space-y-2">
              <div className="flex flex-wrap gap-2">
                {[...SINGLE_GATES, "CNOT" as GateType].map((g) => {
                  const info = GATE_INFO[g];
                  const active = selectedGate === g;
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setSelectedGate(g)}
                      title={info.description}
                      className={`rounded-xl border px-3 py-2 text-xs font-mono font-bold transition-all ${
                        active
                          ? "border-[#60A5FA] bg-[#60A5FA]/20 text-white shadow-[0_10px_28px_-10px_rgba(37,99,235,0.65)]"
                          : "border-[rgba(148,163,184,0.16)] bg-[#070F1F] text-[#9FB2CC] hover:border-[#60A5FA]/40 hover:text-white"
                      }`}
                    >
                      <span style={{ color: info.color }}>{info.label}</span>{" "}
                      <span className="font-sans font-normal text-[11px]">{info.name}</span>
                    </button>
                  );
                })}
              </div>

              {selectedGate === "CNOT" && numQubits >= 2 && (
                <div className="flex items-center gap-2 text-xs text-[#9FB2CC] pt-1">
                  <span>CNOT Control Qubit:</span>
                  {Array.from({ length: numQubits }, (_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setCnotControl(i)}
                      className={`rounded-md px-2 py-0.5 font-mono text-[11px] border ${
                        cnotControl === i
                          ? "border-[#F59E0B] bg-[#F59E0B]/20 text-[#FDE68A]"
                          : "border-[rgba(148,163,184,0.16)] bg-[#060D1B] text-[#9FB2CC]"
                      }`}
                    >
                      q{i}
                    </button>
                  ))}
                  <span className="text-[11px] text-[#7589A6]">(click target wire slot)</span>
                </div>
              )}

              {gateError && (
                <p className="text-xs text-[#FCA5A5]">{gateError}</p>
              )}
            </div>

            {/* Quantum Wires Grid */}
            <div className="overflow-x-auto rounded-2xl bg-[#060D1B] border border-[rgba(148,163,184,0.14)] p-4">
              <div className="min-w-[460px] space-y-3">
                {Array.from({ length: numQubits }, (_, q) => (
                  <div key={q} className="relative flex items-center">
                    <button
                      type="button"
                      onClick={() => setSelectedBlochQubit(q)}
                      className={`w-16 shrink-0 text-left font-mono text-xs transition-colors ${
                        selectedBlochQubit === q
                          ? "text-[#60A5FA] font-bold"
                          : "text-[#9FB2CC] hover:text-white"
                      }`}
                    >
                      q{q} |0⟩
                    </button>
                    <div className="relative flex-1 grid grid-cols-6 gap-2 items-center">
                      {/* Wire line */}
                      <div
                        aria-hidden="true"
                        className="absolute left-0 right-0 top-1/2 h-[1.5px] bg-[rgba(148,163,184,0.28)]"
                      />
                      {Array.from({ length: STEPS }, (_, s) => {
                        const targetGate = gates.find((g) => g.step === s && g.target === q);
                        const controlGate = gates.find(
                          (g) => g.step === s && g.type === "CNOT" && g.control === q
                        );
                        return (
                          <button
                            key={s}
                            type="button"
                            onClick={() => handlePlaceGate(q, s)}
                            aria-label={`Qubit ${q}, step ${s + 1}${targetGate ? `, ${targetGate.type} gate` : ""}`}
                            className="relative z-10 mx-auto flex h-10 w-10 items-center justify-center rounded-xl transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-[#60A5FA]/60"
                          >
                            {targetGate ? (
                              targetGate.type === "CNOT" ? (
                                <div className="flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#F59E0B] bg-[#060D1B] text-base font-bold text-[#F59E0B]">
                                  ⊕
                                </div>
                              ) : (
                                <div
                                  className="flex h-9 w-9 items-center justify-center rounded-xl border text-xs font-mono font-bold text-white shadow-md"
                                  style={{
                                    borderColor: GATE_INFO[targetGate.type].color,
                                    backgroundColor: `${GATE_INFO[targetGate.type].color}28`,
                                  }}
                                >
                                  {GATE_INFO[targetGate.type].label}
                                </div>
                              )
                            ) : controlGate ? (
                              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F59E0B] shadow-[0_0_12px_rgba(245,158,11,0.6)]" />
                            ) : (
                              <div className="h-7 w-7 rounded-lg border border-dashed border-[rgba(148,163,184,0.2)] bg-[#070F1F]/70 hover:border-[#60A5FA]/60 hover:bg-[#60A5FA]/10" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Run Measurement Controls */}
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-xs text-[#9FB2CC]">
                <label htmlFor="shots-select">Simulated Shots:</label>
                <select
                  id="shots-select"
                  value={shots}
                  onChange={(e) => setShots(Number(e.target.value))}
                  className="rounded-lg bg-[#060D1B] border border-[rgba(148,163,184,0.18)] px-2.5 py-1.5 text-xs text-white font-mono focus:outline-none focus:border-[#60A5FA]"
                >
                  {[128, 512, 1024, 4096].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button onClick={handleRunMeasurement}>
                  <Play className="h-4 w-4" />
                  Run {shots} Shots
                </Button>
              </div>
            </div>

            {/* Save / Load Circuits */}
            <div className="pt-4 border-t border-[rgba(148,163,184,0.12)] space-y-3">
              <div className="flex flex-col gap-2 sm:flex-row">
                <Input
                  placeholder="Circuit name to save locally…"
                  value={circuitName}
                  onChange={(e) => setCircuitName(e.target.value)}
                  className="h-9 text-xs"
                />
                <Button size="sm" variant="secondary" onClick={handleSave} className="shrink-0 h-9">
                  <Save className="h-3.5 w-3.5" />
                  Save Circuit
                </Button>
              </div>
              {saveFeedback && (
                <p className="text-xs text-[#60A5FA]">{saveFeedback}</p>
              )}
              {savedCircuits.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {savedCircuits.map((sc) => (
                    <div
                      key={sc.id}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[rgba(148,163,184,0.16)] bg-[#070F1F] px-2.5 py-1 text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setNumQubits(sc.numQubits);
                          setGates(sc.gates);
                          setMeasurement(null);
                        }}
                        className="inline-flex items-center gap-1 text-[#9FB2CC] hover:text-white"
                      >
                        <FolderOpen className="h-3 w-3 text-[#60A5FA]" />
                        {sc.name} ({sc.numQubits}q)
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteCircuit(sc.id)}
                        className="text-[#7589A6] hover:text-[#FCA5A5]"
                        aria-label={`Delete ${sc.name}`}
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Bloch Sphere Visualizer */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Bloch Sphere</CardTitle>
              <div className="flex gap-1">
                {Array.from({ length: numQubits }, (_, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setSelectedBlochQubit(i)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-mono border ${
                      selectedBlochQubit === i
                        ? "border-[#60A5FA] bg-[#60A5FA]/15 text-[#60A5FA]"
                        : "border-[rgba(148,163,184,0.14)] text-[#7589A6] hover:text-white"
                    }`}
                  >
                    q{i}
                  </button>
                ))}
              </div>
            </div>
            <CardDescription>
              Reduced single-qubit state for q{selectedBlochQubit}.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <BlochSphere vector={activeBloch} qubitIndex={selectedBlochQubit} size={230} />

            {/* Single-qubit marginal probabilities */}
            <div className="mt-4 pt-3 border-t border-[rgba(148,163,184,0.12)] space-y-2 text-xs">
              <div className="text-[11px] font-medium text-[#9FB2CC]">
                Marginal Measurement (q{selectedBlochQubit})
              </div>
              {(() => {
                const qp = simResult.qubitProbabilities[Math.min(selectedBlochQubit, numQubits - 1)];
                return (
                  <div className="grid grid-cols-2 gap-2 font-mono">
                    <div className="rounded-lg bg-[#060D1B] p-2 border border-[rgba(148,163,184,0.12)]">
                      <div className="text-[10px] text-[#7589A6]">P(|0⟩)</div>
                      <div className="text-sm font-bold text-[#60A5FA]">
                        {(qp.p0 * 100).toFixed(1)}%
                      </div>
                    </div>
                    <div className="rounded-lg bg-[#060D1B] p-2 border border-[rgba(148,163,184,0.12)]">
                      <div className="text-[10px] text-[#7589A6]">P(|1⟩)</div>
                      <div className="text-sm font-bold text-[#6366F1]">
                        {(qp.p1 * 100).toFixed(1)}%
                      </div>
                    </div>
                  </div>
                );
              })()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Probabilities & State Vector */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Card className="xl:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Measurement Probabilities</CardTitle>
              <Badge variant={measurement ? "success" : "default"}>
                {measurement ? `Sampled (${shots} shots)` : "Theoretical Only"}
              </Badge>
            </div>
            <CardDescription>
              Exact Born-rule probabilities |α|² compared against sampled classical shots.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -14, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="state" stroke="#7589A6" fontSize={11} />
                <YAxis stroke="#7589A6" fontSize={11} unit="%" domain={[0, 100]} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#070F1F",
                    borderColor: "rgba(148,163,184,0.2)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#FFFFFF",
                  }}
                />
                <Bar dataKey="theoretical" name="Theoretical %" fill="#60A5FA" radius={[6, 6, 0, 0]} />
                {measurement && (
                  <Bar dataKey="measured" name="Measured %" fill="#6366F1" radius={[6, 6, 0, 0]} />
                )}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>State Vector |ψ⟩</CardTitle>
            <CardDescription>
              Norm error: {simResult.normError.toExponential(1)} (unitary check)
            </CardDescription>
          </CardHeader>
          <CardContent className="max-h-[260px] overflow-y-auto space-y-1.5 font-mono text-xs">
            {simResult.probabilities.filter((p) => p.probability > 1e-6).map((p) => (
              <div
                key={p.label}
                className="flex items-center justify-between rounded-lg bg-[#060D1B] border border-[rgba(148,163,184,0.1)] px-3 py-2"
              >
                <span className="text-[#60A5FA] font-semibold">{p.label}</span>
                <span className="text-white">{formatAmplitude(p.amplitude)}</span>
                <span className="text-[#9FB2CC]">{(p.probability * 100).toFixed(1)}%</span>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
