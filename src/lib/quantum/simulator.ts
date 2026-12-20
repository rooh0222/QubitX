import type { Complex, QuantumGateOp, SingleGateType } from "@/types";

export const MAX_SIMULATOR_QUBITS = 5;

const INV_SQRT2 = 1 / Math.SQRT2;

export const cAdd = (a: Complex, b: Complex): Complex => ({
  re: a.re + b.re,
  im: a.im + b.im,
});

export const cMul = (a: Complex, b: Complex): Complex => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});

export const cConj = (a: Complex): Complex => ({
  re: a.re,
  im: -a.im,
});

export const cAbs2 = (a: Complex): number => a.re * a.re + a.im * a.im;

export const cAbs = (a: Complex): number => Math.sqrt(cAbs2(a));

export type Matrix2x2 = [[Complex, Complex], [Complex, Complex]];

export const GATE_MATRICES: Record<SingleGateType, Matrix2x2> = {
  X: [
    [{ re: 0, im: 0 }, { re: 1, im: 0 }],
    [{ re: 1, im: 0 }, { re: 0, im: 0 }],
  ],
  Y: [
    [{ re: 0, im: 0 }, { re: 0, im: -1 }],
    [{ re: 0, im: 1 }, { re: 0, im: 0 }],
  ],
  Z: [
    [{ re: 1, im: 0 }, { re: 0, im: 0 }],
    [{ re: 0, im: 0 }, { re: -1, im: 0 }],
  ],
  H: [
    [{ re: INV_SQRT2, im: 0 }, { re: INV_SQRT2, im: 0 }],
    [{ re: INV_SQRT2, im: 0 }, { re: -INV_SQRT2, im: 0 }],
  ],
  // Phase gate S = diag(1, i)
  S: [
    [{ re: 1, im: 0 }, { re: 0, im: 0 }],
    [{ re: 0, im: 0 }, { re: 0, im: 1 }],
  ],
  // T gate = diag(1, e^(i*pi/4))
  T: [
    [{ re: 1, im: 0 }, { re: 0, im: 0 }],
    [{ re: 0, im: 0 }, { re: INV_SQRT2, im: INV_SQRT2 }],
  ],
};

export interface GateMetadata {
  label: string;
  name: string;
  description: string;
  color: string;
}

export const GATE_INFO: Record<QuantumGateOp["type"], GateMetadata> = {
  H: {
    label: "H",
    name: "Hadamard",
    description: "Creates equal superposition from |0⟩ or |1⟩.",
    color: "#00D4AA",
  },
  X: {
    label: "X",
    name: "Pauli-X",
    description: "Bit-flip gate (quantum NOT). Swaps |0⟩ and |1⟩.",
    color: "#14B8A6",
  },
  Y: {
    label: "Y",
    name: "Pauli-Y",
    description: "Combined bit and phase flip around the Y axis.",
    color: "#38BDF8",
  },
  Z: {
    label: "Z",
    name: "Pauli-Z",
    description: "Phase-flip gate. Maps |1⟩ → −|1⟩.",
    color: "#6366F1",
  },
  S: {
    label: "S",
    name: "Phase (S)",
    description: "Applies a π/2 (90°) relative phase shift to |1⟩.",
    color: "#818CF8",
  },
  T: {
    label: "T",
    name: "T (π/8)",
    description: "Applies a π/4 (45°) relative phase shift to |1⟩.",
    color: "#A78BFA",
  },
  CNOT: {
    label: "CX",
    name: "CNOT",
    description: "Flips target qubit when control qubit is |1⟩ (creates entanglement).",
    color: "#F59E0B",
  },
};

export interface BlochVector {
  x: number;
  y: number;
  z: number;
  theta: number; // polar angle [0, pi]
  phi: number;   // azimuthal angle [0, 2pi)
  purity: number; // 1 for pure, <1 for mixed (entangled)
}

export interface SimulationResult {
  numQubits: number;
  stateVector: Complex[];
  probabilities: Array<{
    index: number;
    label: string;
    probability: number;
    amplitude: Complex;
    phaseRad: number;
  }>;
  blochVectors: BlochVector[];
  qubitProbabilities: Array<{
    qubit: number;
    p0: number;
    p1: number;
  }>;
  normError: number;
  appliedGates: number;
}

export function createZeroState(numQubits: number): Complex[] {
  if (!Number.isInteger(numQubits) || numQubits < 1 || numQubits > MAX_SIMULATOR_QUBITS) {
    throw new Error(`Number of qubits must be an integer between 1 and ${MAX_SIMULATOR_QUBITS}.`);
  }
  const dim = 1 << numQubits;
  const state: Complex[] = Array.from({ length: dim }, () => ({ re: 0, im: 0 }));
  state[0] = { re: 1, im: 0 };
  return state;
}

