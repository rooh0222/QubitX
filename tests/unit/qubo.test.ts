import { describe, it, expect } from "vitest";
import {
  QUBO_PRESETS,
  evaluateQubo,
  solveQuboAnnealing,
  solveQuboBruteForce,
  solveQuboGreedy,
} from "@/lib/quantum/qubo";

describe("QUBO Optimization Solvers", () => {
  it("evaluates x^T Q x accurately", () => {
    const q = [
      [-3, 2],
      [0, -4],
    ];
    expect(evaluateQubo(q, [0, 0])).toBe(0);
    expect(evaluateQubo(q, [1, 0])).toBe(-3);
    expect(evaluateQubo(q, [0, 1])).toBe(-4);
    expect(evaluateQubo(q, [1, 1])).toBe(-5);
  });

  it("brute-force confirms global minimum for every preset", () => {
    for (const preset of QUBO_PRESETS) {
      const bf = solveQuboBruteForce(preset.qMatrix);
      expect(bf.optimalConfirmed).toBe(true);
      expect(bf.evaluations).toBe(1 << preset.n);
      expect(evaluateQubo(preset.qMatrix, bf.bestBits)).toBe(bf.bestEnergy);
    }
  });

  it("simulated annealing and greedy produce valid energies >= exact optimum", () => {
    const preset = QUBO_PRESETS[0];
    const bf = solveQuboBruteForce(preset.qMatrix);
    const sa = solveQuboAnnealing(preset.qMatrix, 250, 42);
    const greedy = solveQuboGreedy(preset.qMatrix);

    expect(sa.bestEnergy).toBeGreaterThanOrEqual(bf.bestEnergy);
    expect(greedy.bestEnergy).toBeGreaterThanOrEqual(bf.bestEnergy);
    expect(evaluateQubo(preset.qMatrix, sa.bestBits)).toBe(sa.bestEnergy);
    expect(evaluateQubo(preset.qMatrix, greedy.bestBits)).toBe(greedy.bestEnergy);
    expect(sa.history.length).toBeGreaterThan(2);
  });
});
