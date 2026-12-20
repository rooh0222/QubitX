export interface QuboProblem {
  name: string;
  description: string;
  n: number;
  /** Symmetric or upper-triangular Q matrix (n x n). Objective: minimize x^T Q x */
  qMatrix: number[][];
  variableLabels: string[];
  /** Optional human-readable description of penalty constraint baked into Q */
  constraintNote?: string;
}

export interface QuboIterationPoint {
  step: number;
  currentEnergy: number;
  bestEnergy: number;
  temperature: number;
}

export interface QuboStrategyResult {
  strategy: "brute-force" | "simulated-annealing" | "greedy";
  label: string;
  bestBits: number[];
  bestEnergy: number;
  evaluations: number;
  durationMs: number;
  history: QuboIterationPoint[];
  optimalConfirmed: boolean;
}

export const MAX_BRUTE_FORCE_VARS = 14;

export function evaluateQubo(qMatrix: number[][], x: number[]): number {
  const n = qMatrix.length;
  let energy = 0;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      energy += qMatrix[i][j] * x[i] * x[j];
    }
  }
  return energy;
}

export function buildSymmetrizedMatrix(
  n: number,
  linearWeights: number[],
  pairwiseWeights: Array<{ i: number; j: number; weight: number }>
): number[][] {
  const q: number[][] = Array.from({ length: n }, () => new Array(n).fill(0));
  for (let i = 0; i < n; i++) {
    q[i][i] = linearWeights[i] ?? 0;
  }
  for (const { i, j, weight } of pairwiseWeights) {
    if (i < 0 || j < 0 || i >= n || j >= n || i === j) continue;
    const u = Math.min(i, j);
    const v = Math.max(i, j);
    q[u][v] += weight;
  }
  return q;
}

export function solveQuboBruteForce(qMatrix: number[][]): QuboStrategyResult {
  const n = qMatrix.length;
  if (n > MAX_BRUTE_FORCE_VARS) {
    throw new Error(`Brute-force solver supports up to ${MAX_BRUTE_FORCE_VARS} variables.`);
  }
  const start = performance.now();
  const total = 1 << n;
  let bestEnergy = Infinity;
  let bestBits = new Array(n).fill(0);
  const history: QuboIterationPoint[] = [];
  const sampleStride = Math.max(1, Math.floor(total / 40));

  for (let mask = 0; mask < total; mask++) {
    const bits = new Array<number>(n);
    for (let i = 0; i < n; i++) {
      bits[i] = (mask >> (n - 1 - i)) & 1;
    }
    const e = evaluateQubo(qMatrix, bits);
    if (e < bestEnergy) {
      bestEnergy = e;
      bestBits = bits;
    }
    if (mask % sampleStride === 0 || mask === total - 1) {
      history.push({ step: mask + 1, currentEnergy: e, bestEnergy, temperature: 0 });
    }
  }

  return {
    strategy: "brute-force",
    label: "Exact Brute Force",
    bestBits,
    bestEnergy,
    evaluations: total,
    durationMs: Number((performance.now() - start).toFixed(3)),
    history,
    optimalConfirmed: true,
  };
}

export function solveQuboGreedy(qMatrix: number[][]): QuboStrategyResult {
  const n = qMatrix.length;
  const start = performance.now();
  const bits = new Array<number>(n).fill(0);
  let currentEnergy = evaluateQubo(qMatrix, bits);
  let evaluations = 1;
  const history: QuboIterationPoint[] = [
    { step: 0, currentEnergy, bestEnergy: currentEnergy, temperature: 0 },
  ];

  let improved = true;
  let step = 0;
  while (improved && step < n * 4) {
    improved = false;
    let bestFlip = -1;
    let bestFlipEnergy = currentEnergy;

    for (let i = 0; i < n; i++) {
      bits[i] = bits[i] === 0 ? 1 : 0;
      const e = evaluateQubo(qMatrix, bits);
      evaluations += 1;
      if (e < bestFlipEnergy - 1e-9) {
        bestFlipEnergy = e;
        bestFlip = i;
      }
      bits[i] = bits[i] === 0 ? 1 : 0;
    }

    if (bestFlip !== -1) {
      bits[bestFlip] = bits[bestFlip] === 0 ? 1 : 0;
      currentEnergy = bestFlipEnergy;
      improved = true;
      step += 1;
      history.push({
        step,
        currentEnergy,
        bestEnergy: currentEnergy,
        temperature: 0,
      });
    }
  }

  return {
    strategy: "greedy",
    label: "Greedy Local Search",
    bestBits: bits,
    bestEnergy: currentEnergy,
    evaluations,
    durationMs: Number((performance.now() - start).toFixed(3)),
    history,
    optimalConfirmed: false,
  };
}

