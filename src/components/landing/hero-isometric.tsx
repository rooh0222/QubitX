"use client";

import React from "react";
import { motion } from "framer-motion";
import { QmsNetworkIcon } from "@/components/ui/asset-icons";

/**
 * Animated 3D isometric glowing cobalt slab & hovering wireframe finality layer
 * mirroring the uploaded reference video hero visual.
 */
export function HeroIsometricStack({
  latestBlock,
  qmsRate,
}: {
  latestBlock?: bigint | number | null;
  qmsRate?: string | null;
}) {
  return (
    <div className="relative flex w-full items-center justify-center select-none lg:justify-end">
      <div className="relative w-full max-w-[540px] aspect-[540/470]">
        {/* Ambient radial cobalt glow under slab */}
        <motion.div
          aria-hidden="true"
          animate={{ opacity: [0.55, 0.82, 0.55], scale: [0.96, 1.04, 0.96] }}
          transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
          className="pointer-events-none absolute left-1/2 top-[60%] h-[280px] w-[380px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-[64px]"
          style={{
            background:
              "radial-gradient(circle, rgba(147,197,253,0.72) 0%, rgba(59,130,246,0.58) 45%, rgba(29,78,216,0.18) 80%, transparent 100%)",
          }}
        />

        {/* Crisp isometric SVG scene */}
        <svg
          viewBox="0 0 540 470"
          className="relative z-10 h-full w-full overflow-visible"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id="slabTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#93C5FD" stopOpacity="0.92" />
              <stop offset="48%" stopColor="#60A5FA" stopOpacity="0.88" />
              <stop offset="100%" stopColor="#2563EB" stopOpacity="0.92" />
            </linearGradient>
            <linearGradient id="slabLeft" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#1D4ED8" stopOpacity="0.9" />
            </linearGradient>
            <linearGradient id="slabRight" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#2563EB" stopOpacity="0.92" />
              <stop offset="100%" stopColor="#1E3A8A" stopOpacity="0.88" />
            </linearGradient>
            <linearGradient id="wireTop" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.16" />
              <stop offset="100%" stopColor="#93C5FD" stopOpacity="0.04" />
            </linearGradient>
            <linearGradient id="curveStroke" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#EFF6FF" stopOpacity="0.1" />
              <stop offset="50%" stopColor="#FFFFFF" stopOpacity="0.95" />
              <stop offset="100%" stopColor="#BFDBFE" stopOpacity="0.5" />
            </linearGradient>
            <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Subtle isometric ground lattice lines */}
          <g stroke="rgba(255,255,255,0.22)" strokeWidth="0.9">
            <line x1="270" y1="78" x2="508" y2="216" />
            <line x1="270" y1="78" x2="32" y2="216" />
            <line x1="150" y1="146" x2="430" y2="308" strokeOpacity="0.14" />
            <line x1="390" y1="146" x2="110" y2="308" strokeOpacity="0.14" />
            <line x1="65" y1="295" x2="320" y2="442" strokeOpacity="0.26" />
            <line x1="475" y1="295" x2="220" y2="442" strokeOpacity="0.26" />
          </g>

          {/* Animated floating glowing coordinate dots */}
          {[
            { cx: 120, cy: 336, d: 0 },
            { cx: 298, cy: 404, d: 0.6 },
            { cx: 422, cy: 342, d: 1.2 },
            { cx: 432, cy: 202, d: 0.4 },
            { cx: 136, cy: 200, d: 0.9 },
          ].map((dot, idx) => (
            <motion.circle
              key={idx}
              cx={dot.cx}
              cy={dot.cy}
              r="3.2"
              fill="#FFFFFF"
              filter="url(#softGlow)"
              animate={{ opacity: [0.35, 1, 0.35], r: [2.6, 3.8, 2.6] }}
              transition={{ duration: 3.4, delay: dot.d, repeat: Infinity, ease: "easeInOut" }}
            />
          ))}

          {/* Base glowing cobalt 3D slab */}
          <motion.g
            initial={{ opacity: 0, y: 24, scale: 0.94 }}
            animate={{ opacity: 1, y: [0, -6, 0], scale: 1 }}
            transition={{
              opacity: { duration: 0.7, ease: "easeOut" },
              scale: { duration: 0.7, ease: "easeOut" },
              y: { duration: 5.8, repeat: Infinity, ease: "easeInOut" },
            }}
          >
            {/* Outer base frame shadow outline */}
            <polygon
              points="270,382 440,284 270,186 100,284"
              fill="rgba(59,130,246,0.12)"
              stroke="rgba(255,255,255,0.28)"
              strokeWidth="1"
            />
            {/* Slab Left face */}
            <polygon
              points="126,284 270,368 270,326 126,242"
              fill="url(#slabLeft)"
              stroke="rgba(255,255,255,0.35)"
              strokeWidth="0.9"
            />
            {/* Slab Right face */}
            <polygon
              points="270,368 414,284 414,242 270,326"
              fill="url(#slabRight)"
              stroke="rgba(255,255,255,0.25)"
              strokeWidth="0.9"
            />
            {/* Slab Top luminous glass face */}
            <polygon
              points="270,158 414,242 270,326 126,242"
              fill="url(#slabTop)"
              stroke="rgba(255,255,255,0.72)"
              strokeWidth="1.25"
            />
            {/* Inner subtle telemetry curve across top slab */}
            <motion.path
              d="M 166 252 Q 214 236, 238 250 T 308 212 T 372 232"
              fill="none"
              stroke="url(#curveStroke)"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="280"
              filter="url(#softGlow)"
              initial={{ strokeDashoffset: 280, opacity: 0 }}
              animate={{ strokeDashoffset: 0, opacity: 1 }}
              transition={{ duration: 1.5, delay: 0.35, ease: "easeInOut" }}
            />
            {/* Small glowing corner nodes on slab top */}
            <circle cx="270" cy="158" r="2.5" fill="#EFF6FF" />
            <circle cx="414" cy="242" r="2.5" fill="#EFF6FF" />
            <circle cx="270" cy="326" r="2.5" fill="#EFF6FF" />
            <circle cx="126" cy="242" r="2.5" fill="#EFF6FF" />

            {/* Mid-slab label plate */}
            <g transform="translate(152, 266) rotate(30)">
              <rect
                x="0"
                y="0"
                width="108"
                height="20"
                rx="4"
                fill="rgba(255,255,255,0.24)"
                stroke="rgba(255,255,255,0.52)"
                strokeWidth="0.8"
              />
              <text
                x="54"
                y="13.5"
                textAnchor="middle"
                fill="#FFFFFF"
                fontSize="8.2"
                fontWeight="700"
                letterSpacing="0.08em"
              >
                {qmsRate ? `1 QMS = ${qmsRate} USDC` : "QWAP VERIFIED"}
              </text>
            </g>
          </motion.g>

          {/* Animated vertical dashed connectors linking base slab to hovering wireframe */}
          <motion.g
            stroke="rgba(255,255,255,0.5)"
            strokeWidth="1"
            strokeDasharray="3 4"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0.35, 0.85, 0.35] }}
            transition={{ duration: 4.5, repeat: Infinity, ease: "easeInOut" }}
          >
            <line x1="270" y1="158" x2="270" y2="56" />
            <line x1="414" y1="242" x2="404" y2="132" />
            <line x1="126" y1="242" x2="146" y2="132" />
            <line x1="270" y1="326" x2="275" y2="210" />
          </motion.g>

          {/* Hovering translucent isometric wireframe layer (mirrors "ALERT TRENDS") */}
          <motion.g
            initial={{ opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: [0, -11, 0] }}
            transition={{
              opacity: { duration: 0.9, delay: 0.25, ease: "easeOut" },
              y: { duration: 5.2, repeat: Infinity, ease: "easeInOut", delay: 0.4 },
            }}
          >
            <polygon
              points="275,56 404,132 275,208 146,132"
              fill="url(#wireTop)"
              stroke="rgba(255,255,255,0.85)"
              strokeWidth="1.2"
            />
            <polygon
              points="275,70 384,132 275,194 166,132"
              fill="none"
              stroke="rgba(191,219,254,0.35)"
              strokeWidth="0.8"
            />
            <g transform="translate(274, 78) rotate(30)">
              <text
                x="0"
                y="0"
                fill="#FFFFFF"
                fontSize="10.5"
                fontWeight="700"
                letterSpacing="0.1em"
              >
                ML-DSA-44 + ED25519
              </text>
            </g>
            <g transform="translate(174, 144) rotate(30)">
              <text
                x="0"
                y="0"
                fill="rgba(239,246,255,0.85)"
                fontSize="8.5"
                fontWeight="500"
                letterSpacing="0.06em"
              >
                Hybrid finality verification
              </text>
              <text
                x="0"
                y="12"
                fill="rgba(191,219,254,0.75)"
                fontSize="7.8"
              >
                EOA signing: secp256k1
              </text>
            </g>
          </motion.g>
        </svg>

        {/* Floating telemetry tag: bottom left (mirrors "MTTR") */}
        <motion.div
          initial={{ opacity: 0, x: -10 }}
          animate={{ opacity: 1, y: [0, -4, 0] }}
          transition={{
            opacity: { duration: 0.7, delay: 0.55 },
            y: { duration: 4.8, repeat: Infinity, ease: "easeInOut" },
          }}
          className="absolute bottom-[14%] left-[4%] z-20 inline-flex items-center gap-2 rounded-md border border-white/45 bg-white/18 px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase text-white backdrop-blur-md shadow-[0_8px_24px_rgba(2,6,23,0.28)]"
        >
          <QmsNetworkIcon size={15} />
          <span>{latestBlock ? `BLOCK #${latestBlock.toLocaleString()}` : "CHAIN 19480"}</span>
        </motion.div>

        {/* Floating telemetry tag: right (mirrors "COVERAGE") */}
        <motion.div
          initial={{ opacity: 0, x: 10 }}
          animate={{ opacity: 1, y: [0, -5, 0] }}
          transition={{
            opacity: { duration: 0.7, delay: 0.7 },
            y: { duration: 5.4, repeat: Infinity, ease: "easeInOut", delay: 0.5 },
          }}
          className="absolute right-[2%] top-[44%] z-20 inline-flex items-center gap-1.5 rounded-md border border-white/40 bg-white/16 px-3 py-1.5 text-[10px] font-bold tracking-[0.12em] uppercase text-white backdrop-blur-md shadow-[0_8px_24px_rgba(2,6,23,0.24)]"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-300 animate-pulse" />
          <span>FINALITY LIVE</span>
        </motion.div>
      </div>
    </div>
  );
}
