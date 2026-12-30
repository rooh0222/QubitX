"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

/**
 * Mirrors frames 05–07 from the uploaded video:
 * 4 vertical architectural hairline columns on an icy sky-to-white wash,
 * each with an animated isometric wireframe illustration.
 */
function IsoDiagramOne() {
  return (
    <svg viewBox="0 0 220 190" className="w-full h-44" aria-hidden="true">
      {[0, 1, 2, 3].map((i) => {
        const yOff = i * 24;
        return (
          <motion.g
            key={i}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.55, delay: 0.08 * (3 - i), ease: "easeOut" }}
          >
            <polygon
              points={`110,${24 + yOff} 170,${56 + yOff} 110,${88 + yOff} 50,${56 + yOff}`}
              fill={i === 0 ? "#EFF6FF" : "#F8FAFC"}
              stroke={i === 0 ? "#93C5FD" : "#CBD5E1"}
              strokeWidth="1.2"
            />
            <polygon
              points={`50,${56 + yOff} 110,${88 + yOff} 110,${96 + yOff} 50,${64 + yOff}`}
              fill="#E2E8F0"
              stroke="#CBD5E1"
              strokeWidth="0.9"
            />
            <polygon
              points={`110,${88 + yOff} 170,${56 + yOff} 170,${64 + yOff} 110,${96 + yOff}`}
              fill="#D8E2F0"
              stroke="#CBD5E1"
              strokeWidth="0.9"
            />
          </motion.g>
        );
      })}
      <motion.ellipse
        cx="110"
        cy="56"
        rx="20"
        ry="11"
        fill="rgba(59,130,246,0.18)"
        animate={{ opacity: [0.35, 0.9, 0.35] }}
        transition={{ duration: 3.2, repeat: Infinity }}
      />
      <circle cx="110" cy="56" r="3" fill="#2563EB" />
    </svg>
  );
}

function IsoDiagramTwo() {
  const nodes = [
    { x: 76, y: 46 },
    { x: 146, y: 74 },
    { x: 96, y: 120 },
    { x: 124, y: 146 },
  ];
  return (
    <svg viewBox="0 0 220 190" className="w-full h-44" aria-hidden="true">
      <motion.path
        d="M76 58 V98 L146 86 V128 L96 132 V158"
        fill="none"
        stroke="#60A5FA"
        strokeWidth="1.4"
        strokeDasharray="4 4"
        initial={{ strokeDashoffset: 48, opacity: 0 }}
        whileInView={{ strokeDashoffset: 0, opacity: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 1.1, ease: "easeInOut" }}
      />
      {nodes.map((n, i) => (
        <motion.g
          key={i}
          initial={{ opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.5, delay: 0.12 * i }}
        >
          <polygon
            points={`${n.x},${n.y - 14} ${n.x + 28},${n.y} ${n.x},${n.y + 14} ${n.x - 28},${n.y}`}
            fill="#F8FAFC"
            stroke="#94A3B8"
            strokeWidth="1.1"
          />
          <polygon
            points={`${n.x - 28},${n.y} ${n.x},${n.y + 14} ${n.x},${n.y + 20} ${n.x - 28},${n.y + 6}`}
            fill="#E2E8F0"
          />
          <polygon
            points={`${n.x},${n.y + 14} ${n.x + 28},${n.y} ${n.x + 28},${n.y + 6} ${n.x},${n.y + 20}`}
            fill="#CBD5E1"
          />
          <circle cx={n.x} cy={n.y} r="2.2" fill="#2563EB" />
        </motion.g>
      ))}
    </svg>
  );
}

function IsoDiagramThree() {
  const cubes = [
    { x: 110, y: 26 },
    { x: 88, y: 38 },
    { x: 132, y: 38 },
    { x: 66, y: 50 },
    { x: 110, y: 50 },
    { x: 154, y: 50 },
    { x: 88, y: 62 },
    { x: 132, y: 62 },
    { x: 110, y: 74 },
  ];
  return (
    <svg viewBox="0 0 220 190" className="w-full h-44" aria-hidden="true">
      {/* Main solid finalized base block */}
      <motion.g
        initial={{ opacity: 0, scale: 0.92 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true, amount: 0.3 }}
        transition={{ duration: 0.6 }}
      >
        <polygon points="110,88 168,118 110,148 52,118" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.2" />
        <polygon points="52,118 110,148 110,174 52,144" fill="#EEF2F9" stroke="#CBD5E1" strokeWidth="1" />
        <polygon points="110,148 168,118 168,144 110,174" fill="#DCE4F2" stroke="#CBD5E1" strokeWidth="1" />
        <ellipse cx="110" cy="118" rx="22" ry="12" fill="rgba(59,130,246,0.16)" />
        <circle cx="110" cy="118" r="3" fill="#2563EB" />
      </motion.g>
      {/* Floating micro-blocks converging */}
      {cubes.map((c, idx) => (
        <motion.g
          key={idx}
          initial={{ opacity: 0, y: -14 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, delay: 0.05 * idx }}
        >
          <polygon
            points={`${c.x},${c.y - 6} ${c.x + 11},${c.y} ${c.x},${c.y + 6} ${c.x - 11},${c.y}`}
            fill="#FFFFFF"
            stroke="#93C5FD"
            strokeWidth="0.95"
          />
          <polygon
            points={`${c.x - 11},${c.y} ${c.x},${c.y + 6} ${c.x},${c.y + 13} ${c.x - 11},${c.y + 7}`}
            fill="#E0ECFF"
          />
          <polygon
            points={`${c.x},${c.y + 6} ${c.x + 11},${c.y} ${c.x + 11},${c.y + 7} ${c.x},${c.y + 13}`}
            fill="#BFDBFE"
          />
        </motion.g>
      ))}
    </svg>
  );
}