export function solveQuboAnnealing(
  qMatrix: number[][],
  iterations = 180,
  seed = 42
): QuboStrategyResult {
  const n = qMatrix.length;
  const start = performance.now();

  let s = seed >>> 0;
  const rand = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  let current = Array.from({ length: n }, () => (rand() > 0.5 ? 1 : 0));
  let currentEnergy = evaluateQubo(qMatrix, current);
  let best = [...current];
  let bestEnergy = currentEnergy;
  let evaluations = 1;

  const initialTemp = Math.max(4, Math.abs(currentEnergy) + 4);
  const minTemp = 0.05;
  const coolingRate = Math.pow(minTemp / initialTemp, 1 / Math.max(1, iterations));
  let temp = initialTemp;

  const history: QuboIterationPoint[] = [
    { step: 0, currentEnergy, bestEnergy, temperature: Number(temp.toFixed(3)) },
  ];

  const sampleStride = Math.max(1, Math.floor(iterations / 60));

  for (let iter = 1; iter <= iterations; iter++) {
    const idx = Math.floor(rand() * n);
    const candidate = [...current];
    candidate[idx] = candidate[idx] === 0 ? 1 : 0;
    const candEnergy = evaluateQubo(qMatrix, candidate);
    evaluations += 1;
    const delta = candEnergy - currentEnergy;

    if (delta <= 0 || rand() < Math.exp(-delta / Math.max(temp, 1e-6))) {
      current = candidate;
      currentEnergy = candEnergy;
      if (currentEnergy < bestEnergy) {
        best = [...current];
        bestEnergy = currentEnergy;
      }
    }

    temp *= coolingRate;
    if (iter % sampleStride === 0 || iter === iterations) {
      history.push({
        step: iter,
        currentEnergy,
        bestEnergy,
        temperature: Number(temp.toFixed(3)),
      });
    }
  }

  return {
    strategy: "simulated-annealing",
    label: "Simulated Annealing",
    bestBits: best,
    bestEnergy,
    evaluations,
    durationMs: Number((performance.now() - start).toFixed(3)),
    history,
    optimalConfirmed: false,
  };
}

export const QUBO_PRESETS: QuboProblem[] = [
  {
    name: "Max-Cut (4 Nodes)",
    description:
      "Partition 4 graph nodes into two sets (0/1) to maximize the weight of cut edges between them.",
    n: 4,
    variableLabels: ["x₀", "x₁", "x₂", "x₃"],
    qMatrix: [
      [-3, 2, 2, 0],
      [0, -4, 2, 4],
      [0, 0, -4, 2],
      [0, 0, 0, -4],
    ],
    constraintNote: "Unconstrained binary partition; minimizes negative cut weight.",
  },
  {
    name: "Portfolio Asset Subset (Cardinality = 2)",
    description:
      "Choose exactly 2 of 4 assets balancing expected return against correlation risk with a quadratic penalty λ(Σxᵢ − 2)².",
    n: 4,
    variableLabels: ["A", "B", "C", "D"],
    qMatrix: [
      [-14, 10, 12, 10],
      [0, -12, 10, 11],
      [0, 0, -16, 10],
      [0, 0, 0, -11],
    ],
    constraintNote: "Penalty λ=5 enforces choosing exactly 2 assets (Σxᵢ = 2).",
  },
  {
    name: "Task Assignment (5 Nodes)",
    description:
      "Assign 5 interdependent compute tasks minimizing communication overhead while keeping load balanced.",
    n: 5,
    variableLabels: ["T₀", "T₁", "T₂", "T₃", "T₄"],
    qMatrix: [
      [-4, 3, 2, 0, 2],
      [0, -5, 1, 3, 0],
      [0, 0, -3, 2, 3],
      [0, 0, 0, -4, 2],
      [0, 0, 0, 0, -5],
    ],
    constraintNote: "Local educational instance only — not submitted to QMS miners.",
  },
];
