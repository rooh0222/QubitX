"use client";

import React from "react";
import type { BlochVector } from "@/lib/quantum/simulator";

/**
 * Isometric 3D Bloch sphere projection for a single qubit reduced density matrix.
 * x points toward viewer-left-front, y points right-front, z points up (|0⟩ north, |1⟩ south).
 */
export function BlochSphere({
  vector,
  qubitIndex,
  size = 240,
}: {
  vector: BlochVector;
  qubitIndex: number;
  size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const R = size * 0.36;

  // Isometric projection helper: (x, y, z) -> (px, py)
  const project = (x: number, y: number, z: number) => {
    const px = cx + R * (y * 0.9 - x * 0.48);
    const py = cy + R * (-z + x * 0.24 + y * 0.14);
    return { x: px, y: py };
  };

  const north = project(0, 0, 1);
  const south = project(0, 0, -1);
  const plusX = project(1, 0, 0);
  const minusX = project(-1, 0, 0);
  const plusY = project(0, 1, 0);
  const minusY = project(0, -1, 0);
  const tip = project(vector.x, vector.y, vector.z);
  const rLen = Math.sqrt(vector.x ** 2 + vector.y ** 2 + vector.z ** 2);
  const isEntangled = vector.purity < 0.99;

  // Build equatorial & meridian ellipses via sampled points
  const ringPath = (fn: (t: number) => { x: number; y: number }) => {
    const pts: string[] = [];
    for (let i = 0; i <= 48; i++) {
      const t = (i / 48) * Math.PI * 2;
      const p = fn(t);
      pts.push(`${i === 0 ? "M" : "L"}${p.x.toFixed(1)},${p.y.toFixed(1)}`);
    }
    return pts.join(" ") + " Z";
  };

  const equator = ringPath((t) => project(Math.cos(t), Math.sin(t), 0));
  const meridianXZ = ringPath((t) => project(Math.cos(t), 0, Math.sin(t)));
  const meridianYZ = ringPath((t) => project(0, Math.cos(t), Math.sin(t)));

  return (
    <div className="flex flex-col items-center">
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="select-none"
        role="img"
        aria-label={`Bloch sphere for qubit q${qubitIndex}, x=${vector.x.toFixed(2)}, y=${vector.y.toFixed(2)}, z=${vector.z.toFixed(2)}`}
      >
        <defs>
          <radialGradient id={`bloch-bg-${qubitIndex}`} cx="38%" cy="32%" r="65%">
            <stop offset="0%" stopColor="rgba(59,130,246,0.16)" />
            <stop offset="60%" stopColor="rgba(20,184,166,0.06)" />
            <stop offset="100%" stopColor="rgba(9,13,20,0.2)" />
          </radialGradient>
        </defs>

        {/* Outer sphere silhouette */}
        <circle
          cx={cx}
          cy={cy}
          r={R}
          fill={`url(#bloch-bg-${qubitIndex})`}
          stroke="rgba(148,163,184,0.28)"
          strokeWidth="1.2"
        />

        {/* Meridians & Equator */}
        <path d={meridianXZ} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="1" strokeDasharray="3 3" />
        <path d={meridianYZ} fill="none" stroke="rgba(148,163,184,0.16)" strokeWidth="1" strokeDasharray="3 3" />
        <path d={equator} fill="none" stroke="rgba(59,130,246,0.32)" strokeWidth="1.2" />

        {/* Axes */}
        <line x1={south.x} y1={south.y} x2={north.x} y2={north.y} stroke="rgba(148,163,184,0.32)" strokeWidth="1" />
        <line x1={minusX.x} y1={minusX.y} x2={plusX.x} y2={plusX.y} stroke="rgba(148,163,184,0.22)" strokeWidth="1" />
        <line x1={minusY.x} y1={minusY.y} x2={plusY.x} y2={plusY.y} stroke="rgba(148,163,184,0.22)" strokeWidth="1" />

        {/* State projection drop line */}
        <line
          x1={tip.x}
          y1={tip.y}
          x2={project(vector.x, vector.y, 0).x}
          y2={project(vector.x, vector.y, 0).y}
          stroke="rgba(99,102,241,0.45)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />

        {/* Bloch vector arrow */}
        <line
          x1={cx}
          y1={cy}
          x2={tip.x}
          y2={tip.y}
          stroke={isEntangled ? "#F59E0B" : "#60A5FA"}
          strokeWidth="2.8"
          strokeLinecap="round"
        />

        {/* Vector tip dot */}
        <circle
          cx={tip.x}
          cy={tip.y}
          r={isEntangled ? 5.5 : 5}
          fill={isEntangled ? "#F59E0B" : "#60A5FA"}
          stroke="#050A14"
          strokeWidth="1.5"
        />
        <circle cx={cx} cy={cy} r="2.2" fill="#9FB2CC" />

        {/* Basis Labels */}
        <text x={north.x} y={north.y - 10} textAnchor="middle" fill="#FFFFFF" fontSize="12" fontFamily="monospace">
          |0⟩
        </text>
        <text x={south.x} y={south.y + 16} textAnchor="middle" fill="#FFFFFF" fontSize="12" fontFamily="monospace">
          |1⟩
        </text>
        <text x={plusX.x - 14} y={plusX.y + 6} textAnchor="middle" fill="#9FB2CC" fontSize="10" fontFamily="monospace">
          |+⟩
        </text>
        <text x={plusY.x + 15} y={plusY.y + 4} textAnchor="middle" fill="#9FB2CC" fontSize="10" fontFamily="monospace">
          |+i⟩
        </text>
      </svg>

      <div className="w-full grid grid-cols-3 gap-1.5 text-[10px] font-mono text-center mt-1">
        <div className="rounded-lg bg-[#060D1B] border border-[rgba(148,163,184,0.12)] py-1 px-1.5">
          <span className="text-[#7589A6]">x: </span>
          <span className="text-white">{vector.x.toFixed(2)}</span>
        </div>
        <div className="rounded-lg bg-[#060D1B] border border-[rgba(148,163,184,0.12)] py-1 px-1.5">
          <span className="text-[#7589A6]">y: </span>
          <span className="text-white">{vector.y.toFixed(2)}</span>
        </div>
        <div className="rounded-lg bg-[#060D1B] border border-[rgba(148,163,184,0.12)] py-1 px-1.5">
          <span className="text-[#7589A6]">z: </span>
          <span className="text-white">{vector.z.toFixed(2)}</span>
        </div>
      </div>

      <p className="text-[10px] text-[#7589A6] mt-2 text-center">
        |r| = {rLen.toFixed(2)} · Purity Tr(ρ²) = {vector.purity.toFixed(2)}
        {isEntangled && (
          <span className="block text-[#FBBF24] mt-0.5">
            Mixed reduced state (entangled with another qubit)
          </span>
        )}
      </p>
    </div>
  );
}