function IsoDiagramFour() {
  return (
    <svg viewBox="0 0 220 190" className="w-full h-44" aria-hidden="true">
      {/* Subtle orbit ring */}
      <ellipse
        cx="110"
        cy="118"
        rx="74"
        ry="34"
        fill="none"
        stroke="#BFDBFE"
        strokeWidth="1.2"
      />
      <motion.circle
        cx="184"
        cy="118"
        r="3"
        fill="#2563EB"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2.8, repeat: Infinity }}
      />
      <motion.circle
        cx="36"
        cy="118"
        r="2.6"
        fill="#60A5FA"
        animate={{ opacity: [0.4, 1, 0.4] }}
        transition={{ duration: 2.8, delay: 1.2, repeat: Infinity }}
      />
      {/* Bottom base slab */}
      <polygon points="110,104 166,132 110,160 54,132" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="1.1" />
      <polygon points="54,132 110,160 110,174 54,146" fill="#E8EEF7" />
      <polygon points="110,160 166,132 166,146 110,174" fill="#D5DFEE" />

      {/* Two floating stacked command slabs */}
      <motion.g
        animate={{ y: [0, -5, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
      >
        <polygon points="110,66 138,80 110,94 82,80" fill="#EFF6FF" stroke="#60A5FA" strokeWidth="1.1" />
        <polygon points="82,80 110,94 110,102 82,88" fill="#DBEAFE" />
        <polygon points="110,94 138,80 138,88 110,102" fill="#BFDBFE" />
      </motion.g>
      <motion.g
        animate={{ y: [0, -9, 0] }}
        transition={{ duration: 4, delay: 0.35, repeat: Infinity, ease: "easeInOut" }}
      >
        <polygon points="110,24 138,38 110,52 82,38" fill="#FFFFFF" stroke="#93C5FD" strokeWidth="1.2" />
        <polygon points="82,38 110,52 110,60 82,46" fill="#E0ECFF" />
        <polygon points="110,52 138,38 138,46 110,60" fill="#93C5FD" />
      </motion.g>
    </svg>
  );
}

const COLUMNS = [
  {
    log: "LOG 01",
    title: "Non-custodial by design",
    desc: "Every transfer and swap is signed inside MetaMask, Rabby, or your injected browser wallet. Zero seed phrases ever touch QubitX.",
    Diagram: IsoDiagramOne,
  },
  {
    log: "LOG 02",
    title: "Verified contracts only",
    desc: "Swaps execute against verified QwapRouter on QMS Testnet with real getAmountsOut quotes, slippage limits, and receipt verification.",
    Diagram: IsoDiagramTwo,
  },
  {
    log: "LOG 03",
    title: "Hybrid finality clarity",
    desc: "Transparent separation between QMS protocol finality (ML-DSA-44 + Ed25519) and user EOA signing (secp256k1). No fake scores.",
    Diagram: IsoDiagramThree,
  },
  {
    log: "LOG 04",
    title: "AI commands that execute",
    desc: "Type plain English, Hinglish, or Hindi to send QMS, quote live QWAP swaps, check BTC/ETH/SOL prices, or inspect your portfolio.",
    Diagram: IsoDiagramFour,
  },
];

export function IsometricFeaturesSection() {
  return (
    <section
      id="features"
      className="scroll-mt-16 bg-ice-wash text-[#0B1220] border-t border-white/40"
    >
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 pt-20 sm:pt-28 pb-16 sm:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.55 }}
          className="max-w-2xl space-y-4"
        >
          <h2 className="text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-[-0.04em] leading-[1.03] text-[#111827]">
            Built for the wallet
            <span className="block text-cobalt-light-gradient">
              that actually executes
            </span>
          </h2>
          <p className="text-sm sm:text-base text-[#475569] leading-relaxed">
            QubitX strips away clutter and mock dashboards so every tap leads to real on-chain verification on QMS Testnet.
          </p>
        </motion.div>

        {/* 4 architectural hairline columns */}
        <div className="mt-14 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-b border-[#DCE6F2] divide-y sm:divide-y-0 sm:divide-x divide-[#DCE6F2]">
          {COLUMNS.map((col, idx) => {
            const Diagram = col.Diagram;
            return (
              <motion.div
                key={col.log}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.25 }}
                transition={{ duration: 0.5, delay: idx * 0.08 }}
                className="flex flex-col justify-between p-6 sm:p-7 hover:bg-white/60 transition-colors"
              >
                <div className="space-y-4">
                  <span className="font-mono text-[10.5px] font-semibold tracking-[0.14em] text-[#94A3B8]">
                    {col.log}
                  </span>
                  <Diagram />
                </div>

                <div className="mt-6 space-y-2">
                  <h3 className="text-[15px] font-bold tracking-[-0.02em] text-[#0B1220]">
                    {col.title}
                  </h3>
                  <p className="text-[12.5px] leading-relaxed text-[#64748B]">
                    {col.desc}
                  </p>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/ai"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#0B1220] hover:text-[#2563EB] transition-colors group"
          >
            Open Qubit AI
            <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#64748B]">
            Chain ID 19480 · Verified QwapRouter
          </span>
        </div>
      </div>
    </section>
  );
}