/**
 * Applies a 2x2 unitary gate to qubit `target` using MSB-first bit ordering:
 * qubit 0 corresponds to the leftmost bit in the ket label |q0 q1 ... q_{n-1}⟩.
 */
export function applySingleQubitGate(
  state: Complex[],
  numQubits: number,
  target: number,
  matrix: Matrix2x2
): Complex[] {
  if (target < 0 || target >= numQubits) {
    throw new Error(`Target qubit ${target} is out of bounds for ${numQubits}-qubit register.`);
  }
  const next = state.map((c) => ({ ...c }));
  const bit = numQubits - 1 - target;
  const mask = 1 << bit;
  const dim = state.length;

  for (let i = 0; i < dim; i++) {
    if ((i & mask) === 0) {
      const j = i | mask;
      const a0 = state[i];
      const a1 = state[j];
      next[i] = cAdd(cMul(matrix[0][0], a0), cMul(matrix[0][1], a1));
      next[j] = cAdd(cMul(matrix[1][0], a0), cMul(matrix[1][1], a1));
    }
  }
  return next;
}

export function applyCNOT(
  state: Complex[],
  numQubits: number,
  control: number,
  target: number
): Complex[] {
  if (control < 0 || control >= numQubits || target < 0 || target >= numQubits) {
    throw new Error("CNOT control/target qubit is out of bounds.");
  }
  if (control === target) {
    throw new Error("CNOT control and target qubits must be different.");
  }
  const next = state.map((c) => ({ ...c }));
  const controlMask = 1 << (numQubits - 1 - control);
  const targetMask = 1 << (numQubits - 1 - target);
  const dim = state.length;

  for (let i = 0; i < dim; i++) {
    if ((i & controlMask) !== 0 && (i & targetMask) === 0) {
      const j = i | targetMask;
      const temp = next[i];
      next[i] = next[j];
      next[j] = temp;
    }
  }
  return next;
}

/**
 * Computes the reduced 1-qubit density matrix ρ for qubit `target`
 * by tracing out all other qubits, then extracts its Bloch vector (x, y, z).
 * For pure unentangled qubits, purity = Tr(ρ²) = 1 (surface of Bloch sphere).
 * For maximally entangled qubits (e.g. Bell state), purity = 0.5 and |r| = 0 (center).
 */
export function computeBlochVector(
  state: Complex[],
  numQubits: number,
  target: number
): BlochVector {
  const bit = numQubits - 1 - target;
  const mask = 1 << bit;
  const dim = state.length;

  let rho00 = 0;
  let rho11 = 0;
  let rho01: Complex = { re: 0, im: 0 };

  for (let i = 0; i < dim; i++) {
    if ((i & mask) === 0) {
      const j = i | mask;
      const a0 = state[i];
      const a1 = state[j];
      rho00 += cAbs2(a0);
      rho11 += cAbs2(a1);
      // ρ_01 = sum a0 * conj(a1)
      rho01 = cAdd(rho01, cMul(a0, cConj(a1)));
    }
  }

  const x = clampNearZero(2 * rho01.re);
  const y = clampNearZero(-2 * rho01.im);
  const z = clampNearZero(rho00 - rho11);
  const r = Math.min(1, Math.sqrt(x * x + y * y + z * z));
  const purity = clampNearZero(0.5 * (1 + r * r));
  const theta = r > 1e-9 ? Math.acos(Math.max(-1, Math.min(1, z / r))) : Math.PI / 2;
  let phi = Math.atan2(y, x);
  if (phi < 0) phi += 2 * Math.PI;

  return { x, y, z, theta, phi, purity };
}

function clampNearZero(v: number, eps = 1e-10): number {
  return Math.abs(v) < eps ? 0 : v;
}

