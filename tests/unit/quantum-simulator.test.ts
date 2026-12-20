import { describe, it, expect } from "vitest";
import {
  sampleMeasurements,
  simulateCircuit,
  CIRCUIT_PRESETS,
} from "@/lib/quantum/simulator";

describe("Quantum State-Vector Simulator", () => {
  it("keeps |0⟩ normalized with z=+1 Bloch vector when no gates applied", () => {
    const res = simulateCircuit(1, []);
    expect(res.probabilities[0].probability).toBeCloseTo(1, 10);
    expect(res.probabilities[1].probability).toBeCloseTo(0, 10);
    expect(res.blochVectors[0].z).toBeCloseTo(1, 10);
    expect(res.blochVectors[0].purity).toBeCloseTo(1, 10);
    expect(res.normError).toBeLessThan(1e-12);
  });

  it("Pauli-X flips |0⟩ to |1⟩ with z=-1", () => {
    const res = simulateCircuit(1, [{ id: "1", type: "X", target: 0, step: 0 }]);
    expect(res.probabilities[0].probability).toBeCloseTo(0, 10);
    expect(res.probabilities[1].probability).toBeCloseTo(1, 10);
    expect(res.blochVectors[0].z).toBeCloseTo(-1, 10);
  });

  it("Hadamard creates equal superposition |+⟩ along +X axis", () => {
    const res = simulateCircuit(1, [{ id: "1", type: "H", target: 0, step: 0 }]);
    expect(res.probabilities[0].probability).toBeCloseTo(0.5, 10);
    expect(res.probabilities[1].probability).toBeCloseTo(0.5, 10);
    expect(res.blochVectors[0].x).toBeCloseTo(1, 10);
    expect(res.blochVectors[0].y).toBeCloseTo(0, 10);
    expect(res.blochVectors[0].z).toBeCloseTo(0, 10);
  });

  it("Phase gate S maps |+⟩ to |+i⟩ along +Y axis", () => {
    const res = simulateCircuit(1, [
      { id: "1", type: "H", target: 0, step: 0 },
      { id: "2", type: "S", target: 0, step: 1 },
    ]);
    expect(res.blochVectors[0].y).toBeCloseTo(1, 10);
    expect(res.blochVectors[0].x).toBeCloseTo(0, 10);
  });

  it("Pauli-Y maps |0⟩ to i|1⟩", () => {
    const res = simulateCircuit(1, [{ id: "1", type: "Y", target: 0, step: 0 }]);
    expect(res.probabilities[1].probability).toBeCloseTo(1, 10);
    expect(res.stateVector[1].im).toBeCloseTo(1, 10);
  });

  it("Quantum interference H-Z-H deterministically yields |1⟩", () => {
    const preset = CIRCUIT_PRESETS.find((p) => p.id === "interference")!;
    const res = simulateCircuit(preset.numQubits, preset.gates);
    expect(res.probabilities[1].probability).toBeCloseTo(1, 10);
    expect(res.blochVectors[0].z).toBeCloseTo(-1, 10);
  });

  it("Bell state produces 50/50 |00⟩ and |11⟩ with maximally entangled purity 0.5", () => {
    const preset = CIRCUIT_PRESETS.find((p) => p.id === "bell")!;
    const res = simulateCircuit(preset.numQubits, preset.gates);
    expect(res.probabilities.find((p) => p.label === "|00⟩")?.probability).toBeCloseTo(0.5, 10);
    expect(res.probabilities.find((p) => p.label === "|11⟩")?.probability).toBeCloseTo(0.5, 10);
    expect(res.probabilities.find((p) => p.label === "|01⟩")?.probability).toBeCloseTo(0, 10);
    expect(res.probabilities.find((p) => p.label === "|10⟩")?.probability).toBeCloseTo(0, 10);
    expect(res.blochVectors[0].purity).toBeCloseTo(0.5, 10);
    expect(res.blochVectors[1].purity).toBeCloseTo(0.5, 10);
  });

  it("GHZ state entangles 3 qubits into (|000⟩ + |111⟩)/√2", () => {
    const preset = CIRCUIT_PRESETS.find((p) => p.id === "ghz")!;
    const res = simulateCircuit(preset.numQubits, preset.gates);
    expect(res.probabilities[0].probability).toBeCloseTo(0.5, 10);
    expect(res.probabilities[7].probability).toBeCloseTo(0.5, 10);
    expect(res.normError).toBeLessThan(1e-12);
  });

  it("samples measurement counts summing exactly to shots and close to Born rule", () => {
    const res = simulateCircuit(1, [{ id: "1", type: "H", target: 0, step: 0 }]);
    const sampled = sampleMeasurements(res.probabilities, 2000, 12345);
    const total = sampled.reduce((a, s) => a + s.count, 0);
    expect(total).toBe(2000);
    expect(sampled[0].frequency).toBeGreaterThan(0.45);
    expect(sampled[0].frequency).toBeLessThan(0.55);
  });

  it("rejects invalid qubit counts and self-targeted CNOT", () => {
    expect(() => simulateCircuit(0, [])).toThrow();
    expect(() => simulateCircuit(6, [])).toThrow();
    expect(() =>
      simulateCircuit(2, [{ id: "bad", type: "CNOT", control: 0, target: 0, step: 0 }])
    ).toThrow();
  });
});
