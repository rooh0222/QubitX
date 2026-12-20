"use client";

import React, { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
} from "recharts";
import { Play, Info, Trophy } from "lucide-react";
import {
  QUBO_PRESETS,
  evaluateQubo,
  solveQuboAnnealing,
  solveQuboBruteForce,
  solveQuboGreedy,
  type QuboStrategyResult,
} from "@/lib/quantum/qubo";
import { Button } from "@/components/ui/button";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/primitives";

export function QuboPlayground() {
  const [presetIndex, setPresetIndex] = useState(0);
  const preset = QUBO_PRESETS[presetIndex];
  const [matrix, setMatrix] = useState<number[][]>(
    preset.qMatrix.map((row) => [...row])
  );
  const [annealIterations, setAnnealIterations] = useState(180);
  const [results, setResults] = useState<QuboStrategyResult[] | null>(null);

  const selectPreset = (idx: number) => {
    setPresetIndex(idx);
    setMatrix(QUBO_PRESETS[idx].qMatrix.map((row) => [...row]));
    setResults(null);
  };

  const updateCell = (i: number, j: number, raw: string) => {
    const val = Number(raw);
    if (!Number.isFinite(val)) return;
    setMatrix((prev) =>
      prev.map((row, ri) =>
        ri === i ? row.map((cell, ci) => (ci === j ? val : cell)) : row
      )
    );
    setResults(null);
  };

  const runComparison = () => {
    const bf = solveQuboBruteForce(matrix);
    const greedy = solveQuboGreedy(matrix);
    const sa = solveQuboAnnealing(matrix, annealIterations, 42);
    setResults([bf, sa, greedy]);
  };

  const convergenceData = useMemo(() => {
    if (!results) return [];
    const sa = results.find((r) => r.strategy === "simulated-annealing");
    const bf = results.find((r) => r.strategy === "brute-force");
    if (!sa) return [];
    return sa.history.map((pt) => ({
      step: pt.step,
      annealingBest: pt.bestEnergy,
      annealingCurrent: pt.currentEnergy,
      exactOptimum: bf?.bestEnergy,
    }));
  }, [results]);

  const bestResult = useMemo(() => {
    if (!results) return null;
    return results.reduce((a, b) => (a.bestEnergy <= b.bestEnergy ? a : b));
  }, [results]);

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 p-3.5 flex items-start gap-2.5 text-xs text-[#FDE68A]">
        <Info className="h-4 w-4 text-[#F59E0B] shrink-0 mt-0.5" />
        <span>
          <strong>Educational Local Classical Solver:</strong> QMS uses Proof-of-Useful-Work (PoUW) built around QUBO optimization. These local browser runs demonstrate how classical solvers minimize <code className="text-white">xᵀQx</code> and are <strong>not</strong> submitted to QMS miners or executed on quantum hardware.
        </span>
      </div>

      {/* Preset Selection */}
      <div className="flex flex-wrap gap-2">
        {QUBO_PRESETS.map((p, idx) => (
          <button
            key={p.name}
            type="button"
            onClick={() => selectPreset(idx)}
            className={`rounded-xl border px-3.5 py-2 text-xs font-medium transition-colors ${
              idx === presetIndex
                ? "border-[#00D4AA] bg-[#00D4AA]/15 text-white"
                : "border-[rgba(148,163,184,0.16)] bg-[#101722] text-[#A5B4C5] hover:text-white"
            }`}
          >
            {p.name}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Matrix Editor */}
        <Card>
          <CardHeader>
            <CardTitle>{preset.name}</CardTitle>
            <CardDescription>{preset.description}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono border-separate border-spacing-1.5">
                <thead>
                  <tr>
                    <th className="w-10 text-[#718096]">Q</th>
                    {preset.variableLabels.map((lbl) => (
                      <th key={lbl} className="text-center text-[#00D4AA] font-semibold">
                        {lbl}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {matrix.map((row, i) => (
                    <tr key={i}>
                      <td className="text-center text-[#00D4AA] font-semibold">
                        {preset.variableLabels[i]}
                      </td>
                      {row.map((val, j) => (
                        <td key={j}>
                          <input
                            type="number"
                            step="1"
                            disabled={j < i}
                            value={val}
                            onChange={(e) => updateCell(i, j, e.target.value)}
                            aria-label={`Q[${i},${j}]`}
                            className={`h-9 w-full min-w-[54px] rounded-lg border text-center font-mono text-xs focus:outline-none focus:border-[#00D4AA] ${
                              j < i
                                ? "bg-[#090D14] border-[rgba(148,163,184,0.08)] text-[#718096]"
                                : i === j
                                  ? "bg-[#101F2A] border-[#00D4AA]/30 text-white font-semibold"
                                  : "bg-[#0D131D] border-[rgba(148,163,184,0.18)] text-white"
                            }`}
                          />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {preset.constraintNote && (
              <p className="text-[11px] text-[#718096]">{preset.constraintNote}</p>
            )}

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between pt-2">
              <div className="flex items-center gap-2 text-xs text-[#A5B4C5]">
                <label htmlFor="anneal-steps">Annealing Steps:</label>
                <input
                  id="anneal-steps"
                  type="range"
                  min={50}
                  max={500}
                  step={10}
                  value={annealIterations}
                  onChange={(e) => setAnnealIterations(Number(e.target.value))}
                  className="accent-[#00D4AA]"
                />
                <span className="font-mono text-white w-9">{annealIterations}</span>
              </div>
              <Button onClick={runComparison}>
                <Play className="h-4 w-4" />
                Run Optimization
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Results Comparison */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Trophy className="h-4 w-4 text-[#00D4AA]" />
              Classical Strategy Comparison
            </CardTitle>
            <CardDescription>
              Lower objective energy xᵀQx indicates a better solution.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {!results ? (
              <div className="rounded-xl bg-[#101722] border border-[rgba(148,163,184,0.12)] p-8 text-center text-xs text-[#A5B4C5]">
                Click <strong>Run Optimization</strong> to compare Exact Brute Force, Simulated Annealing, and Greedy Local Search.
              </div>
            ) : (
              <div className="space-y-3">
                {results.map((r) => {
                  const isBest = bestResult && r.bestEnergy === bestResult.bestEnergy;
                  return (
                    <div
                      key={r.strategy}
                      className={`rounded-xl border p-3.5 text-xs ${
                        isBest
                          ? "border-[#00D4AA]/40 bg-[#00D4AA]/8"
                          : "border-[rgba(148,163,184,0.14)] bg-[#101722]"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <span className="font-semibold text-white">{r.label}</span>
                        <div className="flex items-center gap-1.5">
                          {r.optimalConfirmed && <Badge variant="emerald">Exact</Badge>}
                          {isBest && !r.optimalConfirmed && <Badge variant="success">Matched Best</Badge>}
                        </div>
                      </div>
                      <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                        <div>
                          <div className="text-[#718096]">Energy</div>
                          <div className="text-sm font-bold text-[#00D4AA]">
                            {r.bestEnergy}
                          </div>
                        </div>
                        <div>
                          <div className="text-[#718096]">Solution x*</div>
                          <div className="text-white">
                            [{r.bestBits.join(", ")}]
                          </div>
                        </div>
                        <div>
                          <div className="text-[#718096]">Evals / Time</div>
                          <div className="text-[#A5B4C5]">
                            {r.evaluations} · {r.durationMs}ms
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })}
                {bestResult && (
                  <p className="text-[11px] text-[#718096]">
                    Verified check x*ᵀQx* = {evaluateQubo(matrix, bestResult.bestBits)}
                  </p>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Convergence Chart */}
      {results && (
        <Card>
          <CardHeader>
            <CardTitle>Simulated Annealing Convergence</CardTitle>
            <CardDescription>
              Candidate energy exploration vs best-found energy and exact brute-force optimum.
            </CardDescription>
          </CardHeader>
          <CardContent className="h-[260px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={convergenceData} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid stroke="rgba(148,163,184,0.1)" vertical={false} />
                <XAxis dataKey="step" stroke="#718096" fontSize={11} />
                <YAxis stroke="#718096" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#101722",
                    borderColor: "rgba(148,163,184,0.2)",
                    borderRadius: "12px",
                    fontSize: "12px",
                    color: "#FFFFFF",
                  }}
                />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Line
                  type="monotone"
                  dataKey="annealingCurrent"
                  name="Current Energy"
                  stroke="#6366F1"
                  strokeWidth={1.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="annealingBest"
                  name="Best Found"
                  stroke="#00D4AA"
                  strokeWidth={2.5}
                  dot={false}
                />
                <Line
                  type="monotone"
                  dataKey="exactOptimum"
                  name="Exact Optimum"
                  stroke="#F59E0B"
                  strokeDasharray="4 4"
                  strokeWidth={1.5}
                  dot={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