export function simulateCircuit(
  numQubits: number,
  gates: QuantumGateOp[]
): SimulationResult {
  let state = createZeroState(numQubits);
  const sorted = [...gates].sort((a, b) => a.step - b.step);

  let appliedGates = 0;
  for (const gate of sorted) {
    if (gate.type === "CNOT") {
      if (gate.control === undefined) {
        throw new Error(`CNOT gate at step ${gate.step} is missing a control qubit.`);
      }
      state = applyCNOT(state, numQubits, gate.control, gate.target);
    } else {
      const matrix = GATE_MATRICES[gate.type];
      if (!matrix) {
        throw new Error(`Unsupported gate type: ${gate.type}`);
      }
      state = applySingleQubitGate(state, numQubits, gate.target, matrix);
    }
    appliedGates += 1;
  }

  const probabilities = state.map((amp, index) => {
    const probability = cAbs2(amp);
    const label = `|${index.toString(2).padStart(numQubits, "0")}⟩`;
    const phaseRad = probability > 1e-12 ? Math.atan2(amp.im, amp.re) : 0;
    return { index, label, probability, amplitude: amp, phaseRad };
  });

  const normSum = probabilities.reduce((acc, p) => acc + p.probability, 0);
  const normError = Math.abs(1 - normSum);

  const blochVectors = Array.from({ length: numQubits }, (_, q) =>
    computeBlochVector(state, numQubits, q)
  );

  const qubitProbabilities = Array.from({ length: numQubits }, (_, q) => {
    const mask = 1 << (numQubits - 1 - q);
    let p1 = 0;
    for (let i = 0; i < state.length; i++) {
      if ((i & mask) !== 0) p1 += cAbs2(state[i]);
    }
    return { qubit: q, p0: Math.max(0, 1 - p1), p1: Math.min(1, Math.max(0, p1)) };
  });

  return {
    numQubits,
    stateVector: state,
    probabilities,
    blochVectors,
    qubitProbabilities,
    normError,
    appliedGates,
  };
}

/**
 * Deterministic-capable pseudo-random sampling using mulberry32 when seed is provided.
 */
export function sampleMeasurements(
  probabilities: Array<{ label: string; probability: number }>,
  shots = 1024,
  seed?: number
): Array<{ label: string; count: number; frequency: number; theoretical: number }> {
  const safeShots = Math.max(1, Math.min(100_000, Math.floor(shots)));
  const counts = new Array(probabilities.length).fill(0);

  let s = seed ?? (Math.floor(Math.random() * 0xffffffff) >>> 0);
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  for (let i = 0; i < safeShots; i++) {
    const r = rand();
    let cumulative = 0;
    let chosen = probabilities.length - 1;
    for (let j = 0; j < probabilities.length; j++) {
      cumulative += probabilities[j].probability;
      if (r <= cumulative) {
        chosen = j;
        break;
      }
    }
    counts[chosen] += 1;
  }

  return probabilities.map((p, idx) => ({
    label: p.label,
    count: counts[idx],
    frequency: counts[idx] / safeShots,
    theoretical: p.probability,
  }));
}

export function formatAmplitude(amp: Complex): string {
  const re = clampNearZero(amp.re, 1e-6);
  const im = clampNearZero(amp.im, 1e-6);
  if (re === 0 && im === 0) return "0";
  const rStr = re.toFixed(3).replace(/\.?0+$/, "");
  const iAbs = Math.abs(im).toFixed(3).replace(/\.?0+$/, "");
  if (im === 0) return rStr;
  if (re === 0) return `${im < 0 ? "-" : ""}${iAbs}i`;
  return `${rStr} ${im < 0 ? "−" : "+"} ${iAbs}i`;
}

export const CIRCUIT_PRESETS: Array<{
  id: string;
  name: string;
  description: string;
  numQubits: number;
  gates: QuantumGateOp[];
}> = [
  {
    id: "superposition",
    name: "Single Superposition |+⟩",
    description: "Hadamard puts q0 into an equal 50/50 superposition.",
    numQubits: 1,
    gates: [{ id: "p_h0", type: "H", target: 0, step: 0 }],
  },
  {
    id: "bell",
    name: "Bell State (|00⟩ + |11⟩)/√2",
    description: "Maximally entangled 2-qubit pair using H + CNOT.",
    numQubits: 2,
    gates: [
      { id: "p_bh0", type: "H", target: 0, step: 0 },
      { id: "p_bcx", type: "CNOT", control: 0, target: 1, step: 1 },
    ],
  },
  {
    id: "ghz",
    name: "3-Qubit GHZ State",
    description: "Three-qubit entanglement: (|000⟩ + |111⟩)/√2.",
    numQubits: 3,
    gates: [
      { id: "p_gh", type: "H", target: 0, step: 0 },
      { id: "p_gc1", type: "CNOT", control: 0, target: 1, step: 1 },
      { id: "p_gc2", type: "CNOT", control: 1, target: 2, step: 2 },
    ],
  },
  {
    id: "interference",
    name: "Quantum Interference (H–Z–H)",
    description: "Phase flip between Hadamards flips |0⟩ deterministically to |1⟩.",
    numQubits: 1,
    gates: [
      { id: "p_ih1", type: "H", target: 0, step: 0 },
      { id: "p_iz", type: "Z", target: 0, step: 1 },
      { id: "p_ih2", type: "H", target: 0, step: 2 },
    ],
  },
];
